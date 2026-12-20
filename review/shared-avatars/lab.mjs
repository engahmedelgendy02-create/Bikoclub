import {Scene,Color,PerspectiveCamera,WebGLRenderer,HemisphereLight,DirectionalLight,Mesh,MeshStandardMaterial,CylinderGeometry,Vector3} from 'three';
import {CATALOG,MOTIONS} from './poses.mjs';
import {loadManifest,modelEntry,loadRig} from './rig.mjs';
const $=id=>document.getElementById(id);
const words={
 en:{title:'BIKO Motion Review',lang:'العربية',notice:'Review only • Original existing Biko rig. Face and motion quality have not been approved.',characterLabel:'Character',categoryLabel:'Motion category',motionLabel:'Motion',speedLabel:'Playback speed',reduceLabel:'Reduced movement',loopLabel:'Repeat one-shot motions',description:'These are authored joint and facial profiles, not imported motion-capture clips. Visual assessment is required for every character.',race:'Turbo Clash',castle:'Castle Keys',loading:'Loading existing model…',missing:'Awaiting approved rig. No substitute model is shown.',error:'3D preview unavailable. Try a WebGL-enabled browser.',pause:'Pause',play:'Play',replay:'Replay',front:'Front',side:'Side',rear:'Rear',threequarter:'3/4',all:'All categories',rest:'Rest',vehicle:'Vehicle',movement:'Movement',reaction:'Reactions',social:'Social',learning:'Learning',interaction:'Interaction',bones:'mapped bones',morphs:'facial morphs',profiles:'procedural profiles',looping:'Loop',oneshot:'One-shot',characterNames:{biko:'Biko',bika:'Bika',biki:'Biki',biso:'Biso',koko:'Koko',petra:'Petra'}},
 ar:{title:'مراجعة حركات بيكو',lang:'English',notice:'نسخة للمراجعة فقط • مجسّم بيكو الأصلي المتاح. لم تُعتمد جودة الوجه والحركات بعد.',characterLabel:'الشخصية',categoryLabel:'فئة الحركة',motionLabel:'الحركة',speedLabel:'سرعة العرض',reduceLabel:'تقليل مقدار الحركة',loopLabel:'تكرار الحركات المنفردة',description:'هذه حركات برمجية للمفاصل وتعابير الوجه، وليست مقاطع التقاط حركة مستوردة. يلزم مراجعة المظهر لكل شخصية.',race:'سباق توربو',castle:'مفاتيح القلعة',loading:'جارٍ تحميل المجسّم المتاح…',missing:'في انتظار مجسّم الشخصية المعتمد. لن نعرض مجسّمًا بديلًا.',error:'العرض ثلاثي الأبعاد غير متاح. جرّب متصفحًا يدعم WebGL.',pause:'إيقاف مؤقت',play:'تشغيل',replay:'إعادة',front:'أمام',side:'جانب',rear:'خلف',threequarter:'¾',all:'كل الفئات',rest:'راحة',vehicle:'قيادة',movement:'تنقّل',reaction:'ردود فعل',social:'تفاعل اجتماعي',learning:'تعلّم',interaction:'تفاعل مع الأشياء',bones:'مفصلًا مربوطًا',morphs:'تعبيرًا للوجه',profiles:'حركة برمجية',looping:'متكررة',oneshot:'منفردة',characterNames:{biko:'بيكو',bika:'بيكا',biki:'بيكي',biso:'بيسو',koko:'كوكو',petra:'بترا'}}
};
let language='en',manifest=null,renderer,scene,camera,rig=null,abort=null,generation=0,loading=false,motion='idle',running=true,elapsed=0,totalTime=0,view='front',restart=true,oldTime=null,frame=0,notice='loading';
const messages=(name)=>{notice=name;$('message').hidden=!name;$('message').textContent=name?words[language][name]:''};
function rebuildOptions(){
 const t=words[language],category=$('category').value||'all';
 $('category').replaceChildren(...['all',...new Set(MOTIONS.map(id=>CATALOG[id].category))].map(id=>new Option(t[id],id)));
 $('category').value=category;
 const names=MOTIONS.filter(id=>category==='all'||CATALOG[id].category===category);
 if(!names.includes(motion))motion=names[0];$('motion').replaceChildren(...names.map(id=>new Option(CATALOG[id][language],id)));$('motion').value=motion;
 for(const opt of $('character').options)opt.textContent=t.characterNames[opt.value];
}
function format(){
 const t=words[language];document.documentElement.lang=language;document.documentElement.dir=language==='ar'?'rtl':'ltr';document.title=t.title;
 for(const id of ['title','lang','notice','characterLabel','categoryLabel','motionLabel','speedLabel','reduceLabel','loopLabel','description','replay'])$(id).textContent=t[id];
 for(const b of $('views').querySelectorAll('button'))b.textContent=t[b.dataset.view];
 $('toggle').textContent=running?t.pause:t.play;messages(notice);rebuildOptions();status();
}
function status(){
 const t=words[language];$('stats').textContent=rig?MOTIONS.length+' '+t.profiles+' • '+rig.stats.bones.length+' '+t.bones+' • '+rig.stats.morphs.length+' '+t.morphs+' • '+(CATALOG[motion].loop?t.looping:t.oneshot):'';
 $('toggle').disabled=$('replay').disabled=!rig;
}
function reset(){elapsed=0;restart=true;running=true;$('toggle').textContent=words[language].pause;status()}
async function choose(){
 const id=$('character').value,task=++generation;abort?.abort();abort=new AbortController();rig?.dispose();rig=null;status();messages('loading');
 try{
  manifest??=await loadManifest(new URL('./manifest.json',import.meta.url));if(task!==generation)return;
  const entry=modelEntry(manifest,id);if(!entry){messages('missing');return}
  const next=await loadRig(entry,abort.signal);if(task!==generation){next.dispose();return}
  rig=next;scene.add(rig.root);messages(null);reset();
 }catch(e){if(task===generation)messages('error')}
}
function render(ts){
 frame=requestAnimationFrame(render);
 const dt=oldTime===null?0:Math.min(.06,Math.max(0,(ts-oldTime)/1000));oldTime=ts;if(!renderer)return;
 const stage=$('stage'),w=stage.clientWidth,h=stage.clientHeight;if(w<1||h<1)return;
 if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h||camera.aspect!==w/h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 const angles={front:0,side:Math.PI/2,rear:Math.PI,threequarter:Math.PI/4};let a=angles[view];camera.position.set(Math.sin(a)*2.25,.77,Math.cos(a)*2.25);camera.lookAt(new Vector3(0,.52,0));
 if(rig){
  const m=CATALOG[motion],speed=Number($('speed').value);
  const wasRunning=running;if(running){totalTime+=dt*speed;elapsed+=dt*speed}
  if(!m.loop&&elapsed>=m.duration){if($('loop').checked){elapsed=0;restart=true}else{elapsed=m.duration;running=false;$('toggle').textContent=words[language].play}}
  if(wasRunning||restart)rig.update(motion,totalTime,motion.endsWith('Left')?-1:motion.endsWith('Right')?1:0,{restart,autoLand:false,reduced:$('reduce').checked});
  restart=false;
  $('phase').textContent=(m.loop?elapsed%m.duration:elapsed).toFixed(2)+' / '+m.duration.toFixed(2)+' s';$('progress').value=m.loop?(elapsed%m.duration)/m.duration:elapsed/m.duration;
 }
 renderer.render(scene,camera);
}
$('lang').onclick=()=>{language=language==='en'?'ar':'en';format()};
$('character').onchange=choose;
$('category').onchange=()=>{rebuildOptions();reset()};
$('motion').onchange=()=>{motion=$('motion').value;reset()};
$('toggle').onclick=()=>{if(!rig)return;if(!running&& !CATALOG[motion].loop&&elapsed>=CATALOG[motion].duration)reset();else running=!running;$('toggle').textContent=running?words[language].pause:words[language].play};
$('replay').onclick=reset;
$('reduce').onchange=()=>{if(!running&&rig){running=true;restart=true;elapsed=0;status()}};
for(const b of $('views').querySelectorAll('button'))b.onclick=()=>{view=b.dataset.view;for(const el of $('views').querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b))};
format();
try{
 renderer=new WebGLRenderer({canvas:$('canvas'),antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 scene=new Scene();scene.background=new Color('#13243c');scene.add(new HemisphereLight(0xffeee1,0x9caec9,2.0));const key=new DirectionalLight(0xffe5bc,2.5);key.position.set(-3,4,5);scene.add(key);const rim=new DirectionalLight(0xc1dbff,1.15);rim.position.set(3,2,-4);scene.add(rim);
 const base=new Mesh(new CylinderGeometry(.68,.71,.035,48),new MeshStandardMaterial({color:'#29425c',roughness:.85}));base.position.y=-.14;scene.add(base);
 camera=new PerspectiveCamera(35,1,.1,20);$('canvas').addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);messages('error')});choose();frame=requestAnimationFrame(render);
}catch(e){messages('error')}
window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);abort?.abort();rig?.dispose();renderer?.dispose()},{once:true});
