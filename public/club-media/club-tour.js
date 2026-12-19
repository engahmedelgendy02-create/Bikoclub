const $=q=>document.querySelector(q);
const tr=(a,e)=>document.documentElement.lang==='en'?e:a;
const p=document.getElementById('biko-tour'),open=$('#biko-tour-start'),close=$('#biko-tour-close'),host=$('#biko-tour-model'),poster=$('#biko-tour-poster'),voice=$('#biko-tour-voice');
const prev=$('#biko-tour-prev'),next=$('#biko-tour-next'),visit=$('#biko-tour-visit'),talk=$('#biko-tour-talk');
const steps=[
 {target:'#tour-room',href:'/club-biko.html',k:'tour-room',title:['غرفة بيكو','Biko’s room'],text:['هذه غرفتي! اضغط هنا لتقابلني وتسمع صوتي.','This is my room! Tap here to meet me and hear my voice.']},
 {target:'#tour-stories',href:'/club-stories.html',k:'tour-stories',title:['رفّ الحكايات','The story shelf'],text:['هنا رفّ الحكايات. افتح كتابًا، وتأمّل الصور، واقلب الصفحات!','Here’s the story shelf. Open a book, look at the pictures, and turn the pages!']},
 {target:'#tour-play',href:'/club-arcade.html',k:'tour-play',title:['جزيرة اللعب','Play island'],text:['هنا جزيرة اللعب! لوّن بيكو، أو ابحث عن الصور المتشابهة.','This is play island! Color Biko, or find the matching pictures.']},
];
let i=0,render=null,loading=null,no3d=false,raf=0,last=0,highlight=null,start=0,closed=true;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const figure=host.parentElement;
let from=null,pos=null,walkAt=0,walkMs=0;
const cap=(v,a,b)=>Math.min(Math.max(v,a),Math.max(a,b));
function anchor(){
 const r=highlight?.getBoundingClientRect(),w=figure.offsetWidth||132,h=figure.offsetHeight||153;
 const W=document.documentElement.clientWidth,H=document.documentElement.clientHeight;
 if(!r)return [Math.max(8,(W-w)/2),Math.max(8,H*.35-h/2)];
 const left=r.left-w-5,right=r.right+5;
 const x=left>7&&(i%2===0||right+w>W-7)?left:right+w<W-7?right:i%2===0?r.left+w*.08:r.right-w*1.08;
 return [cap(x,7,W-w-7),cap(r.top+r.height*.64-h*.82,8,Math.min(H-h-8,p.getBoundingClientRect().top-h-6))];
}
function frame(t){
 if(closed||document.hidden||!render){raf=0;return;}
 raf=requestAnimationFrame(frame);
 const movingAllowed=!reduced.matches;
 p.classList.toggle('tour-walking',movingAllowed);
 let walking=false,orbit=.08,elapsed=0;
 if(movingAllowed){
  const end=anchor();if(!pos)pos=end;
  const k=from?cap((t-walkAt)/walkMs,0,1):1,u=k*k*(3-2*k);
  const dx=from?end[0]-from[0]:0;
  walking=!!from&&k<1;
  pos=walking?[from[0]+dx*u,from[1]+(end[1]-from[1])*u]:end;
  if(!walking)from=null;
  elapsed=Math.max(0,(t-walkAt)/1000);
  orbit=walking?-Math.sign(dx||1)*.94:.08;
  figure.style.transform='translate3d('+Math.round(pos[0])+'px,'+Math.round(pos[1])+'px,0)';
 }else{figure.style.removeProperty('transform');from=pos=null;}
 if(t-last<65)return;last=t;
 try{render.render({mode:'room',host,time:t/1000,audio:voice,orbit,reduced:reduced.matches,compact:true,gesture:walking?{name:'walk',elapsed,duration:walkMs/1000}:{name:'guide',elapsed:(t-start)/1000}});}catch{fallback();}
}
function clearWalk(){p.classList.remove('tour-walking');figure.style.removeProperty('transform');from=pos=null;}
function fallback(){clearWalk();const old=render;render=null;no3d=true;host.hidden=true;poster.hidden=false;old?.dispose();}
async function show3d(){
 if(no3d||render)return;
 if(!loading)loading=(async()=>{
   const m=await import('./biko-cpu-renderer.mjs');return await m.createBikoCpuRenderer({onLost:fallback});
 })().finally(()=>{loading=null});
 try {const r=await loading;if(closed){r.dispose();return;}render=r;host.hidden=false;poster.hidden=true;if(!raf)raf=requestAnimationFrame(frame);}
 catch{fallback();}
}
function play(){
 const s=steps[i];voice.pause();voice.src='/club-media/biko-'+s.k+'-'+tr('ar','en')+'.mp3';voice.play().catch(()=>{});
}
function update(go=false){
 if(go&&pos&&!reduced.matches){from=pos.slice();walkAt=performance.now();walkMs=matchMedia('(max-width:760px)').matches?920:1120;}
 const s=steps[i];highlight?.classList.remove('tour-highlight');highlight=$(s.target);highlight?.classList.add('tour-highlight');
 $('#biko-tour-title').textContent=tr(...s.title);$('#biko-tour-line').textContent=tr(...s.text);
 $('#biko-tour-progress').textContent=(i+1)+' / '+steps.length;
 prev.disabled=i===0;next.textContent=i===steps.length-1?tr('إنهاء الجولة','Finish tour'):tr('التالي','Next');visit.href=s.href;
 start=performance.now();
 if(go)highlight?.scrollIntoView({block:'center',behavior:reduced.matches?'auto':'smooth'});
}
function finish(){
 if(closed)return;clearWalk();closed=true;p.hidden=true;voice.pause();highlight?.classList.remove('tour-highlight');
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
