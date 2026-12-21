import {Scene,Color,Fog,PerspectiveCamera,WebGLRenderer,AmbientLight,DirectionalLight,Group,Mesh,MeshStandardMaterial,MeshBasicMaterial,BoxGeometry,CylinderGeometry,SphereGeometry,ConeGeometry,TorusGeometry,PlaneGeometry,BufferGeometry,Float32BufferAttribute,Texture,Sprite,SpriteMaterial,DoubleSide,SRGBColorSpace,SpotLight,Vector3,DataTexture,RepeatWrapping,RGBAFormat,LinearFilter,LinearMipmapLinearFilter,InstancedMesh,Object3D} from 'three';
import {RACERS,WORLDS,center as worldCenter,elevation as worldElevation,turboLane,lampState} from './engine.mjs';
import {WORLD_RULES,garagePaint} from './tuning.mjs';
import {TRACK_STYLE,driverScale,driverSeatLift,chaseVisibility,skySection,railAllowed,propDistance,asphaltPixels} from './track-visual.mjs';
import {raceMotion} from '../../shared-avatars/poses.mjs';
import {loadManifest,modelEntry,loadRig} from '../../shared-avatars/rig.mjs';
export function createThreeRenderer(canvas,art,{manifestURL=new URL("../../shared-avatars/manifest.json",import.meta.url),onAvatarStatus=()=>{}}={}){
 const controller=new AbortController(),rigs=new Map();let dead=false,startedLoading=false,cameraMode="chase";
 const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'low-power',alpha:false});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.25));renderer.outputColorSpace=SRGBColorSpace;
 const scene=new Scene(),camera=new PerspectiveCamera(61,1,.25,260);const ambient=new AmbientLight(0xe8f5ff,1.65);scene.add(ambient);const light=new DirectionalLight(0xffe1bb,2.2);light.position.set(-50,80,-40);scene.add(light);
 const material=(c,roughness=.56,metalness=.03)=>new MeshStandardMaterial({color:c,roughness,metalness}), basic=(c,extra={})=>new MeshBasicMaterial({color:c,...extra});
 const roadMat=material('#3b4966',.96),shoulderMat=material('#a0ae97',.90),grassMat=material('#72cda5'),sandMat=material('#ecd09a'),stripeMat=basic('#f6efdb'),curbRed=material('#ff927c'),curbWhite=material('#ffefe1'),black=material('#121a2d',.85),silver=material('#d3d9df',.24,.5),seat=material('#273348'),red=basic('#ff526e'),gold=material('#efb63e',.3,.3);
 const asphaltTexture=new DataTexture(asphaltPixels(64),64,64,RGBAFormat);asphaltTexture.wrapS=asphaltTexture.wrapT=RepeatWrapping;asphaltTexture.colorSpace=SRGBColorSpace;asphaltTexture.magFilter=LinearFilter;asphaltTexture.minFilter=LinearMipmapLinearFilter;asphaltTexture.generateMipmaps=true;asphaltTexture.needsUpdate=true;roadMat.map=asphaltTexture;
 const cube=new BoxGeometry(1,1,1),sphere=new SphereGeometry(1,18,12),wheelGeom=new CylinderGeometry(.48,.48,.42,18);wheelGeom.rotateZ(Math.PI/2);
 const torus=new TorusGeometry(.34,.09,8,20);torus.rotateY(Math.PI/2);const cone=new ConeGeometry(1,1,8),plane=new PlaneGeometry(1,1);
 function box(group,mat,x,y,z,w,h,l){let m=new Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,l);group.add(m);return m}
 function smooth(group,mat,x,y,z,w,h,l){let m=new Mesh(sphere,mat);m.position.set(x,y,z);m.scale.set(w,h,l);group.add(m);return m}
 function addShape(g,geo,mat,x,y,z,sx,sy,sz){let m=new Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m}
 const shadows=basic('#10162b',{transparent:true,opacity:.24,depthWrite:false,side:DoubleSide});const glowMat=basic('#8ef1ff',{transparent:true,opacity:.58,depthWrite:false});const shieldGeo=new SphereGeometry(1.5,14,8),shieldMat=basic('#8eeeff',{wireframe:true,transparent:true,opacity:.3,depthWrite:false});
 const parcelMat=material('#ffb95d'),parcelRibbon=material('#ec6fae');
 const cars=RACERS.map(d=>{
  const g=new Group(),body=material(d.id==='koko'?'#a84ee8':d.color,.24,.12),trim=material(d.id==='koko'?'#ed51b3':d.trim,.3,.07);
  smooth(g,body,0,.62,0,1.08,.40,1.39);smooth(g,trim,0,.73,.77,.89,.33,.62);smooth(g,trim,0,.49,-1.0,1.02,.25,.38);smooth(g,seat,0,.85,.22,.58,.22,.52);
  const wheels=[];for(let x of [-1.03,1.03])for(let z of [-.92,.92]){let group=new Group();group.position.set(x,.48,z);addShape(group,wheelGeom,black,0,0,0,1,1,1);addShape(group,torus,d.id==='bika'?trim:gold,x>0?.22:-.22,0,0,.7,1,1);addShape(group,wheelGeom,silver,x>0?.2:-.2,0,0,.25,.48,.48);g.add(group);wheels.push(group)}
  const spoiler=d.id==='biko'?material('#ef4249',.24):trim;
  if(d.id!=='biki'&&d.id!=='biso'){box(g,trim,-.88,1,-1.02,.19,.45,.26);box(g,trim,.88,1,-1.02,.19,.45,.26);smooth(g,spoiler,0,1.3,-1.05,1.12,.11,.32)}
  if(d.id==='biko'||d.id==='bika'){for(let side of [-1,1])for(let i=0;i<3;i++){let m=smooth(g,d.id==='biko'?body:trim,side*(.92+i*.13),1.06+i*.07,-.94,.35,.13,.2);m.rotation.z=side*.55}}
  if(d.id==='biso'){for(let side of [-1,1]){let ear=addShape(g,cone,trim,side*.72,1.34,-.65,.32,.65,.23);ear.rotation.z=side*-.19}}
  if(d.id==='biki'){for(let i=-2;i<=2;i++){let m=smooth(g,gold,i*.29,1.01+(2-Math.abs(i))*.12,-.88,.23,.13,.13);m.rotation.z=i*.1}}
  const lamps=[-1,1].map(side=>{const rear=smooth(g,basic('#b34055'),side*.65,.66,-1.24,.22,.10,.09),front=smooth(g,basic('#ddd6b1'),side*.58,.68,1.20,.22,.13,.10);return {side,rear,front}});box(g,silver,0,.46,-1.29,.65,.12,.08);
  for(let side of [-1,1]){let m=addShape(g,wheelGeom,silver,side*.23,.33,-1.4,.38,.28,.28);m.rotation.y=Math.PI/2}
  let driverSprite=null;let im=art[d.id]?.rear;if(im){let tex=new Texture(im);tex.colorSpace=SRGBColorSpace;tex.needsUpdate=true;const sprite=new Sprite(new SpriteMaterial({map:tex,transparent:true,depthWrite:false}));const height=1.35*driverScale(d.id);sprite.scale.set(height*im.width/im.height,height,1);sprite.position.set(0,1.015+height*.5+driverSeatLift(d.id),.12);g.add(sprite);driverSprite=sprite}
  const shadow=new Mesh(plane,shadows);shadow.rotation.x=-Math.PI/2;shadow.scale.set(2.8,3.5,1);scene.add(shadow);
  const shield=new Mesh(shieldGeo,shieldMat);shield.position.y=.85;g.add(shield);
  const boosts=[];for(let side of [-1,1]){let m=smooth(g,glowMat,side*.3,.35,-1.75,.13,.14,.55);boosts.push(m)}
  const parcel=new Group();box(parcel,parcelMat,0,0,0,.52,.48,.52);box(parcel,parcelRibbon,0,.25,0,.15,.035,.54);box(parcel,parcelRibbon,0,.25,0,.54,.035,.15);parcel.position.set(0,Math.max(2.55,1.015+1.35*driverScale(d.id)+driverSeatLift(d.id)+.38),.12);g.add(parcel);scene.add(g);return {id:d.id,g,wheels,shadow,shield,boosts,parcel,driverSprite,lamps};
 });
 // One real shadow-free spotlight for the controlled vehicle, plus cheap
 // surface beam meshes for the visible rival karts. No separate render pass.
 const headlight=new SpotLight(0xffedba,0,40,.37,.58,1.35);headlight.castShadow=false;scene.add(headlight,headlight.target);
 const skidMat=basic('#111825',{transparent:true,opacity:.46,depthWrite:false,side:DoubleSide});
 const skidMeshes=Array.from({length:140},()=>{const m=new Mesh(plane,skidMat);m.rotation.x=-Math.PI/2;m.scale.set(.14,2,1);scene.add(m);return m});
 const N=65;let world=WORLDS[0],roadStart=NaN,activeChallenges=[];const center=z=>worldCenter(z,world),elevation=z=>worldElevation(z,world);
 // Combined textured ribbons, dynamically rebuilt only after passing a segment.
 function ribbon(mat,selector){const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(new Float32Array(N*18),3));geo.setAttribute('uv',new Float32BufferAttribute(new Float32Array(N*12),2));const m=new Mesh(geo,mat);m.frustumCulled=false;m.material.side=DoubleSide;scene.add(m);return{m,selector}}
 const skyMat=material('#526b92',.62),skyEdge=basic('#8cebf2');
 const skySelector=edge=>function(i,z){
  const p=skySection(activeChallenges,z,z+4);if(!p)return null;
  const [a,b]=edge===0?[-1.65,1.65]:edge===-1?[-1.8,-1.55]:[1.55,1.8];
  return [p.a+a,p.a+b,edge===0?.032:.042,p.b+a,p.b+b,p.from,p.to];
 };
 const ribbons=[
 ribbon(sandMat,()=>[-60,60,-.04]),ribbon(grassMat,()=>[-8.8,8.8,-.02]),ribbon(shoulderMat,()=>[-7.1,7.1,-.005]),ribbon(roadMat,()=>[-6.3,6.3,.01]),
 ribbon(curbWhite,i=>i%2!==0?[-6.65,-5.95,.025]:null),ribbon(curbRed,i=>i%2===0?[-6.65,-5.95,.025]:null),
 ribbon(curbWhite,i=>i%2!==0?[5.95,6.65,.025]:null),ribbon(curbRed,i=>i%2===0?[5.95,6.65,.025]:null),
 ribbon(stripeMat,()=>[-5.92,-5.79,.035]),ribbon(stripeMat,()=>[5.79,5.92,.035]),
 ribbon(stripeMat,i=>i%3===0?[-2.075,-1.925,.035]:null),ribbon(stripeMat,i=>i%3===0?[1.925,2.075,.035]:null),ribbon(skyMat,skySelector(0)),ribbon(skyEdge,skySelector(-1)),ribbon(skyEdge,skySelector(1))];
 const railMaterial=material('#6e8992',.55,.26),postMaterial=material('#c7d5d5',.66,.13),
 railPosts=new InstancedMesh(cube,postMaterial,48),railBeams=new InstancedMesh(cube,railMaterial,48);
 railPosts.frustumCulled=railBeams.frustumCulled=false;scene.add(railPosts,railBeams);
 const railActor=new Object3D(),railAxis=new Vector3(0,0,1);
 function updateRails(first){
  let count=0;for(let z=Math.ceil(first/16)*16;z<first+N*4-16;z+=16)for(const side of [-1,1]){
   if(!railAllowed(activeChallenges,z,z+16,side))continue;
   const a=new Vector3(-center(z)-side*7.45,elevation(z)+.49,z),b=new Vector3(-center(z+16)-side*7.45,elevation(z+16)+.49,z+16);
   railActor.position.set(a.x,elevation(z)+.44,z);railActor.scale.set(.16,.88,.16);railActor.quaternion.identity();railActor.updateMatrix();railPosts.setMatrixAt(count,railActor.matrix);
   railActor.position.copy(a).add(b).multiplyScalar(.5);const delta=b.clone().sub(a);railActor.scale.set(.12,.12,delta.length());railActor.quaternion.setFromUnitVectors(railAxis,delta.normalize());railActor.updateMatrix();railBeams.setMatrixAt(count,railActor.matrix);count++;
  }
  railPosts.count=railBeams.count=count;railPosts.instanceMatrix.needsUpdate=railBeams.instanceMatrix.needsUpdate=true;
 }
 function updateRoad(z){let first=Math.floor((z-28)/4)*4;if(first===roadStart)return;roadStart=first;
 for(const r of ribbons){const pos=r.m.geometry.attributes.position,uv=r.m.geometry.attributes.uv,ar=pos.array,tex=uv.array;let idx=0,u=0;for(let i=0;i<N;i++){let s=first+i*4,t=s+4,sel=r.selector(Math.floor(s/4),s);if(!sel)continue;let [a,b,o,a1=a,b1=b,from=s,to=t]=sel;const X0=-center(from),X1=-center(to),Y0=elevation(from)+o,Y1=elevation(to)+o;ar.set([X0-a,Y0,from,X0-b,Y0,from,X1-b1,Y1,to,X0-a,Y0,from,X1-b1,Y1,to,X1-a1,Y1,to],idx);idx+=18;
 tex.set([a/3,from/3,b/3,from/3,b1/3,to/3,a/3,from/3,b1/3,to/3,a1/3,to/3],u);u+=12}
 r.m.geometry.setDrawRange(0,idx/3);pos.needsUpdate=uv.needsUpdate=true;r.m.geometry.computeVertexNormals()}
 updateRails(first);
 }
 const trunk=material('#8b694e'),leaf=material('#349e72'),leaf2=material('#77c777'),white=material('#eaf9ff'),rock=material('#bf875e'),purple=basic('#b38fff'),trunkGeom=new CylinderGeometry(.15,.24,4.1,7),leafGeom=new CylinderGeometry(.08,1.4,1.8,5);
 const propTextures={};for(let w of WORLDS){let im=art.props?.[w.id];if(im){let tx=new Texture(im);tx.colorSpace=SRGBColorSpace;tx.needsUpdate=true;propTextures[w.id]=tx}}
 const decorations=Array.from({length:22},()=>{let group=new Group(),variants={};for(let type of ['coast','desert','snow','valley']){let g=new Group();const image=art.props?.[type];if(image){let m=new Sprite(new SpriteMaterial({map:propTextures[type],transparent:true,depthWrite:false}));let height=5.9;m.scale.set(height*image.width/image.height,height,1);m.position.y=height*.5;g.add(m)}else if(type==='coast'){addShape(g,trunkGeom,trunk,0,2,0,1,1,1);for(let j=0;j<4;j++){let l=addShape(g,leafGeom,j%2?leaf:leaf2,0,4.25,0,1,1,1);l.rotation.z=(j-1.5)*.58}}else if(type==='desert'){for(let j=0;j<3;j++)box(g,rock,j*.3,1.3+j*.36,0,1.8-j*.36,2.6+j*.75,1.5)}else if(type==='snow'){for(let j=0;j<3;j++){addShape(g,cone,leaf,0,1.25+j*.96,0,1.7-j*.34,2.4,1.7-j*.34);addShape(g,cone,white,0,1.65+j*.96,0,1.37-j*.27,1.55,1.37-j*.27)}}else{addShape(g,trunkGeom,trunk,0,.75,0,.7,.39,.7);smooth(g,purple,0,1.7,0,1.38,.48,1.38)}group.add(g);variants[type]=g}scene.add(group);return{group,variants}});
 const clubCoinGeo=new CylinderGeometry(.45,.45,.13,24);clubCoinGeo.rotateX(Math.PI/2);
 const itemColors={clubcoin:'#ffd15b',fuel:'#2de5a1',badge:'#43a8ff',star:'#ffcb3e',item:'#b87cff',pad:'#66f5ff'},itemMats=Object.fromEntries(Object.entries(itemColors).map(([k,v])=>[k,new MeshStandardMaterial({color:v,emissive:v,emissiveIntensity:.45,roughness:.24})]));
 const items=Array.from({length:28},()=>{let m=new Mesh(cube,itemMats.item);scene.add(m);return m});
 const gateMat=basic('#79ecff'),rampMat=material('#245d86'),hazardMat=basic('#8de8ff',{transparent:true,opacity:.65,depthWrite:false});const challenges=Array.from({length:12},()=>{let g=new Group(),arch=new Group(),ramp=new Group(),hazard=new Group();for(let side of [-1,1])box(arch,gateMat,side*1.5,1.25,0,.17,2.5,.17);box(arch,gateMat,0,2.5,0,3.17,.18,.18);let r=box(ramp,rampMat,0,.24,0,3,.3,3.4);r.rotation.x=-.15;for(let i=0;i<3;i++)box(ramp,gateMat,0,.44,i*.9-1,2.6,.065,.11);box(hazard,hazardMat,0,.05,0,3.5,.04,4.3);g.add(arch,ramp,hazard);scene.add(g);return{g,arch,ramp,hazard}});
 const finishGates=Array.from({length:2},()=>{let g=new Group(),bar=material('#1a3863'),lightBar=basic('#9cefff');for(let side of [-1,1])box(g,bar,side*7,2.45,0,.4,4.9,.4);box(g,bar,0,4.9,0,14.2,.75,.38);box(g,lightBar,0,4.57,0,14,.08,.4);for(let i=0;i<12;i++)for(let j=0;j<2;j++)box(g,(i+j)%2?black:white,-5.5+i,.04,-.7+j*.73,1,.035,.74);scene.add(g);return g});
 const effects=Array.from({length:24},()=>{let m=new Mesh(sphere,glowMat);scene.add(m);return m});
 const backgrounds={};for(let w of WORLDS){let im=art.worlds?.[w.id];if(im){let tx=new Texture(im);tx.colorSpace=SRGBColorSpace;tx.needsUpdate=true;backgrounds[w.id]=tx}}
 let sizeW=-1,sizeH=-1,worldId='';
 async function attachRigs(s){
  if(startedLoading)return;startedLoading=true;
  try{
   const manifest=await loadManifest(manifestURL);if(dead)return;
   // Selected player first, then available opponents. One renderer, sequential
   // loading, 10 MB declared file budget; unavailable characters keep their own art.
   let total=0;const ordered=[s.player.id,...cars.map(c=>c.id).filter(id=>id!==s.player.id)];
   for(const id of ordered){
    if(dead)return;const entry=modelEntry(manifest,id),car=cars.find(c=>c.id===id),selected=id===s.player.id;
    if(!entry||!car||total+entry.maxBytes>10_000_000){if(selected)onAvatarStatus('sprite',id);continue}
    try{const rig=await loadRig(entry,controller.signal);if(dead){rig.dispose();return}
     const holder=new Group();holder.position.set(0,.83+driverSeatLift(id),.12);holder.scale.setScalar(1.35*driverScale(id));holder.add(rig.root);car.g.add(holder);
     total+=entry.maxBytes;rigs.set(id,rig);if(car.driverSprite)car.driverSprite.visible=false;
     canvas.dataset.rigCount=String(rigs.size);if(selected)onAvatarStatus(entry.status,id,rig.stats);
    }catch(e){if(selected&&!dead)onAvatarStatus('fallback',id)}
   }
  }catch(e){if(!dead)onAvatarStatus('fallback',s.player.id)}
 }

 return {setCamera(mode){cameraMode=['chase','side','front'].includes(mode)?mode:'chase'},draw(s){
  attachRigs(s);
  world=s.world;const w=canvas.clientWidth||canvas.width,h=canvas.clientHeight||canvas.height;if(w!==sizeW||h!==sizeH){sizeW=w;sizeH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  if(world.id!==worldId){worldId=world.id;roadStart=NaN;scene.background=backgrounds[world.id]||new Color(world.sky);scene.fog=new Fog(world.horizon,105,238);const style=TRACK_STYLE[world.id];roadMat.color.set(style.road);grassMat.color.set(style.verge);sandMat.color.set(style.ground);shoulderMat.color.set(style.shoulder);curbWhite.color.set(style.line);curbRed.color.set(style.curb);stripeMat.color.set(style.line);gateMat.color.set(WORLD_RULES[world.id].gateColor);hazardMat.color.set(world.accent);decorations.forEach(({variants})=>Object.entries(variants).forEach(([id,g])=>{g.visible=id===world.id}))}
  const dark=s.lighting==='night',dusk=s.lighting==='sunset';
  ambient.intensity=dark?.30:dusk?1.0:1.65;ambient.color.set(dark?'#86aaff':dusk?'#ffe2be':'#e8f5ff');light.intensity=dark?.48:dusk?1.3:2.2;light.color.set(dark?'#9cbaff':dusk?'#ff9c66':'#ffe1bb');scene.backgroundIntensity=dark?.20:dusk?.62:1;
  if(!backgrounds[world.id])scene.background.set(dark?'#102442':dusk?'#c87a72':world.sky);scene.fog.color.set(dark?'#182d4b':dusk?'#a06d69':world.horizon);
  const player=s.player,head=lampState(s,player).headlights;headlight.intensity=head?185:0;headlight.position.set(-center(player.z)-player.lane,elevation(player.z)+.7,player.z+1.3);headlight.target.position.set(-center(player.z+17)-player.lane,elevation(player.z+17)+.02,player.z+17);
  skidMeshes.forEach((m,i)=>{const mark=s.skids?.[Math.floor(i/2)];m.visible=!!mark;if(mark){m.position.set(-center(mark.z)-mark.lane+(i%2?.84:-.84),elevation(mark.z)+.04,mark.z);m.rotation.z=mark.steer*.22}});
  activeChallenges=s.challenges;updateRoad(s.player.z);
  decorations.forEach(({group:g},i)=>{let z=roadStart+Math.floor(i/2)*18+6,sgn=i%2?-1:1;g.position.set(-center(z)-sgn*propDistance(s.challenges,z,sgn,12+(i%3)*3),elevation(z),z);g.scale.setScalar(.88+i%4*.15);g.rotation.y=i*.7});
  cars.forEach(c=>{let r=s.racers.find(x=>x.id===c.id),visible=r.z>s.player.z-27&&r.z<s.player.z+200&&(cameraMode!=='chase'||r.order===0||chaseVisibility(r.z-s.player.z)>.12);c.g.visible=c.shadow.visible=visible;if(!visible)return;c.g.position.set(-center(r.z)-r.lane,elevation(r.z)+Math.sin(Math.min(1,r.hop)*Math.PI)*1.3,r.z);c.g.rotation.y=-Math.atan((center(r.z+1)-center(r.z-1))/2)-r.steer*.18+(r.spin>0?Math.sin(s.time*10)*.45:0);c.g.rotation.z=r.order===0&&s.drifting?r.steer*.09:0;c.wheels.forEach((m,i)=>{m.rotation.x=r.z/.43;m.rotation.y=i%2===1?-r.steer*.28:0});const lamps=lampState(s,r);c.lamps.forEach(({side,rear,front})=>{rear.material.color.set(lamps.signal===side?'#ffd256':lamps.brake?'#ff3048':lamps.headlights?'#ff526b':'#9d3843');front.material.color.set(lamps.headlights?'#fff5c4':'#b5ad93')});rigs.get(c.id)?.update(raceMotion(s,r),s.time,r.steer);c.shadow.position.set(-center(r.z)-r.lane,elevation(r.z)+.04,r.z);c.shield.visible=r.shield>0||r.ghost>0;c.parcel.visible=s.mode==='hot'&&s.parcel===r.order;c.boosts.forEach(m=>{m.visible=r.boost>0;m.scale.z=.4+Math.sin(s.time*23)*.13})});
  const qs=s.pickups.filter(q=>!q.taken&&q.z>=s.player.z-15&&q.z<=s.player.z+205);items.forEach((m,i)=>{let q=qs[i];m.visible=!!q;if(!q)return;m.material=itemMats[q.type];m.geometry=q.type==='clubcoin'?clubCoinGeo:cube;m.position.set(-center(q.z)-q.lane,elevation(q.z)+(q.type==='pad'?.06:.85+Math.sin(q.z+s.time*4)*.14),q.z);m.rotation.y=s.time*1.2;m.scale.set(q.type==='pad'?2.1:1,q.type==='pad'?.1:1,1)});
  finishGates.forEach((g,i)=>{let z=world.length*(i+1);g.visible=(s.mode==='race'||i===0)&&z>s.player.z-20&&z<s.player.z+210;g.position.set(-center(z),elevation(z),z)});
  const cs=s.challenges.filter(q=>!q.resolved&&q.z>=s.player.z-15&&q.z<=s.player.z+205);challenges.forEach((g,i)=>{let q=cs[i];g.g.visible=!!q;if(!q)return;g.g.position.set(-center(q.z)-q.lane,elevation(q.z),q.z);g.arch.visible=q.kind==='gate'||q.kind==='sky';g.ramp.visible=q.kind==='ramp';g.hazard.visible=q.kind==='hazard'});
  effects.forEach((m,i)=>{const e=s.effects[Math.floor(i/3)];m.visible=!!e;if(!e)return;const r=s.racers.find(x=>x.id===e.racer),z=r?.z??e.z,t=(s.time-e.start)/(e.end-e.start),a=i*2.4+t;m.position.set(-center(z)-(r?.lane??e.lane)+Math.cos(a)*t*2,elevation(z)+.9+Math.sin(a)*t*2,z+Math.sin(a)*t*2);m.scale.setScalar(Math.max(.03,(1-t)*.10))});
  const p=s.player,yaw=Math.atan((center(p.z+12)-center(p.z-12))/24);if(cameraMode==='side'||cameraMode==='front'){const side=cameraMode==='side';camera.position.set(-center(p.z)-p.lane+(side?7:0),elevation(p.z)+3.1,p.z+(side?1:7));camera.lookAt(-center(p.z)-p.lane,elevation(p.z)+1.3,p.z)}else{camera.position.set(-center(p.z)-p.lane*.84+Math.sin(yaw)*12,elevation(p.z)+6.6,p.z-Math.cos(yaw)*12);camera.lookAt(-center(p.z)-p.lane*.84-Math.sin(yaw)*27-p.steer*1.2,elevation(p.z)+1.3,p.z+Math.cos(yaw)*27)}renderer.render(scene,camera);
 },dispose(){dead=true;controller.abort();for(const rig of rigs.values())rig.dispose();rigs.clear();const allG=new Set(),allM=new Set(),allT=new Set();scene.traverse(o=>{if(o.geometry)allG.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){allM.add(m);if(m.map)allT.add(m.map)}});Object.values(backgrounds).forEach(t=>allT.add(t));allG.forEach(g=>g.dispose());allM.forEach(m=>m.dispose());allT.forEach(t=>t.dispose());railPosts.dispose();railBeams.dispose();renderer.dispose()}};
}



