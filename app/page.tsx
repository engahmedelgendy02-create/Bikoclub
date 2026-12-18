"use client";
import React,{useEffect,useRef,useState} from "react";
import {Mic,MicOff,Send,Scan,X,Settings,ShieldCheck,Sparkles,LoaderCircle} from "lucide-react";
import Biko3D from "./biko-3d";
import BikoFallback from "./biko-fallback";
import {type Mood,type Lang} from "./companion-data";
import {useLocalCompanion} from "./use-local-companion";
import {type ModelSize} from "./local-brain";
type Msg={role:"user"|"biko";text:string};
const faces=["front","right","back","left"];
const bootKey="biko-local9-mode";
export default function Page(){
 const [lang,setLang]=useState<Lang>("ar"),[messages,setMessages]=useState<Msg[]>([]),[input,setInput]=useState(""),[mood,setMood]=useState<Mood>("happy"),[notice,setNotice]=useState(""),[holo,setHolo]=useState(false),[guide,setGuide]=useState(true),[size,setSize]=useState(100),[settings,setSettings]=useState(false),[model,setModel]=useState<ModelSize>("light"),[show3D,setShow3D]=useState(false),[phone,setPhone]=useState(true),[recover,setRecover]=useState(false),[activating,setActivating]=useState(false);
 const chat=useRef<HTMLDivElement>(null),lastActivity=useRef(Date.now()),activation=useRef(false);
 const ar=lang==="ar",tr=(en:string,a:string)=>ar?a:en;
 const addMessage=(m:Msg)=>{lastActivity.current=Date.now();setMessages(old=>[...old,m].slice(-24))};
 const live=useLocalCompanion(lang,setMood,addMessage);
 const speaking=live.phase==="speaking",listening=live.phase==="listening",busy=activating||live.loading||live.phase==="thinking";
 const use3D=show3D&&!live.ready&&!busy&&!live.active;
 useEffect(()=>{setPhone(window.matchMedia("(max-width: 850px), (pointer: coarse)").matches);try{setRecover(localStorage.getItem(bootKey)==="loading");}catch{}},[]);
 async function activate(){
  if(activation.current||live.loading)return;
  activation.current=true;setActivating(true);setNotice("");setShow3D(false);setHolo(false);
  // Release the avatar's WebGL context before WebGPU allocates model memory.
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  try{localStorage.setItem(bootKey,"loading")}catch{}
  try{await live.load(phone||recover?"light":model)}
  finally{try{localStorage.removeItem(bootKey)}catch{}activation.current=false;setActivating(false);setRecover(false)}
 }
 async function toggleAvatar(){
  if(busy)return;
  if(use3D){setShow3D(false);return}
  if(live.active){setNotice(tr("End the voice session before switching to 3D.","أنهِ المحادثة الصوتية الأول علشان تتحول للمجسّم."));return}
  setNotice("");if(live.ready){setActivating(true);try{await live.unload()}finally{setActivating(false)}}
  setShow3D(true)
 }
 useEffect(()=>{if(chat.current)chat.current.scrollTop=chat.current.scrollHeight},[messages]);
 useEffect(()=>{if(live.active||busy)return;const i=setInterval(()=>{const elapsed=Date.now()-lastActivity.current;setMood(elapsed>60000?"sleep":elapsed>35000?"sit":elapsed>18000?"stretch":"happy")},2500);return()=>clearInterval(i)},[live.active,busy]);
 useEffect(()=>{document.body.style.overflow=holo?"hidden":"";return()=>{document.body.style.overflow=""}},[holo]);
 const hello=tr("Hey, explorer! Ready for an adventure?","أهلاً يا بطل! جاهز للمغامرة؟");
 function toggleVoice(){setNotice("");if(live.active){live.stop();lastActivity.current=Date.now();return}if(!live.ready){setNotice(tr("Download the local brain first.","نزّل عقل بيكو المحلي الأول."));return}lastActivity.current=Date.now();void live.start()}
 async function ask(raw:string){const text=raw.trim().slice(0,450);if(!text||busy)return;setNotice("");if(!live.ready){setNotice(tr("Activate Biko first.","فعّل بيكو الأول."));return}setInput("");await live.ask(text)}
 function openHolo(){setHolo(true);try{void document.documentElement.requestFullscreen?.().catch(()=>{})}catch{}}
 function closeHolo(){setHolo(false);if(document.fullscreenElement)void document.exitFullscreen?.().catch(()=>{})}
 const status=live.loading?tr("Loading brain…","بيجهز العقل…"):busy?tr("Thinking…","بيفكر…"):speaking?tr("Speaking…","بيتكلم…"):listening?tr("Listening continuously","سامعك…"):tr("Ready","جاهز");
 const buttonLabel=live.active?tr("End conversation","إنهاء المحادثة"):tr("Start voice conversation","ابدأ محادثة صوتية مباشرة");
 return <main className="app" dir={ar?"rtl":"ltr"}>
 <header className="header"><a className="brand" href="/"><img src="/biko/front.webp" alt=""/><div><strong>BIKO<span> CLUB</span></strong><small>MAGIC COMPANION · LOCAL 9</small></div></a><div className="header-actions"><button className="plain lang" onClick={()=>{live.stop();setLang(ar?"en":"ar");setMessages([]);setNotice("")}}>{ar?"English":"العربية"}</button><button className="plain icon" aria-label={tr("Settings","الإعدادات")} onClick={()=>setSettings(true)}><Settings size={20}/></button></div></header>
 <div className="wrap"><div className="intro"><div className="eyebrow"><span/>{live.ready?tr("On-device AI · No paid API","ذكاء على جهازك · بدون API مدفوع"):tr("Local intelligence","ذكاء محلي")}</div><h1>{tr("Meet Biko!","أهلاً، أنا بيكو!")}</h1></div>
 <div className="primary-voice"><div className="live-actions">
 {!live.ready?<><label htmlFor="local-model">{tr("Choose local AI","اختار عقل بيكو")}</label><select id="local-model" value={phone||recover?"light":model} onChange={e=>setModel(e.target.value as ModelSize)} disabled={activating||live.loading}>{!phone&&!recover&&<option value="standard">{tr("Standard · 1.5B parameters","الأساسي · 1.5 مليار معامل")}</option>}<option value="light">{tr("Light · 0.5B parameters","خفيف · نصف مليار معامل")}</option></select><button className="live-button" disabled={activating||live.loading} onClick={()=>void activate()}>{live.loading?<LoaderCircle className="spin"/>:<Sparkles/>}{live.loading?tr("Loading "+live.progress+"%","جارٍ التحميل "+live.progress+"%"):tr("Activate Biko (first-time download)","فعّل بيكو لأول مرة")}</button>{live.loading&&<progress max={100} value={live.progress}/>}<p>{tr("One-time model download. Wi-Fi recommended. Requires WebGPU. Voice mode uses a lightweight animated avatar, with 3D off to save memory.","تنزيل النموذج مرة واحدة على Wi-Fi. بعد التفعيل، الحوار بيستخدم شخصية متحركة خفيفة بدل الـ3D لتقليل استهلاك الذاكرة.")}</p><button className="plain voice-settings" type="button" disabled aria-describedby="voice-setup-hint"><Mic size={16}/>{buttonLabel}</button><p id="voice-setup-hint">{tr("Available after activation. Then one tap starts a voice session.","الزر هيشتغل بعد تفعيل بيكو. بعدها ضغطة واحدة تبدأ الحوار الصوتي.")}</p></>:<><button className={"live-button "+(live.active?"recording":"")} onClick={toggleVoice}>{live.active?<MicOff/>:<Mic/>}{buttonLabel}</button><p>{live.active?tr("Talk naturally. Biko listens again after each reply.","اتكلم عادي. بيكو يرجع يسمعك تلقائي بعد كل رد."):tr("Tap once to begin hands-free turn-taking.","ضغطة واحدة لبدء الحوار التلقائي.")}</p></>}
 {recover&&<p role="status">{tr("The last load was interrupted. The light model and 3D-off mode are selected.","التحميل السابق اتقطع. اخترنا النموذج الخفيف ووقفنا المجسّم تلقائيًا.")}</p>}
 {(notice||live.error||live.listenInfo)&&<p className="notice" role="status">{notice||live.error||live.listenInfo}</p>}{live.ready&&<button className="plain voice-settings" onClick={()=>setSettings(true)}>{tr("Microphone and voice settings","إعدادات المايك والصوت")}</button>}</div>
</div><div className="layout"><section className="stage"><div className="stage-top"><span><span className="status-dot"/>{status}</span><button className="portal-button" onClick={openHolo}><Scan size={19}/>{tr("Hologram","الهولوجرام")}</button></div>
 <div className="starfield">{Array.from({length:27},(_,i)=><i key={i} style={{left:((i*137+13)%100)+"%",top:((i*71+9)%100)+"%",animationDelay:(i%5)*.63+"s",opacity:.3+(i%4)*.14}}/>)}</div><div className="orbit o1"/><div className="orbit o2"/><div className="orbit o3"/><div className="platform"/><div className="hero">{!holo&&<div className="biko-3d-shell large">{use3D?<Biko3D mood={mood} talk={speaking} large energy={null}/>:<BikoFallback mood={mood} talk={speaking}/>}</div>}</div>
 <div className="avatar-mode"><button className="plain" disabled={busy||live.active} onClick={()=>void toggleAvatar()}>{use3D?tr("Use lightweight avatar","ارجع للشخصية الخفيفة"):live.ready?tr("Stop local AI and try 3D","أوقف العقل المحلي وجرّب 3D"):tr("Try 3D separately","جرّب المجسّم 3D لوحده")}</button><small>{use3D?tr("Swipe sideways to rotate","اسحب يمين أو شمال عشان تلفّ بيكو"):tr("Lightweight mode","الوضع الخفيف")}</small></div></section>
 <section className="conversation"><div className="chat-head"><div><span className="mini-avatar"><img src="/biko/front.webp" alt=""/></span><div><h2>{tr("Conversation","المحادثة")}</h2><small>{tr("Conversation · Private adult test","محادثة · اختبار خاص للبالغين")}</small></div></div></div>
 <div className="messages" ref={chat} aria-live="polite">{messages.length===0&&<div className="bubble biko">{hello}</div>}{messages.map((m,i)=><div key={i} className={"bubble "+m.role}>{m.text}</div>)}{busy&&<div className="bubble biko"><LoaderCircle className="spin" size={21}/></div>}</div>
 <form className="composer" onSubmit={e=>{e.preventDefault();void ask(input)}}><input aria-label={tr("Ask Biko","اسأل بيكو")} placeholder={tr("Or type a message…","أو اكتب رسالة…")} value={input} onChange={e=>setInput(e.target.value)} maxLength={500}/><button className="send" aria-label={tr("Send","إرسال")} disabled={!input.trim()||busy||!live.ready}><Send size={19}/></button></form>
 </section></div><footer><ShieldCheck size={17}/>{tr("Private adult-only test. AI inference is local; optional browser speech service may transmit audio. No conversation history saved.","اختبار خاص للبالغين فقط. الذكاء يعمل محليًا؛ خدمة التعرف الصوتي الاختيارية قد ترسل الصوت للمتصفح. لا نحفظ سجل المحادثة.")}</footer></div>
 {settings&&<div className="modal-backdrop" onClick={()=>setSettings(false)}><section className="modal" onClick={e=>e.stopPropagation()}><div className="modal-top"><h2>{tr("Settings","الإعدادات")}</h2><button className="plain icon" onClick={()=>setSettings(false)}><X/></button></div><label htmlFor="voice-choice">{tr("Local device voice","الصوت المحلي على جهازك")}</label><select id="voice-choice" value={live.voiceURI} onChange={e=>live.setVoiceURI(e.target.value)} disabled={live.active}>{live.voices.length===0&&<option value="">{tr("No local voice installed","لا يوجد صوت محلي مناسب")}</option>}{live.voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}</select><p>{tr("Pitch is adjusted for a youthful cartoon effect, but voice quality depends on the installed voice. Puck is not available offline.","النبرة مرفوعة لمظهر كرتوني طفولي، لكن جودة الصوت تعتمد على صوت الهاتف المحلي. Puck غير متاح أوفلاين.")}</p><label className="setting"><input type="checkbox" checked={live.allowBrowserSpeech} disabled={live.active} onChange={e=>live.setAllowBrowserSpeech(e.target.checked)}/>{tr("Allow optional browser speech recognition (may send audio to its provider)","السماح بخدمة التعرف الصوتي للمتصفح (قد ترسل الصوت للمزود)")}</label><p>{tr("The local model learns context in the current session; it does not retrain itself. Only adult testing is supported.","النموذج يفهم السياق أثناء الجلسة، لكنه لا يعيد تدريب نفسه. التجربة للبالغين فقط.")}</p><button className="primary" onClick={()=>setSettings(false)}>{tr("Done","تم")}</button></section></div>}
{holo&&<section className="holo" dir="ltr"><div className="holo-field" style={{"--holo-scale":size/100} as React.CSSProperties}>{faces.map((f,i)=><div key={f} className={"holo-position h"+i}><div className="biko-3d-shell">{use3D&&!phone?<Biko3D face={f} mood={mood} talk={speaking} energy={null}/>:<BikoFallback face={f} mood={mood} talk={speaking}/>}</div></div>)}{guide&&<div className="pyramid-guide"><span>+</span></div>}</div><div className="holo-toolbar"><button onClick={closeHolo} aria-label="Exit hologram"><X size={20}/></button><button onClick={toggleVoice} aria-label={buttonLabel} className={live.active?"on":""}>{live.active?<MicOff size={21}/>:<Mic size={21}/>}</button><button onClick={()=>setGuide(!guide)} aria-label="Toggle guide"><Scan size={21}/></button><label><input aria-label="Image size" type="range" min="60" max="135" value={size} onChange={e=>setSize(+e.target.value)}/></label></div>{guide&&<div className="holo-caption">{tr("Center the pyramid on +. Dim lights. Tap microphone once to start a session.","حط الهرم على + وخفف الإضاءة. اضغط المايك مرة واحدة لبدء الحوار.")}</div>}{(notice||live.error)&&<div className="holo-notice">{notice||live.error}</div>}</section>}
 </main>
}
