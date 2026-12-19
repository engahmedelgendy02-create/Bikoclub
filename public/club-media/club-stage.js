import {newMoves} from './biko-acting.mjs';
const id=x=>document.getElementById(x);
const room=id('room-webgl'),roomBtn=id('show-3d'),portBtn=id('open-portal'),dialog=id('portal-dialog');
const portal=id('portal-webgl'),fallback=id('portal-still'),roomFeedback=id('room-3d-status'),portalFeedback=id('portal-feedback');
const portDisplay=id('portal-display'),portalVoice=id('portal-speak'),portalSize=id('portal-size'),video=id('move-video'),audio=id('voice-player');
const left=id('turn-left'),right=id('turn-right'),portalVideo=id('portal-video'),roomIntro=id('room-intro-fallback');
let engine=null,inflight=null,wantedRoom=false,mode='off',draw=0,last=0,orbit=0,pitch=0,ticket=0,cleanup=null,drag=null,gesture=null,roomFailed=false;
const zoomInput=id('biko-zoom'),zoomOutput=id('zoom-value'),zo=id('zoom-out'),zi=id('zoom-in');
const stageArea=id('room-stage-column');
const ZOOM_KEY='biko-room-display-size-v1';
let roomZoom=.80;
if(zoomInput){
 // Never replace a stored preference, including an explicit 80%.
 if(matchMedia('(max-width: 480px)').matches)zoomInput.value='75';
 try{const saved=Number(localStorage.getItem(ZOOM_KEY));if(saved>=55&&saved<=105)zoomInput.value=String(saved);}catch{}
 const apply=(save=true)=>{
  const n=Number(zoomInput.value);
  roomZoom=n/100;zoomOutput.textContent=n+'%';
  zo.disabled=n<=55;zi.disabled=n>=105;
  room.parentElement.style.setProperty('--biko-room-size',String(roomZoom));
  if(save)try{localStorage.setItem(ZOOM_KEY,String(n));}catch{}
 };
 zo.addEventListener('click',()=>{zoomInput.stepDown();apply()});
 zi.addEventListener('click',()=>{zoomInput.stepUp();apply()});
 zoomInput.addEventListener('input',()=>apply());apply(false);
}
function showStage(){
 if(!stageArea)return;
 const b=room.parentElement.getBoundingClientRect();
 if(b.top<4||b.bottom>innerHeight-50)stageArea.scrollIntoView({block:'start',behavior:'instant'});
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let preferCpu=matchMedia('(max-width: 760px), (pointer:coarse)').matches;
const tr=(a,e)=>document.documentElement.lang==='en'?e:a;
const moves=new Set(['wave','bow','look','cheer','ready']);
function motionFallback(name){if(!moves.has(name))return;video.src='/club-media/biko-move-'+name+'.mp4';video.muted=true;video.hidden=false;video.controls=false;id('close-move').hidden=false;rockStatus();video.play().catch(()=>{video.controls=true;});}
function rockStatus(){msg(roomFeedback,'عرض فيديو للحركة لأن المتصفح لا يشغّل 3D المباشر.','Showing a recording because live 3D is unavailable in this browser.');}
function msg(el,ar,en){el.textContent=tr(ar,en);}
function closeFrame(){if(draw){cancelAnimationFrame(draw);draw=0;}}
function delayRelease(){clearTimeout(cleanup);cleanup=setTimeout(()=>{
 if(mode==='off'&&engine){engine.dispose();engine=null;}
},15000);}
function modeSet(next){
 mode=next;room.hidden=next!=='room';portal.hidden=next!=='portal';fallback.hidden=next==='portal';
 roomBtn.setAttribute('aria-pressed',String(next==='room'));left.hidden=right.hidden=next!=='room';
 if(next==='portal'){portalVideo.pause();portalVideo.hidden=true;}
 roomIntro.hidden=next==='room';
 if(next==='off'){closeFrame();delayRelease();}
 else{clearTimeout(cleanup);if(!draw)draw=requestAnimationFrame(frame);}
}
function frame(t){
 if(mode==='off'||document.hidden||!engine){draw=0;return;}
 draw=requestAnimationFrame(frame);
 if(t-last<(mode==='portal'?60:39))return;last=t;
 try {engine.render({mode,host:mode==='portal'?portal:room,time:t/1000,audio,orbit,pitch,gesture:gesture&&{name:gesture.name,elapsed:(performance.now()-gesture.start)/1000},reduced:reduced.matches,size:Number(portalSize.value)/100,zoom:roomZoom});}
 catch{lost();}
}
function lost(){
 const was=mode;const old=engine;engine=null;modeSet('off');old?.dispose();
 if(old&&old.kind!=='cpu'){preferCpu=true;if(was==='portal'&&dialog.open){allow('portal');return;}if(wantedRoom&&!dialog.open){allow('room');return;}}
 if(was==='portal'||dialog.open)msg(portalFeedback,'التشغيل المباشر مش متاح هنا. ده عرض ثابت للهرم.','Live 3D isn’t available here. Showing a still pyramid preview.');
 else {roomFailed=true;roomIntro.hidden=false;msg(roomFeedback,'توقّف المجسّم في هذا المتصفح. ما زالت الحكاية واللعبة متاحتين.','3D stopped in this browser. The story and game still work.');}
}
async function getEngine(){
 if(engine)return engine;
 if(!inflight)inflight=(async()=>{
  if(!preferCpu)try{
   const m=await import('./club-stage-renderer.bundle.mjs');
   return await m.createBikoRenderer({onLost:lost});
  }catch{preferCpu=true;}
  const m=await import('./biko-cpu-renderer.mjs');
  return await m.createBikoCpuRenderer({onLost:lost});
 })().then(r=>{engine=r;if(mode==='off')delayRelease();return r;}).finally(()=>inflight=null);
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
   const host=target==='portal'?portal:room;host.hidden=false;host.dataset.renderer=engine.kind||'webgl';
   engine.render({mode:target,host,time:performance.now()/1000,audio,orbit,pitch,gesture:gesture&&{name:gesture.name,elapsed:(performance.now()-gesture.start)/1000},reduced:reduced.matches,size:Number(portalSize.value)/100,zoom:roomZoom});
  }catch(e){throw e}
  modeSet(target);
  if(target==='room'){roomFailed=false;if(gesture)gesture.start=performance.now();}
  if(target==='room')msg(roomFeedback,'اسحب بيكو يمينًا ويسارًا أو أعلى وأسفل.','Drag Biko left, right, up, or down.');
  else msg(portalFeedback,'٤ زوايا للمجسّم نفسه. جرّبها على هرمك الفعلي.','Four views of the same model. Test on your physical pyramid.');
 }catch(e){
  if(req!==ticket)return;modeSet('off');
  if(target==='portal')msg(portalFeedback,'العرض المباشر مش متاح. دي معاينة ثابتة للهرم.','Live 3D is unavailable. This is a still preview for the pyramid.');
  else {
   wantedRoom=false;
   roomFailed=true;roomIntro.hidden=false;
   msg(roomFeedback,'العرض الثلاثي الأبعاد غير متاح في هذا المتصفح. يمكنك مشاهدة فيديو التعريف أو الحركات المسجّلة.','Live 3D isn’t available in this browser. The intro and recorded moves still work.');
   if(gesture?.recorded)motionFallback(gesture.name);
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
 audio.pause();video.src='/club-media/room-story-intro-'+tr('ar','en')+'.mp4';video.muted=false;video.hidden=false;video.controls=false;id('close-move').hidden=false;
 video.play().catch(()=>video.controls=true);
});
document.addEventListener('biko-gesture',e=>{
 const recorded=moves.has(e.detail);
 if(!recorded&&!newMoves.has(e.detail))return;
 if(!dialog.open)showStage();
 document.querySelectorAll('[data-gesture]').forEach(b=>b.classList.toggle('selected-motion',b.dataset.gesture===e.detail));
 gesture={name:e.detail,start:performance.now(),recorded};
 if(!dialog.open&&roomFailed){if(recorded)motionFallback(e.detail);else msg(roomFeedback,'تحتاج هذه الحركة إلى تشغيل مجسّم بيكو.','This move requires live 3D.');return;}
 if(!dialog.open&&mode==='off'){wantedRoom=true;allow('room');}
});
document.querySelector('[data-act="intro"]')?.addEventListener('click',()=>{
 if(dialog.open)return;
 showStage();
 if(roomFailed){roomIntro.click();return;}
 if(mode==='room')return;
 gesture={name:'wave',start:performance.now()};wantedRoom=true;allow('room');
});
document.querySelector('[data-act="dance"]')?.addEventListener('click',()=>{showStage();video.muted=true;},true);
document.querySelectorAll('[data-act]:not([data-act="dance"])').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.act!=='intro'&&wantedRoom&&!dialog.open&&mode==='off'&&!roomFailed)allow('room');}));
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
room.style.touchAction='none';
const limitPitch=value=>Math.max(-.55,Math.min(.55,value));
room.addEventListener('pointerdown',e=>{
 if(mode!=='room'||!e.isPrimary||e.button!==0)return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};room.setPointerCapture?.(e.pointerId);
});
room.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 orbit+=(e.clientX-drag.x)*.017;pitch=limitPitch(pitch+(e.clientY-drag.y)*.012);
 drag.x=e.clientX;drag.y=e.clientY;
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])room.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null;});
room.addEventListener('keydown',e=>{
 if(mode!=='room')return;
 if(e.key==='ArrowLeft')orbit-=Math.PI/12;
 else if(e.key==='ArrowRight')orbit+=Math.PI/12;
 else if(e.key==='ArrowUp')pitch=limitPitch(pitch-.18);
 else if(e.key==='ArrowDown')pitch=limitPitch(pitch+.18);
 else if(e.key==='Home'){orbit=0;pitch=0;}
 else return;
 e.preventDefault();
});
video.addEventListener('play',()=>{if(mode==='room'){++ticket;modeSet('off');roomFeedback.textContent='';}});
video.addEventListener('ended',()=>{if(wantedRoom&&!dialog.open&&!roomFailed)allow('room');});
id('close-move').addEventListener('click',()=>{if(wantedRoom&&!dialog.open&&!roomFailed)allow('room');});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){closeFrame();return;}
 if(mode!=='off'&&!draw)draw=requestAnimationFrame(frame);
});

if(!reduced.matches&&navigator.connection?.saveData!==true){
 const reveal=()=>{if(!wantedRoom&&!dialog.open&&video.hidden&&!document.hidden){wantedRoom=true;allow('room');}};
 if('requestIdleCallback' in window)window.requestIdleCallback(reveal,{timeout:1000});else setTimeout(reveal,180);
}
