const $=q=>document.querySelector(q);
const tr=(a,e)=>document.documentElement.lang==='en'?e:a;
const p=document.getElementById('biko-tour'),open=$('#biko-tour-start'),close=$('#biko-tour-close'),host=$('#biko-tour-model'),poster=$('#biko-tour-poster'),voice=$('#biko-tour-voice');
const prev=$('#biko-tour-prev'),next=$('#biko-tour-next'),visit=$('#biko-tour-visit'),talk=$('#biko-tour-talk');
const steps=[
 {target:'#tour-room',href:'/club-biko.html',k:'tour-room',title:['غرفة بيكو','Biko’s room'],text:['هذه غرفتي! اضغط هنا لتقابلني وتسمع صوتي.','This is my room! Tap here to meet me and hear my voice.']},
 {target:'#tour-stories',href:'/club-stories.html',k:'tour-stories',title:['رفّ الحكايات','The story shelf'],text:['هنا رفّ الحكايات. افتح كتابًا، وتأمّل الصور، واقلب الصفحات!','Here’s the story shelf. Open a book, look at the pictures, and turn the pages!']},
 {target:'#tour-play',href:'/club-play.html',k:'tour-play',title:['جزيرة اللعب','Play island'],text:['هنا جزيرة اللعب! لوّن بيكو، أو ابحث عن الصور المتشابهة.','This is play island! Color Biko, or find the matching pictures.']},
];
let i=0,render=null,loading=null,no3d=false,raf=0,last=0,highlight=null,start=0,closed=true;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function frame(t){
 if(closed||document.hidden||!render){raf=0;return}
 raf=requestAnimationFrame(frame);if(t-last<75)return;last=t;
 try{render.render({mode:'room',host,time:t/1000,audio:voice,orbit:i===0?.08:i===1?-.42:.38,reduced:reduced.matches,compact:true,gesture:{name:'guide',elapsed:(t-start)/1000}});}
 catch{fallback();}
}
function fallback(){const old=render;render=null;no3d=true;host.hidden=true;poster.hidden=false;old?.dispose();}
async function show3d(){
 if(no3d||render)return;
 if(!loading)loading=(async()=>{
   if(!matchMedia('(max-width:760px), (pointer:coarse)').matches)try{
    const m=await import('./club-stage-renderer.bundle.mjs');return await m.createBikoRenderer({onLost:fallback});
   }catch{}
   const m=await import('./biko-cpu-renderer.mjs');return await m.createBikoCpuRenderer({onLost:fallback});
 })().finally(()=>{loading=null});
 try {const r=await loading;if(closed){r.dispose();return;}render=r;host.hidden=false;poster.hidden=true;if(!raf)raf=requestAnimationFrame(frame);}
 catch{fallback();}
}
function play(){
 const s=steps[i];voice.pause();voice.src='/club-media/biko-'+s.k+'-'+tr('ar','en')+'.mp3';voice.play().catch(()=>{});
}
function update(go=false){
 const s=steps[i];highlight?.classList.remove('tour-highlight');highlight=$(s.target);highlight?.classList.add('tour-highlight');
 $('#biko-tour-title').textContent=tr(...s.title);$('#biko-tour-line').textContent=tr(...s.text);
 $('#biko-tour-progress').textContent=(i+1)+' / '+steps.length;
 prev.disabled=i===0;next.textContent=i===steps.length-1?tr('إنهاء الجولة','Finish tour'):tr('التالي','Next');visit.href=s.href;
 start=performance.now();
 if(go)highlight?.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
}
function finish(){
 if(closed)return;closed=true;p.hidden=true;voice.pause();highlight?.classList.remove('tour-highlight');
 const r=render;render=null;r?.dispose();host.hidden=true;poster.hidden=false;
 open.setAttribute('aria-expanded','false');open.focus({preventScroll:true});
}
open.addEventListener('click',()=>{
 if(!closed){finish();return;}closed=false;i=0;p.hidden=false;open.setAttribute('aria-expanded','true');update(true);close.focus({preventScroll:true});play();show3d();
});
close.addEventListener('click',finish);
prev.addEventListener('click',()=>{if(i>0){i--;update(true);play();}});
next.addEventListener('click',()=>{if(i===steps.length-1)finish();else{i++;update(true);play();}});
talk.addEventListener('click',play);document.addEventListener('keydown',e=>{if(e.key==='Escape')finish();});
document.querySelector('[data-lang]').addEventListener('click',()=>{if(!closed){voice.pause();update();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)voice.pause();else if(!closed&&!raf&&render)raf=requestAnimationFrame(frame);});
