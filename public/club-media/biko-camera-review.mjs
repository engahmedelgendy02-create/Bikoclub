import {reply,pose,androidIntent,dance,seconds} from './biko-command-bank.mjs';
const $=id=>document.getElementById(id),camera=$('camera'),audio=$('voice'),layer=$('layer'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
let engine=null,loading=null,frame=0,stream=null,rec=null,move=null,startAt=0,orbit=0,ticket=0,cameraTicket=0,micTicket=0;
const msg=s=>$('status').textContent=s;
function render(t){frame=0;if(!engine||document.hidden)return;const gest=pose(move,(t-startAt)/1000);
 try{engine.render({mode:'room',host:layer,time:t/1000,audio,orbit,gesture:gest,reduced:reduced.matches,zoom:.78});layer.dataset.move=gest?.name??'';if(gest?.index)layer.dataset.step=String(gest.index);else delete layer.dataset.step;frame=requestAnimationFrame(render);}
 catch{engine.dispose();engine=null;$('poster').hidden=false;msg('تعذّر تشغيل المجسّم هنا.');}}
async function start(){if(engine)return true;if(!loading){
 $('start').disabled=true;
 loading=import('./biko-cpu-renderer.mjs').then(x=>x.createBikoCpuRenderer()).then(x=>{engine=x;$('poster').hidden=true;if(!document.hidden&&!frame)frame=requestAnimationFrame(render);return true;}).catch(()=>{msg('تعذّر تشغيل المجسّم هنا.');return false;}).finally(()=>{loading=null;$('start').disabled=false;});
 }return loading;}
function halt(){move=null;audio.pause();layer.dataset.move='';}
function command(words){
 const a=reply(words),n=++ticket;$('reply').textContent=a.text;$('more').hidden=!a.link;if(a.link)$('more').href=a.link;else $('more').removeAttribute('href');
 if(a.move==='stop'){halt();return;}if(a.audio){audio.src=a.audio;audio.play().catch(()=>msg('تعذّر تشغيل عيّنة الفيلم الآن.'));}else audio.pause();
 if(a.move)start().then(ok=>{if(ok&&n===ticket){move=a.move;startAt=performance.now();if(move==='turn')orbit+=Math.PI/3;if(move==='dance')msg('رقصة تجريبية: '+dance.length+' حركات متتابعة في نحو '+Math.round(dance.length*seconds)+' ثانية.');}});
}
function closeCam(){cameraTicket++;stream?.getTracks().forEach(t=>t.stop());stream=null;camera.srcObject=null;camera.hidden=true;$('closecam').hidden=true;}
$('cam').onclick=async()=>{if(stream)return;
 if(!isSecureContext||!navigator.mediaDevices?.getUserMedia){msg('تحتاج الكاميرا إلى صفحة آمنة ومتصفح يدعمها.');return;}
 const n=++cameraTicket;$('cam').disabled=true;
 try{const x=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
 if(n!==cameraTicket||document.hidden){x.getTracks().forEach(t=>t.stop());return;}
 stream=x;camera.srcObject=x;camera.hidden=false;$('closecam').hidden=false;await camera.play().catch(()=>{});await start();}
 catch{msg('لم تُفتح الكاميرا. يمكنك التجربة دونها.');}finally{$('cam').disabled=false;}
};
$('closecam').onclick=closeCam;$('start').onclick=start;
$('form').onsubmit=e=>{e.preventDefault();const x=$('input').value;$('input').value='';command(x);};
document.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>command(b.dataset.cmd));
function stopMic(){micTicket++;const x=rec;rec=null;x?.abort();$('micstop').hidden=true;$('mic').disabled=false;}
$('micstop').onclick=stopMic;
$('mic').onclick=async()=>{
 const SR=window.SpeechRecognition??window.webkitSpeechRecognition, opts={langs:['ar-SA'],processLocally:true},n=++micTicket;
 $('mic').disabled=true;
 try{
 if(!isSecureContext||typeof SR?.available!=='function'||await SR.available(opts)!=='available'){msg('التعرّف العربي المحلي غير متاح على هذا الجهاز. اكتب الطلب أو استخدم الأزرار.');return;}
 if(n!==micTicket||document.hidden)return;const x=new SR();
 if(!('processLocally' in x)){msg('هذا المتصفح لا يدعم التعرّف المحلي.');return;}
 x.processLocally=true;x.lang=opts.langs[0];x.continuous=false;x.interimResults=false;rec=x;
 x.onresult=e=>{if(rec===x&&n===micTicket)command(e.results[0][0].transcript);};
 x.onerror=()=>{if(rec===x)msg('تعذّر سماع الطلب. يمكنك كتابته.');};
 x.onend=()=>{if(rec===x){rec=null;$('micstop').hidden=true;$('mic').disabled=false;}};
 x.start();$('micstop').hidden=false;
 }catch{msg('تعذّر بدء التعرّف المحلي. استخدم الكتابة أو الأزرار.');if(rec)stopMic();}
 finally{if(!rec)$('mic').disabled=false;}
};
const link=androidIntent(location.origin);if(link&&/Android/i.test(navigator.userAgent)){$('ar').href=link;$('ar').hidden=false;}
function pause(){ticket++;stopMic();closeCam();halt();if(frame)cancelAnimationFrame(frame);frame=0;}
addEventListener('pagehide',()=>{pause();engine?.dispose();engine=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(engine&&!frame)frame=requestAnimationFrame(render);});
