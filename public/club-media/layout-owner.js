import { covers,validate,draw } from './layout-v1.js';
const $=id=>document.getElementById(id);
const api='/api/club-admin/layout/v1';
let locale='ar',previewLang='ar',draft=null,revision=null,previous=false,dirty=false,busy=false,noteKey='loading';
const words={
 ar:{back:'رجوع للوحة الإدارة',heading:'بوابات الصفحة الرئيسية',loading:'جارٍ التحقق من دخول المالك…',signin:'تسجيل الدخول بحساب المالك',denied:'هذه الصفحة للمالك فقط.',error:'تعذر إكمال الخطوة. جرّب مرة أخرى.',saved:'اتحفظت المسودة. الزوار لسه على النسخة المنشورة.',published:'اتنشرت إعدادات البوابات. المعاينة تعرض آخر نسخة.',restored:'رجعت النسخة السابقة كمسودة، من غير تغيير المنشور.',conflict:'تغيّرت النسخة في تبويب آخر. أعد التحميل قبل أي نشر.',invalid:'اكتب عنوانًا صالحًا بالعربي والإنجليزي، بحد أقصى ٤٠ حرفًا.',ready:'لوحة المالك · مسودة البوابات',explain:'اضبط ترتيب البوابات وأغلفتها وعناوينها. المعاينة هنا خاصة، وحفظ المسودة لا يغيّر صفحة الزوار.',save:'احفظ مسودة',publish:'انشر التعديلات…',restore:'استرجع النسخة السابقة كمسودة',refresh:'أعد تحميل المسودة…','preview-heading':'معاينة المسودة',earlier:'طلّع لفوق',later:'نزّل لتحت',visible:'ظاهرة للزوار',cover:'الغلاف المعتمد',keep:'البوابة دي أساسية، فلا تختفي',slot:'بوابة',confirm:'تنشر التعديلات للزوار الآن؟',discard:'ترمي تغييرات التبويب دي وتكمل؟'},
 en:{back:'Back to owner console',heading:'Homepage gates',loading:'Checking owner access…',signin:'Sign in as site owner',denied:'Only the site owner can edit this page.',error:'Could not complete that action. Try again.',saved:'Draft saved. Nothing changed for visitors.',published:'Settings published. The preview shows the latest version.',restored:'Previous publication restored as an unpublished draft.',conflict:'Another tab changed this revision. Reload before publishing.',invalid:'Enter valid Arabic and English titles, up to 40 characters.',ready:'Owner console · gate draft',explain:'Arrange gates and change their approved covers and titles. This preview is private. Saving a draft does not change the visitor page.',save:'Save draft',publish:'Publish changes…',restore:'Restore previous as draft',refresh:'Reload draft…','preview-heading':'Draft preview',earlier:'Move up',later:'Move down',visible:'Visible to visitors',cover:'Approved cover',keep:'This core gate stays visible.',slot:'Gate',confirm:'Publish these changes to visitors now?',discard:'Discard unsaved changes in this tab?'}
};
const gateNames={room:['بيت الشجرة','Treehouse'],cinema:['السينما','Cinema'],play:['جزيرة اللعب','Game Island'],books:['أرض الحكايات','Story Land'],quest:['مسار المغامرة','Adventure Trail']};
const tr=k=>words[locale][k]||k;
const name=id=>gateNames[id][locale==='ar'?0:1];
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
function status(k){noteKey=k;$('note').textContent=tr(k);}
function enable(b){busy=b;for(const n of $('editor').querySelectorAll('button,input,select'))n.disabled=b||n.hasAttribute('data-fixed');$('restore').disabled=b||!previous;}
function preview(){
 $('ar').setAttribute('aria-pressed',String(previewLang==='ar'));
 $('en').setAttribute('aria-pressed',String(previewLang==='en'));
 try{draw($('preview'),draft,previewLang,true);}catch{$('preview').replaceChildren(el('p',tr('invalid')));}
}
function change(){dirty=true;preview();}
function label(text,node){const l=el('label');l.append(el('span',text),node);return l;}
function render(){
 document.documentElement.lang=locale;document.documentElement.dir=locale==='ar'?'rtl':'ltr';
 for(const k of ['back','heading','signin','explain','save','publish','restore','refresh','preview-heading'])$(k).textContent=tr(k);
 $('language').textContent=locale==='ar'?'English':'العربية';$('language').lang=locale==='ar'?'en':'ar';status(noteKey);
 if(!draft)return;
 $('rows').replaceChildren();
 draft.gates.forEach((g,i)=>{
  const f=el('fieldset');f.dataset.gate=g.id;f.append(el('legend',name(g.id)));
  const fields=el('div');fields.className='fields';
  for(const [k,caption] of [['titleAr','العربية'],['titleEn','English']]){
   const inp=el('input');inp.value=g[k];inp.maxLength=40;inp.dir=k==='titleAr'?'rtl':'ltr';inp.dataset.field=k;
   inp.addEventListener('input',()=>{g[k]=inp.value;change();});fields.append(label(caption,inp));
  }
  const select=el('select');
  for(const key of Object.keys(covers)){const option=el('option',name(key));option.value=key;select.append(option);}
  select.value=g.cover; select.addEventListener('change',()=>{g.cover=select.value;change();});fields.append(label(tr('cover'),select));
  f.append(fields);
  const group=el('div');group.className='countrol';
  if(g.id==='quest'){const box=el('input');box.type='checkbox';box.checked=g.visible;box.addEventListener('change',()=>{g.visible=box.checked;change();});
   const l=el('label');l.className='check';l.append(box,el('span',tr('visible')));group.append(l);
  }else{
   group.append(el('span',tr('keep')));
   for(const [delta,k] of [[-1,'earlier'],[1,'later']]){
    const b=el('button',tr(k));b.type='button';b.dataset.move=k;
    const j=i+delta;if(j<0||j>3)b.setAttribute('data-fixed','');
    b.addEventListener('click',()=>{[draft.gates[j],draft.gates[i]]=[draft.gates[i],draft.gates[j]];dirty=true;render();});
    group.append(b);
   }
  }
  f.append(group);$('rows').append(f);
 });
 enable(busy);preview();
}
async function action(mode){
 if(busy)return;
 if((mode==='restore'||mode==='load')&&dirty&&!window.confirm(tr('discard')))return;
 if(mode==='publish'&&!window.confirm(tr('confirm')))return;
 let payload;
 if(mode==='draft'||mode==='publish'){
  try{payload=validate(draft);}catch{status('invalid');return;}
 }
 enable(true);
 try{
  const res=await fetch(api,mode==='load'?{cache:'no-store'}:{method:'PUT',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,baseRevision:revision,...(payload?{layout:payload}:{})})});
  if(res.status===401||res.status===403){draft=null;$('editor').hidden=true;$('signin').hidden=res.status!==401;status('denied');return;}
  if(res.status===409){status('conflict');return;}
  if(!res.ok){status('error');return;}
  const answer=await res.json();
  draft=validate(answer.draft);revision=answer.revision;previous=answer.previousRevision!==null;dirty=false;
  $('signin').hidden=true;$('editor').hidden=false;
  status(({draft:'saved',publish:'published',restore:'restored',load:'ready'})[mode]);render();
 }catch{status('error');}finally{enable(false);}
}
$('language').onclick=()=>{locale=locale==='ar'?'en':'ar';previewLang=locale;render();};
for(const l of ['ar','en'])$(l).onclick=()=>{previewLang=l;preview();};
for(const [button,mode] of Object.entries({save:'draft',publish:'publish',restore:'restore',refresh:'load'}))$(button).onclick=()=>action(mode);
render();action('load');
