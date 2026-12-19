"use strict";
const strings = {
 ar:{feedback:"للأهل: شارك ملاحظتك عن الحكاية",friends:"أصدقاء جُدد في الحكايات",bati:"باتي",fino:"فينو",robot:"الروبوت النجمي",goldyBelle:"جولدي بيل",goldy:"جولدي",littleGoldy:"جولدي الصغير",skip:"انتقل إلى المحتوى",map:"خريطة النادي",room:"غرفة بيكو",tag:"مكتبة بيكو",title:"كلّ كتاب باب لمغامرة",intro:"من رمال الصحراء إلى بيت جولدي، افتح حكاية مصوّرة وسافر مع بيكو وأصدقائه.",oasisSeries:"مغامرة في الصحراء",goldySeries:"حكاية عائلية",oasisName:"الواحة السرية",goldyName:"عائلة جولدي والبيض الذهبي",oasisBlurb:"حين تتأخّر باتي، تقود خريطةٌ وروبوتٌ صغير بيكو وفريقه عبر الكثبان.",goldyBlurb:"اثنتا عشرة بيضةً مضيئة تغيّر بيت جولدي، وعندما يبتعد أحد الصغار يأتي بيكو للمساعدة.",open:"افتح الكتاب",back:"مكتبة الحكايات",prev:"السابق",next:"التالي",finish:"العودة للمكتبة",reflect:"لنتحدّث عن الحكاية",footer:"اقرأها بنفسك أو شارك الحكاية مع العائلة.",page:(i,n)=>"صفحة "+new Intl.NumberFormat("ar").format(i)+" من "+new Intl.NumberFormat("ar").format(n),illustration:"من الحكاية المصوّرة", libraryTitle:"مكتبة الحكايات"},
 en:{feedback:"For grown-ups: send story feedback",friends:"Meet our storybook friends",bati:"Bati",fino:"Fino",robot:"Star robot",goldyBelle:"Goldy Belle",goldy:"Goldy",littleGoldy:"Little Goldy",skip:"Skip to content",map:"Club map",room:"Biko’s room",tag:"BIKO LIBRARY",title:"Every book opens a door",intro:"From the desert dunes to Goldy’s garden, step inside an illustrated story with Biko and his friends.",oasisSeries:"A desert adventure",goldySeries:"A family story",oasisName:"The Secret Oasis",goldyName:"Goldy’s Family and the Golden Eggs",oasisBlurb:"When Bati is late coming home, a map and a little robot lead Biko’s team across the dunes.",goldyBlurb:"Twelve glowing eggs change Goldy’s home, and when one little chick wanders away, Biko comes to help.",open:"Open the book",back:"Story library",prev:"Previous",next:"Next page",finish:"Back to the library",reflect:"Talk about the story",footer:"Read on your own or share the story with your family.",page:(i,n)=>"Page "+i+" of "+n,illustration:"Story illustration", libraryTitle:"Story library"}
};
const stories = {
 oasis: {
  title:"oasisName",
  question:{ar:"ماذا يمكنك أن تفعل كي يعرف أهلك أين أنت عندما تذهب للاستكشاف؟",en:"How could you let your family know where you are when you go exploring?"},
  pages:[
   ["خريطة تحت ضوء المصباح","في ورشتها، وجدت باتي خريطةً تشير إلى واحة سرية بين كثبان الصحراء. أضاء روبوتها النجمي بحماس. قالت باتي: «فلنذهب ونرَ ما هناك!»","A map by lamplight","In her workshop, Bati found a map that pointed to a secret oasis among the dunes. Her star robot lit up with excitement. “Let’s see what’s out there!” said Bati."],
   ["إلى الصحراء","حزمت باتي الماء وأدوات البحث، وربطت حقيبتها على ظهر جملها الصغير. لوّح فينو لأخته من أمام البيت. قالت له: «سأعود قريبًا!»","Into the desert","Bati packed water and her research tools and fastened her bag to her little camel. Fino waved from outside their home. “I’ll be back soon!” she called."],
   ["فينو يطلب المساعدة","حلَّ المساء ولم تعد باتي. ذهب فينو إلى الأميرة بيكي وأخبرها بما حدث. قالت له: «سنبحث عنها معًا». ثم نادت بيكو وبيكا.","Fino asks for help","Evening came and Bati still had not returned. Fino told Princess Biki what had happened. “We’ll look for her together,” she said, and called for Biko and Bika."],
   ["أين نبدأ؟","أشار فينو إلى الواحة على الخريطة. درست بيكي وبيكا الطريق، وجمع بيكو الخيمة فيما جهّز الفريق الماء والطعام والبوصلة. عند الصباح بدأ البحث.","Where do we start?","Fino pointed to the oasis on the map. Biki and Bika studied the route. Biko packed the tent, and the team gathered water, food and a compass. At daybreak the search began."],
   ["وميض في الرمل","رأت بيكا شيئًا لامعًا نصف مدفون تحت الرمل. كان روبوت باتي! ظهر سهمٌ على شاشته. قال بيكو: «لقد مرّت من هنا!» فنصب الفريق خيمته قبل أن يواصل الطريق في الصباح.","A glint in the sand","Bika spotted something shiny half buried in the sand. It was Bati’s robot! An arrow flashed across its screen. “She came this way!” said Biko. The team made camp before continuing in the morning."],
   ["الرمل المتحرّك","أراد بيسو أن يصل إلى الواحة أولًا فتسلّل مع كوكو وسبق الأصدقاء. وفجأة علقت قدماه في الرمل المتحرّك. طار كوكو إلى المخيم طلبًا للمساعدة.","The quicksand","Biso wanted to reach the oasis first, so he slipped ahead with Koko. Suddenly his paws got stuck in quicksand. Koko flew back to camp to get help."],
   ["معًا ننقذ بيسو","انطلق بيكو وبيكا في الهواء، وبقيت بيكي على الأرض الصلبة. أمسك الصديقان بيسو من كفّيه ورفعاه إلى مكان آمن. عندها تنفّس الصعداء.","Together, they rescue Biso","Biko and Bika took to the air while Biki stayed on firm ground. The two friends took hold of Biso’s paws and lifted him to safety. He breathed a great sigh of relief."],
   ["الواحة السرية","حين وصل الأصدقاء إلى قمة الكثيب، لمحوا أشجارًا خضراء وماءً يلمع بين الصخور. قالت بيكي: «إنها الواحة!» وراح بيكو يبحث عن باتي عند الماء.","The Secret Oasis","From the top of a dune, the friends saw green trees and water sparkling between the rocks. “It’s the oasis!” said Biki. Biko looked toward the water for Bati."],
   ["وجدنا باتي","كانت باتي تراقب الأسماك وتدوّن ملاحظاتها عن الواحة. وحين أخبرها الأصدقاء أن فينو قلقٌ عليها، قالت: «لم أنتبه إلى الوقت. فلنعد إليه».","They find Bati","Bati had been watching fish and writing notes about the oasis. When the friends told her how worried Fino was, she said, “I lost track of time. Let’s go home to him.”"],
   ["عناق عند الباب","ركض فينو إلى باتي وعانقها حين عادت. جلست بجانبه لتحكي له عن روبوتها والواحة، واتفقا أن تخبره بخطتها في الرحلة المقبلة.","A hug at the door","Fino ran to hug Bati when she came home. She sat beside him and told him about her robot and the oasis. Next time, they agreed, she would share her plan before going exploring."]
  ]
 },
 goldy: {
  title:"goldyName",
  question:{ar:"مَن الشخص الكبير الذي يمكنك أن تطلب مساعدته إذا شعرت بالخوف؟",en:"Which grown-up could you ask for help if you felt scared?"},
  pages:[
   ["سلة عند الباب","طرقت الأميرة بيكي باب بيت جولدي. فتحت جولدي بيل الباب فاستقبلتها بابتسامة، ولاحظت نورًا ذهبيًا يخرج من السلة. قالت الأميرة: «أحضرت لك هديّة مميّزة».","A basket at the door","Princess Biki knocked on Goldy’s door. Goldy Belle greeted her with a smile and noticed golden light shining out of the basket. “I’ve brought a special gift,” said the princess."],
   ["اثنتا عشرة بيضة","وضعت بيكي السلة على الطاولة. نظرت جولدي بيل إلى اثنتي عشرة بيضةً ذهبية. قالت بسعادة: «سيمتلئ بيتنا بالصغار!» أما جولدي فظلّ يحاول أن يعدّها جميعًا.","Twelve golden eggs","Biki set the basket on the table. Goldy Belle looked at the twelve golden eggs. “Our home will be full of little ones!” she said. Goldy was still trying to count them all."],
   ["أول زقزقة","اهتزّت السلة وسمعت العائلة طقّة صغيرة. تشقّقت أول بيضة، وخرج منها فرخٌ ضئيل وفرد جناحيه. زقزق وكأنه يقول: «مرحبًا!»","The first chirp","The basket wobbled and the family heard a little crack. The first egg opened, and a tiny chick popped out and stretched its wings. It chirped as if to say hello."],
   ["بيت مليء بالضحك","فقست بقية البيضات واحدةً تلو الأخرى. كان لكل صغير تعبيره الخاص، وكان الصغير جولدي يشبه أباه حتى في عبوسه. ضحكت الأم وقالت: «أهلًا بكم جميعًا!»","A house full of laughter","The other eggs hatched one after another. Every chick looked a little different, and Little Goldy even frowned just like his dad. “Welcome, all of you!” laughed their mother."],
   ["هيا إلى الحديقة","ملأت الألعاب والزقزقة البيت. دعت جولدي بيل الصغار ليلعبوا في الحديقة. تنفّس جولدي الصعداء، لكن الصغير جولدي ابتعد عن الحديقة دون أن يخبر أحدًا.","Out to the garden","Toys and chirping filled the house. Goldy Belle invited the chicks to play in the garden. Goldy sighed with relief, but Little Goldy wandered away without telling anyone."],
   ["وحيد على الطريق","عند الطريق، اقترب بيسو من الصغير. تراجع الصغير جولدي وطلب منه أن يبتعد. وحين شعر بالخوف، نادى بصوت عالٍ طلبًا للمساعدة.","Alone on the path","By the path, Biso came close. Little Goldy stepped back and told him to stay away. When the chick felt frightened, he called out loudly for help."],
   ["بيكو يسمع النداء","كان بيكو يطير فوق الأشجار حين سمع نداء الصغير. غيّر اتجاهه وانطلق نحو الطريق، وكابه الأحمر يرفرف وراءه. قال: «أنا قادم!»","Biko hears the call","Biko was flying over the trees when he heard the little chick call. He turned toward the path, his red cape streaming behind him. “I’m coming!” he called."],
   ["أنت في أمان","هبط بيكو بسرعة، وأخذ الصغير بعيدًا عن بيسو إلى مكان آمن. قال له: «أنت في أمان الآن». ثم وقف بجانبه حتى وصلت العائلة.","You’re safe now","Biko swooped down and carried the little chick away from Biso to safety. “You’re safe now,” he said, and stayed beside him until the family arrived."],
   ["حِضن جولدي بيل","ضمّت جولدي بيل صغيرها بقوّة. فرح جولدي بعودته، وشكر الأبوان بيكو على المساعدة. وعد الصغير أن يخبرهما قبل أن يبتعد في المرة القادمة.","Goldy Belle’s hug","Goldy Belle hugged her little chick tight. Goldy was glad to have him back, and the parents thanked Biko for helping. The chick promised to tell them before going off next time."],
   ["دقيقة من الهدوء","عند الغروب، اجتمع الصغار حول أبيهم في الحديقة ولوّح لهم بيكو مودّعًا. ابتسم جولدي وقال: «أحبّكم جميعًا… لكن هل أحصل على دقيقة واحدة من الهدوء؟»","One minute of quiet","At sunset the chicks gathered around their dad in the garden, and Biko waved goodbye. Goldy smiled. “I love you all… but may I have just one minute of quiet?”"]
  ]
 }
};
const $ = (id) => document.getElementById(id);
const hiddenBooks=new Set(), remotePictures=new Map();
const knowsBook = (name) => Object.hasOwn(stories,name)&&!hiddenBooks.has(name);
function safeStoryImage(src){try{const u=new URL(src);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}

const picture = (book,index) => remotePictures.get(book+":"+index)||((book==="oasis"||book==="goldy")?"/club-stories-media/"+book+"-"+String(index+1).padStart(2,"0")+".webp":"/club-stories-media/oasis-01.webp");
const allBooks = Array.from(document.querySelectorAll("[data-book]"));
const seen = new Set();
function preferredLanguage(){try{return localStorage.getItem("biko-club-language")==="en"?"en":"ar";}catch{return "ar";}}
function readURL() {
 const url = new URL(location.href);
 const book = url.searchParams.get("book");
 const value = Number(url.searchParams.get("page")||"1")-1;
 return {book:knowsBook(book)?book:null,index:knowsBook(book)&&Number.isSafeInteger(value)?Math.max(0,Math.min(stories[book].pages.length-1,value)):0,lang:url.searchParams.get("lang")==="en"?"en":url.searchParams.get("lang")==="ar"?"ar":preferredLanguage()};
}
let state = readURL(), lastBook = null;
function urlFor(book,index,lang) {
 const query = new URLSearchParams();
 if (book) query.set("book",book);
 if (book && index) query.set("page",String(index+1));
 if (lang==="en") query.set("lang","en");
 return "/club-stories.html"+(query.size?"?"+query:"");
}
function warm(src) {
 if (seen.has(src)) return;
 seen.add(src);
 const image = new Image();
 image.src = src;
}
function render(focusTarget) {
 const {book,index,lang} = state, words = strings[lang], en = lang==="en";
 const reading = book!==null;
 document.documentElement.lang = lang;
 document.dispatchEvent(new Event("club-book-changed"));
 document.documentElement.dir = en?"ltr":"rtl";
 try{localStorage.setItem("biko-club-language",lang);}catch{}
 for (const el of document.querySelectorAll("[data-word]")) el.textContent = words[el.dataset.word];
 $("language").textContent = en?"العربية":"English";
 $("language").lang = en?"ar":"en";
 for (const link of allBooks) link.href = urlFor(link.dataset.book,0,lang);
 $("shelf-link").href = urlFor(null,0,lang);
 $("library").hidden = reading;
 $("reader").hidden = !reading;
 document.title=(reading?words[stories[book].title]:words.libraryTitle)+" · BIKO CLUB";
 if (!reading) {
   if (focusTarget && lastBook) allBooks.find(el=>el.dataset.book===lastBook)?.focus();
   return;
 }
 const feed=$("story-feedback");if(feed)feed.href="/club-feedback.html?story="+encodeURIComponent(book);
 const story=stories[book],row=story.pages[index],final=index===story.pages.length-1;
 const title = row[en?2:0], passage = row[en?3:1];
 $("bookname").textContent = words[story.title];
 $("chapter-tag").textContent = words[story.title];
 $("chapter").textContent = title;
 $("passage").textContent = passage;
 $("picture-label").textContent = words.illustration;
 $("illustration").alt = title;
 const src=picture(book,index);
 if ($("illustration").getAttribute("src")!==src) $("illustration").src=src;
 $("previous").disabled = index===0;
 $("next").textContent = final?words.finish:words.next;
 $("reflection").hidden = !final;
 $("reflection-question").textContent=story.question[lang];
 $("page-count").textContent=words.page(index+1,story.pages.length);
 $("progress").max=story.pages.length;
 $("progress").value=index+1;
 if (index+1<story.pages.length) warm(picture(book,index+1));
 try{localStorage.setItem("biko-pocket-last-story-v1",JSON.stringify({book,page:index+1}));}catch{}
 if (focusTarget) $("chapter").focus({preventScroll:true});
}
function selectBook(book, index=0, push=true, focus=true) {
 if (state.book) lastBook=state.book;
 state={...state,book,index};
 history[push?"pushState":"replaceState"]({}, "", urlFor(book,index,state.lang));
 render(focus);
 if(focus) window.scrollTo(0,0);
}
function turn(delta) {
 if (!state.book) return;
 const next = state.index+delta;
 if (next<0 || next>=stories[state.book].pages.length) return;
 selectBook(state.book,next,false);
}
for (const link of allBooks) link.addEventListener("click",(e)=>{
 if (e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0) return;
 e.preventDefault();selectBook(link.dataset.book);
});
$("shelf-link").addEventListener("click",(e)=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0) return;
 e.preventDefault();selectBook(null);
});
$("language").addEventListener("click",()=>{
 state.lang=state.lang==="ar"?"en":"ar";
 history.replaceState({},"",urlFor(state.book,state.index,state.lang));
 render(false);
});
$("previous").addEventListener("click",()=>turn(-1));
$("next").addEventListener("click",()=>{
 if (!state.book) return;
 if (state.index===stories[state.book].pages.length-1) selectBook(null);
 else turn(1);
});
window.addEventListener("popstate",()=>{state=readURL();render(true)});
window.addEventListener("keydown",(e)=>{
 if (!state.book || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
 if (["INPUT","SELECT","TEXTAREA"].includes(e.target?.tagName)||e.target?.isContentEditable) return;
 e.preventDefault();
 turn((e.key==="ArrowRight") === (state.lang==="en")?1:-1);
});
let swipe;
$("scene").addEventListener("touchstart",(e)=>{swipe=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
$("scene").addEventListener("touchcancel",()=>{swipe=null},{passive:true});
$("scene").addEventListener("touchend",(e)=>{
 if (!swipe || !e.changedTouches.length) return;
 const dx=e.changedTouches[0].clientX-swipe[0],dy=e.changedTouches[0].clientY-swipe[1];
 swipe=null;
 if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.65) turn((dx<0)===(state.lang==="en")?1:-1);
},{passive:true});
render(false);

if(typeof fetch==='function')fetch('/api/club-content').then(r=>r.ok?r.json():null).then(data=>{
 const feed=data?.state;if(!feed)return;
 const published=Array.isArray(feed.stories)?feed.stories:[];
 const pages=Array.isArray(feed.storyOverrides)?feed.storyOverrides:[];
 for(const row of published){
  if(typeof row.id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,47}$/i.test(row.id))continue;
  const book=row.id,known=Object.hasOwn(stories,book);
  if(!row.visible){
   hiddenBooks.add(book);
   allBooks.find(a=>a.dataset.book===book)?.closest('article')?.setAttribute('hidden','');
   continue;
  }
  const overrides=pages.filter(x=>x.storyId===book&&Number.isInteger(x.page)&&x.page>=1&&x.page<=20).sort((a,b)=>a.page-b.page);
  if(!known){
   if(!(row.titleAr||row.titleEn)||!overrides.length)continue;
   const key='customName_'+book,desc='customDesc_'+book;
   strings.ar[key]=row.titleAr||row.titleEn;strings.en[key]=row.titleEn||row.titleAr;
   strings.ar[desc]=row.summaryAr||row.summaryEn||'';strings.en[desc]=row.summaryEn||row.summaryAr||'';
   const cover=document.createElement('article');cover.className='cover';
   const photo=document.createElement('div');photo.className='cover-photo';const img=document.createElement('img');img.src=safeStoryImage(overrides[0]?.imageUrl)||'/club-stories-media/oasis-01.webp';img.alt='';img.loading='lazy';photo.append(img);
   const body=document.createElement('div');body.className='cover-content';const title=document.createElement('h2');title.dataset.word=key;
   const blurb=document.createElement('p');blurb.dataset.word=desc;const a=document.createElement('a');a.className='primary open';a.dataset.book=book;a.dataset.word='open';body.append(title,blurb,a);cover.append(photo,body);document.querySelector('.shelves').append(cover);
   const story={title:key,question:{ar:'أيّ صفحة أعجبتك في هذه الحكاية؟',en:'Which page did you like best?'},pages:[]};
   overrides.forEach((page,i)=>{
    story.pages.push([strings.ar[key],page.textAr||page.textEn||'',strings.en[key],page.textEn||page.textAr||'']);
    const img=safeStoryImage(page.imageUrl);if(img)remotePictures.set(book+':'+i,img);
   });
   stories[book]=story;allBooks.push(a);
   a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();selectBook(book);});
  }else{
   const key=stories[book].title;
   for(const [l,ext] of [['ar','Ar'],['en','En']]){
    if(row['title'+ext])strings[l][key]=row['title'+ext];
    if(row['summary'+ext])strings[l][book+'Blurb']=row['summary'+ext];
   }
   for(const page of overrides){
    const x=page.page-1,old=stories[book].pages[x];if(!old)continue;
    if(page.textAr)old[1]=page.textAr;if(page.textEn)old[3]=page.textEn;
    const img=safeStoryImage(page.imageUrl);if(img)remotePictures.set(book+':'+x,img);
   }
  }
 }
 state=readURL();render();
}).catch(()=>{});
