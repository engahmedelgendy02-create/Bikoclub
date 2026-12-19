import {worldFor,GROUND,PROFILES,hazardX} from './expedition-engine.mjs';
const W=420,H=376;
const palettes={sky:['#92bce7','#234e7d','#b9e1fb','#6e9a9c','#a19a80','#574f57'],forest:['#92cda6','#294f56','#d8f2be','#6cad69','#8a9877','#414d4f'],crystal:['#b2a2de','#362960','#b4dcff','#6b70bc','#b298c8','#4c3864']};
const TAU=Math.PI*2;
export function renderer(canvas,art){
 const ctx=canvas.getContext('2d');let dpr=0,imgs={},latest;
 function load(a){for(const [k,v] of Object.entries(a)){const i=new Image();imgs[k]=i;i.onload=()=>{if(latest)draw(latest);};i.onerror=()=>{i.onerror=null;if(k!=='backgroundUrl')i.src='/biko/front.webp';};i.src=v;}}
 load(art);for(const [k,src] of Object.entries({terrain:'/game-art/expedition-terrain.webp'})){const i=new Image();imgs[k]=i;i.onload=()=>{if(latest)draw(latest);};i.src=src;}
 const poly=(points,color)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();};
 const rect=(x,y,w,h,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);};
 const ellipse=(x,y,rx,ry,fill)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=fill;ctx.fill();};
 const linear=(x,y,x2,y2,a,b)=>{const g=ctx.createLinearGradient(x,y,x2,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
 const radial=(x,y,r,a,b)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
 function cover(im,progress=.5){if(!im?.complete||!im.naturalWidth)return;const scale=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*scale,h=im.naturalHeight*scale;ctx.drawImage(im,(W-w)*progress,(H-h)/2,w,h);}
 function island(x,y,w,p,ground=false){if(x+w<0||x>W)return;
  const depth=ground?77:39,bevel=ground?9:7;const terrain=imgs.terrain;if(terrain?.complete&&terrain.naturalWidth){ctx.drawImage(terrain,x,y-8,w,depth+8);return;}
  // Rock mass with irregular strata and a softly shaded grassy crown.
  poly([[x,y],[x+w,y],[x+w-10,y+depth*.65],[x+w*.79,y+depth*.82],[x+w*.58,y+depth],[x+w*.34,y+depth*.8],[x+w*.12,y+depth*.66],[x+3,y+depth*.35]],linear(x,y,x,y+depth,p[4],p[5]));
  for(let i=8;i<w-8;i+=23){const h=depth*(.35+.22*Math.sin(i*2.6));poly([[x+i,y+6],[x+i+17,y+12],[x+i+22,y+h],[x+i+5,y+h+5]],i%2?'#ffffff10':'#16112a20');poly([[x+i+1,y+9],[x+i+15,y+13],[x+i+7,y+h]],'#fff4d917');}
  poly([[x,y],[x+bevel,y-7],[x+w-bevel,y-7],[x+w,y],[x+w-4,y+7],[x+4,y+7]],linear(x,y-7,x,y+8,'#b9dc9b',p[3]));
  rect(x+4,y+7,w-8,4,'#25394b55');
  for(let i=9;i<w-6;i+=12){const h=3+Math.sin(i*1.7)*3;poly([[x+i-3,y-2],[x+i,y-8-h],[x+i+2,y-2]],'#e0edb78c');if(i%5===1){ellipse(x+i,y-5,2,2,'#f6d5a4');}}
 }
 function clouds(x,y,scale,tint){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  for(const [cx,cy,rx,ry] of [[-28,3,22,9],[-11,-6,22,15],[10,-12,25,22],[36,1,24,13],[0,8,44,10]])ellipse(cx,cy,rx,ry,radial(cx,cy-3,rx,'#fff7e2'+tint,'#d6e7ff00'));
  ctx.restore();
 }
 function distantIsland(x,y,size,p){ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.globalAlpha=.49;
  poly([[-55,0],[55,0],[40,18],[17,58],[-9,72],[-35,39]],linear(0,0,0,64,p[4],p[5]));
  ellipse(0,0,56,12,p[3]);ellipse(-9,-4,40,8,'#d4e4bc');
  for(let i=-1;i<=1;i++){const x=i*28;rect(x-2,-26,4,23,'#655c61');ellipse(x,-29,13,22,radial(x-4,-35,24,'#d9e4a5',p[3]));}
  ctx.restore();
 }
 function tree(x,y,p,size=1){ctx.save();ctx.translate(x,y);ctx.scale(size,size);rect(-3,-29,6,30,linear(-3,0,3,0,'#6a4c43','#b68d68'));
  for(const [dx,dy,r] of [[-12,-25,14],[11,-29,17],[0,-44,18]])ellipse(dx,dy,r,r*1.12,radial(dx-r*.3,dy-r*.35,r*1.5,'#d9eab2',p[3]));
  ctx.restore();
 }
 function gem(x,y,t,i){const bob=Math.sin(t*3+i)*3;y+=bob;ctx.save();ctx.shadowColor='#ffdd67';ctx.shadowBlur=13;poly([[x,y-14],[x+10,y-4],[x+7,y+7],[x,y+14],[x-7,y+7],[x-10,y-4]],'#e9b344');poly([[x,y-14],[x,y+14],[x-10,y-4]],'#fff1a1');poly([[x,y-14],[x+10,y-4],[x,y+14]],'#efa558');ctx.restore();ellipse(x-2,y-6,2,3,'#fff9d3');}
 function portal(x,y,open,t){ctx.save();ctx.translate(x,y);const color=open?'#ffe092':'#7694a7';ellipse(0,-33,34,44,radial(0,-33,45,open?'#ffeb9d77':'#8fadbf55','#00000000'));ctx.strokeStyle=color;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-25,0);ctx.lineTo(-25,-40);ctx.ellipse(0,-40,25,32,0,Math.PI,TAU);ctx.lineTo(25,0);ctx.stroke();ctx.strokeStyle='#fff0be66';ctx.lineWidth=1.5;ctx.stroke();ellipse(0,-33,19,29,open?radial(0,-33,35,'#e7f9ff','#b9b5f900'):'#273b55');if(open){for(let i=0;i<7;i++){const a=t+i*TAU/7;ellipse(Math.cos(a)*18,-33+Math.sin(a)*29,2,2,'#fff6c2');}}ctx.restore();}
 function draw(s){
  if(!ctx)return;latest=s;const r=Math.min(devicePixelRatio||1,2);if(r!==dpr){dpr=r;canvas.width=W*r;canvas.height=H*r;}ctx.setTransform(r,0,0,r,0,0);
  const w=worldFor(s.profile,s.chapter),p=palettes[w.name],camera=Math.max(0,Math.min(w.width-W,s.x-135)),t=s.time;
  rect(0,0,W,H,linear(0,0,0,H,p[0],p[1]));
  const custom=imgs.backgroundUrl?.src&&!imgs.backgroundUrl.src.endsWith('/club-scene/hero-wide.webp');
  if(custom&&imgs.backgroundUrl?.naturalWidth){cover(imgs.backgroundUrl,.14+.72*camera/Math.max(1,w.width-W));if(w.name==='forest')rect(0,0,W,H,'#225c3822');if(w.name==='crystal')rect(0,0,W,H,'#5b368a33');rect(0,210,W,H-210,linear(0,210,0,H,'#112a4200','#16304838'));}
  else{
   const sunX=w.name==='crystal'?322:65,sunY=60;
   ellipse(sunX,sunY,102,102,radial(sunX,sunY,102,'#fff5c9a6','#fff4d700'));
   ellipse(sunX,sunY,26,26,radial(sunX-6,sunY-7,30,'#fffef4','#ffe5b2'));
   for(let i=-1;i<5;i++){const x=i*145+15-camera*.17%145;distantIsland(x,103+(i%3)*28,.55+(i%3)*.17,p);}
   for(let i=-1;i<5;i++){const x=i*175-camera*.26%175;clouds(x,110+(i*29%90),.85,'a0');}
   // Layers of atmospheric fog without oversized character imagery.
   rect(0,190,W,H-190,linear(0,190,0,H,'#bad7d400','#28445b85'));
   for(let i=-1;i<5;i++){const x=i*175-camera*.38%175;clouds(x,270+(i*17%54),1.2,'99');}
   if(w.name==='crystal')for(let i=0;i<28;i++){const x=(i*97)%W,y=(i*43)%H;ellipse(x,y,1.3,1.3,'#eee2ffaf');}
  }
  const shift=x=>x-camera;
  // draw rear foliage / rock silhouettes, terrain faces, collectibles and interactive props
  for(const [a,b] of w.ground){island(shift(a),GROUND,b-a,p,true);for(let x=a+40;x<b-20;x+=113){const sx=shift(x);if(sx<-35||sx>W+35||imgs.terrain?.naturalWidth)continue;tree(sx,GROUND-7,p,.72);}}
  for(const [x,y,width] of w.platforms)island(shift(x),y,width,p);
  for(const [i,[x,y]] of w.gems.entries())if(!s.gems.includes(i))gem(shift(x),y,t,i);
  const cx=shift(w.check[0]);rect(cx-2,GROUND-48,4,45,'#daddcb');poly([[cx,GROUND-45],[cx+29,GROUND-37],[cx,GROUND-26]],s.checkpoint?'#ffd680':'#7dc5c3');
  const sx=shift(w.seal[0]),sy=w.seal[1];ctx.save();ctx.shadowColor=s.seal?'#7cfce1':'#ffce66';ctx.shadowBlur=12;poly([[sx-17,sy+27],[sx-13,sy-12],[sx,sy-25],[sx+13,sy-12],[sx+17,sy+27]],s.seal?'#499e91':'#68578f');poly([[sx,sy-14],[sx+8,sy-2],[sx,sy+10],[sx-8,sy-2]],s.seal?'#cafde2':'#ffe2a5');ctx.restore();
  portal(shift(w.width-45),GROUND-1,s.seal&&s.gems.length>=PROFILES[s.profile].goal,t);
  for(const [i,h] of w.hazards.entries()){const x=shift(hazardX(h,t,i)),y=h[2];ellipse(x,y+16,20,4,'#10213180');ctx.save();ctx.shadowColor='#b89bfa';ctx.shadowBlur=9;ellipse(x-7,y,16,12,'#5c487e');ellipse(x+6,y-7,16,15,'#9181b2');poly([[x+4,y-7],[x-9,y+7],[x,y+4],[x-4,y+19],[x+10,y+1],[x+1,y+3]],'#ffe2a0');ctx.restore();}
  const bx=shift(s.x),by=s.y;const surface=[...w.ground.map(([a,b])=>[a,GROUND,b-a]),...w.platforms].filter(([a,y,wide])=>s.x>=a&&s.x<=a+wide&&y>=s.y).sort((a,b)=>a[1]-b[1])[0];if(surface)ellipse(bx,surface[1]+1,20,4,'#091a3655');
  const key=s.vx<0?'characterLeft':s.vx>0?'characterRight':'characterFront',im=imgs[key]?.naturalWidth?imgs[key]:imgs.characterFront;
  if(im?.complete&&im.naturalWidth){const height=61,width=height*im.naturalWidth/im.naturalHeight;ctx.save();ctx.translate(bx,by);ctx.rotate(s.vx?Math.sin(t*12)*.055:0);if(s.invincible&&Math.floor(t*9)%2)ctx.globalAlpha=.5;ctx.drawImage(im,-width/2,-height,width,height);ctx.restore();}
  else {ellipse(bx,by-15,12,14,'#f4d168');}
  // Traversal mini-map, no fake scoring.
  rect(12,10,W-24,5,'#142740b8');rect(12,10,(W-24)*s.x/w.width,5,'#ffdf9d');ellipse(12+(W-24)*s.x/w.width,12,4,4,'#fff4bc');
 }
 return {draw,setArt:load};
}
