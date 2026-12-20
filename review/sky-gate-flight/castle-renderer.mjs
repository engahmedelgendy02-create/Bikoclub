import {pursuitPose} from './castle-pursuit.mjs';
import {bridgeOpen} from './castle-interactions.mjs';
export function draw(g,W,H,s,img,time=s.t,lang="ar",camera={}){
 const c=s.c, t=time, TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function poly(p,fill){g.beginPath();g.moveTo(...p[0]);for(const v of p.slice(1))g.lineTo(...v);g.closePath();g.fillStyle=fill;g.fill()}
 function ellipse(x,y,a,b,fill){g.beginPath();g.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),0,0,TAU);g.fillStyle=fill;g.fill()}
 function line(p,color,w){g.beginPath();g.moveTo(...p[0]);p.slice(1).forEach(v=>g.lineTo(...v));g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.stroke()}
 function label(x,y,str,size=13,color='#fff4c0'){g.font='bold '+size+'px system-ui';g.textAlign='center';g.lineJoin='round';g.strokeStyle='#101b2c';g.lineWidth=3;g.strokeText(str,x,y);g.fillStyle=color;g.fillText(str,x,y)}
 function sprite(im,x,y,h,rot=0,sx=1,sy=1){if(!im?.width)return;const w=h*im.width/im.height;g.save();g.translate(x,y);g.rotate(rot);g.scale(sx,sy);g.drawImage(im,-w/2,-h,w,h);g.restore()}
 function character(id,im,x,y,h,motion,angle=0,rot=0){const c=img.rig?.drawOther(id,motion,time,angle);if(c){const q=h*1.54;g.drawImage(c,x-q/2,y-q*.83,q,q)}else sprite(im,x,y,h,rot)}

 // Smooth camera bank during dodges, with optional reduced motion mode.
 g.save();const bank=Number.isFinite(camera.bank)?camera.bank:0;if(bank){g.translate(W/2,H/2);g.scale(1.055,1.055);g.rotate(bank);g.translate(-W/2,-H/2)}
 g.fillStyle='#142c4b';g.fillRect(0,0,W,H);
 if(img.castle?.width){const sway=Math.sin(s.z*.007)*W*.035;g.drawImage(img.castle,-W*.05+sway,-H*.025,W*1.10,H*1.05)}
 const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#09224408');grad.addColorStop(.6,'#1b536210');grad.addColorStop(1,'#051f32aa');g.fillStyle=grad;g.fillRect(0,0,W,H);
 // Streams in the original painting, clipped to its waterfall positions.
 for(const [x,y,w,h] of [[.19,.275,.09,.16],[.08,.40,.048,.22],[.925,.29,.069,.20],[.925,.48,.037,.20]]){
  g.save();g.beginPath();g.rect(x*W,y*H,w*W,h*H);g.clip();
  for(let i=0;i<10;i++){const xx=(x+w*(i+.5)/10)*W,yy=(y+((t*(.28+i*.013)+i*.087)%1)*h)*H;line([[xx,yy],[xx-1,yy+h*H*.25]],'#d6fcff54',1+i%2)}
  g.restore();for(let i=0;i<10;i++){const a=(t*.6+i*.13)%1;ellipse((x+w/2+Math.sin(i*3+t)*w*.6*a)*W,(y+h+a*.03)*H,2+4*a,1+3*a,'rgba(220,255,255,'+(.25*(1-a))+')')}
 }
 for(let i=0;i<4;i++){let x=((t*.024+i*.28)%1.2-.1)*W,y=(.1+i*.027)*H;for(let j=0;j<3;j++)ellipse(x+j*13,y+Math.sin(j)*3,17,4,'#f5faff2d')}
 for(let i=0;i<6;i++){let x=((t*.045+i*.17)%1.15-.07)*W,y=H*(.19+i*.028)+Math.sin(t+i)*5,k=2+2*Math.sin(t*6+i);line([[x-5,y-k],[x,y],[x+5,y-k]],'#263d56b0',1.5)}
 function curve(z,route=s.route){
  const base=Math.sin(z*.011+c.theme*.6)*.46+Math.sin(z*.023)*.15;
  if(!route||z<c.fork)return base;
  const len=c[route],n=clamp((z-c.fork)/len,0,1);
  return base+(route==='short'?-1:1)*.95*Math.sin(n*Math.PI);
 }
 function P(z,l,route=s.route){
  const h=clamp(1-(z-s.z)/175,0,1.16),k=.045+.955*h*h;
  const sway=(curve(z,route)-curve(s.z))*W*.82*(.22+.78*k);
  return [W*.5+sway+l*W*.235*k,H*.31+h*h*H*.56,k];
 }
 function road(z1,z2,route){
  for(let z=z2;z>z1;z-=5){let a=Math.max(z1,z-5),b=z;
   if(s.bridge&&!s.bridge.crossed&&Math.abs((a+b)/2-s.bridge.z)<8)continue;
   const q=[P(a,-1.52,route),P(a,1.52,route),P(b,1.52,route),P(b,-1.52,route)];
   const col=route==='short'&&z>c.fork&&z<c.fork+c.short?'#366e79':Math.floor(z/5)%2?'#9f8561':'#b49b73';
   poly(q,col);line([q[0],q[1]],'#493a2e60',.7);for(let j=0;j<4;j++){const l=-1.45+j*.77+Math.sin(z*1.7+j)*.12;line([P(a,l,route),P(b,l+.025,route)],'#5a4a3850',Math.max(.35,P(a,l,route)[2]));}
   for(const l of [-1.49,1.49])line([P(a,l,route),P(b,l,route)],'#edcfa28c',Math.max(1,P(a,l,route)[2]*4));
   for(const l of [-.5,.5])if(Math.floor(z/5)%3===0)line([P(a,l,route),P(b,l,route)],'#f8df9d92',Math.max(.8,P(a,l,route)[2]*2));
  }
 }
 let far=s.z+175;
 if(!s.route&&far>c.fork){road(c.fork,far,'long');if(s.broken)road(c.fork,far,'short');road(s.z-24,c.fork,null)}else road(s.z-24,far,s.route);
 // Rail posts on the road add depth; foreground drawn first by projected distance.
 for(let z=Math.floor(far/17)*17;z>s.z;z-=17){for(let l of [-1.57,1.57]){const [x,y,k]=P(z,l);line([[x,y],[x,y-H*.085*k]],'#654a33',Math.max(1,7*k));ellipse(x,y-H*.085*k,5*k,3*k,'#e8cb83')}}
 if(s.route==='short'&&s.z<c.fork+c.short&&s.z>c.fork+8){g.save();g.fillStyle='#b5ffff18';g.fillRect(0,0,W,H);for(let i=0;i<20;i++){let x=(i*37)%W,y=((t*310+i*49)%H);line([[x,y],[x-4,y+35]],'#d9ffff45',2)}g.restore()}
 const visible=z=>z>s.z-5&&z<s.z+175;
 if(!s.route&&visible(c.fork)){for(const [l,txt] of [[-1.12,s.broken?(lang==="ar"?"طريق مختصر":"SHORTCUT"):(lang==="ar"?"مغلق":"BLOCKED")],[1.12,lang==="ar"?"طريق طويل":"LONG ROUTE"]]){let [x,y,k]=P(c.fork,l);label(x,y-H*.07*k,txt,Math.max(8,13*k),l<0&&s.broken?'#9effe3':'#ffdf9c')}}
 if(s.bridge&&!s.bridge.crossed&&visible(s.bridge.z)){
 const [x,y,k]=P(s.bridge.z,0),u=W*k,open=bridgeOpen(s),angle=s.bridge.waiting?Math.cos(s.bridge.phase)*.9:.9;
 const pp=(l,z)=>P(s.bridge.z+z*Math.cos(angle)+l*11*Math.sin(angle),l*Math.cos(angle)-z/11*Math.sin(angle));
 const deck=[pp(-1.5,-8),pp(1.5,-8),pp(1.5,8),pp(-1.5,8)];
 poly(deck.map(([a,b])=>[a,b+5*k]),'#453024');poly(deck,'#a97c49');
 for(let i=0;i<8;i++){const a=-1.5+i*.375,b=a+.35;poly([pp(a,-7),pp(b,-7),pp(b,7),pp(a,7)],i%2?'#d9b879':'#b68856')}
 for(const l of [-1.5,1.5])line([pp(l,-8),pp(l,8)],'#f3d3a2',Math.max(1,4*k));
 ellipse(x,y-u*.08,Math.max(2,u*.024),Math.max(2,u*.024),open?'#65f6aa':'#fbc16a');
 }
 if(s.flag&&!s.route){const fx=W*.69,fy=H*.30;character("biki",img.biki,fx,fy,W*.15,"wave");line([[fx+W*.08,fy],[fx+W*.08,fy-W*.13]],'#fff1bd',2);poly([[fx+W*.08,fy-W*.13],[fx+W*.19,fy-W*.11+Math.sin(t*8)*3],[fx+W*.08,fy-W*.08]],s.flag==='left'?'#72e2a4':'#ffbb67')}
 if(s.rules&&s.z>=c.trap-88&&s.z<c.trap-48){let [x,y,k]=P(c.trap-38,0);ellipse(x,y-W*k*.17,W*k*.038,W*k*.055,s.bellUsed?'#fff5b0':'#eab34c');ellipse(x,y-W*k*.12,W*k*.053,W*k*.016,'#ffe09b');}
 const objects=[...s.objects].sort((a,b)=>b.z-a.z);
 for(const a of objects){if(a.done||!visible(a.z)||a.kind==='guard'&&s.chase?.active||a.kind==='barrier'&&s.broken)continue;let [x,y,k]=P(a.z,a.l);const u=W*k;
  ellipse(x,y,u*.075,u*.02,'#13303366');
  if(a.kind==='key'){g.save();g.translate(x,y-u*.14+Math.sin(t*4+a.z)*u*.022);g.rotate(Math.sin(t*2)*.35);g.strokeStyle='#ffde66';g.lineWidth=Math.max(1,u*.016);g.shadowColor='#ffb500';g.shadowBlur=12*k;g.beginPath();g.arc(0,-u*.035,u*.028,0,TAU);g.stroke();line([[0,-u*.006],[0,u*.07],[u*.027,u*.07]],'#ffd65c',Math.max(1,u*.018));g.restore()}
  else if(a.kind==='guard'){character("biso",img.biso,x,y,W*k*.33,"wait",0,Math.sin(t*7)*.08);ellipse(x,y,W*k*.08,W*k*.025,'#ffd54b63');if(a.decoy){ellipse(x+W*k*.13,y-W*k*.10,W*k*.03,W*k*.03,'#ffe079');line([[x+W*k*.13,y-W*k*.10],[x+W*k*.18,y-W*k*.04]],'#ffd465',3*k)}}
  else if(a.kind==='log'){poly([[x-u*.105,y],[x+u*.105,y],[x+u*.095,y-u*.05],[x-u*.095,y-u*.05]],'#764629');line([[x-u*.082,y-u*.027],[x+u*.082,y-u*.027]],'#d2a16b',Math.max(1,3*k))}
  else {const h=u*.14;for(let j=-1;j<=1;j++){g.fillStyle='#7b492d';g.fillRect(x+j*u*.07-u*.035,y-h,u*.068,h);line([[x+j*u*.07-u*.025,y-h*.7],[x+j*u*.07+u*.025,y-h*.7]],'#d9aa65',2*k)}if(!s.chase)character("biso",img.biso,x,y-h*.75,u*.30,"idle",0,Math.sin(t*3)*.04)}
 }
 if(s.z<c.trap+25&&s.z>c.trap-150){let z=Math.min(c.trap,s.z+65),l=s.lock??s.x,[x,y,k]=P(z,l);character("koko",img.koko,x+Math.sin(t*5)*6,y-W*k*.42-Math.sin(t*6)*7,W*k*.36,"fly",Math.PI*.25+Math.sin(t*3)*.16,Math.sin(t*5)*.20)}
 function rock(z,l,start){if(l===null||s.z<start||s.z>z+8)return;const f=clamp((s.z-start)/(z-start),0,1),p=P(z,l),[x,y,k]=p;ellipse(x,y,W*k*.09,W*k*.025,'#161e35a6');g.strokeStyle='#ff9d44';g.lineWidth=2;g.beginPath();g.ellipse(x,y,W*k*.10,W*k*.035,0,0,TAU);g.stroke();let yy=y-(1-f)*H*.34;ellipse(x,yy,W*k*.055,W*k*.043,'#575658');ellipse(x-3*k,yy-3*k,W*k*.025,W*k*.017,'#a3a29e')}
 rock(c.trap,s.lock,c.trap-48);if(s.merge&&s.stage===2)rock(s.merge+65,s.extraLock,s.merge+13);
 if(s.broken&&Math.abs(s.z-c.trap)<34){let [x,y,k]=P(c.trap+25,0);for(let i=0;i<9;i++)line([[x+(i-4)*7*k,y-12*k-Math.abs(Math.sin(t*4+i))*20*k],[x+(i-4)*7*k+7*k,y-5*k]],'#e1a265',3*k)}
 if(s.end&&visible(s.end)){let [x,y,k]=P(s.end,0);character("biki",img.biki,x,y,W*k*.35,"celebrate",0,Math.sin(t*3)*.05);line([[x+W*k*.18,y],[x+W*k*.18,y-W*k*.42]],'#d6bc73',3*k);poly([[x+W*k*.18,y-W*k*.42],[x+W*k*.39,y-W*k*.37+Math.sin(t*7)*3],[x+W*k*.18,y-W*k*.32]],'#ff5ba2')}
 if(s.chase?.baitLane!==null&&s.chase?.baitLane!==undefined&&s.z<c.trap+30){const [x,y,k]=P(c.trap,s.chase.baitLane);ellipse(x,y,W*k*.07,W*k*.025,'#ffc86477');ellipse(x,y-W*k*.055,W*k*.022,W*k*.022,'#f1d472');line([[x,y-W*k*.03],[x,y+W*k*.02]],'#ffdc80',3*k)}
 if(s.rain){g.fillStyle="#a1cbe81c";g.fillRect(0,0,W,H);for(let i=0;i<42;i++){let x=(i*61+t*90)%W,y=(i*99+t*450)%H;line([[x,y],[x-8,y+16]],"#c8eaff50",1)}}
 const x=W*.5+s.x*W*.235,ground=H*.87,bounce=s.status==='playing'&&!s.bridge?.waiting?Math.abs(Math.sin(t*12))*5:0,jh=Math.sin(s.jump/.9*Math.PI)*H*.15;
 const pose=pursuitPose(s);
 if(pose.biko.animation==='dash'){for(let i=0;i<6;i++){const xx=x+(i-2.5)*W*.028;line([[xx,ground+5],[xx+(i-2.5)*5,ground+40]],'#b4f8ff80',3)}}
 ellipse(x,ground,W*.105,W*.025,'#101f3365');g.save();if(s.hit&&Math.floor(s.hit*20)%2)g.globalAlpha=.6;const rendered=img.rig?.draw(s,pose.biko,time);if(rendered){const h=W*.45;g.drawImage(rendered,x-h/2,ground-bounce-jh-h*.83,h,h)}else if(img.biko?.width){const im=img.biko,h=W*.29,w=h*im.width/im.height;g.translate(x,ground-bounce-jh);g.rotate(-(s.target-s.x)*.15+Math.sin(t*12)*.024+(pose.biko.animation==='lookBack'?Math.sin(t*6)*.08:0));g.drawImage(im,-w/2,-h,w,h)}g.restore();
 if(pose.biso.visible){const p=s.chase,gap=p.gap,[px,py]=P(s.z-Math.min(18,gap*.5),p.x),h=W*(.16+(.07*(1-Math.min(1,gap/52))))*(p.peek>0?1.15:1);ellipse(px,py,h*.35,h*.07,'#10263c55');character("biso",img.bisoRear??img.biso,px,py-(p.dazed>0?0:Math.abs(Math.sin(t*13))*4),h,p.dazed>0?"stumble":"run",Math.PI,p.dazed>0?-.22:Math.sin(t*12)*.08);if(p.dazed>0){for(let j=0;j<3;j++){const xx=px+Math.cos(t*4+j*2.1)*h*.33,yy=py-h+Math.sin(t*4+j*2.1)*h*.09;ellipse(xx,yy,3,3,'#ffe577')}}}
 g.restore();
}

