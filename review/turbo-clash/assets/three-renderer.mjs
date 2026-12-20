import {Scene,Color,Fog,PerspectiveCamera,WebGLRenderer,AmbientLight,DirectionalLight,Group,Mesh,MeshStandardMaterial,MeshBasicMaterial,BoxGeometry,CylinderGeometry,SphereGeometry,PlaneGeometry,BufferGeometry,Float32BufferAttribute,Texture,Sprite,SpriteMaterial,DoubleSide,SRGBColorSpace} from 'three';
import {RACERS,center,elevation} from './engine.mjs';
export function createThreeRenderer(canvas,art){
 const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'low-power',alpha:false});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.35));renderer.outputColorSpace=SRGBColorSpace;
 const scene=new Scene(),camera=new PerspectiveCamera(63,1,.2,260);scene.add(new AmbientLight(0xffffff,1.5));const light=new DirectionalLight(0xffe4b7,2.4);light.position.set(-60,90,-38);scene.add(light);
 const material=(c,roughness=.56)=>new MeshStandardMaterial({color:c,roughness,metalness:.05});
 const roadMat=material('#3b4966'),grassMat=material('#72cda5'),sandMat=material('#ecd09a'),stripeMat=material('#f6efdb'),curbRed=material('#ff927c'),curbWhite=material('#ffefe1'),black=material('#121a2d'),silver=material('#d3d9df'),seat=material('#273348'),red=material('#ff4865');
 const cube=new BoxGeometry(1,1,1),sphere=new SphereGeometry(1,20,12),wheelGeom=new CylinderGeometry(.43,.43,.38,16);wheelGeom.rotateZ(Math.PI/2);
 function box(group,mat,x,y,z,w,h,l){let m=new Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,l);group.add(m);return m}
 function smooth(group,mat,x,y,z,w,h,l){let m=new Mesh(sphere,mat);m.position.set(x,y,z);m.scale.set(w,h,l);group.add(m);return m}
 const cars=RACERS.map(d=>{
 const g=new Group(),body=material(d.color,.25),trim=material(d.trim,.31);
 smooth(g,body,0,.61,0,1.05,.40,1.4);smooth(g,trim,0,.72,.78,.87,.33,.62);smooth(g,trim,0,.49,-1.0,.99,.23,.38);smooth(g,seat,0,.85,.22,.58,.22,.52);let wheels=[];
 for(let x of [-1.04,1.04])for(let z of [-.94,.94]){let m=new Mesh(wheelGeom,black);m.position.set(x,.43,z);g.add(m);wheels.push(m);let rim=new Mesh(wheelGeom,silver);rim.position.set(x*1.15,.43,z);rim.scale.set(.24,.64,.64);g.add(rim)}
 box(g,trim,-.88,1,-1.02,.24,.43,.27);box(g,trim,.88,1,-1.02,.24,.43,.27);smooth(g,body,0,1.31,-1.05,1.13,.115,.32);smooth(g,red,-.65,.66,-1.24,.22,.105,.08);smooth(g,red,.65,.66,-1.24,.22,.105,.08);box(g,silver,0,.49,-1.29,.65,.12,.08);
 let im=art[d.id]?.rear;if(im){let tex=new Texture(im);tex.colorSpace=SRGBColorSpace;tex.needsUpdate=true;const sprite=new Sprite(new SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sprite.scale.set(1.35*im.width/im.height,1.35,1);sprite.position.set(0,1.7,.12);g.add(sprite)}
 scene.add(g);return {id:d.id,g,wheels};
 });
 // A bounded pool of actual 3D road meshes; no unbounded allocation.
 
 function ribbon(mat){const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(new Float32Array(18),3));const m=new Mesh(geo,mat);m.frustumCulled=false;m.material.side=DoubleSide;scene.add(m);return m}
 function setRibbon(m,z0,z1,a,b,offset=.01){
 const X=z=>-center(z),Y=z=>elevation(z)+offset;let ar=m.geometry.attributes.position.array;
 ar.set([X(z0)-a,Y(z0),z0,X(z0)-b,Y(z0),z0,X(z1)-b,Y(z1),z1,X(z0)-a,Y(z0),z0,X(z1)-b,Y(z1),z1,X(z1)-a,Y(z1),z1]);m.geometry.attributes.position.needsUpdate=true;m.geometry.computeVertexNormals();
 }
 const strips=[];for(let i=0;i<58;i++){strips.push({ground:ribbon(sandMat),side:ribbon(grassMat),road:ribbon(roadMat),l:ribbon(i%3?curbWhite:curbRed),r:ribbon(i%3?curbWhite:curbRed),a:ribbon(stripeMat),b:ribbon(stripeMat)})}
 const decorations=[];const trunk=material('#8b694e'),leaf=material('#349e72'),leaf2=material('#77c777'),trunkGeom=new CylinderGeometry(.15,.24,4.1,7),leafGeom=new CylinderGeometry(.08,1.4,1.8,5);
 for(let i=0;i<30;i++){let g=new Group(),t=new Mesh(trunkGeom,trunk);t.position.y=2;g.add(t);for(let j=0;j<4;j++){let m=new Mesh(leafGeom,j%2?leaf:leaf2);m.position.y=4.25;m.rotation.z=(j-1.5)*.58;g.add(m)}scene.add(g);decorations.push(g)}
 const itemColors={fuel:'#2de5a1',badge:'#43a8ff',star:'#ffcb3e',item:'#b87cff',pad:'#66f5ff'};
 const itemMats=Object.fromEntries(Object.entries(itemColors).map(([k,v])=>[k,new MeshStandardMaterial({color:v,emissive:v,emissiveIntensity:.45,roughness:.24})]));
 const items=Array.from({length:28},()=>{let m=new Mesh(cube,itemMats.item);scene.add(m);return m});let sizeW=-1,sizeH=-1,worldId='';
 return {draw(s){
  const w=canvas.clientWidth||canvas.width,h=canvas.clientHeight||canvas.height;if(w!==sizeW||h!==sizeH){sizeW=w;sizeH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  if(s.world.id!==worldId){worldId=s.world.id;scene.background=new Color(s.world.sky);scene.fog=new Fog(s.world.horizon,88,220);roadMat.color.set(s.world.road);grassMat.color.set(s.world.grass);sandMat.color.set(s.world.land)}
  let start=Math.floor((s.player.z-22)/4)*4;strips.forEach((q,i)=>{let a=start+i*4,b=a+4;setRibbon(q.ground,a,b,-60,60,-.04);setRibbon(q.side,a,b,-9,9,-.02);setRibbon(q.road,a,b,-6.3,6.3);setRibbon(q.l,a,b,-6.5,-5.85,.025);setRibbon(q.r,a,b,5.85,6.5,.025);q.a.visible=q.b.visible=((Math.floor(a/4)%3+3)%3===0);if(q.a.visible){setRibbon(q.a,a,b,-2.07,-1.93,.03);setRibbon(q.b,a,b,1.93,2.07,.03)}})
  decorations.forEach((g,i)=>{let z=start+Math.floor(i/2)*14+5,sgn=i%2?-1:1;g.position.set(-center(z)-sgn*(13+(i%3)*2),elevation(z),z);g.scale.setScalar(.85+i%4*.12);g.visible=s.world.id!=='desert'||i%2===0;g.rotation.y=i*.7});
  cars.forEach(c=>{let r=s.racers.find(x=>x.id===c.id);c.g.visible=r.z>s.player.z-27&&r.z<s.player.z+200;c.g.position.set(-center(r.z)-r.lane,elevation(r.z)+Math.sin(r.hop*Math.PI)*1.3,r.z);c.g.rotation.y=-Math.atan((center(r.z+1)-center(r.z-1))/2)-r.steer*.18+(r.spin>0?Math.sin(s.time*10)*.45:0);c.wheels.forEach(m=>{m.rotation.x=r.z/.43})});
  let qs=s.pickups.filter(q=>!q.taken&&q.z>=s.player.z-15&&q.z<=s.player.z+205);items.forEach((m,i)=>{let q=qs[i];m.visible=!!q;if(!q)return;m.material=itemMats[q.type];m.position.set(-center(q.z)-q.lane,elevation(q.z)+(q.type==='pad'?.06:.85+Math.sin(q.z+s.time*4)*.14),q.z);m.rotation.y=s.time*1.2;m.scale.set(q.type==='pad'?2.1:1,q.type==='pad'?.1:1,1)});
  let p=s.player;camera.position.set(-center(p.z)-p.lane*.67,elevation(p.z)+6.6,p.z-12);camera.lookAt(-center(p.z+30)-p.lane*.25,elevation(p.z+30)+1.2,p.z+30);renderer.render(scene,camera);
 },dispose(){renderer.dispose()}};
}
