import {DEFAULT_POLICY,readPolicy,publishPolicy,balanceLabel} from './policy.mjs';
import {CATALOG,GAMES,read,write,grantActivity,demoGift} from './economy.mjs';
const $=id=>document.getElementById(id),clone=x=>JSON.parse(JSON.stringify(x));let l='ar',storage;try{storage=localStorage}catch{}let policy=readPolicy(storage),draft=clone(policy),p=read(storage);
const langs={
 preview:['معاينة المحفظة','Wallet preview'],shop:['فتح متجر الألعاب','Open game shop'],identity:['هوية العملة','Currency identity'],gameRules:['قواعد جمع المكافآت','Game reward rules'],content:['مكافآت المحتوى','Content rewards'],prices:['أسعار أدوات اللعب','Game item prices'],publish:['تطبيق الإعدادات','Apply settings'],publishNote:['تظهر في الألعاب عند بداية محاولة جديدة على نفس المتصفح. لا اتصال بخادم أو دفع أو متجر حقيقي.','Applies to new runs in the same browser. No server, payment or live store connection.'],save:['حفظ ومعاينة','Save preview'],reset:['القيم الافتراضية','Restore defaults'],sim:['محاكاة مراجعة المكافآت','Reward review simulator'],simNote:['أحداث اصطناعية فقط. لا تُضاف أموال ولا تُمنح مكافآت حقيقية لمشاهدة محتوى.','Synthetic events only. No real money or verified content rewards.'],eventId:['معرّف حدث تجريبي','Demo event ID'],video:['فيديو','Video'],story:['قصة','Story'],puzzle:['لغز','Puzzle'],giftDemo:['هدية ولي الأمر +10 (تجريبي)','Parent gift +10 (demo)']
};
const tr=(ar,en)=>l==='ar'?ar:en;
const E=(tag,cls,text)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
function readPath(obj,path){return path.split('.').reduce((o,k)=>o?.[k],obj)}
function setPath(obj,path,value){let a=path.split('.'),last=a.pop();a.reduce((o,k)=>o[k],obj)[last]=value}
function field(host,path,ar,en,{type='number',min=0,max=100,initial}={}){
 const lab=E('label',type==='checkbox'?'toggle':'',tr(ar,en)),i=E('input');i.type=type;i.dataset.path=path;i.required=type!=='checkbox';
 const value=readPath(draft,path)??initial;
 if(type==='checkbox')i.checked=!!value;else{i.value=value??'';if(type==='number'){i.min=min;i.max=max;i.step=1}else{i.maxLength=path==='symbol'?1:32}}
 i.addEventListener('input',()=>{setPath(draft,path,type==='checkbox'?i.checked:type==='number'?i.valueAsNumber:i.value);$('status').textContent=tr('تعديلات غير محفوظة','Unsaved changes')});lab.append(i);host.append(lab)
}
function wallet(){p=read(storage);$('wallet').textContent=balanceLabel(p,l,policy);$('sources').textContent=tr('مكتسبة ','Earned ')+p.coins+' · '+tr('هدية ولي الأمر ','Parent gift ')+p.gift;$('coin').textContent=policy.symbol;$('revision').textContent=tr('الإصدار ','Revision ')+policy.revision}
function render(){
 document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';$('lang').textContent=l==='ar'?'EN':'ع';$('title').textContent=tr('إدارة العملات والمكافآت','Currency & rewards');$('review').textContent=tr('نسخة مراجعة محلية · ليست لوحة إنتاج محمية','Local review · not an authenticated production admin');
 for(const el of document.querySelectorAll('[data-label]')){const a=langs[el.dataset.label];el.textContent=a[l==='ar'?0:1]}
 const a=$('identity');a.replaceChildren();field(a,'name.ar','الاسم بالعربية','Arabic name',{type:'text'});field(a,'name.en','الاسم بالإنجليزية','English name',{type:'text'});field(a,'symbol','رمز العملة','Token glyph',{type:'text'});field(a,'parentGiftCap','حد هدية ولي الأمر','Parent gift cap',{min:0,max:100});
 const games=$('gameRules');games.replaceChildren();for(const g of ['turbo','castle']){const card=E('section','panel');const cover=E('div','cover',GAMES[g].name[l]);cover.style.backgroundImage='url('+(g==='turbo'?'../turbo-clash/assets/world-coast.webp':'../sky-gate-flight/castle.webp')+')';card.append(cover);const fields=E('div','fields');field(fields,'pickup.'+g+'.enabled','إظهار العملات داخل اللعبة','Enable currency pickups',{type:'checkbox'});field(fields,'pickup.'+g+'.every','المسافة بين العملات','Pickup spacing',{min:30,max:240});field(fields,'pickup.'+g+'.value','قيمة العملة الملتقطة','Value per pickup',{min:1,max:10});field(fields,'pickup.'+g+'.cap','حد مكافأة الالتقاط','Pickup reward cap',{min:1,max:50});field(fields,'completion.'+g+'.base','مكافأة إكمال المرحلة','Completion reward',{max:25});field(fields,'completion.'+g+'.mastery','لكل نجمة جديدة','Per new mastery star',{max:25});GAMES[g].stages.forEach((st,i)=>field(fields,'gates.'+g+'.'+i,'فتح '+st[2], 'Unlock '+st[1],{max:i*3}));card.append(fields);games.append(card)}
 const content=$('content');content.replaceChildren();for(const k of ['video','story','puzzle'])field(content,'content.'+k,langs[k][0],langs[k][1],{max:25});
 const prices=$('prices');prices.replaceChildren();for(const x of CATALOG)field(prices,'price.'+x.id,x.name.ar,x.name.en,{min:1,max:100,initial:x.cost});wallet()
}
$('config').addEventListener('submit',e=>{e.preventDefault();if(!$('config').reportValidity())return;const r=publishPolicy(storage,draft);if(!r.ok){$('status').textContent=tr('لم تُحفظ الإعدادات: ','Not saved: ')+r.errors.join(', ');return}policy=r.policy;draft=clone(policy);wallet();$('status').textContent=tr('تم تطبيق الإعدادات محليًا. افتح لعبة جديدة للمراجعة.','Preview settings saved. Start a new game to see them.')});
$('reset').onclick=()=>{draft=clone(DEFAULT_POLICY);render();$('status').textContent=tr('القيم الافتراضية جاهزة. احفظ لتطبيقها.','Defaults loaded. Save to apply.')};
$('lang').onclick=()=>{l=l==='ar'?'en':'ar';render()};
for(const b of document.querySelectorAll('[data-event]'))b.onclick=()=>{const r=grantActivity(read(storage),b.dataset.event,$('eventId').value,{policy,verified:true});if(r.ok)write(storage,r.p);wallet();$('simStatus').textContent=r.ok?tr('أضيفت مكافأة تجريبية: ','Demo reward: ')+r.coins:tr('معرّف غير صالح أو مُكافأ سابقًا.','Invalid or already rewarded event.')};
$('gift').onclick=()=>{write(storage,demoGift(read(storage)));wallet();$('simStatus').textContent=tr('محاكاة الهدية فقط، لا دفع.','Gift simulation only, no payment.')};
addEventListener('storage',wallet);render();
