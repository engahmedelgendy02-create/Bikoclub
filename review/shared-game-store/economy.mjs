import {currentPolicy,tokenValue} from './policy.mjs';
// Review-only local economy. No real payments, identity, fulfillment, or server ledger.
export const KEY='biko-club-game-economy-v1';
const bi=(en,ar)=>Object.freeze({en,ar});
export const GAMES=Object.freeze({
 turbo:{name:bi('Turbo Clash','سباق بيكو'),stages:[
  ['coast','Coral Coast','ساحل المرجان',0],['desert','Sunstone Canyon','وادي الشمس',1],['snow','Frostpeak Circuit','قمة الجليد',3],['valley','Moonlight Valley','وادي القمر',5]]},
 castle:{name:bi('Castle Keys','مفاتيح القلعة'),stages:[
  ['0','Waterfall bridge','جسر الشلال',0],['1','Biso passage','ممر بيسو',1],['2','Castle courtyard','ساحة القلعة',3]]}
});
const item=(game,id,icon,en,ar,detail,detailAr,cost,gate,kind,currency='coins')=>Object.freeze({game,id,icon,name:bi(en,ar),detail:bi(detail,detailAr),cost,gate,kind,currency});
export const CATALOG=Object.freeze([
 item('turbo','turbo-fuel','⛽','Fuel flask','عبوة الوقود','Refills 30% during a race.','تزيد الوقود ٣٠٪ أثناء السباق.',3,0,'consumable'),
 item('turbo','turbo-shield','🛡️','Bubble shield','درع الفقاعات','Ten seconds of protection.','حماية لمدة ١٠ ثوانٍ.',4,1,'consumable'),
 item('turbo','turbo-boost','⚡','Turbo charge','دفعة توربو','Three seconds of extra speed.','سرعة إضافية لمدة ٣ ثوانٍ.',4,3,'consumable'),
 item('turbo','turbo-starter','🏆','Starter shield','درع الانطلاق','Start each race with a short shield.','ابدأ كل سباق بدرع قصير.',12,5,'upgrade'),
 item('turbo','turbo-mint','✨','Mint trail','أثر النعناع','Cosmetic boost trail.','لون اختياري لأثر السرعة.',5,1,'cosmetic','gift'),
 item('turbo','turbo-sunset','🌅','Sunset trail','أثر الغروب','Cosmetic boost trail.','لون اختياري لأثر السرعة.',7,3,'cosmetic','gift'),
 item('castle','castle-heart','💛','Heart refill','قلب إضافي','Restore one energy point.','استعد نقطة طاقة واحدة.',3,0,'consumable'),
 item('castle','castle-dash','💨','Dash charge','شحنة الاندفاع','Add one earned dash charge.','أضف شحنة اندفاع واحدة.',4,1,'consumable'),
 item('castle','castle-starter','🏆','Explorer kit','عدة المستكشف','Start each stage with one dash charge.','ابدأ المرحلة بشحنة اندفاع.',12,3,'upgrade'),
 item('castle','castle-gold','🌟','Golden explorer badge','وسام المستكشف الذهبي','Cosmetic badge on your game HUD.','وسام اختياري يظهر في اللعبة.',5,1,'cosmetic','gift'),
 item('castle','castle-silver','🌙','Moonlight badge','وسام ضوء القمر','Cosmetic badge on your game HUD.','وسام اختياري يظهر في اللعبة.',7,3,'cosmetic','gift')
]);
const amount=(v,max=100000)=>Number.isInteger(v)&&v>=0?Math.min(max,v):0;
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
export function clean(raw){
 const p={version:1,coins:amount(raw?.coins),gift:amount(raw?.gift,100),stages:{turbo:{},castle:{}},bag:{},owned:[],equipped:{},receipts:[],activities:[]};
 for(const [game,g] of Object.entries(GAMES))for(const [id] of g.stages)p.stages[game][id]=amount(own(own(raw?.stages,game),id),3);
 for(const x of CATALOG){if(x.kind==='consumable')p.bag[x.id]=amount(own(raw?.bag,x.id),9);else if(Array.isArray(raw?.owned)&&raw.owned.includes(x.id))p.owned.push(x.id)}
 for(const [game] of Object.entries(GAMES)){const id=own(raw?.equipped,game);if(CATALOG.some(x=>x.game===game&&x.id===id&&x.kind==='cosmetic')&&p.owned.includes(id))p.equipped[game]=id}
 p.receipts=Array.isArray(raw?.receipts)?[...new Set(raw.receipts.filter(v=>typeof v==='string'&&/^[a-z0-9_-]{1,90}$/i.test(v)))].slice(-128):[];
 p.activities=Array.isArray(raw?.activities)?[...new Set(raw.activities.filter(v=>typeof v==='string'&&/^(video|story|puzzle):[a-z0-9_-]{1,80}$/i.test(v)))].slice(0,2048):[];
 return p;
}
export function read(storage){try{return clean(JSON.parse(storage.getItem(KEY)))}catch{return clean(null)}}
export function write(storage,p){try{storage.setItem(KEY,JSON.stringify(clean(p)));return true}catch{return false}}
export const pricedCatalog=(policy=currentPolicy())=>CATALOG.map(x=>({...x,cost:policy.price[x.id]??x.cost}));
export const gameStars=(p,game)=>Object.values(clean(p).stages[game]||{}).reduce((a,b)=>a+b,0);
export const totalStars=p=>gameStars(p,'turbo')+gameStars(p,'castle');
export function stages(p,game,policy=currentPolicy()){
 p=clean(p);const g=GAMES[game];if(!g)return [];
 let chain=true;
 return g.stages.map(([id,en,ar],i)=>{const required=policy.gates[game][i],best=p.stages[game][id],open=chain&&gameStars(p,game)>=required;chain=chain&&best>0;return{id,name:{en,ar},required,best,open,index:i+1}});
}
export const stageOpen=(p,game,id,policy=currentPolicy())=>stages(p,game,policy).some(x=>x.id===String(id)&&x.open);
export function complete(raw,game,id,rating,receipt,{policy=currentPolicy(),collected=0}={}){
 const p=clean(raw);id=String(id);
 if(!stageOpen(p,game,id,policy)||!Number.isInteger(rating)||rating<1||rating>3||typeof receipt!=='string'||!/^[a-z0-9_-]{1,90}$/i.test(receipt)||p.receipts.includes(receipt))return{ok:false,p,stars:0,coins:0};
 const old=p.stages[game][id],plus=Math.max(0,rating-old),coins=policy.completion[game].base+plus*policy.completion[game].mastery+tokenValue(policy.pickup[game],collected);
 p.stages[game][id]=Math.max(old,rating);p.coins=Math.min(100000,p.coins+coins);p.receipts=[...p.receipts,receipt].slice(-128);
 return{ok:true,p,stars:plus,coins};
}
export function turboRating(result){if(!result||!Number.isFinite(result.earned))return 0;return result.medal==='Gold'?3:result.medal==='Silver'||result.missions>=2?2:1}
export function castleRating(s){return s?.status==='won'&&s.keys>=2?Math.min(3,1+(s.keys>=3||s.hp===3?1:0)+(s.route==='short'||s.chase?.tricked?1:0)):0}
export function itemState(raw,id,policy=currentPolicy()){
 const p=clean(raw),x=pricedCatalog(policy).find(x=>x.id===id);
 if(!x)return{ok:false,reason:'unknown'};
 if(p.owned.includes(id))return{ok:false,reason:'owned',x};
 if(gameStars(p,x.game)<x.gate)return{ok:false,reason:'stars',x};
 if((p.bag[id]||0)>=9)return{ok:false,reason:'full',x};
 if((x.currency==='gift'?p.gift+p.coins:p.coins)<x.cost)return{ok:false,reason:'funds',x};
 return{ok:true,x};
}
export function buy(raw,id,policy=currentPolicy()){
 const p=clean(raw),v=itemState(p,id,policy);if(!v.ok)return{ok:false,p,reason:v.reason};
 const x=v.x;if(x.currency==='gift'){const fromGift=Math.min(p.gift,x.cost);p.gift-=fromGift;p.coins-=x.cost-fromGift}else p.coins-=x.cost;
 if(x.kind==='consumable')p.bag[id]=(p.bag[id]||0)+1;else p.owned.push(id);
 return{ok:true,p};
}
export function equip(raw,id){
 const p=clean(raw),x=CATALOG.find(x=>x.id===id&&x.kind==='cosmetic');if(!x||!p.owned.includes(id))return{ok:false,p};if(p.equipped[x.game]===id)delete p.equipped[x.game];else p.equipped[x.game]=id;return{ok:true,p};
}
// Active play can use earned coins only, not gift credits. Call only after
// checking that the actual engine can apply the effect right now.
export function useAssist(raw,id,eligible,policy=currentPolicy()){
 let p=clean(raw);const x=CATALOG.find(x=>x.id===id);if(!eligible||x?.kind!=='consumable'||x.currency!=='coins'||gameStars(p,x.game)<x.gate)return{ok:false,p};
 if(!p.bag[id]){const b=buy(p,id,policy);if(!b.ok)return b;p=b.p}
 p.bag[id]--;return{ok:true,p};
}
// Explicitly labeled preview only; no production checkout or paid currency.
export function demoGift(raw){const p=clean(raw);p.gift=Math.max(p.gift,Math.min(currentPolicy().parentGiftCap,p.gift+10));return p}
// Only the content verifier may call this in a future server adapter.
// The local review has no content verifier; the admin simulator calls it with synthetic IDs.
export function grantActivity(raw,kind,id,{policy=currentPolicy(),verified=false}={}){
 const p=clean(raw),key=kind+':'+id;
 if(!verified||!Object.hasOwn(policy.content,kind)||typeof id!=='string'||!/^[a-z0-9_-]{1,80}$/i.test(id)||p.activities.includes(key)||p.activities.length>=2048)return{ok:false,p,coins:0};
 const coins=Math.min(100000-p.coins,policy.content[kind]);p.activities.push(key);p.coins+=coins;return{ok:true,p,coins}
}
export function receipt(){return globalThis.crypto?.randomUUID?.()??'run-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}

