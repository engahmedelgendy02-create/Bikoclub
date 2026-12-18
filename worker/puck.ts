type Env={GEMINI_API_KEY?:string;GEMINI_TTS_MODEL?:string};
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{"content-type":"application/json;charset=utf-8","cache-control":"no-store"}});
export async function puck(req:Request,env:Env){
 if(req.method==="GET")return json({connected:!!env.GEMINI_API_KEY,voice:"Puck",pitchReferenceHz:134});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!req.headers.get("oai-authenticated-user-id"))return json({error:"Authentication required"},401);
 if(!env.GEMINI_API_KEY)return json({error:"Voice not configured"},503);
 const origin=req.headers.get("origin");if(origin&&origin!==new URL(req.url).origin)return json({error:"Invalid origin"},403);
 try{
  const raw=await req.text();if(raw.length>3500)return json({error:"Message too long"},413);
  const body=JSON.parse(raw);if(typeof body.text!=="string"||!body.text.trim())return json({error:"Missing text"},400);
  const locale=body.lang==="ar"?"Egyptian Arabic":"English";const mood=["happy","laugh","think","story","wave","dance","turn","fly","sit","sleep","stand","sad","surprise","celebrate","listen","blink","nod","stretch"].includes(body.mood)?body.mood:"happy";
  // Private adult prototype only. Never send secrets, raw microphone recordings, or user messages to the TTS endpoint.
  const style=`A cheerful small cartoon chick superhero, youthful, confident, upbeat and enthusiastic, warm and playful yet natural, expressive ${locale}, clear and easy for children to follow, never perform an adult announcer voice. Mood: ${mood}. Natural flexible pitch, reference about 134 Hz, do not flatten pitch; short natural pauses.`;
  const r=await fetch("https://generativelanguage.googleapis.com/v1beta/interactions",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},body:JSON.stringify({model:env.GEMINI_TTS_MODEL||"gemini-3.8-flash-tts",input:[{type:"user_input",content:[{type:"text",text:body.text.slice(0,650),annotations:[{type:"speech_metadata",style}]}]}],response_format:{type:"audio"},generation_config:{speech_config:[{voice:"Puck"}]}}),signal:AbortSignal.timeout(35000)});
  if(!r.ok)return json({error:"Gemini speech unavailable"},502);
  const data:any=await r.json();const block=data.steps?.filter((v:any)=>v.type==="model_output").flatMap((v:any)=>v.content||[]).filter((c:any)=>c.type==="audio").at(-1);
  if(!block?.data||typeof block.data!=="string")return json({error:"Voice response invalid"},502);
  const rawAudio=atob(block.data),bytes=Uint8Array.from(rawAudio,c=>c.charCodeAt(0));
  if(bytes.length<44||bytes[0]!==82||bytes[1]!==73||bytes[2]!==70||bytes[3]!==70)return json({error:"Voice did not return WAV"},502);
  return new Response(bytes,{headers:{"content-type":"audio/wav","cache-control":"no-store"}});
 }catch{return json({error:"Voice request failed"},502)}
}
