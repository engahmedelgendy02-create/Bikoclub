"use client";
import {useEffect,useRef,useState} from "react";
import {validMood,type Mood,type Lang} from "./companion-data";
type Log={role:"user"|"biko";text:string};
type Phase="off"|"connecting"|"listening"|"thinking"|"speaking"|"error";
export function useRealtime(lang:Lang,onMood:(m:Mood)=>void,onMessage:(m:Log)=>void){
 const [phase,setPhase]=useState<Phase>("off"),[energy,setEnergy]=useState(0),[error,setError]=useState("");
 const active=useRef(false),pc=useRef<RTCPeerConnection|null>(null),dc=useRef<RTCDataChannel|null>(null),mic=useRef<MediaStream|null>(null),audio=useRef<HTMLAudioElement|null>(null),ctx=useRef<AudioContext|null>(null),frame=useRef(0),timeout=useRef<ReturnType<typeof setTimeout>|null>(null),generation=useRef(0),gesture=useRef<Mood>("happy"),callbacks=useRef({onMood,onMessage});callbacks.current={onMood,onMessage};
 function stop(next:Phase="off"){
  generation.current++;active.current=false;try{dc.current?.close();pc.current?.close()}catch{}dc.current=null;pc.current=null;
  mic.current?.getTracks().forEach(t=>t.stop());mic.current=null;
  audio.current?.pause();if(audio.current)audio.current.srcObject=null;audio.current=null;
  cancelAnimationFrame(frame.current);void ctx.current?.close().catch(()=>{});ctx.current=null;if(timeout.current)clearTimeout(timeout.current);timeout.current=null;
  setEnergy(0);setPhase(next);callbacks.current.onMood("happy");
 }
 useEffect(()=>{const hide=()=>{if(document.hidden&&active.current)stop()};document.addEventListener("visibilitychange",hide);window.addEventListener("pagehide",hide);return()=>{document.removeEventListener("visibilitychange",hide);window.removeEventListener("pagehide",hide);stop()}},[]);
 function send(e:unknown){if(dc.current?.readyState==="open")dc.current.send(JSON.stringify(e))}
 function fail(message:string){setError(message);stop("error")}
 async function start(){
  if(active.current)return;
  setError("");setPhase("connecting");active.current=true;const id=++generation.current;
  try{
   if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error("Browser microphone/WebRTC unavailable");
   const ac=new AudioContext();ctx.current=ac;await ac.resume();
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
   if(id!==generation.current){stream.getTracks().forEach(t=>t.stop());return}mic.current=stream;
   const p=new RTCPeerConnection();pc.current=p;const a=new Audio();a.autoplay=true;audio.current=a;const data=p.createDataChannel("oai-events");dc.current=data;
   let said=false,pendingTool=false,toolCount=0;const handled=new Set<string>();
   p.ontrack=e=>{if(id!==generation.current)return;const s=e.streams[0]||new MediaStream([e.track]);a.srcObject=s;void a.play().catch(()=>fail("Audio playback blocked; reopen the voice session."));
    const meter=ac.createAnalyser();meter.fftSize=256;const sink=ac.createGain();sink.gain.value=0;ac.createMediaStreamSource(s).connect(meter);meter.connect(sink);sink.connect(ac.destination);const samples=new Uint8Array(meter.fftSize);function tick(){if(id!==generation.current)return;meter.getByteTimeDomainData(samples);let sum=0;for(const x of samples)sum+=((x-128)/128)**2;setEnergy(Math.min(1,Math.sqrt(sum/samples.length)*3));frame.current=requestAnimationFrame(tick)}tick()
   };
   p.onconnectionstatechange=()=>{if(id===generation.current&&["failed","closed"].includes(p.connectionState))fail("Connection closed. Start a new session.")};
   data.onclose=()=>{if(id===generation.current)fail("Voice session ended.")};
   data.onopen=()=>{if(id!==generation.current)return;setPhase("listening");callbacks.current.onMood("wave");send({type:"response.create",response:{instructions:lang==="ar"?"رحّب بالمستخدم بشكل قصير وطبيعي، بصوت بيكو المرح.":"Greet the visitor briefly and cheerfully."}});timeout.current=setTimeout(()=>stop(),10*60*1000)};
   data.onmessage=e=>{if(id!==generation.current)return;try{const v=JSON.parse(e.data);switch(v.type){
    case "input_audio_buffer.speech_started":toolCount=0;pendingTool=false;gesture.current="listen";setPhase("listening");callbacks.current.onMood("listen");break;
    case "input_audio_buffer.speech_stopped":gesture.current="think";setPhase("thinking");callbacks.current.onMood("think");break;
    case "conversation.item.input_audio_transcription.completed":if(v.transcript?.trim())callbacks.current.onMessage({role:"user",text:v.transcript});break;
    case "response.created":said=false;break;
    case "response.done":if(pendingTool){pendingTool=false;if(!said&&toolCount<=1)send({type:"response.create",response:{instructions:"Continue answering naturally. Do not call tools.",tool_choice:"none"}})}break;
    case "output_audio_buffer.started":case "response.output_audio.delta":if(!said){said=true;setPhase("speaking");callbacks.current.onMood(gesture.current==="think"||gesture.current==="listen"?"story":gesture.current)}break;
    case "response.output_audio_transcript.done":if(v.transcript?.trim())callbacks.current.onMessage({role:"biko",text:v.transcript});break;
    case "response.function_call_arguments.done":if(v.name==="express"&&v.call_id&&!handled.has(v.call_id)){handled.add(v.call_id);try{const arg=JSON.parse(v.arguments);if(validMood(arg.mood)){gesture.current=arg.mood;callbacks.current.onMood(arg.mood)}}catch{}send({type:"conversation.item.create",item:{type:"function_call_output",call_id:v.call_id,output:JSON.stringify({ok:true})}});toolCount++;pendingTool=true}break;
    case "output_audio_buffer.stopped":case "output_audio_buffer.cleared":setPhase("listening");callbacks.current.onMood("listen");break;
    case "error":if(v.error?.code==="conversation_already_has_active_response")break;fail("Voice service returned an error.");break;
   }}catch{}};
   for(const track of stream.getAudioTracks())p.addTrack(track,stream);const offer=await p.createOffer();await p.setLocalDescription(offer);const res=await fetch("/api/realtime?lang="+lang,{method:"POST",headers:{"Content-Type":"application/sdp"},body:offer.sdp});if(!res.ok)throw Error("AI voice connection failed ("+res.status+")");const answer=await res.text();if(id!==generation.current)return;await p.setRemoteDescription({type:"answer",sdp:answer});
  }catch(e){if(id===generation.current)fail(e instanceof Error?e.message:"Voice connection failed")}
 }
 function submit(text:string){if(dc.current?.readyState!=="open")return false;send({type:"conversation.item.create",item:{type:"message",role:"user",content:[{type:"input_text",text}]}});send({type:"response.create"});callbacks.current.onMessage({role:"user",text});return true}
 return {phase,energy,error,start,stop,submit,active:phase!=="off"&&phase!=="error"};
}
