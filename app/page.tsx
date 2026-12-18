"use client";
import React,{useState,useEffect,useRef} from "react";
import {Mic,MicOff,Volume2,VolumeX,Send,Sparkles,BookOpen,Users,Gamepad2,Compass,Scan,RotateCw,X,Settings,ShieldCheck,LoaderCircle} from "lucide-react";
import {voiceKeys} from "./voice-keys";
import {answerDemo,type Answer,type Mood,type Lang} from "./companion-data";
type Msg={role:"user"|"biko",text:string};
const topics=[{icon:Compass,en:"Explore the club",ar:"عرفني بالموقع",q:"Tell me about BIKO CLUB",qa:"عرفني بموقع بيكو كلوب"},{icon:Users,en:"Meet the heroes",ar:"الشخصيات",q:"Tell me about the characters",qa:"عرفني بالشخصيات"},{icon:BookOpen,en:"Story time",ar:"احكيلي حكاية",q:"Tell me a story",qa:"احكيلي قصة"},{icon:Gamepad2,en:"Play a quiz",ar:"نلعب لعبة",q:"Play a quiz",qa:"نلعب لعبة"},{icon:Sparkles,en:"Make me laugh",ar:"ضحكني",q:"Tell me a joke",qa:"قول نكتة وضحكني"},{icon:RotateCw,en:"Super dance",ar:"ارقص يا بيكو",q:"Dance Biko!",qa:"ارقص يا بيكو"}];
const welcome={en:"Hey, explorer! I'm Biko. Ready to discover our club?",ar:"أهلاً يا مستكشف! أنا بيكو. جاهز نكتشف عالمنا سوا؟"};
const faces=["front","right","back","left"];
function Character({face="front",mood="happy",talk=false,large=false}:{face?:string,mood?:Mood,talk?:boolean,large?:boolean}){
 return <div className={`character ${large?"large":""} ${mood} ${talk?"talk":""} face-${face}`}>
   <img className="biko-image" src={`/biko/${face}.webp`} alt={`Biko ${face} view`} draggable={false}/>
   {face==="front"&&<div className="mouth" aria-hidden="true"><img src="/biko/front.webp" alt=""/></div>}
   {face==="front"&&<><div className="blink eye-left"/><div className="blink eye-right"/></>}
 </div>
}
export default function Page(){
 const [lang,setLang]=useState<Lang>("ar"),[msgs,setMsgs]=useState<Msg[]>([]),[input,setInput]=useState(""),[mood,setMood]=useState<Mood>("happy"),[speaking,setSpeaking]=useState(false),[listening,setListening]=useState(false),[waiting,setWaiting]=useState(false),[muted,setMuted]=useState(false),[holo,setHolo]=useState(false),[size,setSize]=useState(100),[guide,setGuide]=useState(true),[face,setFace]=useState("front"),[dialog,setDialog]=useState(false),[ready,setReady]=useState(false),[api,setApi]=useState(false),[useAI,setUseAI]=useState(false),[notice,setNotice]=useState(""),[supported,setSupported]=useState(false);
 const audioRef=useRef<HTMLAudioElement|null>(null),sr=useRef<any>(null), speakingTimer=useRef<any>(null),turn=useRef(0),listeningTimer=useRef<any>(null),speechJob=useRef(0),chat=useRef<HTMLDivElement>(null),last=useRef("");
 const ar=lang==="ar", tr=(e:string,a:string)=>ar?a:e;
 const current=msgs.filter(m=>m.role==="biko").at(-1)?.text||welcome[lang];
 useEffect(()=>{setSupported(!!((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition));fetch("/api/companion",{cache:"no-store"}).then(r=>r.json()).then((d:any)=>setApi(!!d.connected)).catch(()=>{});return()=>{if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();sr.current?.abort();clearTimeout(listeningTimer.current);clearTimeout(speakingTimer.current)}},[]);
 useEffect(()=>{document.body.style.overflow=holo?"hidden":"";return()=>{document.body.style.overflow=""}},[holo]);
 useEffect(()=>{if(chat.current)chat.current.scrollTop=chat.current.scrollHeight},[msgs]);
 useEffect(()=>{if(mood==="wave"){const i=setInterval(()=>setFace(f=>faces[(faces.indexOf(f)+1)%4]),380);const t=setTimeout(()=>{clearInterval(i);setFace("front")},1600);return()=>{clearInterval(i);clearTimeout(t);setFace("front")}}},[mood]);
 useEffect(()=>{if(!speaking && mood!=="happy"){const id=setTimeout(()=>setMood("happy"),2300);return()=>clearTimeout(id)}},[speaking,mood]);
 function stopSpeech(){audioRef.current?.pause();audioRef.current=null;speechJob.current++;clearTimeout(speakingTimer.current);if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();setSpeaking(false)}
 function speak(text:string,m:Mood="happy"){
   stopSpeech();last.current=text;setMood(m);if(muted)return;
   const job=++speechJob.current;
   let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
   const key=(hash>>>0).toString(16);
   const recorded=!ar&&voiceKeys.has(key);
   function offline(){
     if(job!==speechJob.current||!recorded)return false;
     const el=new Audio("/voices/"+key+".mp3");audioRef.current=el;
     el.onplaying=()=>{if(job===speechJob.current)setSpeaking(true)};
     el.onended=()=>{if(job===speechJob.current)setSpeaking(false)};
     el.onerror=()=>{if(job===speechJob.current){setSpeaking(false);setNotice(tr("Audio could not play. Tap replay.","الصوت غير متاح، اضغط إعادة التشغيل."))}};
     setSpeaking(true);el.play().catch(()=>{if(job===speechJob.current){setSpeaking(false);setNotice(tr("Tap the speaker to play Biko's voice.","اضغط على علامة الصوت لتشغيل صوت بيكو."))}});
     return true;
   }
   if(typeof speechSynthesis==="undefined"){if(!offline())setNotice(tr("Text-to-speech is not available in this browser.","المتصفح لا يدعم نطق النص."));return;}
   const voices=speechSynthesis.getVoices();
   const v=voices.find(v=>v.lang.toLowerCase()===(ar?"ar-eg":"en-us"))||voices.find(v=>v.lang.startsWith(lang));
   if(!v&&recorded){offline();return}
   const u=new SpeechSynthesisUtterance(text);u.lang=ar?"ar-EG":"en-US";u.pitch=1.23;u.rate=ar?.92:1.0;if(v)u.voice=v;
   u.onstart=()=>{if(job===speechJob.current)setSpeaking(true)};
   u.onend=()=>{if(job===speechJob.current){setSpeaking(false);clearTimeout(speakingTimer.current)}};
   u.onerror=()=>{if(job===speechJob.current){clearTimeout(speakingTimer.current);if(!offline()){setSpeaking(false);setNotice(tr("Voice unavailable. Try another browser or install a phone voice.","الصوت العربي غير متاح. جرّب Chrome أو نزّل صوت اللغة العربية من إعدادات الموبايل."))}}};
   setSpeaking(true);speechSynthesis.speak(u);
   speakingTimer.current=setTimeout(()=>{if(job===speechJob.current){speechJob.current++;setSpeaking(false);speechSynthesis.cancel()}},Math.min(50000,Math.max(4500,text.length*140)));
 }
 async function ask(raw:string){const q=raw.trim().slice(0,240);if(!q||waiting)return;stopSpeech();setNotice("");setInput("");setReady(true);const stamp=++turn.current;const prior=msgs.slice(-6);setMsgs(m=>[...m,{role:"user" as const,text:q}].slice(-20));setWaiting(true);setMood("think");let a:Answer=answerDemo(q,lang);
   if(api&&useAI){try{const res=await fetch("/api/companion",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message:q,lang,history:prior})});if(!res.ok)throw Error("api");a=await res.json();if(typeof a.text!=="string"||!["happy","laugh","think","story","wave"].includes(a.mood))throw Error("format");}catch{setNotice(tr("AI unavailable; using demo answers.","الربط الذكي غير متاح؛ بيكو يرد بالوضع التجريبي."));}}
   if(stamp!==turn.current)return;setMsgs(m=>[...m,{role:"biko" as const,text:a.text}].slice(-20));setWaiting(false);speak(a.text,a.mood);
 }
 function startVoice(){setNotice("");if(listening){sr.current?.stop();setListening(false);return}if(!ready){setNotice(tr("Tap Start first. Voice recognition may use your device's speech service; do not share personal data.","اضغط ابدأ أولاً. الميكروفون قد يستخدم خدمة التعرف على الكلام الخاصة بالهاتف؛ لا تشارك معلومات شخصية."));return}const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;if(!Speech){setNotice(tr("Voice input is not available here. Use Chrome on Android or type below.","الميكروفون غير مدعوم هنا. افتح Chrome على أندرويد أو اكتب سؤالك."));return}
   stopSpeech();const r=new Speech();sr.current=r;r.lang=ar?"ar-EG":"en-US";r.continuous=false;r.interimResults=false;r.maxAlternatives=1;r.onstart=()=>{setListening(true);setMood("think")};r.onend=()=>{setListening(false);clearTimeout(listeningTimer.current)};r.onerror=()=>{setListening(false);setNotice(tr("Microphone unavailable. Check browser permission or use text.","تعذر تشغيل الميكروفون. راجع الأذونات أو استخدم الكتابة."))};r.onresult=(e:any)=>{const text=e.results?.[0]?.[0]?.transcript;if(text)void ask(text)};try{r.start();listeningTimer.current=setTimeout(()=>{try{r.stop()}catch{}},10000)}catch{setNotice(tr("Couldn't start microphone.","لم يبدأ الميكروفون."))}
 }
 function begin(){setReady(true);speak(welcome[lang],"wave")}
 function changeLang(){turn.current++;setWaiting(false);stopSpeech();sr.current?.abort();setLang(ar?"en":"ar");setMsgs([]);setReady(false);setNotice("");setListening(false)}
 function toggleHolo(){setNotice("");setHolo(true);setGuide(true);try{document.documentElement.requestFullscreen?.().catch(()=>{})}catch{}}
 function closeHolo(){setHolo(false);if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})}
 const status=waiting?tr("Thinking…","بيفكر…"):listening?tr("Listening…","بيسمعك…"):speaking?tr("Speaking…","بيتكلم…"):tr("Ready to explore","جاهز للمغامرة");
 const mode=api&&useAI?tr("Live AI","ذكاء اصطناعي متصل"):tr("Free demo","تجربة مجانية");
 return <main className="app" dir={ar?"rtl":"ltr"}>
  <header className="header"><a className="brand" href="/"><img src="/biko/front.webp" alt=""/><div><strong>BIKO<span> CLUB</span></strong><small>MAGIC COMPANION</small></div></a><div className="header-actions"><button className="plain lang" onClick={changeLang}>{ar?"English":"العربية"}</button><button className="plain icon" aria-label={tr("Settings","الإعدادات")} onClick={()=>setDialog(true)}><Settings size={20}/></button></div></header>
  <div className="wrap"><div className="intro"><div className="eyebrow"><span/> {mode}</div><h1>{tr("Meet your adventure guide.","قابل بيكو، مرشد مغامراتك!")}</h1><p>{tr("Talk, listen, and bring Biko's world to life.","اتكلم مع بيكو واكتشف عالمه ومغامراته.")}</p></div>
  <div className="layout"><section className="stage"><div className="stage-top"><span><span className="status-dot"/> {status}</span><button className="portal-button" onClick={toggleHolo}><Scan size={19}/>{tr("Magic Portal","الهولوجرام")}</button></div>
    <div className="starfield">{Array.from({length:27},(_,i)=><i key={i} style={{left:((i*137+13)%100)+"%",top:((i*71+9)%100)+"%",animationDelay:(i%5)*.63+"s",opacity:.3+(i%4)*.14}}/>)}</div><div className="orbit o1"/><div className="orbit o2"/><div className="orbit o3"/><div className="platform"/><div className="hero"><Character face={face} mood={mood} talk={speaking} large/></div><div className="stage-bottom"><div className={`waveform ${speaking||listening?"active":""}`}>{[7,13,25,14,30,21,11,19,7].map((h,i)=><i key={i} style={{height:h,animationDelay:i*.08+"s"}}/>)}</div><span>BIKO</span><button className="plain round" aria-label="Mute or unmute" onClick={()=>{if(!muted)stopSpeech();setMuted(!muted)}}>{muted?<VolumeX/>:<Volume2/>}</button></div>
    {!ready&&<button className="start" onClick={begin}><Sparkles size={20}/>{tr("Bring Biko to life","ابدأ مع بيكو")}</button>}
  </section>
  <section className="conversation"><div className="chat-head"><div><span className="mini-avatar"><img src="/biko/front.webp" alt=""/></span><div><h2>{tr("Talk with Biko","اتكلم مع بيكو")}</h2><small>{tr("Voice + text · Private prototype","صوت وكتابة · تجربة خاصة")}</small></div></div><button className="plain" title={tr("Replay last response","أعد تشغيل الرد")} onClick={()=>{if(muted)setNotice(tr("Unmute first.","افتح الصوت أولاً."));else speak(current,mood)}}><Volume2 size={22}/></button></div>
    <div className="messages" ref={chat} aria-live="polite"><div className="bubble biko">{welcome[lang]}</div>{msgs.map((m,i)=><div key={i} className={`bubble ${m.role}`}>{m.text}</div>)}{waiting&&<div className="bubble biko"><LoaderCircle className="spin" size={21}/></div>}</div>
    <div className="topics"><span>{tr("Try asking","جرّب تسأل")}</span><div>{topics.map(t=><button key={t.en} onClick={()=>void ask(ar?t.qa:t.q)} disabled={waiting}><t.icon size={18}/>{ar?t.ar:t.en}</button>)}</div></div>
    {notice&&<p className="notice" role="status">{notice}</p>}
    <form className="composer" onSubmit={e=>{e.preventDefault();void ask(input)}}><button type="button" className={`mic ${listening?"listening":""}`} onClick={startVoice} disabled={waiting} aria-label={tr("Talk","تحدث")}>{listening?<MicOff size={23}/>:<Mic size={23}/>}</button><input aria-label={tr("Ask Biko","اسأل بيكو")} placeholder={tr("Ask Biko something…","اسأل بيكو أي سؤال…")} value={input} onChange={e=>setInput(e.target.value)} maxLength={240}/><button className="send" aria-label={tr("Send","إرسال")} disabled={!input.trim()||waiting}><Send size={19}/></button></form>
  </section></div>
  <footer><ShieldCheck size={17}/>{tr("Adult-supervised prototype · No account or chat storage in the app · Microphone is optional.","نسخة خاصة لتجربة البالغين بإشرافهم · الموقع لا يحفظ المحادثات · الميكروفون اختياري.")}</footer></div>
  {dialog&&<div className="modal-backdrop" onClick={()=>setDialog(false)}><section className="modal" onClick={e=>e.stopPropagation()}><div className="modal-top"><h2>{tr("Prototype settings","إعدادات التجربة")}</h2><button className="plain icon" onClick={()=>setDialog(false)}><X/></button></div><p>{tr("This free prototype uses prepared answers and your phone's speech services. It isn't a general AI yet.","النسخة المجانية تستخدم ردوداً جاهزة وخدمات الصوت في الهاتف، وليست ذكاء اصطناعياً عاماً بعد.")}</p><button className="setting" onClick={()=>{if(!muted)stopSpeech();setMuted(!muted)}}><Volume2/>{tr("Voice","الصوت")}<strong>{muted?tr("Off","مغلق"):tr("On","مفعل")}</strong></button><button className="setting" onClick={()=>{if(api)setUseAI(!useAI);else setNotice(tr("An API key must be configured securely on the server.","يجب إعداد مفتاح API بشكل آمن في الخادم."))}}><Sparkles/>{tr("Live OpenAI","ربط OpenAI")}<strong>{api?(useAI?"ON":"OFF"):tr("Not connected","غير متصل")}</strong></button><p>{tr("Speech input may be processed by your browser or phone provider. Use sample questions or type if you prefer not to use the microphone. This is an adult-only test; child deployment requires additional privacy and safety review.","التعرف على الكلام قد يتم لدى مزود المتصفح أو الهاتف. يمكنك استخدام الأسئلة الجاهزة أو الكتابة. التجربة للبالغين فقط؛ الإطلاق للأطفال يحتاج مراجعة سلامة وخصوصية إضافية.")}</p><button className="primary" onClick={()=>setDialog(false)}>{tr("Done","تم")}</button></section></div>}
  {holo&&<section className="holo" dir="ltr"><div className="holo-field" style={{"--holo-scale":size/100} as React.CSSProperties}>
      {faces.map((f,i)=><div key={f} className={`holo-position h${i}`}><Character face={f} mood={mood==="wave"?"happy":mood} talk={speaking}/></div>)}
      {guide&&<div className="pyramid-guide"><span>+</span></div>}
    </div>
    <div className="holo-toolbar"><button onClick={closeHolo} aria-label="Exit hologram"><X size={20}/></button><button onClick={startVoice} aria-label="Microphone" className={listening?"on":""}>{listening?<MicOff size={21}/>:<Mic size={21}/>}</button><button aria-label="Replay" onClick={()=>speak(current,mood)}><Volume2 size={20}/></button><button onClick={()=>{setGuide(!guide)}} aria-label="Toggle pyramid alignment guide"><Scan size={21}/></button><label><input aria-label="Hologram image size" type="range" min="60" max="135" value={size} onChange={e=>setSize(+e.target.value)}/></label></div>
    {guide&&<div className="holo-caption">{tr("Lay phone flat, center the pyramid on +. Dim lights. Adjust size. Tap scan to hide guide.","ضع الهاتف أفقيًا، والهرم على علامة +. خفف الإضاءة واضبط الحجم. اضغط علامة المسح لإخفاء الدليل.")}{!ready&&<button onClick={begin}>{tr("Start","ابدأ")}</button>}</div>}
    {notice&&<div className="holo-notice">{notice}</div>}
  </section>}
 </main>
}
