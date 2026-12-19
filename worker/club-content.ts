type Entry = Record<string, string|number|boolean|string[]>;
type ClubState = Record<string, Entry[]>;
const shops = ["room","stories","play","watch"] as const;
const arcadeSeed=[
 ['maze','متاهة الكنز','Treasure Maze'],['space','رحلة بين النجوم','Star Flight'],
 ['slide','رتّب القطع','Tile Shuffle'],['sequence','تسلسل الألوان','Color Echo'],
 ['tic','ثلاث نجوم','Three in a Row'],['paint','مرسم بيكو','Biko’s Studio'],['memory','بطاقات المغامرة','Adventure Cards']
].map(([id,titleAr,titleEn])=>({id,titleAr,titleEn,descriptionAr:'',descriptionEn:'',visible:true}));
const arcadeIds=new Set(arcadeSeed.map(x=>x.id));
const STORY = /^[a-z0-9][a-z0-9_-]{0,47}$/i;
const owner = "engahmedelgendy02@gmail.com";
const kinds: Record<string,readonly string[]> = {
 arcade:['titleAr','titleEn','descriptionAr','descriptionEn','visible'],
 replies:['qAr','qEn','aAr','aEn','audioAr','audioEn'],
 products:['nameAr','nameEn','descriptionAr','descriptionEn','url','imageUrl','contextId','placements'],
 videos:['titleAr','titleEn','url','posterUrl','productId','visible'],
 plans:['titleAr','titleEn','descriptionAr','descriptionEn','url'],
 promos:['titleAr','titleEn','descriptionAr','descriptionEn','url'],
 stories:['titleAr','titleEn','summaryAr','summaryEn','visible'],
 storyOverrides:['storyId','page','textAr','textEn','imageUrl'],
};
const defaults: ClubState={
 arcade:arcadeSeed,
 replies:[],
 products:[],videos:[],plans:[],promos:[],storyOverrides:[],
 stories:[
  {id:'oasis',titleAr:'الواحة السرية',titleEn:'The Secret Oasis',summaryAr:'خريطة وروبوت صغير يقودان فريق بيكو إلى الواحة.',summaryEn:'A map and a little robot lead Biko’s team to the oasis.',visible:true},
  {id:'goldy',titleAr:'عائلة جولدي والبيض الذهبي',titleEn:'Goldy’s Family and the Golden Eggs',summaryAr:'اثنتا عشرة بيضة ذهبية تغيّر بيت جولدي.',summaryEn:'Twelve golden eggs change Goldy’s home.',visible:true}
 ]
};
type Row={draft:string;published:string;revision:number;updated_at:string};
function j(value:unknown,status=200){
 return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}});
}
function record(x:unknown): x is Record<string,unknown>{return !!x && typeof x==="object" && !Array.isArray(x);}
function link(value:string,field:string){
 if(!value)return "";
 let u:URL;try{u=new URL(value)}catch{throw Error(field+' must be a complete HTTPS link.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')|| u.hostname==='localhost')throw Error(field+' must be a public HTTPS link.');
 return u.href;
}
export function normalize(input:unknown, fallback=false):ClubState {
 if(!record(input))throw Error("Content must be an object.");
 const result:ClubState={};
 for(const [group,fields] of Object.entries(kinds)){
  const rows=input[group]??(fallback?defaults[group]:[]);
  if(!Array.isArray(rows)||rows.length>100)throw Error(group+' must have at most 100 entries.');
  const used=new Set<string>();
  result[group]=rows.map((src)=>{
   if(!record(src)||typeof src.id!=='string'||!STORY.test(src.id)||used.has(src.id))throw Error(group+' contains an invalid or duplicate ID.');
   if(group==='arcade'&&!arcadeIds.has(src.id))throw Error('Unknown built-in game.');
   used.add(src.id);const item:Entry={id:src.id};
   for(const key of fields){
    const v=src[key];
    if(key==='placements'){
     if(v!==undefined&&(!Array.isArray(v)||!v.every(x=>shops.includes(x as typeof shops[number]))))throw Error('Invalid product placement.');
     item[key]=Array.isArray(v)?[...new Set(v as string[])]:[];continue;
    }
    if(key==='visible'){item[key]=v!==false;continue;}
    if(key==='page'){const n=Number(v);if(!Number.isInteger(n)||n<1||n>20)throw Error("Story page must be 1–20.");item[key]=n;continue;}
    const str=typeof v==='string'?v.trim():'';const url=key==='url'||key.endsWith('Url')||key.startsWith('audio');
    if(str.length>(url?2000:800))throw Error(group+' contains a field that is too long.');
    if(key==='storyId'&&!STORY.test(str))throw Error('Invalid story ID.');
    if((key==='productId'||key==='contextId')&&str&&!STORY.test(str))throw Error('Invalid linked ID.');
    item[key]=url?link(str,key):str;
   }
   return item;
  })
  if(group==='arcade')result[group].push(...arcadeSeed.filter(x=>!used.has(x.id)));
 }
 return result;
}
function decode(raw:string){try{return normalize(JSON.parse(raw),true)}catch{return defaults}}
function publicState(state:ClubState):ClubState {
 return {...state,videos:state.videos.filter(video=>video.visible!==false)};
}
function requireOwner(req:Request){
 const id=req.headers.get('oai-authenticated-user-id');
 if(!id)return 401;
 return req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()===owner?200:403;
}
async function smallJson(request:Request) {
 if(!request.body)throw Error("Empty content.");
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,raw="";
 try{for(;;){const x=await reader.read();if(x.done)break;bytes+=x.value.byteLength;if(bytes>300_000){await reader.cancel();throw Error("Content is too large.");}raw+=decoder.decode(x.value,{stream:true});}raw+=decoder.decode();}
 finally{reader.releaseLock();}
 return JSON.parse(raw);
}
function view(row:Row){return {draft:decode(row.draft),published:decode(row.published),revision:row.revision,updatedAt:row.updated_at};}
async function stored(db:D1Database){return db.prepare("SELECT draft,published,revision,updated_at FROM club_content WHERE id=1").first<Row>();}
export async function clubContent(req:Request,env:Cloudflare.Env,path:string):Promise<Response>{
 const admin=path==='/api/club-admin';
 if(admin){const allowed=requireOwner(req);if(allowed!==200)return j({error:allowed===401?'Sign in with the owner account.':'Only the club owner can manage content.'},allowed);}
 if(req.method==='GET'){
  if(!env.DB)return admin?j({error:'The content database is unavailable.'},503):j({state:publicState(defaults)});
  try{const row=await stored(env.DB);if(admin)return row?j(view(row)):j({error:'The content database has not been initialized.'},503);return j({state:publicState(row?decode(row.published):defaults),revision:row?.revision??null});}
  catch{return admin?j({error:'Could not load the content database.'},503):j({state:publicState(defaults)});}
 }
 if(!admin||req.method!=='PUT')return j({error:'Method not allowed.'},405);
 const url=new URL(req.url);
 if(req.headers.get('origin')!==url.origin||!(req.headers.get('content-type')||'').toLowerCase().startsWith('application/json'))return j({error:'Only same-origin JSON is allowed.'},403);
 if(!env.DB)return j({error:'The content database is unavailable.'},503);
 let state:ClubState,mode:unknown,revision:unknown;
 try{
  const b=await smallJson(req);if(!record(b))throw Error('Invalid content.');
  mode=b.mode;revision=b.baseRevision;
  if(mode!=='draft'&&mode!=='publish')throw Error('Choose save draft or publish.');
  if(typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<0)throw Error('Reload the latest content first.');
  state=normalize(b.state);
 }catch(e){return j({error:e instanceof Error?e.message:'Invalid content.'},400);}
 try{
  const payload=JSON.stringify(state),db=env.DB;
  const result=mode==='publish'
   ?await db.prepare("UPDATE club_content SET draft=?, published=?, revision=revision+1, updated_at=CURRENT_TIMESTAMP WHERE id=1 AND revision=?").bind(payload,payload,revision).run()
   :await db.prepare("UPDATE club_content SET draft=?, revision=revision+1, updated_at=CURRENT_TIMESTAMP WHERE id=1 AND revision=?").bind(payload,revision).run();
  if(result.meta.changes!==1)return j({error:'Content changed in another tab. Reload and try again.'},409);
  const row=await stored(db);return row?j(view(row)):j({error:'Content could not be read after saving.'},503);
 }catch{return j({error:'Saving failed. No publication was confirmed.'},503);}
}

export async function clubFeedback(req:Request,env:Cloudflare.Env,path:string):Promise<Response>{
 const accountId=req.headers.get('oai-authenticated-user-id');
 if(!accountId)return j({error:"Sign in with an adult’s ChatGPT account."},401);
 const inbox=path==='/api/club-feedback-inbox';
 if(inbox&&requireOwner(req)!==200)return j({error:"Only the club owner can view private feedback."},403);
 if(req.method==='GET'&&!inbox)return j({signedIn:true});
 if(!env.DB)return j({error:"Feedback is temporarily unavailable."},503);
 const db=env.DB;
 if(req.method==='GET'&&inbox){
  try{
   const r=await db.prepare('SELECT id, kind, story_id AS storyId, text, created_at AS createdAt FROM club_feedback ORDER BY created_at DESC LIMIT 80').all();
   return j({messages:r.results||[]});
  }catch{return j({error:"Could not load feedback."},503);}
 }
 if(req.method!=='POST'&&!(req.method==='DELETE'&&inbox))return j({error:"Method not allowed."},405);
 if(req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return j({error:'Only same-origin JSON is accepted.'},403);
 try{
  const raw=await smallJson(req);if(!record(raw))return j({error:'Invalid request.'},400);
  if(inbox){
   if(req.method!=='DELETE'||typeof raw.id!=='string'||!/^[a-f0-9-]{36}$/.test(raw.id))return j({error:'Invalid message ID.'},400);
   const result=await db.prepare('DELETE FROM club_feedback WHERE id=?').bind(raw.id).run();
   return j({removed:result.meta.changes===1});
  }
  if(!['suggestion','complaint','story'].includes(String(raw.kind)))return j({error:'Choose a type of feedback.'},400);
  const type=String(raw.kind), story=type==='story'&&typeof raw.storyId==='string'?raw.storyId:'';
  if(type==='story'&&(!story||!STORY.test(story)))return j({error:'Choose a story.'},400);
  const message=typeof raw.text==='string'?raw.text.trim():'';
  if(message.length<8||message.length>1000)return j({error:'Write between 8 and 1000 characters.'},400);
  if(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(message)||/\d[\d .()+-]{7,}\d/.test(message))return j({error:'Remove email addresses and phone numbers from the message.'},400);
  const input=new TextEncoder().encode("biko-club-feedback-v1:"+accountId);
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',input))).map(x=>x.toString(16).padStart(2,'0')).join('');
  const now=Date.now();
  const result=await db.prepare('INSERT INTO club_feedback(id,actor_hash,kind,story_id,text,created_at) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM club_feedback WHERE actor_hash=? AND created_at>=?)<3')
   .bind(crypto.randomUUID(),digest,type,story,message,now,digest,now-86400000).run();
  if(result.meta.changes!==1)return j({error:'Feedback limit reached for today.'},429);
  return j({received:true},201);
 }catch{return j({error:'Feedback could not be saved.'},503);}
}

export { j as jsonResponse, requireOwner, smallJson };
