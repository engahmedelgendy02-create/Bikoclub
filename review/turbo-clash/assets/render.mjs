import {RACERS,WORLDS,center as worldCenter,elevation as worldElevation,clamp,ITEMS,kartColor,turboLane,lampState} from './engine.mjs';
import {WORLD_RULES,garagePaint} from './tuning.mjs';
const TAU=Math.PI*2;
const fract=n=>n-Math.floor(n),rnd=n=>fract(Math.sin(n*18.9898+7.233)*43758.5453);
const rgba=(hex,a)=>{const v=parseInt(hex.slice(1),16);return 'rgba('+[v>>16,(v>>8)&255,v&255,a].join(',')+')'};
const shade=(hex,k)=>{let n=parseInt(hex.slice(1),16);return 'rgb('+[n>>16,(n>>8)&255,n&255].map(v=>Math.round(clamp(v*k,0,255))).join(',')+')'};
export async function createArt(load){
 const optional=async n=>{try{return await load(n)}catch{return null}};
 const arr=await Promise.all(RACERS.map(async r=>[r.id,await load(r.rear),await load(r.portrait),await optional('kart-'+r.id+'.webp')]));
 const roster=Object.fromEntries(arr.map(([id,rear,front,kart])=>[id,{rear,front,kart}]));
 roster.worlds=Object.fromEntries(await Promise.all(WORLDS.map(async w=>[w.id,await optional('world-'+w.id+'.webp')])));roster.props=Object.fromEntries(await Promise.all(WORLDS.map(async w=>[w.id,await optional('prop-'+w.id+'.webp')])));
 return roster;
}
export function makeRenderer(c,art){
 const g=c.getContext('2d',{alpha:false});let w=0,h=0,cx=0,cy=0,cz=0,f=0,horizon=0,yaw=0,world=WORLDS[0],labels=[],speaker=null;const center=z=>worldCenter(z,world),elevation=z=>worldElevation(z,world);
 function proj(x,y,z){let dx=x-cx,dz=z-cz,c=Math.cos(yaw),si=Math.sin(yaw),d=dx*si+dz*c;if(d<.6)return null;return{x:w/2+(dx*c-dz*si)*f/d,y:horizon-(y-cy)*f/d,k:f/d,d}}
 function path(points,color,stroke,width=1){if(points.some(p=>!p))return;g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
 const oval=(x,y,rx,ry,color)=>{if(rx<=0||ry<=0)return;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=color;g.fill()};
 function gradient(y0,y1,a,b){let gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,a);gr.addColorStop(1,b);return gr}
 function strip(z0,z1,a,b,color){let vs=[[center(z0)+a,elevation(z0),z0],[center(z0)+b,elevation(z0),z0],[center(z1)+b,elevation(z1),z1],[center(z1)+a,elevation(z1),z1]],depth=v=>(v[0]-cx)*Math.sin(yaw)+(v[2]-cz)*Math.cos(yaw),clipped=[];
 for(let i=0;i<vs.length;i++){let p=vs[i],q=vs[(i+1)%vs.length],d=depth(p),e=depth(q),inside=d>=.65,next=e>=.65;if(inside)clipped.push(p);if(inside!==next){let t=(.65-d)/(e-d);clipped.push(p.map((v,j)=>v+(q[j]-v)*t))}}
 if(clipped.length>=3)path(clipped.map(v=>proj(...v)),color)
}
 function text(t,x,y,size,color='#fff'){g.font='900 '+size+'px system-ui,sans-serif';g.textAlign='center';g.fillStyle=color;g.fillText(t,x,y)}
 function pillar(x,z,hi,base,top){let a=proj(x,elevation(z),z),b=proj(x,elevation(z)+hi,z);if(!a||!b)return;g.strokeStyle=base;g.lineWidth=Math.max(1,a.k*.25);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();if(top)oval(b.x,b.y,a.k*.4,a.k*.4,top)}
 function scenery(s,z,side,idx){
 const x=center(z)+side*(10.7+rnd(idx*7+side)*5.0),b=proj(x,elevation(z),z);if(!b||b.x<-w*.6||b.x>w*1.6)return;
 const k=b.k,theme=s.world.id,prop=art.props?.[theme];
 if(prop){let height=k*(4.7+rnd(idx*3)*1.6)*(theme==='valley'?.87:1),width=height*prop.width/prop.height;oval(b.x,b.y,k*1.5,k*.3,'#1a23384c');g.save();g.translate(b.x,b.y);if((idx+side)%2)g.scale(-1,1);g.drawImage(prop,-width*.5,-height,width,height);g.restore();return}
 
 if(theme==='valley'){let hue=idx%2?'#80e8fa':'#d4a0ff',hi=2.0+rnd(idx)*1.6,top=proj(x,elevation(z)+hi,z);if(top){line(b,top,'#6c80bc',Math.max(1,k*.32));g.save();g.shadowColor=hue;g.shadowBlur=Math.min(18,k*.3);oval(top.x,top.y,k*1.5,k*.54,hue);g.restore();oval(top.x,top.y-k*.12,k*.93,k*.30,'#e9dcff9c');for(let i=0;i<5;i++)oval(b.x+(rnd(i+idx)-.5)*k*2,b.y-rnd(i)*k*.6,k*.07,k*.06,'#79f8e0')} }
 else if(theme==='coast'){
  let hi=3.5+rnd(idx*3)*2.6,top=proj(x+side*.7,elevation(z)+hi,z);if(!top)return;oval(b.x,b.y,k*1.2,k*.3,'#27463e33');
  g.lineCap='round';g.strokeStyle=theme==='coast'?'#89674b':'#6c5263';g.lineWidth=Math.max(1,k*.25);g.beginPath();g.moveTo(b.x,b.y);g.quadraticCurveTo(b.x+side*k*.8,b.y-hi*k*.55,top.x,top.y);g.stroke();
  for(let j=0;j<6;j++){let a=j*TAU/6+idx*.2,len=k*(1.45+rnd(idx+j)*.65),ex=top.x+Math.cos(a)*len,ey=top.y+Math.sin(a)*len*.37;g.beginPath();g.moveTo(top.x,top.y);g.quadraticCurveTo(ex,top.y-k*.75,ex,ey+k*.5);g.quadraticCurveTo(ex-k*.25,ey-k*.05,top.x,top.y);g.fillStyle=theme==='coast'?(j%2?'#198768':'#43bb73'):(j%2?'#305d57':'#78b49d');g.fill()}
  oval(top.x,top.y,k*.3,k*.29,'#c8a352');
 } else if(theme==='snow'){for(let j=0;j<3;j++){let y=b.y-k*(j+1)*1.18,wide=k*(1.6-j*.36);path([{x:b.x-wide,y:y+k},{x:b.x+wide,y:y+k},{x:b.x,y:y-k*1.4}],j%2?'#458c95':'#387079');path([{x:b.x-wide*.64,y:y+k*.1},{x:b.x+wide*.64,y:y+k*.1},{x:b.x,y:y-k*1.4}],'#f1fbff')}}
 else {let hi=k*(2+rnd(idx)*2);path([{x:b.x-k*1.65,y:b.y},{x:b.x+k*1.6,y:b.y},{x:b.x+k*.85,y:b.y-hi*.65},{x:b.x-k*.4,y:b.y-hi}], '#bd805a');path([{x:b.x-k*.4,y:b.y-hi},{x:b.x+k*.85,y:b.y-hi*.65},{x:b.x+k*.3,y:b.y-hi*.3},{x:b.x-k*.8,y:b.y-hi*.5}],'#edb47b')}
 }
 function sky(s){
 g.fillStyle=gradient(0,horizon,s.world.sky,s.world.horizon);g.fillRect(0,0,w,h);
 const bg=art.worlds?.[s.world.id];
 if(bg){let shift=Math.sin(s.player.z*.004)*.035,sw=bg.width*.90,sx=bg.width*(.05+shift),sh=bg.height*.84;g.drawImage(bg,sx,0,sw,sh,0,0,w,horizon+24);g.fillStyle=s.world.land;g.fillRect(0,horizon+22,w,h);return}
 const night=s.world.id==='valley';let sunx=w*.72,suny=horizon*.36;let glow=g.createRadialGradient(sunx,suny,4,sunx,suny,w*.26);glow.addColorStop(0,night?'#fff4b1aa':'#fff5b4cc');glow.addColorStop(1,'#ffffff00');g.fillStyle=glow;g.fillRect(0,0,w,horizon);oval(sunx,suny,w*.065,w*.065,night?'#f5e6b6':'#fff5c6');
 for(let l=0;l<3;l++){g.beginPath();g.moveTo(0,horizon+34);for(let i=0;i<=20;i++){let x=i*w/20,height=(.25+.42*rnd(i+15*l))*horizon*(.32+l*.16);g.lineTo(x,horizon-height+Math.sin(i*.67+s.player.z*.003)*horizon*.08+l*10)}g.lineTo(w,horizon+38);g.closePath();g.fillStyle=night?['#978ec1','#69689a','#494d78'][l]:s.world.id==='desert'?['#e4b58e','#d79c78','#b78064'][l]:['#b5e0e5','#80b8be','#66a4b0'][l];g.fill()}
 if(!night){for(let i=0;i<5;i++){let x=(rnd(i+1)*w+s.player.z*.018)%w,y=22+rnd(i+7)*horizon*.34;for(let j=0;j<4;j++)oval(x+j*w*.045,y+Math.sin(j)*5,w*.048,w*.018,'#ffffff65')}}
 g.fillStyle=s.world.land;g.fillRect(0,horizon+12,w,h);if(s.world.id==='coast'){g.fillStyle=gradient(horizon+8,h,'#269cb3','#51d9ca');g.fillRect(w*.55,horizon+10,w*.45,h);for(let i=0;i<15;i++){let y=horizon+13+i*i*.65;g.fillStyle='#ffffff42';g.fillRect(w*.82+rnd(i)*w*.14,y,Math.min(w*.12,10+i*2),1.2)}}
 }
 function box(ca,xb,yb,zb,ww,hh,ll,color,faces){let verts=[];for(let [x,y,z] of [[-1,0,-1],[1,0,-1],[1,1,-1],[-1,1,-1],[-1,0,1],[1,0,1],[1,1,1],[-1,1,1]])verts.push([ca.x+xb+x*ww/2,ca.y+yb+y*hh,ca.z+zb+z*ll/2]);for(const [ix,k] of [[[0,1,2,3],.68],[[1,5,6,2],.84],[[0,4,7,3],.9],[[3,2,6,7],1.18],[[4,5,6,7],.76]]){let a=ix.map(i=>proj(...verts[i]));if(a.every(Boolean))faces.push({a,c:shade(color,k),depth:a.reduce((s,p)=>s+p.d,0)/4})}}
 function mesh(ca,rings,color,faces){
  let vs=rings.map(([z,y,rx,ry])=>Array.from({length:12},(_,i)=>{let a=i*TAU/12;return [ca.x+Math.cos(a)*rx,ca.y+y+Math.sin(a)*ry,ca.z+z]}));
  for(let j=0;j<vs.length-1;j++)for(let i=0;i<12;i++){let k=(i+1)%12,ps=[vs[j][i],vs[j][k],vs[j+1][k],vs[j+1][i]].map(v=>proj(...v));if(ps.every(Boolean)){let light=.72+.40*Math.max(0,Math.sin((i+.5)*TAU/12))+.10*Math.cos((i+.5)*TAU/12);faces.push({a:ps,c:shade(color,light),depth:ps.reduce((s,p)=>s+p.d,0)/4})}}
  for(let j of [0,vs.length-1]){let ps=vs[j].map(v=>proj(...v));if(ps.every(Boolean))faces.push({a:ps,c:shade(color,j===0?.81:1.04),depth:ps.reduce((s,p)=>s+p.d,0)/ps.length})}
 }
 function wheel(ca,x,z,faces){
  const radius=.49,width=.41,n=14;
  const circles=[x-width/2,x+width/2].map(xv=>Array.from({length:n},(_,i)=>[ca.x+xv,ca.y+.48+Math.cos(i*TAU/n)*radius,ca.z+z+Math.sin(i*TAU/n)*radius]));
  for(let i=0;i<n;i++){let a=[circles[0][i],circles[0][(i+1)%n],circles[1][(i+1)%n],circles[1][i]].map(v=>proj(...v));if(a.every(Boolean))faces.push({a,c:shade('#252a39',.72+.5*Math.max(0,Math.cos(i*TAU/n))),depth:a.reduce((s,p)=>s+p.d,0)/4})}
  for(let side=0;side<2;side++){let a=circles[side].map(v=>proj(...v));if(a.every(Boolean))faces.push({a,c:'#181d2a',depth:a.reduce((s,p)=>s+p.d,0)/n});let rim=circles[side].map(v=>proj(v[0],ca.y+.48+(v[1]-ca.y-.48)*.55,ca.z+z+(v[2]-ca.z-z)*.55));if(rim.every(Boolean))faces.push({a:rim,c:'#d1ac55',depth:rim.reduce((s,p)=>s+p.d,0)/n-.01})}
 }
 function drawCar(s,r){
 const def=RACERS.find(x=>x.id===r.id),bodyColor=kartColor(s,r),ca={x:center(r.z)+r.lane,y:elevation(r.z)+Math.sin(Math.min(1,r.hop)*Math.PI)*1.35,z:r.z},p=proj(ca.x,ca.y,ca.z);if(!p||p.k<1)return;let k=p.k;
 oval(p.x,p.y,k*1.38,k*.27,'#0a132b66');
 const kart=art[r.id]?.kart;
 if(kart){const carW=k*3.03,carH=carW*kart.height/kart.width*.75,lean=r.spin>0?Math.sin(s.time*12)*.25:-r.steer*.07+(r.order===0&&s.drifting?r.steer*.19:0);
  g.save();g.translate(p.x,p.y-k*.12);g.rotate(lean);g.drawImage(kart,-carW/2,-carH,carW,carH);g.restore();
 }else{
 let faces=[];for(let x of [-1.04,1.04])for(let z of [-.88,.86])wheel(ca,x,z,faces);
 mesh(ca,[[-1.23,.55,.82,.24],[-.97,.61,1.10,.40],[-.1,.63,1.03,.43],[.76,.62,.96,.39],[1.23,.55,.65,.25],[1.36,.54,.12,.12]],bodyColor,faces);
 mesh(ca,[[-1.34,.50,.76,.15],[-1.19,.50,.99,.23],[-1.04,.50,.98,.23]],def.trim,faces);
 mesh(ca,[[.50,.76,.55,.20],[.89,.77,.78,.27],[1.22,.66,.51,.16]],def.trim,faces);
 box(ca,0,.83,.25,1.02,.25,.88,'#293346',faces);
 box(ca,-.87,.78,-1.02,.16,.42,.20,def.trim,faces);box(ca,.87,.78,-1.02,.16,.42,.20,def.trim,faces);
 mesh(ca,[[-1.35,1.18,.75,.05],[-1.22,1.23,1.12,.10],[-.89,1.23,1.04,.09],[-.77,1.22,.77,.04]],bodyColor,faces);
 box(ca,-.64,.61,-1.35,.4,.15,.055,'#ff5e73',faces);box(ca,.64,.61,-1.35,.4,.15,.055,'#ff5e73',faces);box(ca,0,.36,-1.38,.58,.12,.055,'#eef3f7',faces);
 faces.sort((a,b)=>b.depth-a.depth);for(let v of faces)path(v.a,v.c);}
 const dr=proj(ca.x,ca.y+(kart?1.38:1.13),ca.z+.12),im=art[r.id]?.rear;
 if(dr&&im){let hh=k*(kart?1.12:1.3),ww=hh*im.width/im.height;g.save();g.translate(dr.x,dr.y-hh*.84);g.rotate(r.spin>0?Math.sin(s.time*12)*.22:r.steer*.09);g.drawImage(im,-ww/2,0,ww,hh);g.restore()}
 const lamps=lampState(s,r);for(const side of [-1,1]){const a=proj(ca.x+side*.65,ca.y+.66,ca.z-1.34);if(a){const color=lamps.signal===side?'#ffd256':lamps.brake?'#ff3048':lamps.headlights?'#ff526b':'#9d3843';g.save();if(lamps.signal===side||lamps.brake||lamps.headlights){g.shadowColor=color;g.shadowBlur=Math.min(20,k*.6)}oval(a.x,a.y,Math.max(1,k*.19),Math.max(1,k*.095),color);g.restore()}}
 if(r.boost>0){const glow=garagePaint(s.paint).color||'#77edff';for(let side of [-1,1]){let a=proj(ca.x+side*.29,ca.y+.34,ca.z-1.42),b=proj(ca.x+side*.29,ca.y+.27,ca.z-2.65-Math.sin(s.time*27)*.37);if(a&&b){g.save();g.shadowColor=glow;g.shadowBlur=Math.min(14,k*.28);path([{x:a.x-k*.14,y:a.y},{x:a.x+k*.14,y:a.y},{x:b.x,y:b.y}],glow+'c9');g.restore();path([{x:a.x-k*.065,y:a.y},{x:a.x+k*.065,y:a.y},{x:(a.x+b.x)/2,y:(a.y+b.y)/2}],'#fff4bf')}}}
 if(r.shield>0||r.ghost>0){g.beginPath();g.ellipse(p.x,p.y-k*.8,k*1.43,k*1.08,0,0,TAU);g.strokeStyle=r.shield>0?'#80eeffbb':'#e1d1ff99';g.lineWidth=Math.max(1,k*.055);g.stroke()}
 if(r.order!==0)labels.push({id:r.id,name:def.name,x:p.x,y:p.y-k*2.7,k,depth:p.d,quip:r.id===speaker?r.reaction?.text:null});
 if(s.mode==='hot'&&s.parcel===r.order){let y=p.y-k*2.48,bb=Math.max(8,k*.34),x=p.x;g.fillStyle='#ffb562';g.beginPath();g.roundRect(x-bb*.8,y-bb*.9,bb*1.6,bb*1.5,bb*.18);g.fill();g.fillStyle='#ab4b76';g.fillRect(x-bb*.14,y-bb*.9,bb*.28,bb*1.5);g.fillRect(x-bb*.8,y-bb*.25,bb*1.6,bb*.22);oval(x-bb*.30,y-bb*.97,bb*.32,bb*.20,'#f585cb');oval(x+bb*.30,y-bb*.97,bb*.32,bb*.20,'#f585cb')}

 }
 function drawPickup(s,q){
 let p=proj(center(q.z)+q.lane,elevation(q.z)+.75,q.z);if(!p||p.k<1.5)return;let k=p.k,base=proj(center(q.z)+q.lane,elevation(q.z),q.z);if(!base)return;
 if(q.type==='pad'){path([{x:base.x-k*.85,y:base.y},{x:base.x+k*.85,y:base.y},{x:base.x+k*.55,y:base.y-k*.38},{x:base.x-k*.55,y:base.y-k*.38}],'#4fe8ff');return}
 oval(base.x,base.y,k*.55,k*.15,'#080e3338');let bob=Math.sin(s.time*4+q.z)*k*.13;p.y+=bob;
 let col=q.type==='fuel'?'#31cf99':q.type==='badge'?'#53bdff':q.type==='star'?'#ffcf46':'#b37bff';
 g.save();g.translate(p.x,p.y);g.rotate(Math.sin(s.time*2+q.z)*.18);g.shadowColor=col;g.shadowBlur=k*.18;g.fillStyle=col;g.beginPath();g.roundRect(-k*.45,-k*.45,k*.9,k*.9,k*.16);g.fill();g.shadowBlur=0;g.strokeStyle='#ffffffb8';g.lineWidth=Math.max(1,k*.04);g.stroke();text(q.type==='fuel'?'⚡':q.type==='badge'?'◆':q.type==='star'?'★':'?',0,k*.17,k*.56);g.restore()
 }
 function line(a,b,color,width){if(!a||!b)return;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle=color;g.lineWidth=Math.max(.5,width);g.lineCap='round';g.stroke()}
 function gate(s,q){
 const x=center(q.z)+q.lane,b=proj(x,elevation(q.z),q.z);if(!b)return;const k=b.k,top=proj(x,elevation(q.z)+2.75,q.z);if(!top)return;
 if(q.kind==='sky'){let c=proj(x,elevation(q.z)+2.65,q.z);if(c){g.fillStyle='#163a5fe5';g.beginPath();g.roundRect(c.x-k*1.25,c.y-k*.38,k*2.5,k*.65,k*.1);g.fill();text('SKY LANE',c.x,c.y+k*.04,Math.max(6,k*.32),'#abf7ff')} }
 if(q.kind==='hazard'){
 const col={wave:'#46ccff',gust:'#eec06e',ice:'#a9e9ff',bounce:'#ed9ef9'}[WORLD_RULES[s.world.id].weather];
 strip(q.z-2.2,q.z+2.2,q.lane-1.75,q.lane+1.75,col+'99');
 for(let i=0;i<7;i++){let z=q.z-1.8+(i%3)*1.6,px=proj(center(z)+q.lane+(i%3-1)*.92,elevation(z)+.08,z);if(!px)continue;let sz=px.k*.33;if(s.world.id==='valley'){oval(px.x,px.y,sz*.5,sz*.18,'#b673e6');oval(px.x,px.y-sz*.6,sz,sz*.6,'#ef9af5')}else{g.fillStyle=col;g.globalAlpha=.65;oval(px.x,px.y,sz,sz*.23,col);g.globalAlpha=1}}
 return;
 }
 let col=WORLD_RULES[s.world.id].gateColor;
 if(q.kind==='ramp'){let z0=q.z-2,z1=q.z+1.6;let a=proj(center(z0)+q.lane-1.5,elevation(z0),z0),b0=proj(center(z0)+q.lane+1.5,elevation(z0),z0),c=proj(center(z1)+q.lane+1.5,elevation(z1)+.55,z1),d=proj(center(z1)+q.lane-1.5,elevation(z1)+.55,z1);path([a,b0,c,d],'#235b88',col,Math.max(1,k*.05));for(let i=0;i<3;i++){let zi=z0+(i+1)*.74;strip(zi,zi+.18,q.lane-1.25,q.lane+1.25,col)}return}
 const left=proj(x-1.55,elevation(q.z)+.05,q.z),right=proj(x+1.55,elevation(q.z)+.05,q.z),lt=proj(x-1.55,elevation(q.z)+2.45,q.z),rt=proj(x+1.55,elevation(q.z)+2.45,q.z);
 if([left,right,lt,rt].some(v=>!v))return;
 g.save();g.shadowColor=col;g.shadowBlur=Math.min(k*.22,15);line(left,lt,col,k*.17);line(right,rt,col,k*.17);line(lt,rt,col,k*.19);g.restore();
 line(left,lt,'#e8ffff',k*.055);line(right,rt,'#e8ffff',k*.055);line(lt,rt,'#fff7da',k*.055);
 oval(left.x,left.y,k*.38,k*.12,'#141f4066');oval(right.x,right.y,k*.38,k*.12,'#141f4066');
 if(k>4){text('⚡',top.x,top.y+k*.37,Math.max(7,k*.54),'#fff8c9');}
 }
 function finishGate(s,z){
 if(z<cz+2||z>cz+240)return;const x=center(z),y=elevation(z);
 for(let i=0;i<12;i++)for(let j=0;j<2;j++)strip(z-1+j*.8,z-.2+j*.8,-6+i, -5+i,(i+j)%2?'#131c33':'#fff7e4')
 const a=proj(x-7,y,z),b=proj(x+7,y,z),at=proj(x-7,y+5,z),bt=proj(x+7,y+5,z);if([a,b,at,bt].some(v=>!v))return;let k=a.k;
 line(a,at,'#1d5378',k*.44);line(b,bt,'#1d5378',k*.44);line(at,bt,'#122747',k*.95);line(at,bt,'#70def4',k*.1);
 text('BIKO • '+(z===s.target?'FINISH':'LAP'),(at.x+bt.x)/2,(at.y+bt.y)/2+k*.22,Math.max(6,k*.62),'#ffdf64')
 }
 function drawLabels(){
  const occupied=[];for(const m of labels.sort((a,b)=>a.depth-b.depth)){let wid=44,x=clamp(m.x,24,w-24),y=m.y;if(occupied.some(r=>Math.abs(x-r.x)<(wid+r.w)/2+2&&Math.abs(y-r.y)<20))continue;occupied.push({x,y,w:wid});g.fillStyle='#121b31d9';g.beginPath();g.roundRect(x-wid/2,y-13,wid,16,6);g.fill();text(m.name,x,y-1,10);
  if(m.quip&&m.k>7){let ww=Math.min(w*.49,m.quip.length*5.25+16),bx=clamp(x,ww/2+4,w-ww/2-4),by=y-27;if(!occupied.some(r=>Math.abs(bx-r.x)<(ww+r.w)/2+3&&Math.abs(by-r.y)<19)){occupied.push({x:bx,y:by,w:ww});g.fillStyle='#fff1dced';g.beginPath();g.roundRect(bx-ww*.5,by-12,ww,18,7);g.fill();text(m.quip,bx,by+1,8.5,'#3a3250')}}
  }
 }
 function effects(s){
  const palette={turbo:'#ffdc60',drift:'#76eaff',draft:'#bbf6ff',wave:'#56d9ff',gust:'#ffc884',ice:'#acf8ff',bounce:'#ffa8fb',freeze:'#8de4ff',ink:'#f993c9',rocket:'#ffa86b',bomb:'#fff1b7',dizzy:'#f8ccff',ramp:'#fff0a1',gate:'#8dffdd',star:'#ffe061',clear:'#9cffb3',lap:'#ffe385',overtake:'#e3e8ff',collect:'#c4b1ff'};
  for(const e of s.effects){let r=s.racers.find(x=>x.id===e.racer),q=r?proj(center(r.z)+r.lane,elevation(r.z)+.8,r.z):proj(center(e.z)+e.lane,elevation(e.z)+.8,e.z);if(!q||q.k<1)continue;let t=clamp((s.time-e.start)/(e.end-e.start),0,1),k=q.k,col=palette[e.kind]||'#e6fff7';
   g.save();g.globalAlpha=(1-t)*.82;for(let i=0;i<15;i++){let a=i*TAU/15+t*.8,spr=k*(.45+t*(1.6+rnd(i)*.7)),x=q.x+Math.cos(a)*spr,y=q.y+Math.sin(a)*spr*.65;let size=Math.max(1,k*(.035+.045*rnd(i))*(1-t*.4));if(['bomb','shield','ghost'].includes(e.kind)){g.strokeStyle=col;g.lineWidth=1.5;g.beginPath();g.arc(x,y,size*3,0,TAU);g.stroke()}else{g.fillStyle=i%3?col:'#fff7e0';g.save();g.translate(x,y);g.rotate(a);g.fillRect(-size,-size,size*2,size*2);g.restore()}}
   g.restore();
  }
  if(s.drifting){let r=s.player,p=proj(center(r.z)+r.lane,elevation(r.z),r.z-1.1);if(p){for(let i=0;i<8;i++){let k=p.k,side=i%2?1:-1,x=p.x+side*k*(.6+rnd(i+Math.floor(s.time*12))*.8),y=p.y+i*k*.1;oval(x,y,k*.07,k*.045,s.driftCharge>1.25?'#ffcf61':'#8eeeff')}}}
  if(s.draftCharge>.2){let p=proj(center(s.player.z)+s.player.lane,elevation(s.player.z)+.5,s.player.z);if(p)for(let i=0;i<6;i++){let side=i%2?1:-1;line({x:p.x+side*p.k*(1+i*.16),y:p.y-p.k*(1.7+i*.2)},{x:p.x+side*p.k*(1.35+i*.16),y:p.y-p.k*.8},'#d7fbff86',1.7)}}
 }
 return {draw(s){
  world=s.world;labels=[];speaker=s.racers.filter(r=>r.order!==0&&r.reaction?.until>s.time&&r.z>s.player.z-7&&r.z<s.player.z+65).sort((a,b)=>Math.abs(a.z-s.player.z)-Math.abs(b.z-s.player.z))[0]?.id;w=c.width;h=c.height;f=w*1.24;horizon=h*.39;yaw=Math.atan((center(s.player.z+12)-center(s.player.z-12))/24);cz=s.player.z-Math.cos(yaw)*12;cx=center(s.player.z)+s.player.lane*.84-Math.sin(yaw)*12;cy=elevation(s.player.z)+6.6;sky(s);
  const far=Math.floor((s.player.z+225)/4)*4,near=s.player.z-24;
  for(let z=far;z>near;z-=4){let z0=Math.max(near,z-4.12),idx=Math.floor(z/4);strip(z0,z,-80,80,s.world.id==='coast'?'#d9be8a':shade(s.world.grass,.93+(.07*Math.sin(idx*.83))));if(s.world.id==='coast'){strip(z0,z,15,80,shade('#43abae',.96+.06*Math.sin(idx*.22)));strip(z0,z,12.4,15,'#f5dcaa')}let sky=s.challenges.find(ch=>ch.kind==='sky'&&z>=ch.z&&z0<=ch.end);strip(z0,z,-8,8,idx%2?shade(s.world.grass,.9):s.world.grass);strip(z0,z,-6.3,6.3,shade(s.world.road,.94+.08*Math.sin(idx*.13)));strip(z0,z,-.13,.13,'#ffffff09');strip(z0,z,-5.85,-5.63,'#0c122630');strip(z0,z,5.63,5.85,'#0c122630');strip(z0,z,-6.5,-5.85,idx%3?'#f9efdf':'#ff9675');strip(z0,z,5.85,6.5,idx%3?'#f9efdf':'#ff9675');if(idx%3===0){strip(z0,z,-2.07,-1.93,'#f4f1d0b0');strip(z0,z,1.93,2.07,'#f4f1d0b0')}if(z<s.player.z+50){for(let j=0;j<9;j++){let zz=z0+.3+rnd(idx*13+j)*3.3,xx=center(zz)+(rnd(j*19+idx)-.5)*10.9,pp=proj(xx,elevation(zz)+.005,zz);if(pp&&pp.k>.4){g.fillStyle=j%3===0?'#ffffff20':'#0c142228';g.fillRect(pp.x,pp.y,Math.max(.55,pp.k*.023),Math.max(.4,pp.k*.009))}}}if(sky){let lane=turboLane(sky,(z0+z)*.5);if(Math.abs(lane)>5.6){strip(z0,z,lane-1.65,lane+1.65,'#5b6eae');strip(z0,z,lane-1.8,lane-1.55,'#82edfd');strip(z0,z,lane+1.55,lane+1.8,'#82edfd');if(idx%3===0)strip(z0,z,lane-.14,lane+.14,'#e0faff')}}if(idx%5===0){scenery(s,z,-1,idx);if(s.world.id!=='coast'||idx%10===0)scenery(s,z,1,idx+71)}if(idx%16===0&&z>s.player.z+10){let sign=proj(center(z)-8.5,elevation(z)+2.5,z);if(sign){let k=sign.k;pillar(center(z)-8.5,z,2.5,'#234961');g.fillStyle='#125581';g.beginPath();g.roundRect(sign.x-k*1.25,sign.y-k*.56,k*2.5,k*.88,k*.13);g.fill();g.strokeStyle='#d8faff';g.lineWidth=Math.max(.8,k*.04);g.stroke();text('BIKO',sign.x,sign.y+k*.08,Math.max(4,k*.43),'#ffdc68')}}if(idx%4===0){for(let side of [-1,1]){let x=center(z)+side*7.45;pillar(x,z,1.05,'#285671','#b8fbff');let a=proj(x,elevation(z)+.45,z),b=proj(center(z+16)+side*7.45,elevation(z+16)+.45,z+16);if(a&&b)line(a,b,'#a2e5e9b8',Math.max(.8,b.k*.05))}}}
 // Ground marks and illumination use world coordinates, not a CSS filter.
 for(const mark of s.skids||[]){for(const side of [-1,1]){const z=mark.z;const a=proj(center(z)+mark.lane+side*.84,elevation(z)+.04,z),b=proj(center(z-1.7)+mark.lane+side*.84-mark.steer*.26,elevation(z-1.7)+.04,z-1.7);if(a&&b)line(a,b,'#10162294',a.k*.13)}}
 if(s.lighting==='night'||s.lighting==='sunset'){g.fillStyle=s.lighting==='night'?'#06122b9e':'#b44c242f';g.fillRect(0,0,w,h)}
 for(const r of s.racers){if(r.z<near||r.z>far||!lampState(s,r).headlights)continue;for(const side of [-1,1]){const z=r.z,lane=r.lane+side*.54;const a=proj(center(z)+lane,elevation(z)+.04,z+1.2),b=proj(center(z+24)+lane-2.2,elevation(z+24)+.04,z+24),c=proj(center(z+24)+lane+2.2,elevation(z+24)+.04,z+24);if(a&&b&&c){let glow=g.createLinearGradient(a.x,a.y,(b.x+c.x)/2,(b.y+c.y)/2);glow.addColorStop(0,'#fff5c480');glow.addColorStop(1,'#fff5c400');path([a,b,c],glow)}}}
 // Depth sort track objects and racers together, nearest last.
 let objs=[...s.challenges.filter(q=>!q.resolved&&q.z>near&&q.z<far).map(q=>({z:q.z,ch:q})),...Array.from({length:s.mode==='race'?2:1},(_,i)=>({z:s.world.length*(i+1),finish:true})).filter(q=>q.z>near&&q.z<far),...s.pickups.filter(q=>!q.taken&&q.z>near&&q.z<far).map(q=>({z:q.z,q})),...s.racers.filter(r=>r.z>near&&r.z<far).map(r=>({z:r.z,r}))];objs.sort((a,b)=>b.z-a.z);for(let o of objs)o.r?drawCar(s,o.r):o.ch?gate(s,o.ch):o.finish?finishGate(s,o.z):drawPickup(s,o.q);drawLabels();effects(s);
 if(s.player.boost>0){g.strokeStyle='#f7ffff75';g.lineWidth=2;for(let i=0;i<12;i++){let side=i%2?-1:1,x=w/2+side*(w*.35+rnd(i)*w*.15),y=h*.4+rnd(i+Math.floor(s.time*11))*h*.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+side*w*.11,y+h*.11);g.stroke()}}
 }};
}
