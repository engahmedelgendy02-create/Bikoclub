import * as T from "three";
export function makeModel(){
 const model=new T.Group();
 const mat=(color:number,roughness=.62,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const yellow=mat(0xffc82c,.53),gold=mat(0xffb132,.57),orange=mat(0xf9a139,.53),blue=mat(0x1746bd,.33),deepBlue=mat(0x1c3b93,.42),red=mat(0xe92536,.66),redDark=mat(0xbb1026,.73),white=mat(0xfffaf0,.29),brown=mat(0x98501d,.31),amber=mat(0xebaa3e,.27),black=mat(0x211305,.17),mouthMat=mat(0x7c1f12,.65),tongue=mat(0xfb795b,.59),shine=new T.MeshBasicMaterial({color:0xffffff});
 const sphereGeo=new T.SphereGeometry(1,40,28);
 function orb(parent:T.Object3D,material:T.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,rz=0){const mesh=new T.Mesh(sphereGeo,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.z=rz;parent.add(mesh);return mesh}
 const torso=new T.Group();torso.position.y=1.035;model.add(torso);orb(torso,yellow,0,0,0,.81,.74,.67);
 // Cape is a curved, folded textile surface attached at the shoulders.
 const capePivot=new T.Group();capePivot.position.set(0,1.54,-.30);model.add(capePivot);
 const cv:number[]=[],ci:number[]=[];const nx=24,ny=18;
 for(let j=0;j<=ny;j++){const v=j/ny;const w=.58+.47*v;for(let i=0;i<=nx;i++){const u=i/nx*2-1;cv.push(u*w,-v*1.16+.09*Math.pow(Math.abs(u),5)*v,-.29-.31*v+.085*Math.cos(u*Math.PI*3)*v-.10*(1-u*u));}}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ci.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
 const cg=new T.BufferGeometry();cg.setAttribute("position",new T.Float32BufferAttribute(cv,3));cg.setIndex(ci);cg.computeVertexNormals();const capeMaterial=red.clone();capeMaterial.side=T.DoubleSide;const cape=new T.Mesh(cg,capeMaterial);capePivot.add(cape);
 // Cloth scarf and knot.
 const scarf=new T.Mesh(new T.TorusGeometry(.59,.105,16,54),red);scarf.rotation.x=Math.PI/2;scarf.position.set(0,1.47,.015);scarf.scale.y=.88;model.add(scarf);
 orb(model,red,0,1.43,.595,.18,.125,.13);
 orb(model,red,-.16,1.315,.592,.19,.082,.095,.67);
 orb(model,red,.16,1.315,.592,.19,.082,.095,-.67);
 // Each articulated wing is a shoulder joint and individually sculpted feathers.
 function wing(side:number){const g=new T.Group();g.position.set(side*.68,1.43,.08);model.add(g);
 orb(g,yellow,side*.29,0,0,.47,.25,.18,side*.12);
 orb(g,yellow,side*.49,.095,.01,.35,.13,.12,side*.25);
 orb(g,yellow,side*.46,-.028,.015,.34,.14,.127,side*.03);
 orb(g,yellow,side*.36,-.135,.024,.28,.13,.13,-side*.25);return g;
 }
 const lWing=wing(-1),rWing=wing(1);
 function leg(side:number){const g=new T.Group();g.position.set(side*.31,.43,.04);model.add(g);orb(g,orange,0,-.165,.01,.12,.24,.105);const foot=new T.Group();foot.position.set(0,-.318,.10);g.add(foot);orb(foot,gold,0,0,0,.22,.12,.19);for(let i=-1;i<=1;i++)orb(foot,orange,i*.115,-.015,.135,.073,.09,.19);return g;}
 const lLeg=leg(-1),rLeg=leg(1);
 const head=new T.Group();head.position.set(0,1.92,.065);model.add(head);orb(head,yellow,0,.30,0,1.00,.95,.835);orb(head,gold,0,1.245,-.02,.155,.095,.145,.10);
 // Wrapping blue superhero mask follows spherical head curvature rather than a flat sticker.
 const mv:number[]=[],mi:number[]=[]; const mx=60,my=10;const surf=(x:number,y:number)=>.835*Math.sqrt(Math.max(.015,1-(x/1.00)**2-((y-.30)/.95)**2));
 for(let i=0;i<=mx;i++){const x=(i/mx*2-1)*.978;const a=Math.abs(x);const lobe=Math.exp(-(((a-.48)/.29)**2));const taper=Math.max(.12,1-Math.pow(a/.99,10));const center=.275;const upper=center+(.18+.12*lobe)*taper;const lower=center-(.065+.22*lobe)*taper;for(let j=0;j<=my;j++){const y=lower+(upper-lower)*j/my;mv.push(x,y,surf(x,y)+.032);}}
 for(let i=0;i<mx;i++)for(let j=0;j<my;j++){const a=i*(my+1)+j;mi.push(a,a+1,a+my+1,a+1,a+my+2,a+my+1)}
 const mg=new T.BufferGeometry();mg.setAttribute("position",new T.Float32BufferAttribute(mv,3));mg.setIndex(mi);mg.computeVertexNormals();const bm=blue.clone();bm.side=T.DoubleSide;head.add(new T.Mesh(mg,bm));
 // Strap band wraps around the back of the head.
 const strap=new T.Mesh(new T.TorusGeometry(1.000,.070,16,48,Math.PI),blue);strap.rotation.set(Math.PI/2,0,Math.PI);strap.scale.set(1,.835,.93);strap.position.y=.273;head.add(strap);
 orb(head,deepBlue,0,.26,-.835,.135,.13,.115);orb(head,blue,-.15,.16,-.835,.19,.09,.085,.70);orb(head,blue,.15,.16,-.835,.19,.09,.085,-.70);
 const eyeGroups:T.Group[]=[];const eyeIris:T.Group[]=[];
 for(const side of [-1,1]){const e=new T.Group();e.position.set(side*.46,.275,.719);e.rotation.y=side*.15;head.add(e);eyeGroups.push(e);
   orb(e,deepBlue,0,0,-.02,.291,.280,.129);orb(e,white,0,0,.037,.241,.248,.129);
   const iris=new T.Group();iris.position.z=.145;e.add(iris);eyeIris.push(iris);
   orb(iris,brown,0,0,0,.197,.210,.067);orb(iris,amber,0,0,.033,.169,.185,.05);orb(iris,black,0,0,.062,.139,.159,.035);
   orb(iris,shine,-.050,.077,.092,.042,.053,.013);orb(iris,shine,.048,-.058,.094,.022,.026,.012);
 }
 const beak=new T.Group();beak.position.set(0,-.105,.805);head.add(beak);
 const mouth=orb(beak,mouthMat,0,-.03,.083,.213,.100,.096);orb(beak,tongue,0,-.079,.151,.132,.034,.036);
 const bill=new T.Shape();bill.moveTo(-.235,-.013);bill.bezierCurveTo(-.155,.035,-.09,.13,0,.14);bill.bezierCurveTo(.09,.13,.155,.035,.235,-.013);bill.bezierCurveTo(.10,-.05,-.10,-.05,-.235,-.013);const upper=new T.Mesh(new T.ExtrudeGeometry(bill,{depth:.13,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:4,steps:1,curveSegments:16}),orange);upper.position.set(0,.022,.035);beak.add(upper);
 const jaw=new T.Group();jaw.position.set(0,-.045,0);beak.add(jaw);orb(jaw,gold,0,-.055,.09,.183,.064,.124);
 return {model,torso,capePivot,head,lWing,rWing,lLeg,rLeg,eyeGroups,eyeIris,mouth,jaw,upper};
}
