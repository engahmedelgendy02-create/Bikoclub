import {acting} from './biko-acting.mjs';
/* GPU-independent fixed-resolution CPU renderer for the original BIKO GLB geometry.
 * Uses 2D Canvas solely for upload/composition, not as a sprite animation. */
const resource=x=>new URL(x,import.meta.url);
const c=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=c(x);return x*x*(3-2*x)};
const I=[1,0,0,0,1,0,0,0,1], zero=[0,0,0], TAU=2*Math.PI;
export function decodeBikoCpuMesh(buffer,bones){
 const head=new DataView(buffer),n=head.getUint32(8,true),ni=head.getUint32(12,true);
 if(head.getUint32(0,true)!==0x50434b42||head.getUint32(4,true)!==1||n<3||n>65535||ni%3)throw Error('invalid BIKO CPU mesh');
 let o=16;const take=(T,l)=>{const a=new T(buffer,o,l);o+=a.byteLength;return a};
 const p=take(Int16Array,n*3),norm=take(Int8Array,n*3);o+=(o&1);
 const uv=take(Uint16Array,n*2),ids=take(Uint8Array,n*4),w=take(Uint8Array,n*4);
 const morphs=Array.from({length:4},()=>take(Int8Array,n*3));o+=(o&1);
 const tris=take(Uint16Array,ni);
 if(o!==buffer.byteLength)throw Error('unexpected BIKO CPU mesh size');
 const rig=bones.map(b=>({...b,origin:[0,0,0]}));
 for(let i=0;i<rig.length;i++){const b=rig[i],p=b.p<0?zero:rig[b.p].origin;b.origin=b.t.map((v,k)=>v+p[k]);}
 return {n,p,norm,uv,ids,w,morphs,tris,rig};
}
function euler(x=0,y=0,z=0){
 const a=Math.cos(x),b=Math.sin(x),d=Math.cos(y),e=Math.sin(y),g=Math.cos(z),h=Math.sin(z);
 return [d*g+e*b*h,-d*h+e*b*g,e*a,a*h,a*g,-b,-e*g+d*b*h,e*h+d*b*g,d*a];
}
function mul(a,b){
 const d=new Array(9);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)d[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];
 return d;
}
function point(r,p){return [r[0]*p[0]+r[1]*p[1]+r[2]*p[2],r[3]*p[0]+r[4]*p[1]+r[5]*p[2],r[6]*p[0]+r[7]*p[1]+r[8]*p[2]];}
export function bikoCpuPose(time,audio,gesture,reduced,levels={},visemes={}){
 const active=audio&&!audio.paused&&!audio.ended&&audio.currentTime>=0;
 const k=active?(audio.currentSrc||audio.src||'').split('/').pop()?.split('.')[0]:'';
 const seq=levels[k],s=active?audio.currentTime:0,v=s*40,d=Math.floor(v);
 const a=(parseInt(seq?.[d]||'0',16)||0)/15,b=(parseInt(seq?.[d+1]||'0',16)||0)/15;
 const amp=a+(b-a)*(v-d);
 let tag='N';for(const [t,shape] of visemes[k]||[]){if(t>s+.02)break;tag=shape;}
 const mouth=tag==='P'?0:tag==='C'?amp*.14:amp*(tag==='A'?1.03:.88);
 const range=reduced?.32:1,t=Number(time)||0,prog=active&&audio.duration>0?c(s/audio.duration):0;
 const say=active?Math.sin(prog*Math.PI)*range:0,phase=s*6.5;
 const roll=.018*Math.sin(t*1.22)*range,gaze=.075*Math.sin(t*.65)*range;
 const bodyOffset=[.045*Math.sin(phase)*say,-.025*Math.abs(Math.sin(phase))*say,0];
 const rotations={
   Body:[-.022*Math.sin(t*1.72)*range,0,roll+.047*Math.sin(phase)*say],
   Head:[-.037*Math.sin(phase)*say+.029*Math.sin(t*1.45)*range,gaze+.075*Math.sin(phase*.56)*say,.028*Math.sin(t*1.4)*range],
   Wing_L:[-.04,.12*say,-.35+(.37+.14*Math.sin(phase))*say],
   Wing_R:[-.04,-.12*say,.35-(.22-.11*Math.sin(phase))*say],
   WingTip_L:[0,0,.16*Math.sin(phase-.38)*say],WingTip_R:[0,0,-.12*Math.sin(phase-.38)*say],
   Cape:[.042*Math.sin(t*2.0)*range,0,-roll*.8],CapeTip:[.035*Math.sin(t*2.1)*range,0,0]
 };
 const g=gesture?.name,secs=gesture?.elapsed??10,weight=smooth(secs/.32)*smooth((2.8-secs)/.55)*range;
 if(g==='walk'&&!reduced){
  const duration=gesture?.duration??.9,w=smooth(secs/.14)*smooth((duration+.10-secs)/.18),stride=Math.sin(secs*TAU*2.5),land=Math.abs(stride);
  rotations.Thigh_L=[.52*stride*w,0,0];rotations.Thigh_R=[-.52*stride*w,0,0];
  rotations.Foot_L=[.33*Math.max(0,-stride)*w,0,0];rotations.Foot_R=[.33*Math.max(0,stride)*w,0,0];
  rotations.Body=[.11*w,0,.07*stride*w];rotations.Head=[-.11*w,0,-.055*stride*w];
  rotations.Wing_L=[-.11*stride*w,0,-.34];rotations.Wing_R=[.11*stride*w,0,.34];
  rotations.Cape=[-.22*w,0,-.075*stride*w];rotations.CapeTip=[(.09+.13*land)*w,0,.08*stride*w];
  bodyOffset[1]=.041*land*w;
 }else if(weight>.001){
  const tip=Math.sin(secs*13.5),persist=Math.sin(secs*7)*weight;
  if(g==='wave'||g==='guide'){
   rotations.Head=[-.06*weight,.09*weight,-.13*weight];
   rotations.Wing_L=[-.10*weight,.20*weight,-.35+(.84+.16*tip)*weight];
   rotations.WingTip_L=[0,0,(.12+.21*Math.sin(secs*13.5-.45))*weight];
   bodyOffset[0]=-.078*weight; rotations.Body[2]=.075*weight;
  }else if(g==='bow'){
   const dip=smooth((secs-.2)/.60)*smooth((2.64-secs)/.55)*weight;
   rotations.Head=[.31*dip,-.025*dip,.035*dip];rotations.Body=[.18*dip,0,0];bodyOffset[1]=-.075*dip;
  }else if(g==='look'){
   rotations.Head=[-.065*weight,.34*Math.sin(secs*3.1)*weight,-.055*Math.cos(secs*3.1)*weight];
   rotations.Body[1]=.055*Math.sin(secs*3.2)*weight;
  }else if(g==='cheer'){
   rotations.Head=[-.14*weight,0,.11*persist];
   rotations.Wing_L=[-.14*weight,.09*weight,-.35+.76*weight+.095*persist];
   rotations.Wing_R=[-.14*weight,-.09*weight,.35-.76*weight-.095*persist];
   rotations.WingTip_L=[0,0,.22*persist];rotations.WingTip_R=[0,0,-.22*persist];bodyOffset[1]=-.045*(.6+.4*persist)*weight;
  }else if(g==='ready'){
   rotations.Head=[-.13*weight,-.19*weight,-.085*weight];rotations.Wing_L=[-.045*weight,.18*weight,-.35+.80*weight];
   rotations.Cape=[.055*weight,.13*weight,.075*weight];bodyOffset[0]=-.06*weight;
  }
 }
 const special=acting(gesture,reduced);
 if(special){const {offset,...joints}=special;Object.assign(rotations,joints);if(offset)bodyOffset.splice(0,3,...offset);}
 return {rotations,bodyOffset,morph:[c(.91-mouth*1.84),c((mouth-.055)*1.28),c(mouth*(tag==='R'?.69:.20)),c(mouth*(tag==='W'?.54:.27))]};
}
export function createBikoCpuCore(model,texture){
 const {n,p,norm,uv,ids,w,tris,rig,morphs}=model, {data:tex,width:tw,height:th}=texture;
 const X=new Float32Array(n),Y=new Float32Array(n),Z=new Float32Array(n),NX=new Float32Array(n),NY=new Float32Array(n),NZ=new Float32Array(n);
 const px=new Float32Array(n),py=new Float32Array(n),zi=new Float32Array(n),uiz=new Float32Array(n),viz=new Float32Array(n),lit=new Float32Array(n);
 let verts=0;
 function skin(pose){
  const matrices=rig.map(()=>new Float32Array(12)),origin=rig.map(()=>zero);
  for(let i=0;i<rig.length;i++){
   const b=rig[i],angle=pose.rotations[b.name],parent=b.p>=0?matrices[b.p]:I;
   const r=angle?mul(parent,euler(...angle)):Array.from(parent).slice(0,9),v=point(parent,b.t);
   const prev=b.p>=0?origin[b.p]:zero, shift=b.name==='Body'?pose.bodyOffset:zero;
   const org=[prev[0]+v[0]+shift[0],prev[1]+v[1]+shift[1],prev[2]+v[2]+shift[2]];origin[i]=org;
   const ox=point(r,b.origin),m=matrices[i];
   m.set(r);m[9]=org[0]-ox[0];m[10]=org[1]-ox[1];m[11]=org[2]-ox[2];
  }
  for(let i=0;i<n;i++){
   const t=i*3,j=i*4;let x=p[t]*.0001,y=p[t+1]*.0001,z=p[t+2]*.0001;
   for(let k=0;k<4;k++)if(pose.morph[k]>.003){const m=pose.morph[k]/1270,d=morphs[k];x+=m*d[t];y+=m*d[t+1];z+=m*d[t+2];}
   const nx=norm[t]/127,ny=norm[t+1]/127,nz=norm[t+2]/127;
   let xx=0,yy=0,zz=0,nnx=0,nny=0,nnz=0,sum=0;
   for(let k=j;k<j+4;k++){
    const a=w[k];if(!a)continue;const d=matrices[ids[k]];sum+=a;
    xx+=(d[0]*x+d[1]*y+d[2]*z+d[9])*a;yy+=(d[3]*x+d[4]*y+d[5]*z+d[10])*a;zz+=(d[6]*x+d[7]*y+d[8]*z+d[11])*a;
    nnx+=(d[0]*nx+d[1]*ny+d[2]*nz)*a;nny+=(d[3]*nx+d[4]*ny+d[5]*nz)*a;nnz+=(d[6]*nx+d[7]*ny+d[8]*nz)*a;
   }
   const f=1/(sum||1);
   if(sum){X[i]=xx*f;Y[i]=yy*f;Z[i]=zz*f;NX[i]=nnx*f;NY[i]=nny*f;NZ[i]=nnz*f;}
   else {X[i]=x;Y[i]=y;Z[i]=z;NX[i]=nx;NY[i]=ny;NZ[i]=nz;}
  }
  verts=n;
 }
 function raster({width,height,rgba,depth,theta=0,pitch=0,spin=0,dist=4.55,center=.99,x0=0,y0=0,tileW=width,tileH=height}){
  const co=Math.cos(theta),si=Math.sin(theta),vcos=Math.cos(spin),vsin=Math.sin(spin),pc=Math.cos(pitch),ps=Math.sin(pitch);
  const f=Math.min(tileW,tileH)*1.76,cx=x0+tileW*.5,cy=y0+tileH*.5;
  const minX=Math.max(0,x0),maxX=Math.min(width-1,x0+tileW-1),minY=Math.max(0,y0),maxY=Math.min(height-1,y0+tileH-1);
  for(let i=0;i<verts;i++){
   const x=X[i]*co-Z[i]*si,dy=Y[i]-center,dz=Z[i]*co+X[i]*si,y=dy*pc-dz*ps,z=dz*pc+dy*ps,inv=1/(dist-z);
   px[i]=cx+(x*vcos-y*vsin)*f*inv;py[i]=cy-(y*vcos+x*vsin)*f*inv;zi[i]=inv;
   uiz[i]=uv[i*2]*(tw-1)/65535*inv;viz[i]=uv[i*2+1]*(th-1)/65535*inv;
   const nx=NX[i]*co-NZ[i]*si,nnz=NZ[i]*co+NX[i]*si,ny=NY[i]*pc-nnz*ps,nz=nnz*pc+NY[i]*ps;
   lit[i]=.70+.44*Math.max(0,-.35*nx+.63*ny+.69*nz)+.09*Math.max(0,.75*nx+.45*ny-.47*nz);
  }
  for(let j=0;j<tris.length;j+=3){
   const a=tris[j],b=tris[j+1],d=tris[j+2],ax=px[a],ay=py[a],bx=px[b],by=py[b],dx=px[d],dy=py[d];
   const area=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax);
   if(Math.abs(area)<.08)continue;
   const x1=Math.max(minX,Math.ceil(Math.min(ax,bx,dx)-.5)),x2=Math.min(maxX,Math.floor(Math.max(ax,bx,dx)-.5));
   const y1=Math.max(minY,Math.ceil(Math.min(ay,by,dy)-.5)),y2=Math.min(maxY,Math.floor(Math.max(ay,by,dy)-.5));
   if(x2<x1||y2<y1)continue;
   const ib=1/area,ex0=(by-dy)*ib,ey0=(dx-bx)*ib,ex1=(dy-ay)*ib,ey1=(ax-dx)*ib;
   const az=zi[a],bz=zi[b],dz=zi[d],au=uiz[a],bu=uiz[b],du=uiz[d],av=viz[a],bv=viz[b],dv=viz[d],al=lit[a],bl=lit[b],dl=lit[d];
   let sa=((x1+.5-dx)*(by-dy)+(y1+.5-dy)*(dx-bx))*ib;
   let sb=((x1+.5-ax)*(dy-ay)+(y1+.5-ay)*(ax-dx))*ib;
   for(let y=y1;y<=y2;y++,sa+=ey0,sb+=ey1){
    let wa=sa,wb=sb,j=y*width+x1;
    for(let x=x1;x<=x2;x++,j++,wa+=ex0,wb+=ex1){
     const wd=1-wa-wb;if(wa<-.00001||wb<-.00001||wd<-.00001)continue;
     const z=az*wa+bz*wb+dz*wd;if(z<=depth[j])continue;depth[j]=z;
     const uf=c((au*wa+bu*wb+du*wd)/z,0,tw-1),vf=c((av*wa+bv*wb+dv*wd)/z,0,th-1);
     const u=uf|0,v=vf|0,fx=uf-u,fy=vf-v;
     const ti=4*(v*tw+u),rx=u<tw-1?4:0,ry=v<th-1?tw*4:0,ri=j*4,l=al*wa+bl*wb+dl*wd;
     const w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy;
     for(let ch=0;ch<3;ch++)rgba[ri+ch]=l*(tex[ti+ch]*w00+tex[ti+rx+ch]*w10+tex[ti+ry+ch]*w01+tex[ti+rx+ry+ch]*w11);
     rgba[ri+3]=255;
    }
   }
  }
 }
 return {skin,raster};
}
let dataPromise;
async function bitmap(blob){
 if(typeof createImageBitmap==='function')return createImageBitmap(blob);
 const url=URL.createObjectURL(blob);
 try{
  const im=new Image();
  await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=reject;im.src=url;});
  return im;
 }finally{URL.revokeObjectURL(url);}
}
async function load(){
 return dataPromise??=Promise.all([
  fetch(resource('biko-cpu-mesh.bin')).then(r=>{if(!r.ok)throw Error('CPU mesh missing');return r.arrayBuffer()}),
  fetch(resource('biko-cpu-rig.json')).then(r=>{if(!r.ok)throw Error('CPU rig missing');return r.json()}),
  fetch(resource('biko-cpu-texture.webp')).then(r=>{if(!r.ok)throw Error('CPU texture missing');return r.blob()}).then(bitmap),
  fetch(resource('club-levels.json')).then(r=>r.ok?r.json():{}).catch(()=>({})),
  fetch(resource('club-visemes.json')).then(r=>r.ok?r.json():{}).catch(()=>({})),
 ]).then(([buffer,bones,bmp,levels,visemes])=>{
  const cv=document.createElement('canvas');cv.width=bmp.width;cv.height=bmp.height;
  const ctx=cv.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas2D unavailable');
  ctx.drawImage(bmp,0,0);bmp.close?.();return {model:decodeBikoCpuMesh(buffer,bones),texture:ctx.getImageData(0,0,cv.width,cv.height),levels,visemes};
 }).catch(err=>{dataPromise=null;throw err});
}
// Room only. A faster phone may earn one sharpness upgrade; a slow device
// returns to the old cap (or below), with no repeated retry this session.
export function roomQuality(state,ms,dpr){
 const {cap,raised,fast,slow}=state;
 let nextCap=cap, nextRaised=raised, nextFast=ms<=12?fast+1:Math.max(0,fast-2);
 let nextSlow=ms>23?slow+1:Math.max(0,slow-1);
 if(cap===560&&!raised&&dpr>=2&&nextFast>=22){nextCap=700;nextRaised=true;nextFast=nextSlow=0;}
 else if(nextSlow>=(cap>560?3:6)&&cap>400){
  nextCap=cap>560?560:cap===560?480:400;
  nextRaised=true;nextFast=nextSlow=0;
 }
 return {cap:nextCap,raised:nextRaised,fast:nextFast,slow:nextSlow};
}
// Mesh-split pinholes may span two pixels. Fill a one/two pixel gap only
// when it's bracketed on both axes and the opposing depths agree. Queue
// writes so a synthetic pixel cannot grow the repair in the same frame.
export function repairRoomGaps(p,w,h,depth,changes,twoPixels=false){
 let n=0;const step=w*4;
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const j=y*w+x,o=j*4;
  if(p[o+3])continue;
  let a=-1,b=1,up=-w,down=w;
  if(twoPixels){
   if(!p[o-4+3])a=-2;if(!p[o+4+3])b=2;
   if(!p[o-step+3])up=-2*w;if(!p[o+step+3])down=2*w;
   if(b-a>3||down-up>3*w)continue;
  }
  if(!p[o+a*4+3]||!p[o+b*4+3]||!p[o+up*4+3]||!p[o+down*4+3])continue;
  const da=depth[j+a],db=depth[j+b],dc=depth[j+up],dd=depth[j+down];
  if(Math.max(da,db,dc,dd)-Math.min(da,db,dc,dd)>.006||n+3>changes.length)continue;
  changes[n++]=j;changes[n++]=(b-a<=(down-up)/w)?a:up;changes[n++]=(b-a<=(down-up)/w)?b:down;
 }
 for(let k=0;k<n;k+=3){
  const o=changes[k]*4,a=o+changes[k+1]*4,b=o+changes[k+2]*4;
  for(let ch=0;ch<3;ch++)p[o+ch]=(p[a+ch]+p[b+ch])>>1;
  p[o+3]=255;
 }
 return n/3;
}
export async function createBikoCpuRenderer({onLost}={}){
 const {model,texture,levels,visemes}=await load(), core=createBikoCpuCore(model,texture);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)throw Error('Canvas2D unavailable');
 const contextLost=()=>onLost?.();canvas.addEventListener('contextlost',contextLost);
 canvas.className='stage-gl stage-cpu';canvas.dataset.bikoRenderer='cpu';canvas.style.cssText='height:100%;width:100%;display:block;object-fit:contain;';
 let image,depth,changes,disposed=false,last=-Infinity,yaw=0,elevation=0,lastMode;
 let quality={cap:560,raised:false,fast:0,slow:0};
 function render({mode,host,time=0,audio,orbit=0,pitch=0,gesture,reduced=false,size=.91,compact=false,zoom=1}){
  if(disposed||!host||mode==='off'||document.hidden)return;
  const newHost=canvas.parentElement!==host;
  if(newHost)host.replaceChildren(canvas);
  const highRoom=mode==='room'&&!compact, dpr=globalThis.devicePixelRatio||1;
  const box=host.getBoundingClientRect(),limit=compact?280:mode==='portal'?340:quality.cap;
  const fit=Math.min(compact?1.4:highRoom&&quality.cap>560?Math.min(2.5,Math.max(dpr,2.1)):2.1,limit/Math.max(1,box.width,box.height));
  const w=Math.max(2,Math.round(box.width*fit)),h=Math.max(2,Math.round(box.height*fit));
  if(w<4||h<4)return;
  let changed=newHost||mode!==lastMode||w!==canvas.width||h!==canvas.height||!image;
  if(!changed&&time>=last&&time-last<(mode==='portal'?.09:compact?.065:.048))return;
  const began=performance.now();
  if(changed||!image){canvas.width=w;canvas.height=h;image=ctx.createImageData(w,h);depth=new Float32Array(w*h);changes=new Int32Array(12288);}
  last=time;lastMode=mode;
  // Always react to keyboard/pointer orbit before painting; eased yaw persists across requests.
  const aim=mode==='room'&&Number.isFinite(orbit)?orbit:0;
  const tilt=mode==='room'&&Number.isFinite(pitch)?Math.max(-.55,Math.min(.55,pitch)):0;
  elevation=changed||reduced?tilt:elevation+(tilt-elevation)*.57;
  yaw=changed||reduced?aim:yaw+Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw))*.57;
  image.data.fill(0);depth.fill(0);
  core.skin(bikoCpuPose(time,audio,gesture,reduced,levels,visemes));
  const base={width:w,height:h,rgba:image.data,depth};
  if(mode==='portal'){
   const edge=Math.min(w,h),tile=Math.max(6,Math.round(edge*.274*size)),rad=edge*.265,mx=w/2,my=h/2;
   for(const [x,y,theta,spin] of [[mx,my-rad,0,0],[mx+rad,my,TAU/4,-TAU/4],[mx,my+rad,TAU/2,TAU/2],[mx-rad,my,-TAU/4,TAU/4]]){
    core.raster({...base,x0:Math.round(x-tile/2),y0:Math.round(y-tile/2),tileW:tile,tileH:tile,theta,spin,dist:3.85,center:.94});
   }
  }else {
   const z=c(zoom,.55,1.05);
   // Keep feet above the room controls, even when the buttons wrap.
   // The projection already leaves a small floor margin. Use 4% of it
   // for overlap and resize the projection only, never the pixel buffer.
   const bar=mode==='room'&&!compact&&host.parentElement?.querySelector('.stage-controls');
   const rect=bar&&bar.getBoundingClientRect();
   const overlap=rect?.height?c((box.bottom-rect.top)/box.height-.04,0,.45):0;
   const tileH=Math.round(h*(1-overlap));
   core.raster({...base,tileH,theta:yaw,pitch:elevation,dist:(compact?4.95:4.38)/z,center:.99/z});
  }
  // Patch isolated one-pixel pinholes between nearby rig-split triangles, not the silhouette.
 const p=image.data;
 if(highRoom)repairRoomGaps(p,w,h,depth,changes,quality.cap>560);
 else for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const o=(y*w+x)*4;if(p[o+3])continue;
  const a=o-4,b=o+4,c=o-4*w,d=o+4*w;
  if(p[a+3]&&p[b+3]&&p[c+3]&&p[d+3]){
   for(let k=0;k<3;k++)p[o+k]=(p[a+k]+p[b+k]+p[c+k]+p[d+k])>>2;p[o+3]=255;
  }
 }
 ctx.putImageData(image,0,0);
 if(highRoom)quality=roomQuality(quality,performance.now()-began,dpr);
 }
 return {kind:'cpu',render,dispose(){disposed=true;canvas.removeEventListener('contextlost',contextLost);canvas.remove();image=null;depth=null;changes=null;}};
}
