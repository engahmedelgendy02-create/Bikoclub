import {begin,tick,sealInput,dismissSeal,worldFor,PROFILES,STEP,award,points,hint} from './expedition-engine.mjs';
import {artFor,publishedArt,applyFront} from './art.mjs';
import {renderer} from './expedition-renderer.mjs';
const $=id=>document.getElementById(id), t=(ar,en)=>lang==='ar'?ar:en;
let lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'ar';
let profile='explorer',chapter=0,s=begin(profile,chapter),phase='ready',completed=[],last=0,acc=0,raf=0,pausedByHelp=false;
let art=artFor({},'expedition'),view=renderer($('world'),art);
const input={left:false,right:false,jump:false,use:false}, chapterNames=[['جزر الرياح','Wind islands'],['الغابة المعلّقة','Hanging forest'],['مملكة البلورات','Crystal kingdom']];
const descriptions={junior:['امسك السهم للتقدم وجمع البلورات. الطريق آمن.','Hold right to explore and collect crystals. A safe path.'],explorer:['اقفز بين الجزر، واجمع ثلاث بلورات وافتح الختم.','Jump between islands, collect three crystals and open the seal.'],adventurer:['أربع بلورات، وعواصف متحركة، وشيفرة من أربعة رموز.','Four crystals, moving storms and a four-symbol code.'],master:['جميع البلورات، وعواصف، ولغز ترتيب من خمسة رموز.','Every crystal, moving storms and a five-rune logic puzzle.']};
const sealClues=[
 ['الشمس أولاً والقمر أخيرًا. النجمة في الوسط. الورقة بعد الشمس مباشرة.','Sun is first and Moon is last. Star is in the middle. Leaf follows Sun immediately.'],
 ['النجمة أولاً والورقة أخيرًا. البلورة في الوسط. القمر يسبق البلورة مباشرة.','Star is first and Leaf is last. Crystal is in the middle. Moon is immediately before Crystal.'],
 ['البلورة أولاً والنجمة أخيرًا. القمر في الوسط. الشمس تسبق القمر مباشرة.','Crystal is first and Star is last. Moon is in the middle. Sun is immediately before Moon.']
];
const hints={sequence:['استخدم الدليل لمعرفة ترتيب الرموز. إذا أخطأت يمكنك المحاولة مجددًا.','Use the clue to work out the symbols. If you miss one, try again.'],retry:['استخدم مكان العلم كنقطة عودة أثناء الجولة. اقفز قبل حافة الجزيرة.','Jump before the edge. Flags act as checkpoints during a run.'],seal:['ابحث عن العمود المتوهج. اقترب منه واضغط زر النجمة لفتح الختم.','Find the glowing pillar. Approach it and press Use to unlock the seal.'],gems:['البلورات فوق المنصات. اقفز قبل وصولك إليها ثم استمر في الاتجاه. يمكنك الرجوع لبلورة فاتتك.','Crystals are above platforms. Jump before reaching one, keep moving, and backtrack if you missed it.'],portal:['ممتاز! توجّه إلى البوابة في نهاية العالم.','Great! Head to the portal at the end of the world.']};
const name=i=>chapterNames[i][lang==='ar'?0:1], say=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value;};
function clear(){for(const key of Object.keys(input)){input[key]=false;$(key).setAttribute('aria-pressed','false');}}
function refresh(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 document.querySelectorAll('[data-ar]').forEach(x=>x.textContent=x.dataset[lang]);$('lang').textContent=t('English','العربية');$('back').href='index.html?lang='+lang;
 for(const [id,labels] of Object.entries({left:['يسار','Left'],right:['يمين','Right'],jump:['اقفز','Jump'],use:['استخدم','Use']}))$(id).setAttribute('aria-label',t(...labels));
 for(const [i,el] of [...document.querySelectorAll('[data-symbol]')].entries())el.setAttribute('aria-label',[t('شمس','Sun'),t('قمر','Moon'),t('نجمة','Star'),t('ورقة','Leaf'),t('بلورة','Crystal')][i]);
 say('profile-info',descriptions[profile][lang==='ar'?0:1]);renderChapters();renderRewards();drawUI();
}
function renderChapters(){const root=$('chapters');root.replaceChildren();for(let i=0;i<3;i++){const b=document.createElement('button');b.textContent=(completed.includes(profile+':'+i)?'✓ ':'')+name(i);b.disabled=i>0&&!completed.includes(profile+':'+(i-1));b.setAttribute('aria-current',String(i===chapter));b.onclick=()=>setChapter(i);root.append(b);}}
function renderRewards(){say('points',points(completed));say('reward-status',t('كل عالم مكتمل يمنح ٢٠ نقطة تجريبية مرة واحدة لكل مستوى. النقاط مؤقتة داخل الجلسة.','Each cleared world awards 20 demo points once per level. Session only.'));$('medals').replaceChildren(...completed.map(key=>{const [p,i]=key.split(':');const x=document.createElement('span');x.textContent='✦ '+PROFILES[p].age+' · '+name(Number(i));return x;}));}
function setChapter(i){clear();chapter=i;s=begin(profile,chapter);phase='ready';last=0;acc=0;$('biko-help').hidden=true;renderChapters();drawUI();view.draw(s);}
function drawUI(){
 const p=PROFILES[profile],w=worldFor(profile,chapter);
 say('crystals',s.gems.length+'/'+p.goal);say('hearts',p.assist?'∞':'♥ '+s.hearts);say('seal',s.seal?'✓':'◇');
 $('overlay').hidden=phase==='play';$('seal-panel').hidden=s.status!=='seal'||phase!=='play';
 $('profile').disabled=phase==='play'||phase==='paused';
 $('pause').disabled=phase!=='play'||s.status==='seal';
 for(const key of Object.keys(input))$(key).disabled=phase!=='play'||s.status!=='playing'||p.assist&&key==='left';
 $('left').hidden=p.assist;$('jump').hidden=p.assist;$('use').hidden=p.assist;
 if(phase!=='play'){
  let title=phase==='won'?t('أحسنت! افتتحت العالم','World cleared!'):phase==='lost'?t('لنحاول من جديد','Let’s try again'):phase==='paused'?t('وقت الاستراحة','Paused'):name(chapter);
  let copy=phase==='won'?t('اكتملت المهمة. اختر العالم التالي أو استكشف مرة أخرى.','Mission complete. Continue to the next world or explore again.'):phase==='lost'?t('لا تفقد نقاطك. حاول القفز مبكرًا.','You keep earned points. Try jumping earlier.'):phase==='paused'?t('استعد عندما تريد.','Continue when you are ready.'):descriptions[profile][lang==='ar'?0:1];
  say('overlay-title',title);say('overlay-copy',copy);say('primary',phase==='won'&&chapter<2?t('العالم التالي','Next world'):phase==='paused'?t('تابع','Resume'):phase==='ready'?t('ابدأ المغامرة','Start adventure'):t('العب مجددًا','Play again'));
 }
 if(s.status==='seal'){say('code',profile==='master'?w.sequence.map((_,i)=>i<s.code?'✓':'◇').join(' '):w.sequence.map(i=>['☀','☾','✦','♣','◆'][i]).join(' '));say('clues',profile==='master'?sealClues[chapter][lang==='ar'?0:1]:t('كرّر الرموز من اليسار إلى اليمين.','Repeat the symbols from left to right.'));say('code-status',s.reason==='retry'?t('جرّب الترتيب من البداية.','Try the sequence from the beginning.'):s.code+' / '+w.sequence.length);}
 const message=s.reason==='more-gems'?t('تحتاج بلورات أكثر قبل فتح البوابة.','Collect more crystals to open the portal.'):s.reason==='need-seal'?t('افتح الختم أولًا.','Unlock the seal first.'):s.invincible>0?t('انتبه للعواصف وحواف الجزر!','Watch out for storms and island edges!'):s.seal?t('الختم مفتوح. اجمع المطلوب واتجه للبوابة.','Seal open. Collect the required crystals and reach the portal.'):t('اجمع البلورات وافتح الختم السحري.','Collect crystals and unlock the magic seal.');
 say('objective',message);
}
function frame(now){raf=0;if(phase!=='play')return;if(!last)last=now;acc+=Math.min(.1,(now-last)/1000);last=now;
 while(acc>=STEP){s=tick(s,input,STEP);input.jump=false;input.use=false;acc-=STEP;if(s.status==='won'||s.status==='lost'||s.status==='seal')break;}
 if(s.status==='won'){completed=award(s,completed);phase='won';clear();renderRewards();renderChapters();}
 else if(s.status==='lost'){phase='lost';clear();}
 else if(s.status==='seal'){clear();acc=0;}
 view.draw(s);drawUI();if(phase==='play'&&s.status==='playing')raf=requestAnimationFrame(frame);
}
function play(){phase='play';last=0;acc=0;clear();$('biko-help').hidden=true;drawUI();if(!raf&&s.status==='playing')raf=requestAnimationFrame(frame);}
function pause(){if(phase!=='play'||s.status!=='playing')return;phase='paused';clear();cancelAnimationFrame(raf);raf=0;drawUI();}
$('primary').onclick=()=>{if(phase==='paused')return play();if(phase==='won'&&chapter<2)setChapter(chapter+1);else s=begin(profile,chapter);play();};
$('pause').onclick=pause;$('help').onclick=()=>{pausedByHelp=phase==='play'&&s.status==='playing';if(pausedByHelp)pause();$('biko-help').hidden=false;say('help-text',hints[hint(s)][lang==='ar'?0:1]);$('continue').focus({preventScroll:true});};
$('continue').onclick=()=>{$('biko-help').hidden=true;if(pausedByHelp&&phase==='paused')play();pausedByHelp=false;};
$('profile').onchange=()=>{profile=$('profile').value;setChapter(0);refresh();};
$('lang').onclick=()=>{lang=lang==='ar'?'en':'ar';refresh();if(!$('biko-help').hidden)say('help-text',hints[hint(s)][lang==='ar'?0:1]);};
for(const key of Object.keys(input)){const b=$(key);
 b.onpointerdown=e=>{if(b.disabled)return;e.preventDefault();b.setPointerCapture(e.pointerId);input[key]=true;b.setAttribute('aria-pressed','true');};
 const release=()=>{if(key==='left'||key==='right')input[key]=false;b.setAttribute('aria-pressed','false');};
 b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;
 b.onclick=e=>{if(e.detail===0&&!b.disabled){input[key]=true;if(key==='left'||key==='right')setTimeout(()=>input[key]=false,180);}};
}
function resumeSeal(){last=0;acc=0;drawUI();if(s.status==='playing'&&!raf)raf=requestAnimationFrame(frame);}
document.querySelectorAll('[data-symbol]').forEach(b=>b.onclick=()=>{s=sealInput(s,Number(b.dataset.symbol));resumeSeal();});
$('close-seal').onclick=()=>{s=dismissSeal(s);resumeSeal();};
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',' ':'jump',e:'use',E:'use'};
document.addEventListener('keydown',e=>{if(phase!=='play'||s.status!=='playing'||e.target.tagName==='SELECT'||e.target.tagName==='BUTTON'&&e.key===' ')return;const k=keys[e.key];if(k){e.preventDefault();if(!e.repeat||k==='left'||k==='right')input[k]=true;}else if(e.key==='Escape')pause();});
document.addEventListener('keyup',e=>{const k=keys[e.key];if(k==='left'||k==='right')input[k]=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('blur',()=>{clear();pause();});
publishedArt().then(state=>{art=artFor(state,'expedition');view.setArt(art);document.querySelectorAll('#portrait,#help img,#biko-help img').forEach(img=>applyFront(img,art));view.draw(s);});
refresh();view.draw(s);
