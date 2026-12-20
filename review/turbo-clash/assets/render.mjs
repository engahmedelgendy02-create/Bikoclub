import {RACERS,center,elevation,clamp,ITEMS} from './engine.mjs';
const TAU=Math.PI*2;
const fract=n=>n-Math.floor(n),rnd=n=>fract(Math.sin(n*18.9898+7.233)*43758.5453);
const rgba=(hex,a)=>{const v=parseInt(hex.slice(1),16);return 'rgba('+[v>>16,(v>>8)&255,v&255,a].join(',')+')'};
const shade=(hex,k)=>{let n=parseInt(hex.slice(1),16);return 'rgb('+[n>>16,(n>>8)&255,n&255].map(v=>Math.round(clamp(v*k,0,255))).join(',')+')'};
export function createArt(load){return Promise.all(RACERS.map(async r=>[r.id,await load(r.rear),await load(r.portrait)])).then(arr=>Object.fromEntries(arr.map(([id,rear,front])=>[id,{rear,front}])))}
export function makeRenderer(c,art){
 const g=c.getContext('2d',{alpha:false});let w=0,h=0,cx=0,cy=0,cz=0,f=0,horizon=0;
 function proj(x,y,z){let d=z-cz;if(d<.6)return null;return{x:w/2+(x-cx)*f/d,y:horizon-(y-cy)*f/d,k:f/d,d}}
 function path(points,color,stroke,width=1){if(points.some(p=>!p))return;g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
 const oval=(x,y,rx,ry,color)=>{if(rx<=0||ry<=0)return;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=color;g.fill()};
 function gradient(y0,y1,a,b){let gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,a);gr.addColorStop(1,b);return gr}
 function strip(z0,z1,a,b,color){path([proj(center(z0)+a,elevation(z0),z0),proj(center(z0)+b,elevation(z0),z0),proj(center(z1)+b,elevation(z1),z1),proj(center(z1)+a,elevation(z1),z1)],color)}
 function text(t,x,y,size,color='#fff'){g.font='900 '+size+'px system-ui,sans-serif';g.textAlign='center';g.fillStyle=color;g.fillText(t,x,y)}
 function pillar(x,z,hi,base,top){let a=proj(x,elevation(z),z),b=proj(x,elevation(z)+hi,z);if(!a||!b)return;g.strokeStyle=base;g.lineWidth=Math.max(1,a.k*.25);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();if(top)oval(b.x,b.y,a.k*.4,a.k*.4,top)}
 function scenery(s,z,side,idx){
 const x=center(z)+side*(11+rnd(idx*7+side)*12),b=proj(x,elevation(z),z);if(!b||b.x<-w*.6||b.x>w*1.6)return;
 const k=b.k,theme=s.world.id;
 if(theme==='coast'||theme==='valley'){
  let hi=3.5+rnd(idx*3)*2.6,top=proj(x+side*.7,elevation(z)+hi,z);if(!top)return;oval(b.x,b.y,k*1.2,k*.3,'#27463e33');
  g.lineCap='round';g.strokeStyle=theme==='coast'?'#89674b':'#6c5263';g.lineWidth=Math.max(1,k*.25);g.beginPath();g.moveTo(b.x,b.y);g.quadraticCurveTo(b.x+side*k*.8,b.y-hi*k*.55,top.x,top.y);g.stroke();
  for(let j=0;j<6;j++){let a=j*TAU/6+idx*.2,len=k*(1.45+rnd(idx+j)*.65),ex=top.x+Math.cos(a)*len,ey=top.y+Math.sin(a)*len*.37;g.beginPath();g.moveTo(top.x,top.y);g.quadraticCurveTo(ex,top.y-k*.75,ex,ey+k*.5);g.quadraticCurveTo(ex-k*.25,ey-k*.05,top.x,top.y);g.fillStyle=theme==='coast'?(j%2?'#198768':'#43bb73'):(j%2?'#305d57':'#78b49d');g.fill()}
  oval(top.x,top.y,k*.3,k*.29,'#c8a352');
 } else if(theme==='snow'){for(let j=0;j<3;j++){let y=b.y-k*(j+1)*1.18,wide=k*(1.6-j*.36);path([{x:b.x-wide,y:y+k},{x:b.x+wide,y:y+k},{x:b.x,y:y-k*1.4}],j%2?'#458c95':'#387079');path([{x:b.x-wide*.64,y:y+k*.1},{x:b.x+wide*.64,y:y+k*.1},{x:b.x,y:y-k*1.4}],'#f1fbff')}}
 else {let hi=k*(2+rnd(idx)*2);path([{x:b.x-k*1.65,y:b.y},{x:b.x+k*1.6,y:b.y},{x:b.x+k*.85,y:b.y-hi*.65},{x:b.x-k*.4,y:b.y-hi}], '#bd805a');path([{x:b.x-k*.4,y:b.y-hi},{x:b.x+k*.85,y:b.y-hi*.65},{x:b.x+k*.3,y:b.y-hi*.3},{x:b.x-k*.8,y:b.y-hi*.5}],'#edb47b')}
 }
 function sky(s){
 g.fillStyle=gradient(0,horizon,s.world.sky,s.world.horizon);g.fillRect(0,0,w,h);const night=s.world.id==='valley';let sunx=w*.72,suny=horizon*.36;let glow=g.createRadialGradient(sunx,suny,4,sunx,suny,w*.26);glow.addColorStop(0,night?'#fff4b1aa':'#fff5b4cc');glow.addColorStop(1,'#ffffff00');g.fillStyle=glow;g.fillRect(0,0,w,horizon);oval(sunx,suny,w*.065,w*.065,night?'#f5e6b6':'#fff5c6');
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
 const def=RACERS.find(x=>x.id===r.id),ca={x:center(r.z)+r.lane,y:elevation(r.z)+Math.sin(r.hop*Math.PI)*1.35,z:r.z},p=proj(ca.x,ca.y,ca.z);if(!p||p.k<1)return;let k=p.k;
 oval(p.x,p.y,k*1.38,k*.27,'#0a132b66');
 let faces=[];for(let x of [-1.04,1.04])for(let z of [-.88,.86])wheel(ca,x,z,faces);
 mesh(ca,[[-1.23,.55,.82,.24],[-.97,.61,1.10,.40],[-.1,.63,1.03,.43],[.76,.62,.96,.39],[1.23,.55,.65,.25],[1.36,.54,.12,.12]],def.color,faces);
 mesh(ca,[[-1.34,.50,.76,.15],[-1.19,.50,.99,.23],[-1.04,.50,.98,.23]],def.trim,faces);
 mesh(ca,[[.50,.76,.55,.20],[.89,.77,.78,.27],[1.22,.66,.51,.16]],def.trim,faces);
 box(ca,0,.83,.25,1.02,.25,.88,'#293346',faces);
 box(ca,-.87,.78,-1.02,.16,.42,.20,def.trim,faces);box(ca,.87,.78,-1.02,.16,.42,.20,def.trim,faces);
 mesh(ca,[[-1.35,1.18,.75,.05],[-1.22,1.23,1.12,.10],[-.89,1.23,1.04,.09],[-.77,1.22,.77,.04]],def.color,faces);
 box(ca,-.64,.61,-1.35,.4,.15,.055,'#ff5e73',faces);box(ca,.64,.61,-1.35,.4,.15,.055,'#ff5e73',faces);box(ca,0,.36,-1.38,.58,.12,.055,'#eef3f7',faces);
 faces.sort((a,b)=>b.depth-a.depth);for(let v of faces)path(v.a,v.c);
 const dr=proj(ca.x,ca.y+1.13,ca.z+.12),im=art[r.id]?.rear;
 if(dr&&im){let hh=k*1.3,ww=hh*im.width/im.height;g.save();g.translate(dr.x,dr.y-hh*.84);g.rotate(r.spin>0?Math.sin(s.time*12)*.22:r.steer*.09);g.drawImage(im,-ww/2,0,ww,hh);g.restore()}
 if(r.boost>0){for(let i=0;i<4;i++){let a=proj(ca.x+(i%2?-.42:.42),ca.y+.4,ca.z-1.5-i*.16);if(a)oval(a.x,a.y,k*(.18+i*.03),k*.11,i%2?'#ffde72':'#77edff')}}
 if(r.shield>0||r.ghost>0){g.beginPath();g.ellipse(p.x,p.y-k*.8,k*1.43,k*1.08,0,0,TAU);g.strokeStyle=r.shield>0?'#80eeffbb':'#e1d1ff99';g.lineWidth=Math.max(1,k*.055);g.stroke()}
 if(r.order!==0){let y=p.y-k*2.6;g.fillStyle='#121b31c9';g.beginPath();g.roundRect(p.x-22,y-13,44,16,6);g.fill();text(def.name,p.x,y-1,10)}
 if(s.mode==='hot'&&s.parcel===r.order)text('🎁',p.x,p.y-k*2.4,Math.max(16,k*.56))
 }
 function drawPickup(s,q){
 let p=proj(center(q.z)+q.lane,elevation(q.z)+.75,q.z);if(!p||p.k<1.5)return;let k=p.k,base=proj(center(q.z)+q.lane,elevation(q.z),q.z);if(!base)return;
 if(q.type==='pad'){path([{x:base.x-k*.85,y:base.y},{x:base.x+k*.85,y:base.y},{x:base.x+k*.55,y:base.y-k*.38},{x:base.x-k*.55,y:base.y-k*.38}],'#4fe8ff');return}
 oval(base.x,base.y,k*.55,k*.15,'#080e3338');let bob=Math.sin(s.time*4+q.z)*k*.13;p.y+=bob;
 let col=q.type==='fuel'?'#31cf99':q.type==='badge'?'#53bdff':q.type==='star'?'#ffcf46':'#b37bff';
 g.save();g.translate(p.x,p.y);g.rotate(Math.sin(s.time*2+q.z)*.18);g.shadowColor=col;g.shadowBlur=k*.18;g.fillStyle=col;g.beginPath();g.roundRect(-k*.45,-k*.45,k*.9,k*.9,k*.16);g.fill();g.shadowBlur=0;g.strokeStyle='#ffffffb8';g.lineWidth=Math.max(1,k*.04);g.stroke();text(q.type==='fuel'?'⚡':q.type==='badge'?'◆':q.type==='star'?'★':'?',0,k*.17,k*.56);g.restore()
 }
 return {draw(s){
  w=c.width;h=c.height;f=w*1.22;horizon=h*.35;cz=s.player.z-12;cx=center(s.player.z)+s.player.lane*.67;cy=elevation(s.player.z)+6.6;sky(s);
  const far=Math.floor((s.player.z+225)/4)*4,near=cz+.8;
  for(let z=far;z>near;z-=4){let z0=Math.max(near,z-4.12),idx=Math.floor(z/4);strip(z0,z,-80,80,s.world.id==='coast'?'#e5c28a':s.world.grass);if(s.world.id==='coast'){strip(z0,z,15,80,idx%2?'#55c8c2':'#5ed1c9');strip(z0,z,12.4,15,'#f5dcaa')}strip(z0,z,-8,8,idx%2?shade(s.world.grass,.9):s.world.grass);strip(z0,z,-6.3,6.3,idx%2?shade(s.world.road,.994):s.world.road);strip(z0,z,-6.5,-5.85,idx%3?'#f9efdf':'#ff9675');strip(z0,z,5.85,6.5,idx%3?'#f9efdf':'#ff9675');if(idx%3===0){strip(z0,z,-2.07,-1.93,'#f4f1d0b0');strip(z0,z,1.93,2.07,'#f4f1d0b0')}if(idx%5===0){scenery(s,z,-1,idx);if(s.world.id!=='coast'||idx%10===0)scenery(s,z,1,idx+71)}if(idx%16===0&&z>s.player.z+10){let sign=proj(center(z)-8.5,elevation(z)+2.5,z);if(sign){let k=sign.k;pillar(center(z)-8.5,z,2.5,'#234961');g.fillStyle='#125581';g.beginPath();g.roundRect(sign.x-k*1.25,sign.y-k*.56,k*2.5,k*.88,k*.13);g.fill();g.strokeStyle='#d8faff';g.lineWidth=Math.max(.8,k*.04);g.stroke();text('BIKO',sign.x,sign.y+k*.08,Math.max(4,k*.43),'#ffdc68')}}if(idx%4===0){pillar(center(z)-7.5,z,1.2,'#1d637c','#adf7ff');pillar(center(z)+7.5,z,1.2,'#1d637c','#adf7ff')}}
 // Depth sort track objects and racers together, nearest last.
 let objs=[...s.pickups.filter(q=>!q.taken&&q.z>near&&q.z<far).map(q=>({z:q.z,q})),...s.racers.filter(r=>r.z>near&&r.z<far).map(r=>({z:r.z,r}))];objs.sort((a,b)=>b.z-a.z);for(let o of objs)o.r?drawCar(s,o.r):drawPickup(s,o.q);
 if(s.player.boost>0){g.strokeStyle='#f7ffff75';g.lineWidth=2;for(let i=0;i<12;i++){let side=i%2?-1:1,x=w/2+side*(w*.35+rnd(i)*w*.15),y=h*.4+rnd(i+Math.floor(s.time*11))*h*.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+side*w*.11,y+h*.11);g.stroke()}}
 }};
}
