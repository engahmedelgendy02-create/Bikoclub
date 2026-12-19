export function normalize(s){return String(s??'').slice(0,160).normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();}
const table=[
['greet','مرحبا|اهلا|السلام عليكم|صباح الخير|hi|hello','مرحبًا! أنا بيكو. ما المغامرة التي تودّ تجربتها؟','wave'],
['well','كيف حالك|هل انت بخير|عامل ايه|how are you','أنا بخير ومستعدّ لمغامرة جديدة!','nod'],
['name','ما اسمك|من انت|who are you','أنا بيكو، صديقك في النادي.','bow'],
['wave','لوح|لوح لي|قل مرحبا|wave','ألوّح لك بجناحي!','wave'],
['dance','ارقص|ارقص لي|لنرقص|dance','هيّا نشاهد رقصة من عشر حركات!','dance'],
['hop','اقفز|اقفز لي|jump|hop','ها أنا أقفز!','hop'],
['turn','استدر|لف|استدر يمينا|turn','سأستدير لتراني من الجانب.','turn'],
['bow','انحن|انحني|انحن للتحيه|bow','انحناءة صغيرة لتحيّتك.','bow'],
['stretch','مد جناحيك|افرد جناحيك|stretch','سأمدّ جناحيّ هكذا.','stretch'],
['cheer','احتفل|احسنت|celebrate|cheer','أحسنت! لنحتفل معًا.','cheer'],
['listen','اسمعني|انصت|listen','أنا مستعدّ لسماع طلبٍ قصير.','listen'],
['look','انظر|انظر حولك|look around','سألقي نظرةً حولي.','look'],
['point','اشر|اشر بجناحك|point','أشير بجناحي إلى باب المغامرة.','point'],
['story','قصة|احك لي قصة|احكي قصه|احك لي حكايه|tell me a story','وجد بيكو نجمة تحت الشجرة. أعادها إلى السماء، فأضاءت الطريق لأصدقائه.','look','/club-stories.html'],
['help','ساعدني|ساعدني في لعبة|help me play','ابدأ بخطوة واحدة. يمكننا تجربة مسار المغامرة.','point','/club-quests.html'],
['ready','استعد|هل انت مستعد|هيا|are you ready','أنا مستعدّ! هذه جملتي الإنجليزية الأصلية من الفيلم.','ready',null,'/club-media/biko-film-ready-en.mp3'],
['thanks','شكرا|أشكرك|thanks|thank you','على الرحب والسعة!','bow'],
['bye','وداعا|الى اللقاء|مع السلامه|bye','إلى اللقاء، يا صديقي!','wave'],
['stop','توقف|قف|قف عن الرقص|stop','حسنًا، توقّفت.','stop']];
const map=new Map(table.flatMap(row=>row[1].split('|').map(a=>[normalize(a),row])));
export const count=table.length;
export function reply(input){const row=map.get(normalize(input).replace(/^(?:يا بيكو |biko )/,'').replace(/ (?:يا بيكو|biko)$/,''));return row?{id:row[0],text:row[2],move:row[3],link:row[4]??null,audio:row[5]??null}:{id:'unknown',text:'جرّب قول: «لوّح»، أو «ارقص»، أو «كيف حالك؟»، أو «احكِ لي قصة».',move:null,link:null,audio:null};}
export const dance=Object.freeze(['wave','step','hop','stretch','groove','nod','point','look','cheer','bow']);
export const seconds=2.6;
export function pose(move,elapsed){if(!Number.isFinite(elapsed)||elapsed<0)return null;if(move==='dance'){const i=Math.floor(elapsed/seconds);return i<dance.length?{name:dance[i],elapsed:elapsed-i*seconds,index:i+1}:null;}return elapsed<2.8&&move&&move!=='stop'&&move!=='turn'?{name:move,elapsed,index:null}:null;}
export function androidIntent(origin){
 const u=new URL(origin);if(u.protocol!=='https:'||u.username||u.password)return '';
 return 'intent://arvr.google.com/scene-viewer/1.0?file='+encodeURIComponent(new URL('/biko/protected-face-mobile-v13.glb',u.origin).href)+'&mode=ar_only#Intent;scheme=https;package=com.google.ar.core;action=android.intent.action.VIEW;S.browser_fallback_url='+encodeURIComponent(new URL('/biko-camera-review.html',u.origin).href)+';end;';
}