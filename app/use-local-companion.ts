"use client";
import {useEffect,useRef,useState} from "react";
import {makeBrain,generate,safeRedirect,expression,type ModelSize,type LocalBrain,type Log} from "./local-brain";
import type {Lang,Mood} from "./companion-data";
type Phase="off"|"listening"|"thinking"|"speaking";
export function useLocalCompanion(lang:Lang,onMood:(m:Mood)=>void,onMessage:(m:Log)=>void){
 const [ready,setReady]=useState(false),[loading,setLoading]=useState(false),[progress,setProgress]=useState(0),[error,setError]=useState(""),[phase,setPhase]=useState<Phase>("off"),[active,setActive]=useState(false),[voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),[voiceURI,setVoiceURI]=useState(""),[allowBrowserSpeech,setAllowBrowserSpeech]=useState(false),[listenInfo,setListenInfo]=useState("");
 const engine=useRef<LocalBrain|null>(null),loadingRef=useRef(false),loadController=useRef<AbortController|null>(null),session=useRef(false),recognizer=useRef<any>(null),job=useRef(0),thinking=useRef(false),history=useRef<Log[]>([]),restart=useRef<ReturnType<typeof setTimeout>|null>(null),alive=useRef(true), callbacks=useRef({onMood,onMessage});callbacks.current={onMood,onMessage};
 const locale=lang==="ar"?"ar-EG":"en-US";
 useEffect(()=>{alive.current=true;setReady(false);setProgress(0);history.current=[];const update=()=>{if(typeof speechSynthesis!=="undefined"){const all=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith(lang)&&v.localService);setVoices(all);setVoiceURI(v=>all.some(x=>x.voiceURI===v)?v:(all.find(a=>/female|zira|samantha|naayf|aisha|amina|ليلى|أنثى/i.test(a.name))||all[0])?.voiceURI||"")}};update();window.speechSynthesis?.addEventListener("voiceschanged",update);
 const hide=()=>{if(document.hidden)stop()};document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",hide);
 return()=>{alive.current=false;loadController.current?.abort();stop();void engine.current?.unload().catch(()=>{});engine.current=null;document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",hide);window.speechSynthesis?.removeEventListener("voiceschanged",update)}},[lang]);
 function stop(){session.current=false;job.current++;thinking.current=false;if(restart.current)clearTimeout(restart.current);try{recognizer.current?.abort()}catch{}recognizer.current=null;if(typeof speechSynthesis!=="undefined")speechSynthesis.cancel();setActive(false);setPhase("off");callbacks.current.onMood("happy");engine.current?.interruptGenerate()}
 async function unload(){
  stop();const previous=engine.current;engine.current=null;history.current=[];
  setReady(false);setProgress(0);
  if(previous)await previous.unload().catch(()=>{});
 }
 function cancelLoad(){loadController.current?.abort();}
 async function load(size:ModelSize,cacheOnly=false){
  if(loadingRef.current)return false;stop();setError("");setLoading(true);loadingRef.current=true;setProgress(0);setReady(false);
  const controller=new AbortController();loadController.current=controller;
  try{if(engine.current){await engine.current.unload();engine.current=null}
   const e=await makeBrain(size,n=>{if(alive.current&&!controller.signal.aborted)setProgress(Math.round(Math.max(0,Math.min(1,n))*100))},controller.signal,cacheOnly);if(!alive.current||controller.signal.aborted){await e.unload();return false}engine.current=e;setReady(true);setProgress(100);return true;
  }catch(e){if(alive.current&&!controller.signal.aborted)setError(cacheOnly?(lang==="ar"?"الملفات المحفوظة غير مكتملة أو تعذّر فتحها. يمكنك تنزيل الملفات الناقصة يدويًا.":"Saved files were incomplete or unreadable. You can manually download missing files."):(lang==="ar"?"تعذّر تجهيز العقل المحلي. جرّب شبكة Wi-Fi مستقرة. ":"Local setup failed. Try a stable Wi-Fi connection. ")+(e instanceof Error?e.message:""));return false}
  finally{loadController.current=null;loadingRef.current=false;if(alive.current)setLoading(false)}
 }
 function speak(text:string,done:()=>void){
  if(!session.current){done();return}
  const synth=typeof speechSynthesis!=="undefined"?speechSynthesis:null;
  const voice=voices.find(v=>v.voiceURI===voiceURI);
  if(!synth||!voice){setError(lang==="ar"?"مش موجود صوت عربي محلي متاح. الحوار النصي لسه شغال.":"No local voice found; text chat still works.");done();return}
  const u=new SpeechSynthesisUtterance(text);u.lang=locale;u.voice=voice;u.pitch=1.65;u.rate=1.05;
  setPhase("speaking");u.onend=done;u.onerror=done;try{synth.speak(u)}catch{done()}
 }
 async function ask(raw:string){
  const q=raw.trim().slice(0,450);if(!q||thinking.current||!engine.current)return false;
  const id=++job.current;thinking.current=true;setError("");setPhase("thinking");callbacks.current.onMood("think");
  try{recognizer.current?.abort()}catch{}recognizer.current=null;const previous=history.current.slice(-8);const user:Log={role:"user",text:q};history.current.push(user);callbacks.current.onMessage(user);
  try{
   const redirect=safeRedirect(q,lang);const answer=redirect?{text:redirect,mood:"think" as Mood}:await generate(engine.current,q,previous,lang);const reply=answer.text;
   if(id!==job.current||!alive.current)return false;
   if(!reply)throw Error("Local model returned no reply.");
   const guarded=safeRedirect(reply,lang)||reply;
   const message:Log={role:"biko",text:guarded};history.current.push(message);history.current=history.current.slice(-16);callbacks.current.onMessage(message);callbacks.current.onMood(guarded===reply?answer.mood:"think");
   thinking.current=false;
   if(session.current){speak(guarded,()=>{if(id===job.current&&session.current){setPhase("listening");restart.current=setTimeout(()=>listen(),350)}else if(id===job.current)setPhase("off")})}
   else setPhase("off");
   return true;
  }catch(e){if(id===job.current){const current=engine.current;
 if(current&&"backend" in current&&current.backend==="cpu"&&!current.alive()){engine.current=null;setReady(false);setProgress(0);}
 const message=e instanceof Error?e.message:"Local generation failed";
 setError(lang==="ar"&&message==="Local reply timed out."?"الرد المحلي اتأخر ووقف. النسخة دي لسه تجريبية.":message);
 setPhase("off");thinking.current=false;if(session.current)stop()}return false}
 }
 function listen(){
  if(!session.current||thinking.current)return;const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  if(!Speech){setError("Microphone recognition is not supported.");stop();return}
  const r=new Speech();recognizer.current=r;r.lang=locale;r.continuous=false;r.interimResults=false;r.maxAlternatives=1;if(!allowBrowserSpeech)r.processLocally=true;
  let result=false;r.onstart=()=>{if(session.current){setPhase("listening");callbacks.current.onMood("listen")}};
  r.onresult=(evt:any)=>{if(recognizer.current!==r||!session.current)return;const text=evt.results?.[0]?.[0]?.transcript;if(text){result=true;void ask(text)}};
  r.onend=()=>{if(recognizer.current!==r)return;recognizer.current=null;if(!result&&session.current&&!thinking.current)restart.current=setTimeout(listen,600)};
  r.onerror=(evt:any)=>{if(recognizer.current!==r)return;if(["no-speech","aborted"].includes(evt.error))return;setError(lang==="ar"?"تعذر التعرف على الصوت: "+evt.error:"Speech recognition failed: "+evt.error);stop()};
  try{r.start()}catch{setError("Microphone could not start.");stop()}
 }
 async function start(){
  if(!ready||session.current)return;setError("");const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  if(!Speech){setError(lang==="ar"?"المتصفح لا يدعم التعرف على الصوت. اكتب لبيكو.":"Speech recognition is unavailable. Use text.");return}
  if(!allowBrowserSpeech){
   if(!("processLocally" in Speech.prototype)||typeof Speech.available!=="function"){setError(lang==="ar"?"التعرف المحلي على الصوت غير مدعوم هنا. يمكنك تفعيل خيار خدمة التعرف الخاصة بالمتصفح أو الكتابة.":"On-device speech is unsupported here. Opt in to browser recognition or type.");return}
   try{const status=await Speech.available({langs:[locale],processLocally:true});if(status==="downloadable"){setListenInfo(lang==="ar"?"جارٍ تنزيل حزمة اللغة المحلية…":"Downloading local language pack…");const ok=await Speech.install({langs:[locale],processLocally:true});if(!ok)throw Error("Language pack install failed")}else if(status!=="available")throw Error("Local language pack unavailable");setListenInfo("")}catch(e){setListenInfo("");setError(lang==="ar"?"حزمة التعرف المحلي على العربية غير متاحة. استخدم الكتابة أو فعّل خدمة المتصفح.":"Local language pack unavailable. Type or opt in to browser recognition.");return}
  }
  if(!voices.some(v=>v.voiceURI===voiceURI)){setError(lang==="ar"?"اختار أو نزّل صوت عربي محلي على الموبايل الأول.":"Install or select a local voice first.");return}
  session.current=true;setActive(true);setPhase("listening");listen()
 }
 return {ready,loading,progress,error,phase,active,voices,voiceURI,setVoiceURI,allowBrowserSpeech,setAllowBrowserSpeech,listenInfo,load,cancelLoad,unload,ask,start,stop};
}
