// Local review only. Publish is a same-origin local preview, never production.
export const POLICY_KEY='biko-club-economy-policy-v2';
export const DEFAULT_POLICY=Object.freeze({
 version:2,revision:1,name:{ar:'عملات بيكو',en:'Biko Coins'},symbol:'B',
 pickup:{turbo:{enabled:true,every:110,value:1,cap:15},castle:{enabled:true,every:48,value:1,cap:12}},
 completion:{turbo:{base:2,mastery:4},castle:{base:2,mastery:4}},
 content:{video:2,story:2,puzzle:3},
 gates:{turbo:[0,1,3,5],castle:[0,1,3]},
 price:{},parentGiftCap:100
});
const clone=v=>JSON.parse(JSON.stringify(v));
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const known=['turbo','castle'],products=['turbo-fuel','turbo-shield','turbo-boost','turbo-starter','turbo-mint','turbo-sunset','castle-heart','castle-dash','castle-starter','castle-gold','castle-silver'];
export function validatePolicy(raw){
 const errors=[],p=clone(DEFAULT_POLICY);
 if(!raw||typeof raw!=='object')return{ok:false,errors:['policy'],policy:p};
 const fail=k=>errors.push(k);
 for(const lang of ['ar','en']){let v=raw.name?.[lang];if(typeof v!=='string'||!v.trim()||v.trim().length>32||/[<>\u0000-\u001f]/.test(v))fail('name.'+lang);else p.name[lang]=v.trim()}
 if(typeof raw.symbol!=='string'||!/^([A-Z0-9]|[\p{L}])$/u.test(raw.symbol))fail('symbol');else p.symbol=raw.symbol;
 for(const g of known){
  const q=raw.pickup?.[g],r=raw.completion?.[g],a=raw.gates?.[g];
  if(typeof q?.enabled!=='boolean')fail('pickup.'+g+'.enabled');else p.pickup[g].enabled=q.enabled;
  for(const [k,min,max] of [['every',30,240],['value',1,10],['cap',1,50]]){if(!int(q?.[k],min,max))fail('pickup.'+g+'.'+k);else p.pickup[g][k]=q[k]}
  for(const k of ['base','mastery']){if(!int(r?.[k],0,25))fail('completion.'+g+'.'+k);else p.completion[g][k]=r[k]}
  // No impossible gate: a player who earns 3 stars per earlier stage can always advance.
  if(!Array.isArray(a)||a.length!==p.gates[g].length||a.some((v,i)=>!int(v,0,i*3)||(i>0&&v<a[i-1])))fail('gates.'+g);else p.gates[g]=a.slice()
 }
 for(const k of ['video','story','puzzle']){if(!int(raw.content?.[k],0,25))fail('content.'+k);else p.content[k]=raw.content[k]}
 if(!int(raw.parentGiftCap,0,100))fail('parentGiftCap');else p.parentGiftCap=raw.parentGiftCap;
 if(!raw.price||typeof raw.price!=='object'||Array.isArray(raw.price))fail('price');else for(const [k,v] of Object.entries(raw.price)){if(!products.includes(k)||!int(v,1,100))fail('price.'+k);else p.price[k]=v}
 p.revision=int(raw.revision,1,1_000_000)?raw.revision:1;
 return{ok:errors.length===0,errors,policy:p}
}
export function readPolicy(storage){try{const r=validatePolicy(JSON.parse(storage.getItem(POLICY_KEY)));return r.ok?r.policy:clone(DEFAULT_POLICY)}catch{return clone(DEFAULT_POLICY)}}
export function currentPolicy(){try{return readPolicy(globalThis.localStorage)}catch{return clone(DEFAULT_POLICY)}}
export function publishPolicy(storage,raw){const r=validatePolicy(raw);if(!r.ok)return r;const previous=readPolicy(storage);r.policy.revision=Math.min(1_000_000,previous.revision+1);try{storage.setItem(POLICY_KEY,JSON.stringify(r.policy));return r}catch{return{ok:false,errors:['storage'],policy:previous}}}
export function pickupRules(input){if(!input||typeof input.enabled!=='boolean'||!int(input.every,30,240)||!int(input.value,1,10)||!int(input.cap,1,50))return null;return {...input}}
export function makeTokens({start=45,end,rule,lanes=[-1,0,1],seed=0,avoid=[]}){
 rule=pickupRules(rule);if(!rule?.enabled||!Number.isFinite(end)||end<=start)return[];
 const out=[];for(let z=start,i=0;z<end&&out.length<200;z+=rule.every,i++){if(avoid.some(a=>Math.abs(a-z)<12))continue;out.push({id:'club-'+i,z,lane:lanes[((i+seed)%lanes.length+lanes.length)%lanes.length],type:'clubcoin',taken:false})}return out
}
export function tokenValue(rule,count){rule=pickupRules(rule);return rule?.enabled&&Number.isInteger(count)&&count>=0?Math.min(rule.cap,rule.value*count):0}
export const balanceLabel=(p,lang='ar',policy=currentPolicy())=>policy.symbol+' '+(p.coins+p.gift)+' '+policy.name[lang];
