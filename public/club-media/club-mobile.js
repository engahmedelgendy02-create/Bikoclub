(() => {
 const root=document.documentElement, bar=document.getElementById('club-pocket-nav');
 const lang=()=>root.lang==='en'?'en':'ar';
 const langMap=(ar,en)=>lang()==='en'?en:ar;
 const page=location.pathname.replace(/\.html$/,'');
 const tabs=[['/club','⌂','النادي','Club'],['/club-biko','◉','بيكو','Biko'],['/club-stories','▤','حكايات','Stories'],['/club-play','◇','العب','Play']];
 function setNav(){
  if(!bar)return;
  bar.setAttribute('aria-label',langMap('تنقّل سريع في النادي','Quick club navigation'));
  const row=bar.querySelectorAll('a');
  tabs.forEach(([route,icon,ar,en],i)=>{row[i].querySelector('.pocket-label').textContent=langMap(ar,en);if(page===route)row[i].setAttribute('aria-current','page');else row[i].removeAttribute('aria-current');});
 }
 const resume=document.getElementById('pocket-resume'), desktopResume=document.getElementById('desktop-resume'),hint=document.getElementById('pocket-progress');
 function suffix(book,n){
  const q=new URLSearchParams();q.set('book',book);if(n>1)q.set('page',String(n));if(lang()==='en')q.set('lang','en');return '?'+q;
 }
 function setResume(){
  if(!resume)return;
  let state=null;try{state=JSON.parse(localStorage.getItem('biko-pocket-last-story-v1')||'null');}catch{}
  const safe=state&& typeof state.book==='string'&&/^[a-z0-9][a-z0-9_-]{0,47}$/i.test(state.book)&&Number.isInteger(state.page)&&state.page>=1&&state.page<=20;
  const titles={oasis:langMap('الواحة السرية','The Secret Oasis'),goldy:langMap('عائلة جولدي','Goldy’s Family')};
  resume.href=safe?'/club-stories.html'+suffix(state.book,state.page):'/club-quests.html'+(lang()==='en'?'?lang=en':'');
  resume.textContent=safe?langMap('كمّل الحكاية','Keep reading'):langMap('ابدأ المغامرة','Start the trail');
  if(hint){hint.hidden=!safe;hint.textContent=safe?(titles[state.book]||langMap('حكايتك الأخيرة','Your last story'))+' · '+langMap('صفحة ','Page ')+new Intl.NumberFormat(lang()).format(state.page):'';}
  if(desktopResume){
   desktopResume.hidden=!safe;desktopResume.href=resume.href;desktopResume.textContent=langMap('كمّل حكايتك من الصفحة اللي وقفت عندها','Continue reading where you left off');
  }
 }
 setNav();setResume();
 new MutationObserver(()=>{setNav();setResume();}).observe(root,{attributes:true,attributeFilter:['lang']});
 addEventListener('pageshow',setResume);
})();
