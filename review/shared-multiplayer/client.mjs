const $=id=>document.getElementById(id);
const copy={
 ar:{title:'بيكو · سباق الأصدقاء',review:'نسخة محلية للمراجعة، وليست اللعبة النهائية',entryTitle:'غرفة خاصة',characterLabel:'الشخصية',courseLabel:'المضمار',difficultyLabel:'الصعوبة',capacityLabel:'عدد اللاعبين',create:'إنشاء غرفة',joinLabel:'رمز دعوة الصديق',join:'انضمام',privacy:'لا يوجد دردشة حرة أو أسماء أو بيانات حسابات في هذه التجربة.',lobbyTitle:'الغرفة الخاصة',copy:'نسخ الرمز',share:'شارك الرمز مع صديقك فقط في مكان آمن.',ready:'أنا جاهز',unready:'غير جاهز',raceTitle:'السباق المباشر',help:'الأسهم للتوجيه، مسافة للفرامل، Shift للانزلاق.',presetTitle:'رسائل سريعة',reconnect:'إعادة الاتصال',leave:'مغادرة الغرفة',connected:'متصل بالسيرفر المحلي',loading:'جارٍ الاتصال…',offline:'انقطع الاتصال. يمكنك العودة لنفس المقعد خلال 30 ثانية.',notReady:'ينتظر الاستعداد',isReady:'جاهز',disconnected:'غير متصل',you:'أنت',finished:'انتهى السباق',running:'السباق جارٍ',closed:'انتهت صلاحية الغرفة',copied:'تم نسخ الرمز',copyFailed:'انسخ الرمز الظاهر يدويًا',error:'تعذّر الطلب',hello:'مرحبًا!',nice:'أحسنت!',thanks:'شكرًا!',again:'مرة أخرى؟',courses:{coast:'ساحل المرجان',desert:'وادي الصخور',snow:'قمة الثلج',valley:'وادي ضوء القمر'},characters:{biko:'بيكو',bika:'بيكا',biki:'بيكي',biso:'بيسو',koko:'كوكو'},profile:{junior:'صغير',explorer:'مستكشف',adventurer:'مغامر',master:'محترف'}},
 en:{title:'BIKO · Friends race',review:'Local review prototype, not the finished game',entryTitle:'Private room',characterLabel:'Character',courseLabel:'Course',difficultyLabel:'Difficulty',capacityLabel:'Players',create:'Create room',joinLabel:'Friend’s invite code',join:'Join',privacy:'No free-text chat, names or account data in this review.',lobbyTitle:'Private room',copy:'Copy code',share:'Share your code only with your friend in a safe setting.',ready:'I’m ready',unready:'Not ready',raceTitle:'Live race',help:'Arrows steer, Space brakes, Shift drifts.',presetTitle:'Quick messages',reconnect:'Reconnect',leave:'Leave room',connected:'Connected to local server',loading:'Connecting…',offline:'Disconnected. Return to the same seat within 30 seconds.',notReady:'Waiting',isReady:'Ready',disconnected:'Disconnected',you:'You',finished:'Race finished',running:'Race running',closed:'Room expired',copied:'Code copied',copyFailed:'Copy the visible code manually',error:'Request failed',hello:'Hello!',nice:'Nice!',thanks:'Thanks!',again:'Play again?',courses:{coast:'Coral Coast',desert:'Sunstone Canyon',snow:'Frostpeak Circuit',valley:'Moonlight Valley'},characters:{biko:'Biko',bika:'Bika',biki:'Biki',biso:'Biso',koko:'Koko'},profile:{junior:'Junior',explorer:'Explorer',adventurer:'Adventurer',master:'Master'}}
};
let language='ar',config=null,ws=null,session=null,state=null,seq=0,connection='loading',reconnecting=false,statusKey=null,lastPreset=null;
const actions={left:false,right:false,brake:false,drift:false};const images={};
const t=key=>copy[language][key]??key;
function message(key){statusKey=key;$('status').textContent=t(key)}
function localize(){
 document.documentElement.lang=language;document.documentElement.dir=language==='ar'?'rtl':'ltr';$('lang').textContent=language==='ar'?'EN':'عربي';
 for(const id of ['title','review','entryTitle','characterLabel','courseLabel','difficultyLabel','capacityLabel','create','joinLabel','join','privacy','lobbyTitle','copy','share','raceTitle','help','presetTitle','reconnect','leave'])$(id).textContent=t(id);
 if(config){for(const id of ['course','character','profile'])for(const o of $(id).options){const dict=id==='course'?'courses':id==='character'?'characters':'profile';o.textContent=copy[language][dict][o.value]}}
 $('presets').replaceChildren(...['hello','ready','nice','thanks','again'].map(v=>{const b=document.createElement('button');b.textContent=t(v);b.onclick=()=>send({type:'preset',value:v});return b}));
 if(statusKey)message(statusKey);renderState();
}
function send(data){if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data))}
function connect(resume=false){
 if(ws?.readyState===WebSocket.OPEN||ws?.readyState===WebSocket.CONNECTING)return;
 reconnecting=resume;connection='loading';message('loading');ws=new WebSocket(location.origin.replace('http','ws')+'/ws');
 ws.addEventListener('open',()=>{connection='connected';message('connected');if(reconnecting&&session)send({type:'resume',code:session.code,token:session.token});renderState()});
 ws.addEventListener('close',()=>{connection='offline';Object.keys(actions).forEach(k=>actions[k]=false);message('offline');renderState()});
 ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data);
  if(m.type==='welcome'){session={code:m.code,token:m.token,slot:m.slot};seq=m.nextSeq;reconnecting=false;message('connected')}
  if(m.type==='state'){state=m;message(m.phase==='finished'?'finished':m.phase==='running'?'running':'connected')}
  if(m.type==='preset'){lastPreset=m;$('presetMessage').textContent=copy[language].characters[state?.seats.find(s=>s.slot===m.slot)?.character]+' · '+t(m.value)}
  if(m.type==='closed'||m.type==='left'){session=null;state=null;message(m.type==='closed'?'closed':'connected')}
  if(m.type==='error'){message('error');if(m.code==='resume_unavailable'){session=null;state=null;reconnecting=false}}
  renderState();
 });
}
function portrait(character){const im=document.createElement('img');im.src='/art/'+character+'.webp';im.alt='';return im}
function renderState(){
 const inRoom=!!session,playing=inRoom&&state&&state.phase!=='lobby',ready=state?.seats.find(s=>s.slot===session?.slot)?.ready;
 $('entry').hidden=inRoom;$('lobby').hidden=!inRoom||!!playing;$('race').hidden=!playing;$('communication').hidden=!inRoom;
 $('create').disabled=$('join').disabled=connection!=='connected'||!config;$('reconnect').hidden=connection!=='offline'||!inRoom;
 $('ready').disabled=connection!=='connected'||!state;$('ready').textContent=t(ready?'unready':'ready');$('leave').disabled=connection!=='connected';
 $('invite').textContent=session?.code||'';
 $('seats').replaceChildren(...(state?.seats||[]).map(s=>{const row=document.createElement('div');row.className='seat'+(s.connected?'':' disconnected');const name=document.createElement('span');name.textContent=copy[language].characters[s.character]+(s.slot===session?.slot?' · '+t('you'):'');const tag=document.createElement('small');tag.textContent=t(s.connected?s.ready?'isReady':'notReady':'disconnected');row.append(portrait(s.character),name,tag);return row}));
 $('positions').replaceChildren(...(state?.race?.racers||[]).map(p=>{const row=document.createElement('div');row.className='place'+(session?.slot===p.slot?' me':'');const n=document.createElement('span');n.textContent=p.rank+' · '+copy[language].characters[p.character];const metric=document.createElement('small');metric.textContent=p.finish!==null?p.finish+' s':Math.round(100*p.z/state.race.target)+'%';row.append(portrait(p.character),n,metric);return row}));
 if(lastPreset&&state){$('presetMessage').textContent=(copy[language].characters[state.seats.find(s=>s.slot===lastPreset.slot)?.character]||'')+' · '+t(lastPreset.value)}
}
$('lang').onclick=()=>{language=language==='ar'?'en':'ar';localize()};
$('create').onclick=()=>send({type:'create',game:'turbo-clash',course:$('course').value,profile:$('profile').value,capacity:+$('capacity').value,character:$('character').value});
$('join').onclick=()=>send({type:'join',code:$('code').value.trim().toUpperCase(),character:$('character').value});
$('ready').onclick=()=>send({type:'ready',ready:!state?.seats.find(s=>s.slot===session?.slot)?.ready});
$('leave').onclick=()=>send({type:'leave'});
$('reconnect').onclick=()=>connect(true);
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(session.code);message('copied')}catch{message('copyFailed')}};
function set(k,value){actions[k]=value;document.querySelector('[data-control="'+k+'"]').classList.toggle('active',value)}
for(const b of document.querySelectorAll('[data-control]')){const k=b.dataset.control;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);set(k,true)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>set(k,false)}
const controls={ArrowLeft:'left',ArrowRight:'right',' ':'brake',Shift:'drift'};
window.addEventListener('keydown',e=>{if(state?.phase!=='running'||!controls[e.key])return;e.preventDefault();set(controls[e.key],true)});
window.addEventListener('keyup',e=>{if(controls[e.key])set(controls[e.key],false)});
window.addEventListener('blur',()=>Object.keys(actions).forEach(k=>set(k,false)));
setInterval(()=>{if(connection==='connected'&&state?.phase==='running')send({type:'input',seq:seq++,steer:Number(actions.right)-Number(actions.left),brake:actions.brake,drift:actions.drift})},50);
function draw(){
 requestAnimationFrame(draw);const cv=$('canvas');if(!state?.race||cv.clientWidth<1)return;
 const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);const me=state.race.racers.find(p=>p.slot===session?.slot);if(!me)return;
 g.fillStyle='#253e3a';g.fillRect(0,0,w,h);g.fillStyle='#465160';g.fillRect(w*.12,0,w*.76,h);g.fillStyle='#f4f0de';g.fillRect(w*.12,0,4,h);g.fillRect(w*.88-4,0,4,h);g.setLineDash([13,17]);g.lineDashOffset=me.z*2%30;g.strokeStyle='#dbe1e7';g.lineWidth=2;g.beginPath();for(const x of [w*.37,w*.63]){g.moveTo(x,0);g.lineTo(x,h)}g.stroke();g.setLineDash([]);
 for(const p of state.race.racers){const y=h*.72-(p.z-me.z)*3,x=w*.5+(p.lane/5.6)*w*.31;const im=images[p.character];if(y< -45||y>h+45)continue;g.fillStyle=p.slot===session.slot?'#ffd872':'#75aff7';g.beginPath();g.ellipse(x,y+18,25,10,0,0,Math.PI*2);g.fill();if(im?.complete&&im.naturalWidth)g.drawImage(im,x-24,y-39,48,48);g.fillStyle='#fff';g.textAlign='center';g.font='bold 13px system-ui';g.fillText(String(p.rank),x,y+19)}
 g.fillStyle='#fff';g.textAlign='left';g.font='bold 14px system-ui';g.fillText(Math.round(me.speed*3.6)+' km/h',12,22);
}
(async()=>{config=await fetch('/config').then(r=>r.json());for(const [id,values] of [['character',config.characters],['course',config.courses]])$(id).replaceChildren(...values.map(x=>new Option(x.name,x.id)));for(const r of config.characters){const im=new Image();im.src='/art/'+r.id+'.webp';images[r.id]=im}localize();connect();requestAnimationFrame(draw)})().catch(()=>message('error'));
