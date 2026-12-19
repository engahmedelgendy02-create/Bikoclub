(()=>{"use strict";
const d=document,$=id=>d.getElementById(id),q=new URLSearchParams(location.search);
let lang=q.get("lang")==="en"?"en":"ar",category="all",current="",cleanup=()=>{},serial=0,configured=null;
try{if(!q.has("lang")&&localStorage.getItem("biko-club-language")==="en")lang="en";}catch{}
const words={
ar:{doc:"جزيرة الألعاب | BIKO CLUB",home:"النادي",stories:"الحكايات",quests:"المغامرات",eyebrow:"اللعب يبدأ هنا",spotlight:"اللعبة المميزة",title:"جزيرة الألعاب",intro:"افتح أي لعبة والعب في متصفحك. لا تنزيل، ولا تسجيل دخول.",featured:"العب متاهة الكنز",allGames:"مكتبة الألعاب",searchLabel:"ابحث",search:"ابحث عن لعبة",noResults:"لا توجد ألعاب بهذا البحث.",back:"كل الألعاب",visit:"زُر غرفة بيكو",privacy:"الألعاب تعمل بدون إعلانات أو تتبّع.",all:"الكل",think:"ألغاز",action:"سرعة",creative:"تلوين",play:"العب الآن",games:"لعبة",again:"ابدأ من جديد",go:"ابدأ",pause:"توقّف مؤقتًا",resume:"تابع",left:"يسار",right:"يمين",up:"أعلى",down:"أسفل",stars:"النجوم",moves:"الحركات",shine:"أحسنت! وجدت الكنز.",need:"اجمع النجوم أولًا.",blocked:"هذا الطريق مغلق.",searching:"اجمع النجوم ثم توجّه إلى الصندوق.",mazeKeys:"استخدم الأزرار أو مفاتيح الأسهم.",slideKeys:"حرّك القطع الملاصقة للمربع الفارغ حتى تترتب من ١ إلى ٨.",slideWin:"رائع! رتّبت القطع كلها.",empty:"فارغ",watch:"شاهد الترتيب أولًا.",repeat:"دورك! أعد الترتيب.",sequenceWin:"أحسنت! أتممت الجولات الخمس.",sequenceOops:"ترتيب مختلف. جرّب مرة أخرى.",round:"الجولة",yellow:"أصفر",blue:"أزرق",green:"أخضر",pink:"وردي",turn:"دورك.",ticWin:"أحسنت! أكملت خطًا.",ticLose:"هذه الجولة لبيكو. جرّب مرة أخرى!",tie:"تعادل جميل!",score:"النقاط",lives:"المحاولات المتبقية",spaceWin:"أحسنت! جمعت ٨ نجوم.",spaceLose:"انتهت الجولة. يمكنك أن تبدأ من جديد.",spaceKeys:"حرّك السفينة يمينًا ويسارًا. التقط النجوم وتجنّب الصخور.",paused:"اللعبة متوقفة مؤقتًا.",easier:"وضع هادئ",yes:"مفعّل",no:"متوقف",spaceReady:"اضغط ابدأ عندما تكون مستعدًا."},
en:{doc:"Game Island | BIKO CLUB",home:"Club home",stories:"Stories",quests:"Adventures",eyebrow:"Let’s play",spotlight:"Featured game",title:"Game Island",intro:"Open any game and play in your browser. No downloads or sign-in.",featured:"Play Treasure Maze",allGames:"Game library",searchLabel:"Search",search:"Find a game",noResults:"No games match your search.",back:"All games",visit:"Visit Biko’s room",privacy:"These games have no ads or tracking.",all:"All",think:"Puzzles",action:"Speed",creative:"Coloring",play:"Play now",games:"games",again:"Start over",go:"Start",pause:"Pause",resume:"Resume",left:"Left",right:"Right",up:"Up",down:"Down",stars:"Stars",moves:"Moves",shine:"Well done! You found the treasure.",need:"Collect the stars first.",blocked:"This route is blocked.",searching:"Collect the stars, then reach the chest.",mazeKeys:"Use the controls or the arrow keys.",slideKeys:"Slide the pieces next to the empty square to arrange 1 through 8.",slideWin:"Great work! Every tile is in place.",empty:"Empty",watch:"Watch the order first.",repeat:"Your turn! Repeat the sequence.",sequenceWin:"Well done! You finished all five rounds.",sequenceOops:"Different order. Try again.",round:"Round",yellow:"Yellow",blue:"Blue",green:"Green",pink:"Pink",turn:"Your turn.",ticWin:"Well played! You made a line.",ticLose:"Biko won this round. Try again!",tie:"Nice tie!",score:"Score",lives:"Tries left",spaceWin:"Well done! You gathered 8 stars.",spaceLose:"Round over. You can start again.",spaceKeys:"Move the ship left or right. Catch stars and avoid rocks.",paused:"Game paused.",easier:"Relaxed mode",yes:"On",no:"Off",spaceReady:"Press Start when you’re ready."}
};
const games=[
["floating-island","think","💎","club-scene/gate-quest.webp","#6343a0",["سرّ الجزيرة الطائرة","ثلاثة ألغاز وترقيات تُكتسب باللعب."],["Secret of the Floating Island","Three puzzles and upgrades earned by playing."]],
["maze","action","🧭","club-stories-media/oasis-04.webp","#526fbb",["متاهة الكنز","اجمع النجوم واعثر على الصندوق."],["Treasure Maze","Find the stars and reach the chest."]],
["space","action","🚀","club-scene/gate-quest.webp","#623caf",["رحلة بين النجوم","قد سفينتك واجمع النجوم."],["Star Flight","Steer your ship and collect stars."]],
["slide","think","🧩","club-stories-media/oasis-01.webp","#476ba3",["رتّب القطع","حرّك قطع اللغز إلى أماكنها."],["Tile Shuffle","Slide the pieces into the right places."]],
["sequence","think","🌈","club-stories-media/goldy-01.webp","#a84f97",["تسلسل الألوان","شاهد الألوان وأعد ترتيبها."],["Color Echo","Watch the colors and repeat the order."]],
["tic","think","⭐","club-stories-media/goldy-03.webp","#4950a4",["ثلاث نجوم","اصنع صفًا من ثلاث علامات قبل بيكو."],["Three in a Row","Make a line of three before Biko."]],
["paint","creative","🎨","club-scene/treehouse-active.webp","#aa5781",["مرسم بيكو","لوّن بيكو بالألوان التي تحبّها."],["Biko’s Studio","Color Biko any way you like."],"paint-title"],
["memory","think","🃏","club-scene/gate-books.webp","#4269a8",["بطاقات المغامرة","اقلب البطاقات وطابق كل صورتين."],["Adventure Cards","Turn over cards to find matching pairs."],"match-title"]
].map(([id,cat,icon,img,color,ar,en,anchor])=>({id,cat,icon,img,color,ar,en,anchor}));
const gameList=()=>configured??games;
const routes=Object.freeze({"floating-island":"/game-studio/index.html"});
const gameRoute=id=>Object.hasOwn(routes,id)?routes[id]:null;
function applyCatalog(rows){
 if(!Array.isArray(rows))return;
 const byId=new Map(games.map(g=>[g.id,g])),next=[];
 for(const row of rows){
  const g=byId.get(row.id);if(!g)continue;byId.delete(row.id);
  if(row.visible===false)continue;
  next.push({...g,ar:[row.titleAr||g.ar[0],row.descriptionAr||g.ar[1]],en:[row.titleEn||g.en[0],row.descriptionEn||g.en[1]]});
 }
 configured=[...next,...byId.values()];
 catalog();screen();
}
const t=k=>words[lang][k],str=x=>String(x),loc=x=>x+(lang==="en"?"?lang=en":""),num=n=>new Intl.NumberFormat(lang,{useGrouping:false}).format(n);
function elem(tag,cls,content){const e=d.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e;}
function makeButton(text,run,cls="action"){const b=elem("button",cls,text);b.type="button";b.addEventListener("click",run);return b;}
const say=s=>{$("result").textContent=s||"";};
function catalog(){
 const needle=$("search").value.trim().toLowerCase();
 $("filters").textContent="";
 for(const key of ["all","action","think","creative"]){
  const b=makeButton(t(key),()=>{category=key;catalog();$("filters").querySelector('[aria-pressed=true]')?.focus();},"chip");
  b.setAttribute("aria-pressed",str(category===key));$("filters").append(b);
 }
 const available=gameList();
 const featured=available[0];
 $("featured-panel").hidden=!featured;
 if(featured){
  $("feature-art").src="/"+featured.img;
  $("feature-title").textContent=featured[lang][0];
  $("feature-description").textContent=featured[lang][1];
  $("feature").textContent=t("play");
 }

 const active=available.filter(g=>(category==="all"||category===g.cat)&&(!needle||[...g.ar,...g.en,t(g.cat)].join(" ").toLowerCase().includes(needle)));
 $("grid").textContent="";$("counter").textContent=num(active.length)+" "+t("games");$("not-found").hidden=!!active.length;
 for(const g of active){
  const link=elem("a","card"),art=elem("div","art"),cover=elem("img","game-cover"),ico=elem("span","icon",g.icon),body=elem("div","text");
  link.href=gameRoute(g.id)?loc(gameRoute(g.id)):g.anchor?loc("/club-play.html")+"#"+g.anchor:"#"+g.id;
  link.dataset.game=g.id;cover.src="/"+g.img;cover.alt="";cover.loading="lazy";art.style.setProperty("--color",g.color);art.append(cover);
  ico.setAttribute("aria-hidden","true");art.append(ico);
  body.append(elem("div","type",t(g.cat)),elem("h3","",g[lang][0]),elem("p","",g[lang][1]),elem("span","call",t("play")));
  link.append(art,body);$("grid").append(link);
 }
}
function translate(){
 d.documentElement.lang=lang;d.documentElement.dir=lang==="ar"?"rtl":"ltr";d.title=t("doc");
 for(const e of d.querySelectorAll("[data-t]"))e.textContent=t(e.dataset.t);
 $("lang").textContent=lang==="ar"?"English":"العربية";$("lang").lang=lang==="ar"?"en":"ar";
 $("search").placeholder=t("search");
 for(const a of d.querySelectorAll('a[href^="/club"]'))if(!a.classList.contains("card"))a.href=loc(a.getAttribute("href").split("?")[0]);
 catalog();screen(true);
}
function go(id){if(location.hash!=="#"+id)location.hash=id;}
function closeGame(){const url=new URL(location.href);url.hash="";history.pushState(null,"",url);screen();($("featured-panel").hidden?$("search"):$("feature")).focus();}
function screen(force=false){
 const key=location.hash.slice(1),g=gameList().find(x=>x.id===key&&!x.anchor&&!gameRoute(x.id));
 if(!force&&current===(g?.id||""))return;
 cleanup();cleanup=()=>{};serial++;current=g?.id||"";$("screen").hidden=!g;$("catalog").hidden=!!g;$("game").textContent="";say("");
 if(g){$("gameTitle").textContent=g[lang][0];$("gameIcon").textContent=g.icon;$("gameIntro").textContent=g[lang][1];run[g.id]();$("gameTitle").focus();}
}
function basic(n,label,help){
 const wrap=elem("div","gameLayout"),board=elem("div","arena play"+n),side=elem("div","gameSide"),metric=elem("p","metric"),bar=elem("div","controls");
 board.setAttribute("role","group");board.setAttribute("aria-label",label);
 side.append(elem("p","",help),metric,bar);wrap.append(board,side);$("game").append(wrap);return {board,side,metric,bar};
}
function drawGrid(board,data,render){
 board.replaceChildren(...data.map(render));
}
function arrows(side,step,two=false){
 const c=elem("div",two?"controls":"moves");
 for(const [k,icon] of (two?[["left","◀"],["right","▶"]]:[["up","▲"],["left","◀"],["down","▼"],["right","▶"]])){
  const b=makeButton(icon,()=>step(k));b.setAttribute("aria-label",t(k));c.append(b);
 }
 side.append(c);
 const onKey=e=>{const k=e.key.toLowerCase().replace(/^arrow/,"");if(["left","right",...(two?[]:["up","down"])].includes(k)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();step(k);}};
 window.addEventListener("keydown",onKey);
 return ()=>window.removeEventListener("keydown",onKey);
}
const levels=[
"#########",
"#S..#..E#",
"###.#.#.#",
"#*..#.#.#",
"#.###...#",
"#.....###",
"#.#*#..*#",
"#...#...#",
"#########"
].join("").split("");
const jump={up:-9,down:9,left:-1,right:1},ch=Math.random,shuffle=a=>a.map(v=>[ch(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
function maze(){
 const {board,side,metric,bar}=basic(9,games[0][lang][0],t("mazeKeys"));
 const init=[...levels.keys()].filter(i=>levels[i]==="*"); let p,found,end,steps;
 function paint(){
  drawGrid(board,levels,(v,i)=>elem("span","cell "+(i===p?"player":v==="#"?"wall":v==="E"?"goal":"floor"),i===p?"🐤":v==="E"?"🎁":found.has(i)?"⭐":""));
  metric.textContent=t("stars")+" "+num(init.length-found.size)+"/"+num(init.length)+"  ·  "+t("moves")+" "+num(steps);
 }
 function reset(){p=levels.indexOf("S");found=new Set(init);end=false;steps=0;paint();say(t("searching"));}
 function step(key){if(end)return;const at=p+jump[key];if(levels[at]==="#"){say(t("blocked"));return;}p=at;steps++;found.delete(p);if(levels[p]==="E"){end=!found.size;say(t(end?"shine":"need"));}else say(t("searching"));paint();}
 cleanup=arrows(side,step);bar.append(makeButton(t("again"),reset));reset();
}
function slide(){
 const {board,metric,bar}=basic(3,games[2][lang][0],t("slideKeys"));let arr,moves,won;
 const near=(a,b)=>Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3))===1;
 const solved=()=>arr.every((a,i)=>a===(i+1)%9);
 const buttons=[...Array(9)].map((_,i)=>makeButton("",()=>place(i),"cell tile"));board.append(...buttons);
 function draw(){arr.forEach((v,i)=>{const b=buttons[i];b.textContent=v?num(v):"";b.className="cell "+(v?"tile":"gap")+(v===(i+1)%9?" ok":"");b.setAttribute("aria-label",v?num(v):t("empty"));b.setAttribute("aria-disabled",str(!v||won||!near(i,arr.indexOf(0))));});metric.textContent=t("moves")+" "+num(moves);}
 function place(i){const z=arr.indexOf(0);if(won||!near(z,i))return;[arr[z],arr[i]]=[arr[i],arr[z]];moves++;won=solved();if(won)say(t("slideWin"));draw();}
 function reset(){arr=[1,2,3,4,5,6,7,8,0];for(let j=0;j<21||solved();j++){const z=arr.indexOf(0),n=shuffle([...arr.keys()].filter(x=>near(x,z)))[0];[arr[n],arr[z]]=[arr[z],arr[n]];}moves=0;won=false;say("");draw();}
 bar.append(makeButton(t("again"),reset));reset();
}
function sequence(){
 const {board,metric,bar}=basic(2,games[3][lang][0],t("watch"));let list=[],input=0,lock=true,generation=0;const timers=new Set(),n=serial;
 const symbols=["☀","◆","●","♥"],rgb=["#f4b733","#2375d0","#218b56","#c03a80"],names=["yellow","blue","green","pink"];
 const pads=symbols.map((s,i)=>{const b=makeButton(s,()=>tap(i),"cell press");b.style.background=rgb[i];b.setAttribute("aria-label",t(names[i]));board.append(b);return b});
 const queue=(f,ms)=>{const generationAt=generation;const tm=setTimeout(()=>{timers.delete(tm);if(n===serial&&generationAt===generation)f();},ms);timers.add(tm);};
 const sync=()=>pads.forEach(x=>x.setAttribute("aria-disabled",str(lock)));
 const pulse=i=>{pads[i].classList.add("lit");queue(()=>pads[i].classList.remove("lit"),330);};
 function show(){lock=true;sync();input=0;say(t("watch"));metric.textContent=t("round")+" "+num(list.length)+"/5";list.forEach((x,i)=>queue(()=>pulse(x),410+i*570));queue(()=>{lock=false;sync();say(t("repeat"));},520+list.length*570);}
 function tap(i){if(lock)return;pulse(i);if(i!==list[input]){lock=true;sync();say(t("sequenceOops"));return;}if(++input!==list.length)return;lock=true;sync();if(list.length===5){say(t("sequenceWin"));return;}queue(()=>{list.push((ch()*4)|0);show();},650);}
 function start(){generation++;for(const tm of timers)clearTimeout(tm);timers.clear();pads.forEach(p=>p.classList.remove("lit"));list=[(ch()*4)|0];show();}
 cleanup=()=>{for(const tm of timers)clearTimeout(tm);};bar.append(makeButton(t("go")+"/"+t("again"),start));sync();
}
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function tic(){
 const {board,metric,bar}=basic(3,games[4][lang][0],games[4][lang][1]);let a,over,winning;
 const btn=Array.from({length:9},(_,i)=>makeButton("",()=>tap(i),"cell tic"));board.append(...btn);
 const win=who=>lines.find(row=>row.every(i=>a[i]===who));
 function finish(who){winning=win(who);if(winning){over=true;say(t(who==="★"?"ticWin":"ticLose"));}else if(a.every(Boolean)){over=true;say(t("tie"));}return over;}
 function draw(){a.forEach((mark,i)=>{btn[i].textContent=mark;btn[i].setAttribute("aria-label",num(i+1)+(mark?" · "+mark:""));btn[i].setAttribute("aria-disabled",str(over||!!mark));btn[i].classList.toggle("win",!!winning?.includes(i));});metric.textContent="★ "+(lang==="ar"?"أنت":"You")+" · ● "+(lang==="ar"?"بيكو":"Biko");}
 const needed=mark=>lines.find(l=>l.filter(i=>a[i]===mark).length===2&&l.some(i=>!a[i]))?.find(i=>!a[i]);
 function tap(i){if(over||a[i])return;a[i]="★";if(!finish("★")){const pick=needed("●")??needed("★")??(a[4]?shuffle([...a.keys()].filter(x=>!a[x]))[0]:4);a[pick]="●";if(!finish("●"))say(t("turn"));}draw();}
 function reset(){a=Array(9).fill("");winning=null;over=false;say(t("turn"));draw();}
 bar.append(makeButton(t("again"),reset));reset();
}
function space(){
 const {board,side,metric,bar}=basic(7,games[1][lang][0],t("spaceKeys"));let x=3,fall=[],score=0,lives=3,active=false,paused=false,end=false,relaxed=false,tick=0,ti=0;
 const cells=Array.from({length:49},()=>elem("span","cell space"));board.append(...cells);
 function draw(){
  for(const [i,c] of cells.entries()){const a=fall.find(o=>o.y*7+o.x===i);c.textContent=i===42+x?"🚀":a?a.rock?"🪨":"⭐":"";c.className="cell space"+(a?.rock?" shooting":"");}
  metric.textContent=t("score")+" "+num(score)+"/8  ·  "+t("lives")+" "+num(lives);
  pause.textContent=t(paused?"resume":"pause");pause.disabled=!active||end;
  slow.textContent=t("easier")+": "+t(relaxed?"yes":"no");slow.setAttribute("aria-pressed",str(relaxed));
 }
 function schedule(){ti=setTimeout(next,relaxed?1070:690);}
 function next(){
  if(!active||paused||end)return;tick++;
  for(const o of fall)o.y++;
  for(const o of fall.filter(p=>p.y===6&&p.x===x)){if(o.rock)lives--;else score++;}
  fall=fall.filter(a=>a.y<6);if(tick%2===1)fall.push({x:(ch()*7)|0,y:0,rock:tick%6===5});
  end=lives<=0||score>=8;
  if(end){active=false;say(t(score>=8?"spaceWin":"spaceLose"));}else schedule();
  draw();
 }
 function reset(){clearTimeout(ti);x=3;fall=[];score=0;lives=3;tick=0;active=true;paused=false;end=false;say("");schedule();draw();}
 const pause=makeButton(t("pause"),()=>{if(!active||end)return;paused=!paused;if(paused){clearTimeout(ti);say(t("paused"));}else{say("");schedule();}draw();});
 const slow=makeButton("",()=>{relaxed=!relaxed;draw();});
 bar.append(makeButton(t("go")+"/"+t("again"),reset),pause,slow);
 const move=arrows(side,k=>{if(!active||paused||end)return;x=Math.max(0,Math.min(6,x+(k==="left"?-1:1)));draw();},true);
 const visibility=()=>{if(d.hidden&&active&&!paused&&!end){paused=true;clearTimeout(ti);say(t("paused"));draw();}};d.addEventListener("visibilitychange",visibility);
 cleanup=()=>{clearTimeout(ti);move();d.removeEventListener("visibilitychange",visibility);};say(t("spaceReady"));draw();
}
const run={maze,slide,sequence,tic,space};
$("feature").addEventListener("click",()=>{
 const g=gameList()[0];if(!g)return;
 if(gameRoute(g.id))location.assign(loc(gameRoute(g.id)));else if(g.anchor)location.assign(loc("/club-play.html")+"#"+g.anchor);else go(g.id);
});
$("back").addEventListener("click",closeGame);$("search").addEventListener("input",catalog);
$("lang").addEventListener("click",()=>{
 lang=lang==="en"?"ar":"en";try{localStorage.setItem("biko-club-language",lang)}catch{}const url=new URL(location.href);if(lang==="en")url.searchParams.set("lang","en");else url.searchParams.delete("lang");
 history.replaceState(null,"",url);
 if(current){url.hash="";history.replaceState(null,"",url);}
 translate();
});
window.addEventListener("hashchange",()=>screen());window.addEventListener("popstate",()=>screen());
translate();
fetch("/api/club-content",{credentials:"same-origin",cache:"no-store"})
 .then(r=>r.ok?r.json():null).then(p=>applyCatalog(p?.state?.arcade)).catch(()=>{});
})();
