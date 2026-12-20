// Stable semantic vocabulary. Authored procedural joint deltas, NOT imported
// animation clips; IDs are shared by every game and future review tools.
const rows = [
 ['idle','Idle','استعداد','rest',2.4,true],['drive','Drive','قيادة','vehicle',1.6,true],
 ['steerLeft','Steer left','انعطاف يسار','vehicle',1.2,true],['steerRight','Steer right','انعطاف يمين','vehicle',1.2,true],
 ['driftLeft','Drift left','انزلاق يسار','vehicle',1.2,true],['driftRight','Drift right','انزلاق يمين','vehicle',1.2,true],
 ['boost','Boost','تسارع','vehicle',1,true],['brake','Brake','فرملة','vehicle',.8,true],
 ['jump','Jump','قفز','movement',.85,false],['land','Land','هبوط','movement',.6,false],
 ['stumble','Stumble','تعثر','reaction',.75,false],['celebrate','Celebrate','احتفال','social',1.4,true],
 ['disappointed','Disappointed','إحباط','reaction',1.8,true],['run','Run','ركض','movement',.56,true],
 ['dash','Dash','اندفاع','movement',.4,true],['lookBack','Look back','التفات للخلف','movement',1.2,true],
 ['dodgeLeft','Dodge left','مراوغة يسار','movement',.65,false],['dodgeRight','Dodge right','مراوغة يمين','movement',.65,false],
 ['wait','Wait','انتظار','rest',2.4,true],['wave','Wave','تلويح','social',1.5,true],
 ['think','Think','تفكير','learning',2.4,true],['point','Point','إشارة','learning',1.2,true],
 ['laugh','Laugh','ضحك','reaction',1.3,true],['surprised','Surprised','دهشة','reaction',.8,false],
 ['fly','Fly','طيران','movement',.6,true],['throw','Throw','رمي','interaction',.9,false],
 ['sit','Sit','جلوس','rest',2.4,true],['sleep','Sleep','نوم','rest',3.4,true],
 ['walk','Walk','مشي','movement',1.05,true],['sprint','Sprint','ركض سريع','movement',.36,true],
 ['crouch','Crouch','انحناء','movement',1.5,true],['crawl','Crawl','زحف','movement',1.2,true],
 ['climb','Climb','تسلق','movement',1.25,true],['swim','Swim','سباحة','movement',1.4,true],
 ['hover','Hover','تحليق ثابت','movement',.48,true],['glide','Glide','انسياب في الهواء','movement',2,true],
 ['roll','Roll recovery','تدحرج ونهوض','movement',1,false],['slide','Slide','انزلاق','movement',.85,false],
 ['balance','Balance','توازن','movement',1.8,true],['nod','Nod','إيماء بالموافقة','social',1,false],
 ['shakeHead','Shake head','هز الرأس','social',1.2,false],['greet','Greeting bow','تحية','social',1.2,false],
 ['cheer','Cheer','تشجيع','social',1.3,true],['clap','Wing clap','تصفيق بالجناحين','social',.9,true],
 ['reach','Reach','مد الجناح','interaction',1.2,false],['carry','Carry','حمل','interaction',1.8,true],
 ['dance','Dance','رقص','social',1.6,true],['yawn','Yawn','تثاؤب','rest',1.8,false]
];
export const CATALOG=Object.freeze(Object.fromEntries(rows.map(([id,en,ar,category,duration,loop])=>[id,Object.freeze({id,en,ar,category,duration,loop,kind:'procedural',validation:'skeleton-only'})])));
export const MOTIONS=Object.freeze(Object.keys(CATALOG));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TAU=Math.PI*2;
export function raceMotion(s,r){
 if(r.finished||s.done)return r.order===0&&s.rank>3?'disappointed':'celebrate';
 if(r.hit>0||r.spin>0)return 'stumble';
 if(r.hop>0)return 'jump';
 if(r.boost>0)return 'boost';
 if(!s.started||s.paused)return 'idle';
 if(r.braking||r.slow>0||r.slip>0)return 'brake';
 if(Math.abs(r.steer)>.25)return (s.drifting&&r.order===0?'drift':'steer')+(r.steer<0?'Left':'Right');
 return 'drive';
}
export function castleMotion(s,pose){
 if(s.status==='won')return 'celebrate';
 if(s.status==='retry')return 'disappointed';
 if(s.hit>0)return 'stumble';
 if(s.bridge?.waiting||s.status==='rescue')return 'wait';
 if(['lookBack','dash','jump'].includes(pose?.animation))return pose.animation;
 if(s.status!=='playing')return 'idle';
 if(s.motionCue&&s.t<s.motionCue.until)return s.motionCue.name;
 if(Math.abs(s.target-s.x)>.30)return s.target<s.x?'dodgeLeft':'dodgeRight';
 return 'run';
}
// Tracks local phase independent of absolute game time and preserves natural
// jump recovery. A pause or backward clock cannot fast-forward an action.
export function createMotionClock(){
 let previous=null,requested=null,active='idle',elapsed=0,landing=false;
 const travel=new Set(['drive','steerLeft','steerRight','driftLeft','driftRight','run','walk','dash','sprint','idle']);
 return {update(name,time,{restart=false,autoLand=true}={}){
  name=CATALOG[name]?name:'idle';
  const now=Number.isFinite(time)?time:(previous??0);
  const dt=previous===null?1/30:clamp(now-previous,0,.1);previous=now;
  if(restart||requested!==name){
   const needsLanding=!restart&&autoLand&&requested==='jump'&&travel.has(name);
   requested=name;active=needsLanding?'land':name;landing=needsLanding;elapsed=0;
  }else{
   elapsed+=dt;
   if(landing&&elapsed>=CATALOG.land.duration){active=requested;landing=false;elapsed=0}
  }
  return {name:active,elapsed,dt};
 }};
}
// relative elapsed seconds; blinkTime supplies independent continuous time so
// short motion changes do not restart the blink cycle.
export function motionPose(name,time,steer=0,{reduced=false,blinkTime=time}={}){
 const meta=CATALOG[name]??CATALOG.idle;name=meta.id;
 const elapsed=Math.max(0,Number.isFinite(time)?time:0);
 const p=meta.loop?(elapsed/meta.duration)%1:clamp(elapsed/meta.duration,0,1);
 const q=TAU*p,s=Math.sin(q),c=Math.cos(q),s2=Math.sin(q*2), ease=Math.sin(Math.PI*p),a=reduced?.45:1,x=clamp(Number.isFinite(steer)?steer:0,-1,1);
 const side=name.endsWith('Left')?-1:name.endsWith('Right')?1:x;
 const b={Body:[.02*s,0,.025*c],Head:[.02*c,.025*s,0],Wing_L:[0,0,-.30],Wing_R:[0,0,.30],WingTip_L:[0,0,0],WingTip_R:[0,0,0],Cape:[.045*s,0,0],CapeTip:[.025*Math.sin(q+.8),0,0],Thigh_L:[0,0,0],Thigh_R:[0,0,0],Foot_L:[0,0,0],Foot_R:[0,0,0]};
 const f={BlinkL:0,BlinkR:0,LookLeft:0,LookRight:0,LookUp:0,LookDown:0,BeakOpen:0,BeakClose:.15,BeakRound:0,BeakWide:0,CheekSmile:.10};
 const off=[0,0,0];let yaw=0;
 const eyes=v=>{f.LookLeft=Math.max(0,-v);f.LookRight=Math.max(0,v)};
 const wingSpread=(l,r)=>{b.Wing_L=[.08,0,l];b.Wing_R=[.08,0,-r]};
 const bend=(v)=>{b.Thigh_L=[v,0,-.04];b.Thigh_R=[v,0,.04];b.Foot_L=[-v*.35,0,0];b.Foot_R=[-v*.35,0,0]};
 const stride=(strength,lean=0.06,lift=.04)=>{b.Body=[lean,0,.04*c];b.Head=[-.05,side*.14,-.035*c];b.Thigh_L=[strength*s,0,0];b.Thigh_R=[-strength*s,0,0];b.Foot_L=[.24*c,0,0];b.Foot_R=[-.24*c,0,0];b.Wing_L=[-.22*s,0,-.25];b.Wing_R=[.22*s,0,.25];b.Cape=[-.13+.1*s,0,0];b.CapeTip=[.10*c,0,0];off[1]=lift*Math.abs(s)};
 switch(name){
 case 'drive':case 'steerLeft':case 'steerRight':case 'driftLeft':case 'driftRight':case 'boost':case 'brake':{
  const drift=name.startsWith('drift'),boost=name==='boost',brake=name==='brake';
  b.Body=[boost?.18:brake?-.11:.08,0,-side*(drift?.20:.09)];b.Head=[brake?.10:-.05,side*.18,-side*.08];b.Wing_L=[-.24,.2+side*.13,-.16+side*.11];b.Wing_R=[-.24,-.2+side*.13,.16+side*.11];b.WingTip_L=[0,.10,-side*.10];b.WingTip_R=[0,-.10,-side*.10];bend(.28);b.Cape=[boost?-.32:-.14+.03*s,0,side*.05];b.CapeTip=[-.10+.09*s,0,side*.05];eyes(side*.38);f.BeakOpen=boost?.22:0;f.CheekSmile=boost?.25:.12;off[1]=.01*Math.abs(s);break}
 case 'walk':stride(.25,.03,.018);break;
 case 'run':stride(.46,.09,.055);break;
 case 'dash':stride(.52,.20,.055);b.Cape=[-.35,0,0];yaw=side*.22;break;
 case 'sprint':stride(.63,.26,.07);b.Cape=[-.41,0,.04*c];b.Head=[-.10,0,0];break;
 case 'dodgeLeft':case 'dodgeRight':stride(.42,.10,.025);b.Body[2]=side*.24*ease;b.Head[1]=side*.22*ease;wingSpread(.10+.17*ease,.10+.17*ease);off[0]=side*.055*ease;yaw=side*.40*ease;break;
 case 'jump':bend(.12+.22*ease);b.Body=[-.12*ease,0,0];b.Head=[-.10*ease,0,0];wingSpread(.28*ease,.28*ease);off[1]=.08*ease;f.BeakOpen=.12*ease;break;
 case 'land':bend(.38*ease);b.Body=[.20*ease,0,0];b.Head=[.10*ease,0,0];off[1]=-.045*ease;break;
 case 'fly':b.Body=[-.15,0,.035*c];b.Head=[-.10,0,0];wingSpread(.22+.35*s,.22+.35*s);b.WingTip_L=[.12*c,0,.14];b.WingTip_R=[.12*c,0,-.14];bend(.28);b.Cape=[-.26,0,0];f.BeakOpen=.14;off[1]=.05+.02*c;break;
 case 'hover':b.Body=[-.03,0,.035*s];wingSpread(.24+.44*s,.24+.44*s);b.WingTip_L=[.20*c,0,.06];b.WingTip_R=[.20*c,0,-.06];bend(.18);off[1]=.06+.026*c;break;
 case 'glide':b.Body=[.13,0,.08*s];b.Head=[-.09,0,-.05*s];wingSpread(.49+.05*s,.49-.05*s);bend(.18);b.Cape=[-.33,.04*s,0];off[1]=.04+.01*c;break;
 case 'stumble':b.Body=[-.09*ease,0,.24*s*ease];b.Head=[-.10*ease,.14*s,-.10*s];wingSpread(.22*ease+.16*s,.22*ease-.16*s);f.BeakOpen=.38*ease;f.BeakRound=.18*ease;break;
 case 'surprised':b.Body=[-.13*ease,0,0];b.Head=[-.16*ease,0,0];wingSpread(.36*ease,.36*ease);f.BeakOpen=.32*ease;f.BeakRound=.20*ease;f.LookUp=.22*ease;break;
 case 'celebrate':b.Body=[-.05,0,.08*s];b.Head=[-.12,0,.08*s];wingSpread(.38+.25*s,.38+.25*s);b.WingTip_L=[.15*c,0,.12];b.WingTip_R=[.15*c,0,-.12];f.BeakOpen=.30+.12*Math.abs(s);f.CheekSmile=.30;off[1]=.054*Math.abs(s);break;
 case 'laugh':b.Body=[.09+.09*Math.abs(s2),0,.04*s];b.Head=[-.05-.10*c,0,.05*s];b.Wing_L=[-.08,.14,-.25];b.Wing_R=[-.08,-.14,.25];f.BeakOpen=.20+.18*Math.abs(s2);f.CheekSmile=.35;off[1]=.014*Math.abs(s2);break;
 case 'cheer':b.Body=[-.10,0,.06*s];b.Head=[-.12,0,0];wingSpread(.55+.10*s,.55-.10*s);b.WingTip_L=[.13*s,0,.20];b.WingTip_R=[-.13*s,0,-.20];bend(.10);f.BeakOpen=.15+.08*Math.abs(s);off[1]=.03*Math.abs(s);break;
 case 'lookBack':b.Head=[-.02,.42,0];b.Body=[0,.16,0];yaw=.45;eyes(.32);break;
 case 'wave':b.Head=[-.03,.15,.06];b.Wing_L=[.06,.20,.38+.22*s];b.WingTip_L=[.12*c,0,.16];f.CheekSmile=.2;break;
 case 'point':b.Head=[-.03,.20,.04];b.Wing_L=[.09,.16,.48];b.WingTip_L=[.10,0,.08];eyes(.25);break;
 case 'throw':{const launch=Math.sin(Math.PI*clamp((p-.26)/.50,0,1));b.Body=[.12*launch,-.24*ease,0];b.Head=[.03*launch,.12*ease,0];b.Wing_L=[-.36*ease+.62*launch,.30*ease,.36*ease];b.WingTip_L=[.25*launch,0,.10*ease];b.Wing_R=[-.1,0,.22];off[1]=.018*launch;break}
 case 'wait':b.Head=[.035,.16*s,.04*c];eyes(.20*s);break;
 case 'think':b.Head=[.12,.14,.14];b.Wing_L=[-.10,.28,-.03];eyes(.22);f.LookUp=.18;f.BeakClose=.25;break;
 case 'disappointed':b.Head=[.20,0,.08];b.Body=[.10,0,0];f.LookDown=.35;f.CheekSmile=0;break;
 case 'sit':bend(.48);b.Body=[.12,0,0];b.Head=[.04,0,.04];off[1]=-.10;break;
 case 'sleep':bend(.52);b.Body=[.14+.02*s,0,.05];b.Head=[.24+.025*s,0,.08];off[1]=-.115;f.BlinkL=.78;f.BlinkR=.78;f.BeakClose=.25;break;
 case 'crouch':bend(.58);b.Body=[.30,0,.03*s];b.Head=[-.12,0,0];off[1]=-.11;break;
 case 'crawl':bend(.52);b.Body=[.44,0,.045*c];b.Head=[-.20,0,.04*s];b.Thigh_L[0]+=.12*s;b.Thigh_R[0]-=.12*s;b.Wing_L=[-.24*s,.10,-.12];b.Wing_R=[.24*s,-.10,.12];off[1]=-.14;break;
 case 'climb':b.Body=[.18,0,.06*s];b.Head=[-.18,0,0];b.Thigh_L=[.28+.25*s,0,0];b.Thigh_R=[.28-.25*s,0,0];b.Wing_L=[-.32+.24*s,.20,.12];b.Wing_R=[-.32-.24*s,-.20,-.12];off[1]=.035*Math.abs(s);break;
 case 'swim':b.Body=[.36,0,.08*s];b.Head=[-.20,0,0];b.Wing_L=[.35*c,.12,.22+.19*s];b.Wing_R=[.35*c,-.12,-.22-.19*s];b.Thigh_L=[.22*s,0,0];b.Thigh_R=[-.22*s,0,0];off[1]=-.035+.015*c;break;
 case 'roll':b.Body=[.66*ease,0,.18*s];b.Head=[.22*ease,0,0];bend(.58*ease);wingSpread(-.15*ease,-.15*ease);off[1]=-.13*ease;yaw=.45*ease;break;
 case 'slide':b.Body=[-.18*ease,0,.06*s];b.Head=[.10*ease,0,0];bend(.58*ease);wingSpread(.18*ease,.18*ease);off[1]=-.10*ease;break;
 case 'balance':b.Body=[.02,0,.14*s];b.Head=[-.02,0,-.12*s];wingSpread(.42+.10*s,.42-.10*s);b.Thigh_L=[.09,0,-.11];b.Thigh_R=[.09,0,.11];break;
 case 'nod':b.Head=[.21*s*ease,0,0];b.Body=[.04*ease,0,0];break;
 case 'shakeHead':b.Head=[0,.32*s*ease,-.035*s];eyes(.21*s*ease);break;
 case 'greet':b.Body=[.25*ease,0,0];b.Head=[.12*ease,0,.04];wingSpread(.20*ease,.20*ease);f.CheekSmile=.20;break;
 case 'clap':b.Wing_L=[-.14,.22+.24*Math.abs(s),.15+.16*c];b.Wing_R=[-.14,-.22-.24*Math.abs(s),-.15-.16*c];b.WingTip_L=[.13,0,.11*c];b.WingTip_R=[.13,0,-.11*c];b.Head=[-.03,0,.025*s];f.CheekSmile=.26;break;
 case 'reach':b.Body=[.12*ease,.09*ease,0];b.Head=[.02,.18*ease,0];b.Wing_L=[-.32*ease,.20*ease,.30*ease];eyes(.20*ease);break;
 case 'carry':b.Body=[.09,0,.03*s];b.Head=[.08,0,0];b.Wing_L=[-.21,.30,-.12];b.Wing_R=[-.21,-.30,.12];b.WingTip_L=[.16,0,.08];b.WingTip_R=[.16,0,-.08];bend(.10);break;
 case 'dance':b.Body=[.04,0,.15*s];b.Head=[-.05,.15*c,-.08*s];wingSpread(.28+.26*s,.28-.26*s);b.Thigh_L=[.20*c,0,-.06];b.Thigh_R=[-.20*c,0,.06];off[1]=.045*Math.abs(c);off[0]=.035*s;yaw=.16*s;f.CheekSmile=.3;break;
 case 'yawn':b.Body=[-.10*ease,0,0];b.Head=[-.18*ease,0,.04];wingSpread(.09*ease,.09*ease);f.BeakOpen=.38*ease;f.BeakRound=.20*ease;f.BlinkL=.28*ease;f.BlinkR=.28*ease;break;
 }
 // A sealed beak and wide speaking shape cannot both be fully active.
 f.BeakClose=Math.min(f.BeakClose,1-f.BeakOpen);
 const blink=(Math.max(0,Number.isFinite(blinkTime)?blinkTime:0)+1.25)%4.8;
 if(blink<.16&&name!=='sleep'){const v=Math.sin(blink/.16*Math.PI)*.55;f.BlinkL=Math.max(f.BlinkL,v);f.BlinkR=Math.max(f.BlinkR,v)}
 for(const k in b)b[k]=b[k].map(v=>v*a);for(const k in f)f[k]=clamp(f[k]*a,0,1);
 return {bones:b,face:f,offset:off.map(v=>v*a),yaw:yaw*a};
}

