import {currentPolicy,balanceLabel} from './policy.mjs';
import {CATALOG,pricedCatalog,GAMES,gameStars,totalStars,stages,itemState,buy,equip,useAssist,demoGift} from './economy.mjs';
const L=(lang,en,ar)=>lang==='ar'?ar:en;
const E=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const button=(txt,fn,cls='bgs-btn')=>{const b=E('button',cls,txt);b.type='button';b.onclick=fn;return b};
const label=(lang,x)=>x[lang]||x.en;
const cash=(lang,x)=>currentPolicy().symbol+' '+x.cost;
export function mountShop({host,game,lang=()=> 'en',get,set,onSelect=()=>{},onChange=()=>{},onOpen=()=>{},onClose=()=>{},full=false,showGiftDemo=false,previewOnly=false}){
 let tab=game||'turbo',msg='',prior=null;
 const summary=E('div','bgs-summary'),modal=E('section',full?'bgs-panel':'bgs-modal');let panel=full?modal:E('div','bgs-panel');if(!full){modal.hidden=true;modal.append(panel);modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Game shop');document.body.append(modal);host.append(summary);modal.addEventListener('click',e=>{if(e.target===modal)close()});modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}if(e.key==='Tab'){const a=[...panel.querySelectorAll('button:not(:disabled),a[href]')];if(!a.length)return;if(e.shiftKey&&document.activeElement===a[0]){e.preventDefault();a.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===a.at(-1)){e.preventDefault();a[0].focus()}}})}else host.append(panel);
 function close(){if(full)return;modal.hidden=true;onClose();prior?.focus()}
 function update(){
  const p=get(),l=lang(),policy=currentPolicy();summary.replaceChildren(E('span','', '⭐ '+totalStars(p)+' '+L(l,'stars','نجمة')),E('span','', balanceLabel(p,l,policy)),button(L(l,'Game shop','متجر اللعبة'),open));
  if(!full&&modal.hidden)return;
  panel.dir=l==='ar'?'rtl':'ltr';panel.replaceChildren();
  const head=E('div','bgs-head');head.append(E('h2','',L(l,'BIKO Game Shop','متجر ألعاب بيكو')));if(!full)head.append(button(L(l,'Close','إغلاق'),close));panel.append(head);
  const cur=E('div','bgs-currencies');cur.append(E('span','','⭐ '+totalStars(p)+' '+L(l,'mastery','إنجاز')),E('span','',balanceLabel(p,l,policy)),E('span','',L(l,'Earned ','مكتسبة ')+p.coins+' · '+L(l,'Parent gift ','هدية ولي الأمر ')+p.gift));panel.append(cur);
  panel.append(E('p','',L(l,'Stars unlock stages and are never spent. Collect currency in games and complete activities. Parent gifts can be spent on cosmetics only.','النجوم تفتح المراحل ولا تُخصم. اجمع العملات داخل اللعب والأنشطة. رصيد ولي الأمر للمظهر الاختياري فقط.')));
  const tabs=E('div','bgs-tabs');for(const id of Object.keys(GAMES)){const b=button(label(l,GAMES[id].name),()=>{tab=id;msg='';update()});b.setAttribute('aria-pressed',String(tab===id));tabs.append(b)}panel.append(tabs);
  panel.append(E('h3','bgs-section-title',L(l,'Adventure map','خريطة المراحل')+' · '+gameStars(p,tab)+' ⭐'));
  const grid=E('div','bgs-stages');for(const stage of stages(p,tab)){const b=button('',()=>{if(tab===game){close();onSelect(stage.id)}else if(full&&previewOnly){msg=L(l,'Review only: open the game from its review branch.','للمراجعة فقط: افتح اللعبة من فرع المراجعة.');update()}else if(full){location.href=(tab==='turbo'?'../turbo-clash/':'../sky-gate-flight/')+'?stage='+encodeURIComponent(stage.id)}else{msg=L(l,'Open this game from the central hub.','افتح اللعبة من المتجر الموحّد.');update()}},'bgs-stage');b.disabled=!stage.open;b.append(E('strong','',stage.index+'. '+label(l,stage.name)),E('span','bgs-stars',(stage.open?'':'🔒 ')+ '★'.repeat(stage.best)+'☆'.repeat(3-stage.best)),E('small','',stage.open?L(l,stage.best?'Replay':'Ready to play',stage.best?'أعد اللعب':'متاحة'):L(l,'Previous stage + '+stage.required+' stars','المرحلة السابقة + '+stage.required+' نجوم')));grid.append(b)}panel.append(grid);
  panel.append(E('h3','bgs-section-title',L(l,'Upgrades & equipment','الترقيات والأدوات')));
  const cards=E('div','bgs-grid'),status=E('div','bgs-message',msg);status.setAttribute('role','status');
  for(const x of pricedCatalog(policy).filter(x=>x.game===tab)){const card=E('article','bgs-card'),v=itemState(p,x.id),owned=p.owned.includes(x.id),equipped=p.equipped[tab]===x.id;card.append(E('span','bgs-icon',x.icon),E('strong','',label(l,x.name)),E('p','',label(l,x.detail)),E('small','',x.gate+' ⭐ · '+cash(l,x)+(x.kind==='consumable'?' · '+L(l,'Bag: ','الحقيبة: ')+(p.bag[x.id]||0):'')));
   const b=button(owned?(x.kind==='cosmetic'?equipped?L(l,'Remove look','إزالة المظهر'):L(l,'Equip','استخدم'):L(l,'Owned','مملوك')):v.reason==='stars'?L(l,'Need '+x.gate+' stars','تحتاج '+x.gate+' نجوم'):v.reason==='funds'?L(l,'Not enough balance','الرصيد غير كافٍ'):v.reason==='full'?L(l,'Bag full','الحقيبة ممتلئة'):L(l,'Get · ','احصل عليه · ')+cash(l,x),()=>{if(b.disabled)return;b.disabled=true;const res=owned?equip(get(),x.id):buy(get(),x.id);if(res.ok){set(res.p);msg=owned?L(l,'Look updated.','تم تحديث المظهر.'):L(l,'Added to your collection.','تمت الإضافة إلى مجموعتك.');onChange();update()}else{msg=L(l,'Not available yet.','غير متاح الآن.');update()}},'bgs-btn bgs-buy');
   b.disabled=owned?x.kind!=='cosmetic':!v.ok;card.append(b);cards.append(card);
  }panel.append(cards,status);
  if(!full){const all=E('a','bgs-btn',L(l,'All game shops','متجر الألعاب الموحّد'));all.href='../shared-game-store/';all.style.display='inline-block';all.style.textDecoration='none';panel.append(all)}
  const link=E('a','bgs-btn',L(l,'Main club store · grown-up','متجر النادي الرئيسي · ولي الأمر'));link.href='/club-shop.html?lang='+l;link.style.display='inline-block';link.style.textDecoration='none';if(!previewOnly)panel.append(link);
  if(showGiftDemo){panel.append(E('p','',L(l,'Developer preview: simulate a parent gift. No money, no account authorization, no checkout.','تجربة للمراجعة: محاكاة رصيد من ولي الأمر. لا أموال أو حسابات أو دفع حقيقي.')),button(L(l,'Demo: add 10 gift credits','تجربة: أضف ١٠ رصيد هدايا'),()=>{set(demoGift(get()));update()}))}
 }
 function open(){prior=document.activeElement;tab=game||tab;msg='';onOpen();modal.hidden=false;update();panel.querySelector('button')?.focus()}
 update();return{update,open,close};
}
export function mountHelper({host,game,portrait,lang,get,set,eligible,apply,onChange=()=>{}}){
 const card=E('aside','bgs-help');card.hidden=true;host.append(card);
 function hide(){card.hidden=true}
 function show(tip,id){const l=lang(),p=get();card.hidden=false;card.dir=l==='ar'?'rtl':'ltr';card.replaceChildren();const head=E('div','bgs-help-header'),img=E('img');img.src=portrait;img.alt='';head.append(img,E('b','','BIKO · '+L(l,'Free tip','نصيحة مجانية')),button('×',hide));card.append(head,E('p','',tip));const item=pricedCatalog().find(x=>x.game===game&&x.id===id&&x.kind==='consumable');if(!item||!eligible(id)||gameStars(p,game)<item.gate)return;
 const count=p.bag[id]||0,btn=button(item.icon+' '+label(l,item.name)+' · '+(count?L(l,'Use from bag ('+count+')','استخدم من الحقيبة ('+count+')'):cash(l,item)),()=>{if(card.hidden||btn.disabled)return;btn.disabled=true;const res=useAssist(get(),id,eligible(id));if(res.ok&&apply(id)){set(res.p);onChange();hide()}else hide()},'bgs-btn bgs-buy');btn.disabled=!count&&!itemState(p,id).ok;card.append(btn,E('small','',L(l,'Optional · earned coins only · keep playing freely','اختياري · عملات مكتسبة فقط · تقدر تكمل مجانًا')));
 }
 return{show,hide};
}

