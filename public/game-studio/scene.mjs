// Perspective 2.5D, original BIKO sprites, capped display density; no WebGL or model download.
export const W=360,H=344,HORIZON=23,PLAYER_Y=270;
export function project(lane,d,flight){const y=PLAYER_Y-d*6.5,p=(y-HORIZON)/(PLAYER_Y-HORIZON);return {x:180+(lane-1)*(flight?36+66*p:22+79*p),y,scale:.16+.84*Math.max(0,p)};}
const TAU=Math.PI*2;
export function createScene(canvas,onReady=()=>{}){
 const c=canvas.getContext('2d'),images={};let artKey='',density=0;
 function setArt(art){const key=JSON.stringify(art);if(key===artKey)return;artKey=key;for(const [k,v] of Object.entries(art)){const im=new Image();images[k]=im;im.onload=onReady;im.onerror=()=>{im.onerror=null;if(k!=='backgroundUrl'&&v!=='/biko/front.webp')im.src='/biko/front.webp';};im.src=v;}}
 const poly=(pts,fill,stroke)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}};
 const ellipse=(x,y,rx,ry,fill)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();};
 const grad=(x,y,r,stops)=>{const g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach(([a,b])=>g.addColorStop(a,b));return g;};
 const linear=(a,b)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
 function cover(im){if(!im?.complete||!im.naturalWidth)return;const f=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*f,h=im.naturalHeight*f;c.drawImage(im,(W-w)/2,(H-h)/2,w,h);}
 function crystal(x,y,r,flight){c.save();c.translate(x,y);c.shadowColor=flight?'#ffd97b':'#47f7ff';c.shadowBlur=12;if(flight){const points=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;points.push([Math.cos(a)*rr,Math.sin(a)*rr]);}poly(points,'#ffda69','#fff6c8');for(let i=0;i<10;i+=2)poly([[0,0],points[i],points[(i+1)%10]],'#fff5bd');}else{poly([[0,-r],[r*.72,-r*.2],[r*.55,r*.5],[0,r],[-r*.55,r*.5],[-r*.72,-r*.2]],'#50dce9','#d7ffff');poly([[0,-r],[0,r],[-r*.72,-r*.2]],'#bbffff');poly([[0,-r],[r*.72,-r*.2],[0,r]],'#237cac');}c.restore();}
 function blocker(x,y,r,flight){c.save();c.translate(x,y);ellipse(0,r*.65,r*1.2,r*.28,'#10172f88');if(flight){ellipse(0,0,r*1.25,r*.65,'#48436a');ellipse(-r*.5,-r*.23,r*.6,r*.63,'#736e9b');ellipse(r*.25,-r*.4,r*.76,r*.64,'#9189af');poly([[0,-r*.1],[-r*.35,r*.6],[r*.02,r*.48],[-r*.19,r*1.15],[r*.65,r*.28],[r*.3,r*.29],[r*.5,-r*.1]],'#f8de89');}else{poly([[-r,r*.45],[-r*.8,-r*.42],[-r*.2,-r],[r*.7,-r*.65],[r,r*.5],[r*.2,r*.7]],'#635476','#b9a1a2');poly([[-r*.8,-r*.42],[-r*.2,-r],[r*.7,-r*.65],[0,-r*.12]],'#bca18c');poly([[0,-r*.12],[r*.7,-r*.65],[r,r*.5],[r*.2,r*.7]],'#403951');}c.restore();}
 function draw(s,visualLane,rules,earned=false){
  if(!c)return;const dpr=Math.min(2,Math.max(1,globalThis.devicePixelRatio||1));if(density!==dpr){density=dpr;canvas.width=W*dpr;canvas.height=H*dpr;}c.setTransform(dpr,0,0,dpr,0,0);
  const flight=s.mode==='flight';c.fillStyle=linear(flight?'#292353':'#be7953',flight?'#0b2647':'#2d405a');c.fillRect(0,0,W,H);
  c.globalAlpha=.78;cover(images.backgroundUrl);c.globalAlpha=1;c.fillStyle=linear(flight?'#17264524':'#4f283722',flight?'#0e2546d9':'#211d33cd');c.fillRect(0,0,W,H);
  c.fillStyle=grad(180,80,148,[[0,flight?'#c2adfd55':'#ffde9c55'],[1,'#00000000']]);c.fillRect(0,0,W,H);
  // A widening course and layered valley edges retain clear collision lanes.
  poly([[158,HORIZON],[202,HORIZON],[W+40,H],[-40,H]],flight?'#14263b4d':'#65506de8');
  for(const lane of [-.5,.5,1.5,2.5]){const a=project(lane,38,flight),b=project(lane,-12,flight);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=flight?'#bde9ff58':'#eed2a979';c.lineWidth=1.5;c.stroke();}
  for(let i=0;i<10;i++){const d=(i*4.3-s.distance%4.3+43)%43;if(d>38)continue;const a=project(-.5,d,flight),b=project(2.5,d,flight);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=flight?'#b0b7f42b':'#fbcf8a25';c.lineWidth=1+a.scale*1.5;c.stroke();}
  for(let i=0;i<22;i++){const x=(i*97)%W,y=(i*43+s.distance*(flight?2:4))%H;if(flight){ellipse(x,y,1+(i%3)*.25,1+(i%3)*.25,'#e9e8ff99');}else if(x<40||x>320){const r=4+y*.025;poly([[x-r,y],[x,y-r*2],[x+r,y]],'#657b6466');}}
  const items=rules.tracks.map((v,i)=>({...v,i})).filter(v=>!s.passed.includes(v.i)&&v.at-s.distance>=0&&v.at-s.distance<=38).reverse();
  for(const item of items){const p=project(item.lane,item.at-s.distance,flight);const r=5+p.scale*14;item.kind==='gem'?crystal(p.x,p.y,r,flight):blocker(p.x,p.y,r,flight);}
  const p=project(visualLane,0,flight),moving=s.lane-visualLane,angle=Math.abs(moving)>.08?(moving>0?'characterRight':'characterLeft'):'characterFront';
  const im=images[angle]?.complete&&images[angle]?.naturalWidth?images[angle]:images.characterFront;
  ellipse(p.x,PLAYER_Y+27,32,7,'#080f236b');
  if(s.boostTime>0||earned){c.fillStyle=grad(p.x,PLAYER_Y,58,[[0,'#fff2ac9c'],[.5,'#ffc75555'],[1,'#00000000']]);c.fillRect(p.x-58,PLAYER_Y-58,116,116);}
  if(s.boostTime>0){for(let i=0;i<7;i++){c.strokeStyle=i%2?'#ffdf9a':'#ffffff88';c.beginPath();c.moveTo(p.x-24+i*8,PLAYER_Y+15);c.lineTo(p.x-30+i*10,PLAYER_Y+45+(i%3)*5);c.stroke();}}
  if(im?.complete&&im.naturalWidth){const h=82,w=h*im.naturalWidth/im.naturalHeight;c.save();c.translate(p.x,PLAYER_Y+23);c.rotate(moving*.13);c.drawImage(im,-w/2,-h,w,h);c.restore();}
  c.fillStyle='#111b34dd';c.fillRect(14,8,W-28,6);c.fillStyle='#ffdf83';c.fillRect(14,8,(W-28)*s.distance/rules.length,6);
 }
 return {setArt,draw};
}
