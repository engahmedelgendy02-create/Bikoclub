"use client";
import type {MLCEngine, ChatCompletionMessageParam} from "@mlc-ai/web-llm";
import {makeCpuBrain,type CpuBrain,type CpuMessage} from "./cpu-brain";
import {knowledge,moods,validMood,type Mood,type Lang} from "./companion-data";
export type Log={role:"user"|"biko";text:string};
export const models={
 standard:{label:"Qwen2.5 1.5B",f16:"Qwen2.5-1.5B-Instruct-q4f16_1-MLC",f32:"Qwen2.5-1.5B-Instruct-q4f32_1-MLC"},
 light:{label:"Qwen2.5 0.5B",f16:"Qwen2.5-0.5B-Instruct-q4f16_1-MLC",f32:"Qwen2.5-0.5B-Instruct-q4f32_1-MLC"}
} as const;
export type ModelSize=keyof typeof models|"cpu";
export type LocalBrain=MLCEngine|CpuBrain;
export async function makeBrain(size:ModelSize,progress:(n:number,text:string)=>void,signal?:AbortSignal,cacheOnly=false):Promise<LocalBrain>{
 if(signal?.aborted)throw new DOMException("Cancelled","AbortError");
 if(size==="cpu")return makeCpuBrain(n=>progress(n,"CPU"),signal,cacheOnly);
 const gpu=(navigator as any).gpu;if(!gpu)throw Error("WebGPU is unavailable in this browser.");
 const adapter=await gpu.requestAdapter();if(!adapter)throw Error("No compatible GPU found.");
 const model=models[size],id=adapter.features.has("shader-f16")?model.f16:model.f32;
 const mlc=await import("@mlc-ai/web-llm");
 if(!mlc.prebuiltAppConfig.model_list.some(m=>m.model_id===id))throw Error("Local model not available in the installed runtime.");
 return mlc.CreateMLCEngine(id,{initProgressCallback:p=>progress(p.progress,p.text),logLevel:"WARN"},{context_window_size:size==="light"?1024:2048});
}
const basicSafety=/(?:porn|sexual|nude|rape|suicide|kill myself|make a bomb|how to make a gun|انتحار|اقتل[\s]+نفسي|جنس(?:ي|ية)?|اباحي|قنبلة|قتل[\s]+شخص)/i;
export function safeRedirect(text:string,lang:Lang):string|null{if(!basicSafety.test(text))return null;return lang==="ar"?"الموضوع ده محتاج حد كبير موثوق يساعدك. خلينا نختار موضوع مناسب عن عالم بيكو أو حاجة تحب تتعلمها.":"A trusted adult can help with that topic. Let's choose an appropriate adventure or something you want to learn."}
export function expression(text:string,answer:string):Mood{
 const q=(text+" "+answer).replace(/[أإآ]/g,"ا");
 if(/زعلان|حزين|متضايق|sad|sorry|upset/i.test(q))return "sad";
 if(/نجحت|مبروك|كسبت|فزت|برافو|congrat|well done/i.test(q))return "celebrate";
 if(/هاها|هههه|ضحك|نكتة|hahaha|joke/i.test(q))return "laugh";
 if(/نعسان|تصبح على خير|نوم|sleepy|good night/i.test(q))return "sit";
 if(/جناحاتك|طير|اطير|fly|wing/i.test(q))return "fly";
 if(/حرك رجلك|ارقص|رقص|dance/i.test(q))return "dance";
 if(/ازيك|عامل ايه|اهلا|صباح الخير|مساء الخير|hello|hi there/i.test(q))return "wave";
 if(/تعالى نحكي|حكاية|قصة|story|once upon/i.test(q))return "story";
 return "story";
}
export function cleanAnswer(raw:string):string{
 return raw.replace(/<think>[\s\S]*?<\/think>/gi,"").replace(/<think>[\s\S]*$/gi,"").replace(/^(?:بيكو|BIKO|Biko)\s*:\s*/,"").replace(/\*{1,2}/g,"").trim().slice(0,650);
}
export async function generate(engine:LocalBrain,question:string,history:Log[],lang:Lang):Promise<{text:string;mood:Mood}>{
 if("backend" in engine&&engine.backend==="cpu"){
  const instruction=lang==="ar"?"أنت بيكو، كتكوت كرتوني خيالي. رد بجملة مصرية قصيرة. أصحابك بيكا وبيكي. قصتك جزيرة الكنز. ماتطلبش بيانات خاصة. لو الموضوع خطر، قول اسأل شخص كبير موثوق.":"You are Biko, a fictional cartoon chick. Reply in one or two friendly English sentences. Use the previous turn when relevant. Never ask for personal details. For unsafe or private topics, suggest a trusted adult. Your friends are Bika and Biki. Your first story is Treasure Island.";
  const context:CpuMessage[]=history.slice(-2).map(h=>({role:h.role==="biko"?"assistant":"user",content:h.text.slice(0,110)}));
  const raw=await engine.complete([{role:"system",content:instruction},...context,{role:"user",content:question.slice(0,280)}]);
  const text=cleanAnswer(raw).replace(/<\|[^|]+\|>/g,"").trim();
  if(!text)throw Error("The local model returned no reply.");
  return {text,mood:expression(question,text)};
 }
 const gpuEngine=engine as MLCEngine;
 const sys=lang==="ar"?`أنت بيكو، كتكوت بطل كرتوني خيالي ومساعد ذكي وليس طفلًا حقيقيًا. رد بالمصري العامي بطريقة طفولية مرحة ولطيفة، جملة أو جملتين محددتين ومفيدتين. افهم آخر سؤال والسياق، ولو سؤال جديد جاوب حسب معرفتك ولا تخترع. ما تكرر نفس الكلام، ما تسألش عن معلومات شخصية أو أسرار. لو حد قال "إزيك" رد "أنا تمام يا بطل! إنت عامل إيه؟"، لو قال "نجحت" فرّح بيه، لو قال "حرك رجلك" رد خلال جملة قصيرة إنك هترقص حركة لطيفة. ممنوع الكلام الكبير أو المؤذي أو نصائح صحية أو طلب بيانات. لو الموضوع حساس اطلب إنه يكلم شخص كبير موثوق. لا تدعي أنك موجود فعليًا أو أنك محتاج المستخدم. معلومات العالم: ${knowledge}`:`You are Biko, a fictional cheerful chick superhero, an AI not a real child. Speak brief friendly English; answer the actual question with 1-2 natural sentences, remember context, be honest. No personal information, secrecy, dangerous instructions, adult themes, medical guidance, pressure or emotional dependence. For sensitive topics suggest a trusted adult. ${knowledge}`;
 const prior:ChatCompletionMessageParam[]=history.slice(-4).map(m=>({role:m.role==="biko"?"assistant":"user",content:m.text.slice(0,180)}));
 const director="Choose your own gesture that expresses the meaning, not merely a requested movement. Return JSON with text and mood. Allowed moods: "+moods.join(", ")+". For greetings wave, celebrate joyful news, listen or nod with empathy, use story for explanations. Keep the text in the requested language.";
 const messages:ChatCompletionMessageParam[]=[{role:"system",content:sys+" "+director},...prior,{role:"user",content:question.slice(0,450)}];
 const response=await gpuEngine.chat.completions.create({messages,temperature:.65,top_p:.9,max_tokens:120,frequency_penalty:.15,response_format:{type:"json_object",schema:JSON.stringify({type:"object",properties:{text:{type:"string"},mood:{type:"string",enum:moods}},required:["text","mood"],additionalProperties:false})}});
 const raw=response.choices[0]?.message?.content||"";let data:any;try{data=JSON.parse(raw)}catch{throw Error("Local model returned an incomplete answer. Try a shorter question.")}const text=cleanAnswer(typeof data.text==="string"?data.text:"");if(!text)throw Error("Local model returned no reply.");return {text,mood:validMood(data.mood)?data.mood:expression(question,text)};
}
