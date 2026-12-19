const id=x=>document.getElementById(x);
const room=id('room-webgl'),roomBtn=id('show-3d'),portBtn=id('open-portal'),dialog=id('portal-dialog');
const portal=id('portal-webgl'),fallback=id('portal-still'),roomFeedback=id('room-3d-status'),portalFeedback=id('portal-feedback');
const portDisplay=id('portal-display'),portalVoice=id('portal-speak'),portalSize=id('portal-size'),video=id('move-video'),audio=id('voice-player');
const left=id('turn-left'),right=id('turn-right'),portalVideo=id('portal-video'),roomIntro=id('room-intro-fallback');
let engine=null,inflight=null,wantedRoom=false,mode='off',draw=0,last=0,orbit=0,ticket=0,cleanup=null,drag=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tr=(a,e)=>document.documentElement.lang==='en'?e:a;
function msg(el,ar,en){el.textContent=tr(ar,en);}
function closeFrame(){if(draw){cancelAnimationFrame(draw);draw=0;}}
function delayRelease(){clearTimeout(cleanup);cleanup=setTimeout(()=>{
 if(mode==='off'&&engine){engine.dispose();engine=null;}
},15000);}
function modeSet(next){
 mode=next;room.hidden=next!=='room';portal.hidden=next!=='portal';fallback.hidden=next==='portal';
 roomBtn.setAttribute('aria-pressed',String(next==='room'));left.hidden=right.hidden=next!=='room';
 if(next==='portal'){portalVideo.pause();portalVideo.hidden=true;}
 if(next==='room')roomIntro.hidden=true;
 if(next==='off'){closeFrame();delayRelease();}
 else{clearTimeout(cleanup);if(!draw)draw=requestAnimationFrame(frame);}
}
function frame(t){
 if(mode==='off'||document.hidden||!engine){draw=0;return;}
 draw=requestAnimationFrame(frame);
 if(t-last<(mode==='portal'?60:39))return;last=t;
 try {engine.render({mode,host:mode==='portal'?portal:room,time:t/1000,audio,orbit,reduced:reduced.matches,size:Number(portalSize.value)/100});}
 catch{lost();}
}
function lost(){
 const was=mode;const old=engine;engine=null;modeSet('off');old?.dispose();
 if(was==='portal'||dialog.open)msg(portalFeedback,'التشغيل المباشر مش متاح هنا. ده عرض ثابت للهرم.','Live 3D isn’t available here. Showing a still pyramid preview.');
 else {roomIntro.hidden=document.documentElement.lang==='en';msg(roomFeedback,'المجسّم وقف على المتصفح ده. الحكاية واللعبة شغّالين.','3D stopped in this browser. The story and game still work.');}
}
async function getEngine(){
 if(engine)return engine;
 if(!inflight)inflight=import('./club-stage-renderer.bundle.mjs').then(m=>m.createBikoRenderer({onLost:lost})).then(r=>{engine=r;if(mode==='off')delayRelease();return r;}).finally(()=>inflight=null);
 return inflight;
}
async function allow(target){
 const req=++ticket;
 const label=target==='portal'?portalFeedback:roomFeedback;
 msg(label,'لحظة… بنفتح مجسّم بيكو.','Opening Biko’s 3D model…');
 let timer;
 try{
  await Promise.race([getEngine(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),10500)})]);
  if(req!==ticket||(target==='portal'&&!dialog.open)||(target==='room'&&!wantedRoom))return;
  try {
   const host=target==='portal'?portal:room;host.hidden=false;
   engine.render({mode:target,host,time:performance.now()/1000,audio,orbit,reduced:reduced.matches,size:Number(portalSize.value)/100});
  }catch(e){throw e}
  modeSet(target);
  if(target==='room')msg(roomFeedback,'اسحب بيكو يمين أو شمال عشان تلفّه.','Drag Biko left or right to turn him.');
  else msg(portalFeedback,'٤ زوايا للمجسّم نفسه. جرّبها على هرمك الفعلي.','Four views of the same model. Test on your physical pyramid.');
 }catch(e){
  if(req!==ticket)return;modeSet('off');
  if(target==='portal')msg(portalFeedback,'العرض المباشر مش متاح. دي معاينة ثابتة للهرم.','Live 3D is unavailable. This is a still preview for the pyramid.');
  else {
   wantedRoom=false;
   roomIntro.hidden=document.documentElement.lang==='en';
   msg(roomFeedback,'3D مش متاح على المتصفح ده. الحكاية واللعبة شغّالين.','3D isn’t available in this browser. The story and game still work.');
  }
 }finally{clearTimeout(timer);}
}
roomBtn.addEventListener('click',()=>{
 if(mode==='room'||wantedRoom){wantedRoom=false;++ticket;modeSet('off');roomFeedback.textContent='';return;}
 wantedRoom=true;allow('room');
});
portBtn.addEventListener('click',()=>{
 ++ticket;modeSet('off');roomFeedback.textContent='';portalVideo.pause();portalVideo.hidden=true;dialog.showModal();allow('portal');id('portal-close').focus();
});
id('portal-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{
 ++ticket;modeSet('off');portalVideo.pause();portalVideo.hidden=true;audio.pause();portalFeedback.textContent='';if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
 if(wantedRoom)allow('room');portBtn.focus();
});
function endPortalRecording(){portalVideo.hidden=true;fallback.hidden=mode==='portal';}
portalVideo.addEventListener('ended',endPortalRecording);portalVideo.addEventListener('error',endPortalRecording);
portalVoice.addEventListener('click',()=>{
 if(mode==='portal'||document.documentElement.lang==='en'){document.querySelector('[data-act="intro"]')?.click();return;}
 audio.pause();portalVideo.src='/club-media/portal-intro-ar.mp4';fallback.hidden=true;portalVideo.hidden=false;portalVideo.controls=false;
 msg(portalFeedback,'تسجيل من أربع زوايا، مش عرض 3D مباشر.','Prerecorded four-view clip, not live 3D.');
 portalVideo.play().catch(()=>{portalVideo.controls=true;});
});
roomIntro.addEventListener('click',()=>{
 audio.pause();video.src='/club-media/room-intro-ar.mp4';video.muted=false;video.hidden=false;video.controls=false;id('close-move').hidden=false;
 video.play().catch(()=>video.controls=true);
});
document.querySelector('[data-act="dance"]')?.addEventListener('click',()=>{video.muted=true;},true);
document.querySelectorAll('[data-act]:not([data-act="dance"])').forEach(b=>b.addEventListener('click',()=>{if(wantedRoom&&!dialog.open&&mode==='off')allow('room');}));
id('portal-full').addEventListener('click',()=>{
 const surface=dialog.querySelector('.portal-shell');
 if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});return;}
 if(surface.requestFullscreen)surface.requestFullscreen().catch(()=>msg(portalFeedback,'على الموبايل لفّ الشاشة واستخدم العرض اللي قدامك.','Rotate your phone if full screen is unavailable.'));
 else msg(portalFeedback,'على الموبايل لفّ الشاشة واستخدم العرض اللي قدامك.','Rotate your phone if full screen is unavailable.');
});
portalSize.addEventListener('input',()=>{
 const f=Number(portalSize.value)/93;portalVideo.style.transform='scale('+f+')';
 fallback.querySelectorAll('img').forEach(x=>{x.style.width=25.5*f+'%';x.style.height=25.5*f+'%';});
});
left.addEventListener('click',()=>orbit-=Math.PI/5);
right.addEventListener('click',()=>orbit+=Math.PI/5);
room.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,active:e.pointerType==='mouse'};if(drag.active)room.setPointerCapture?.(e.pointerId);});
room.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.active){if(Math.abs(e.clientY-drag.y)>8&&Math.abs(e.clientY-drag.y)>Math.abs(e.clientX-drag.x)){drag=null;return;}if(Math.abs(e.clientX-drag.x)<7)return;drag.active=true;room.setPointerCapture?.(e.pointerId);}
 orbit+=(e.clientX-drag.x)*.017;drag.x=e.clientX;
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])room.addEventListener(ev,()=>drag=null);
video.addEventListener('play',()=>{if(mode==='room'){++ticket;modeSet('off');roomFeedback.textContent='';}});
video.addEventListener('ended',()=>{if(wantedRoom&&!dialog.open)allow('room');});
id('close-move').addEventListener('click',()=>{if(wantedRoom&&!dialog.open)allow('room');});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){closeFrame();return;}
 if(mode!=='off'&&!draw)draw=requestAnimationFrame(frame);
});
