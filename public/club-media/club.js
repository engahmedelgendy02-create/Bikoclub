"use strict";
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
let ar=true;
try{ar=localStorage.getItem("biko-club-language")!=="en"}catch{}
const tr=(a,e)=>ar?a:e;
function language(){
 document.documentElement.lang=ar?"ar":"en";document.documentElement.dir=ar?"rtl":"ltr";
 $$("[data-ar][data-en]").forEach(n=>{n.textContent=ar?n.dataset.ar:n.dataset.en});
 $$("[data-lang]").forEach(n=>n.textContent=tr("English","عربي"));
 document.title=document.body.dataset.page==="club"?tr("BIKO CLUB | خريطة النادي","BIKO CLUB | Club Map"):tr("BIKO CLUB | صفحة بيكو","BIKO CLUB | Meet Biko");
}
const parents=$("#parents");
let from=null;
$$("[data-parents]").forEach(b=>b.addEventListener("click",()=>{from=b;parents.showModal();}));
$$("[data-close]").forEach(b=>b.addEventListener("click",()=>parents.close()));
parents?.addEventListener("close",()=>from?.focus());
parents?.addEventListener("click",e=>{if(e.target===parents){const r=parents.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)parents.close();}});
const v=$("#move-video"),vclose=$("#close-move"),audio=$("#voice-player"),area=$("#activity");
const say=(a,e)=>{if($("#reply"))$("#reply").textContent=tr(a,e)};
let voiceJob=0;
function localNick(){
 try{const n=localStorage.getItem('biko-explorer-nickname-v1')||'';return /^\p{L}[\p{L}\p{M}'’-]{0,21}$/u.test(n)?n:'';}catch{return '';}
}
function localGreeting(n){return ["أهلًا يا "+n+"! أنا بيكو. هيّا نلعب!","Hello, "+n+"! I’m Biko. Let’s play!"];}
const ready=()=>{
 const n=localNick(),b=$('#local-welcome');if(b)b.hidden=!n;
 if(n)say(...localGreeting(n));else say("مرحبًا! أنا بيكو، مرشدك في النادي. ماذا نجرّب اليوم؟","Hello! I’m Biko, your club guide. What shall we try today?");
};
$('#local-welcome')?.addEventListener('click',()=>{
 const n=localNick();if(!n)return;stopAudio();closeMove();const lines=localGreeting(n);say(...lines);
 const language=ar?'ar':'en',speech=window.speechSynthesis;
 const voice=speech?.getVoices().find(v=>v.localService===true&&v.lang.toLowerCase().startsWith(language));
 if(!voice){speak('intro');return;}
 speech.cancel();
 const job=voiceJob;const u=new SpeechSynthesisUtterance(tr(...lines));u.voice=voice;u.lang=voice.lang;u.rate=1.02;
 u.onend=()=>{if(job===voiceJob)$('#audio-state').textContent='';};
 u.onerror=e=>{if(job===voiceJob&&e.error!=='canceled'&&e.error!=='interrupted')speak('intro');};
 $('#audio-state').textContent=tr('صوت من جهازك','Voice from your device');
 speech.speak(u);
 document.dispatchEvent(new CustomEvent('biko-gesture',{detail:'wave'}));
});
function stopAudio(){if(!audio)return;voiceJob++;window.speechSynthesis?.cancel();audio.pause();$("#audio-state").textContent="";}
function closeMove(){if(!v)return;v.pause();v.hidden=true;vclose.hidden=true;}
function speak(key,forceLanguage){
 if(!audio)return;const lang=forceLanguage||tr("ar","en"),job=++voiceJob;
 audio.pause();audio.src="/club-media/biko-"+key+"-"+lang+".mp3";
 audio.play().then(()=>{if(job!==voiceJob)return;$("#audio-state").textContent=tr("استمع إلى بيكو…","Biko is speaking…");}).catch(()=>{if(job!==voiceJob)return;$("#audio-state").textContent=tr("الصوت غير متاح الآن. النص ظاهر فوق.","Audio is unavailable right now. The words are above.");});
}
audio?.addEventListener("ended",()=>$("#audio-state").textContent="");
document.addEventListener("visibilitychange",()=>{if(document.hidden){stopAudio();closeMove();}});
vclose?.addEventListener("click",()=>{closeMove();$("#show-3d")?.focus({preventScroll:true});});
v?.addEventListener("ended",closeMove);
v?.addEventListener("error",()=>{closeMove();say("تعذّر تشغيل الحركة. جرّب الحكاية أو اللعبة.","That move couldn’t play. Try the story or game.");});
const story=[
 {ar:"وجد بيكي خريطة قديمة داخل كتاب. على حافتها علامة نجمة، وفي وسطها جزيرة لم يزرها أحد من الفريق.",en:"Biki found an old map tucked inside a book. A star marked its edge, and at the center was an island none of the team had visited."},
 {ar:"جهزت بيكا البوصلة وزاد الرحلة. أبحر بيكو وأصدقاؤه، لكن الضباب أخفى الجزيرة. توقفوا وفكروا بدل أن يتعجلوا.",en:"Bika packed the compass and supplies. Biko and his friends set sail, but fog hid the island. They paused to think instead of rushing ahead."},
 {ar:"قارن بيكو اتجاه البوصلة بالنجمة على الخريطة، وتعاون الفريق حتى ظهر الشاطئ. قال بيكو: أول كنز وجدناه اليوم هو التعاون!",en:"Biko matched the compass direction to the map’s star. They worked together until the shore appeared. “Our first treasure today was teamwork!” Biko said."}
];
const quests=[
 {ar:"الضباب أخفى الطريق. ما الأداة التي تدلّنا على الشمال؟",en:"Fog hides the way. What helps us find north?",opts:[["مصباح","Lantern"],["بوصلة","Compass"],["ملعقة","Spoon"]],correct:1,hint:["فكر في الأداة التي فيها إبرة تشير إلى اتجاه ثابت.","Think of the tool with a needle that points in a steady direction."]},
 {ar:"وجدنا ثلاث علامات على الخريطة. أي علامة كانت بجوار الجزيرة؟",en:"We’ve found three signs on the map. Which one was next to the island?",opts:[["نجمة","Star"],["موجة","Wave"],["ورقة شجر","Leaf"]],correct:0,hint:["ارجع إلى بداية الحكاية. ما العلامة التي تلمع في السماء؟","Think back to the story’s beginning. Which sign shines in the sky?"]},
 {ar:"اختلف الفريق على الطريق. ماذا يفعل بيكو أولًا؟",en:"The team disagrees about the way. What should Biko do first?",opts:[["يترك الفريق","Leave the team"],["يخمن الطريق ويركض","Guess and run"],["يسمع لأصدقائه ويقارنوا الخريطة","Listen and compare the map"]],correct:2,hint:["أفضل بداية هي أن نسمع بعضنا، ثم نجمع الأدلة.","Start by hearing each other, then put the clues together."]}
];
let active=null,step=0,puzzle=0,solved=false,win=false;
function openArea(){area.hidden=false;area.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
function btn(label,f,className="choice"){const b=document.createElement("button");b.type="button";b.className=className;b.textContent=label;b.addEventListener("click",f);return b}
function heading(eyebrow,title){
 const box=document.createElement("div");box.className="activity-inner";
 const p=document.createElement("p");p.className="overline";p.textContent=eyebrow;box.append(p);
 const h=document.createElement("h2");h.id="activity-title";h.textContent=title;box.append(h);
 area.replaceChildren(box);return box;
}
function text(p){const n=document.createElement("p");n.textContent=p;return n;}
function storyPanel(){
 const box=heading(tr("رف الحكايات · "+(step+1)+" / 3","STORY SHELF · "+(step+1)+" / 3"),tr("جزيرة الكنز","Treasure Island"));
 const art=document.createElement("div");art.className="activity-art";
 // This is a clipped display of approved reference artwork, not an episode playback.
 art.innerHTML='<svg aria-hidden="true" viewBox="830 221 170 77" preserveAspectRatio="xMidYMid slice"><image href="/club-media/episode-sheet.webp" width="1536" height="1024"/></svg>';
 box.append(art,text(tr(story[step].ar,story[step].en)));
 const buttons=document.createElement("div");buttons.className="activity-buttons";
 if(step>0)buttons.append(btn(tr("الصفحة السابقة","Previous page"),()=>{stopAudio();step--;storyPanel()}));
 buttons.append(btn(tr("اسمع الصفحة","Listen to this page"),()=>speak("story"+step)));
 buttons.append(btn(step<2?tr("كمّل الحكاية","Continue story"):tr("جرّب لغز الجزيرة","Try the island puzzle"),()=>{stopAudio();if(step<2){step++;storyPanel();}else{active="game";puzzle=0;solved=false;win=false;gamePanel();}},"choice gold"));
 box.append(buttons);
}
function gamePanel(){
 const box=heading(tr("لعبة صغيرة · من غير مؤقّت","MINI GAME · NO TIMER"),tr("دليل جزيرة الكنز","Treasure Island Challenge"));
 if(win){box.append(text(tr("أحسنت! وصلت إلى الجزيرة. جرّبت، وفكرت، وتعاونت مثل فريق بيكو.","Well done! You reached the island. You tried, thought it through, and worked like Biko’s team.")));box.append(btn(tr("العب من البداية","Play again"),()=>{puzzle=0;solved=false;win=false;gamePanel()},"choice gold"));return;}
 const q=quests[puzzle];box.append(text((puzzle+1)+" / 3 · "+tr(q.ar,q.en)));
 const choices=document.createElement("div");choices.className="game-options";
 const feedback=document.createElement("p");feedback.className="game-feedback";feedback.setAttribute("role","status");
 q.opts.forEach(([a,e],i)=>{const b=btn(tr(a,e),()=>{
  if(solved)return;
  if(i!==q.correct){feedback.textContent=tr("محاولة حلوة. جرّب اختيارًا تاني، أو اطلب تلميحًا من بيكو.","Good try. Pick another answer, or ask Biko for a hint.");return;}
  solved=true;[...choices.children].forEach(x=>x.disabled=true);
  feedback.textContent=tr("أحسنت، ده الاختيار الصح!","Well done, that’s right!");
  box.append(btn(puzzle+1===quests.length?tr("افتح الجزيرة","Open the island"):tr("السؤال التالي","Next question"),()=>{if(puzzle+1===quests.length)win=true;else puzzle++;solved=false;gamePanel()},"choice gold"));
 });b.disabled=solved;choices.append(b)});
 const hint=btn(tr("تلميح من بيكو","Hint from Biko"),()=>{feedback.textContent=tr(...q.hint);});hint.disabled=solved;
 box.append(choices,hint,feedback);
}
function act(k){
 stopAudio();closeMove();
 if(k==="intro"){say("مرحبًا! أنا بيكو. هيّا نلعب!","Hello! I’m Biko. Let’s play!");speak("intro");}
 if(k==="guide"){say("هذا مقر نادي بيكو. من الخريطة نكتشف عوالم مثل الفضاء والغابة والثلج. وفي غرفتي يمكنك سماع حكاية أو طلب تلميح في لعبة.","This is Biko Club headquarters. The map leads to worlds like space, forest, and snow. In my room, you can hear a story or ask for a game hint.");speak("guide");}
 if(k==="encourage"){say("يا بطلَ المغامرة، خُذْ وقتَك. محاولةٌ جديدةٌ قد تكشفُ لكَ شيئًا رائعًا!","Take your time, explorer. Another try might help you discover something wonderful!");speak("encourage");}
 if(k==="story"){active=k;step=0;storyPanel();openArea();}
 if(k==="game"){active=k;puzzle=0;solved=false;win=false;gamePanel();openArea();}
 if(k==="dance"){
  say("هيّا نرقص!","Let’s dance!");v.src="/club-media/biko-dance.mp4";v.hidden=false;vclose.hidden=false;v.controls=false;
  v.play().catch(()=>{v.controls=true;});

 }
}
$$("[data-act]").forEach(b=>b.addEventListener("click",()=>act(b.dataset.act)));
$$('[data-film-voice]').forEach(b=>b.addEventListener('click',()=>{
 const clip=b.dataset.filmVoice;
 const text=clip==='ready'?['نحن مستعدّون! (الصوت بالإنجليزية)','We’re ready!']:['لنبحر على الفور! (الصوت بالإنجليزية)','Let’s set sail right away!'];
 stopAudio();closeMove();say(...text);speak('film-'+clip,'en');
 document.dispatchEvent(new CustomEvent('biko-gesture',{detail:clip==='ready'?'ready':'point'}));
}));
const gestureLines={
 wave:["أهلًا بك في نادي بيكو!","Welcome to Biko Club!"],
 bow:["شكرًا على زيارتك!","Thank you for visiting!"],
 look:["لننظر حولنا!","Let’s look around!"],
 cheer:["رائع! لنحتفل معًا!","Wonderful! Let’s celebrate!"],
 ready:["أنا بيكو! هيّا إلى المغامرة!","I’m Biko! It’s adventure time!"]
};
$$("[data-gesture]").forEach(b=>b.addEventListener("click",()=>{
 const key=b.dataset.gesture, line=gestureLines[key];
 stopAudio();closeMove();
 if(key==='ready'&&!ar){say('نحن مستعدّون!','We’re ready!');speak('film-ready','en');}
 else if(line){say(...line);speak(key);}
 document.dispatchEvent(new CustomEvent('biko-gesture',{detail:key}));
}));

$$("[data-lang]").forEach(b=>b.addEventListener("click",()=>{
 stopAudio();closeMove();ar=!ar;try{localStorage.setItem("biko-club-language",ar?"ar":"en")}catch{}
 language();ready();if(active==="story")storyPanel();if(active==="game"){solved=false;gamePanel();}
}));
language();ready();
