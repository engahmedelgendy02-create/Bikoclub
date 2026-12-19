(() => {
 const intro=document.getElementById('club-opening'),video=document.getElementById('club-opening-video');
 const first=document.getElementById('club-brand-replay'),skip=document.getElementById('club-opening-skip'),sound=document.getElementById('club-opening-sound');
 if(!intro||!video)return;
 let timer, prior;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const tr=(ar,en)=>document.documentElement.lang==='en'?en:ar;
 function close(){if(!intro.open)return;intro.close();}
 intro.addEventListener('close',()=>{clearTimeout(timer);video.pause();prior?.focus?.({preventScroll:true});});
 function play(manual=false){
  if(intro.open)return;
  prior=document.activeElement;
  try{sessionStorage.setItem('biko-logo-seen-v3','1');}catch{}
  video.muted=true;sound.textContent=tr('تشغيل الصوت','Play sound');
  video.src='/club-media/club-brand-intro-official.mp4';
  intro.showModal();skip.focus({preventScroll:true});
  timer=setTimeout(close,6600);
  if(!manual&&reduced.matches){close();return;}
  video.play().catch(()=>{if(!manual){close();return;} video.controls=true;});
 }
 video.addEventListener('ended',close);video.addEventListener('error',close);
 skip.addEventListener('click',close);
 sound.addEventListener('click',()=>{video.muted=!video.muted;if(video.paused)video.play().catch(()=>{});sound.textContent=video.muted?tr('تشغيل الصوت','Play sound'):tr('كتم الصوت','Mute');});
 first?.addEventListener('click',()=>play(true));
 let unseen=false;try{unseen=!sessionStorage.getItem('biko-logo-seen-v3');}catch{}
 if(unseen&&!reduced.matches)play();
})();
