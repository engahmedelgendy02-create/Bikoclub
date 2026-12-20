// Stable game-motion vocabulary. Deltas in radians; authored for Biko's existing
// protected skeleton, not downloaded clips. Never count these as external clips.
export const MOTIONS=Object.freeze(['idle','drive','steerLeft','steerRight','driftLeft','driftRight','boost','brake','jump','land','stumble','celebrate','disappointed','run','dash','lookBack','dodgeLeft','dodgeRight','wait','wave','think','point','laugh','surprised','fly','throw','sit','sleep']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function raceMotion(s,r){
 if(r.finished||s.done)return r.order===0&&s.rank>3?'disappointed':'celebrate';
 if(r.hit>0||r.spin>0)return 'stumble';
 if(r.hop>0)return 'jump';
 if(r.boost>0)return 'boost';
 if(!s.started||s.paused)return 'idle';
 if(r.slow>0||r.slip>0)return 'brake';
 if(Math.abs(r.steer)>.25)return (s.drifting&&r.order===0?'drift':'steer')+(r.steer<0?'Left':'Right');
 return 'drive';
}
export function castleMotion(s,pose){
 if(s.status==='won')return 'celebrate';
 if(s.status==='retry')return 'disappointed';
 if(s.hit>0)return 'stumble';
 if(s.bridge?.waiting||s.status==='rescue')return 'wait';
 if(pose?.animation==='lookBack'||pose?.animation==='dash'||pose?.animation==='jump')return pose.animation;
 if(s.status!=='playing')return 'idle';
 if(Math.abs(s.target-s.x)>.30)return s.target<s.x?'dodgeLeft':'dodgeRight';
 return 'run';
}
export function motionPose(name,time,steer=0,{reduced=false}={}){
 const t=Number.isFinite(time)?time:0, a=reduced?.45:1, s=Math.sin(t*8), c=Math.cos(t*8), x=clamp(Number(steer)||0,-1,1);
 const side=name.endsWith('Left')?-1:name.endsWith('Right')?1:x, run=Math.sin(t*13), foot=Math.cos(t*13), flap=Math.sin(t*11);
 const b={Body:[.02*Math.sin(t*3),0,.025*Math.sin(t*2)],Head:[.02*Math.cos(t*3),.025*Math.sin(t*2),0],Wing_L:[0,0,-.30],Wing_R:[0,0,.30],WingTip_L:[0,0,0],WingTip_R:[0,0,0],Cape:[.045*Math.sin(t*4),0,0],CapeTip:[.025*Math.sin(t*4+.8),0,0],Thigh_L:[0,0,0],Thigh_R:[0,0,0],Foot_L:[0,0,0],Foot_R:[0,0,0]};
 const f={BlinkL:0,BlinkR:0,LookLeft:0,LookRight:0,LookUp:0,LookDown:0,BeakOpen:0,BeakClose:.15,BeakRound:0,BeakWide:0,CheekSmile:.10};
 const off=[0,0,0];let yaw=0;
 const eyes=(v)=>{f.LookLeft=Math.max(0,-v);f.LookRight=Math.max(0,v)};
 switch(name){
 case 'drive':case 'steerLeft':case 'steerRight':case 'driftLeft':case 'driftRight':case 'boost':case 'brake':{
  const drift=name.startsWith('drift'),boost=name==='boost',brake=name==='brake';b.Body=[boost?.18:brake?-.11:.08,0,-side*(drift?.20:.09)];b.Head=[brake?.10:-.05,side*.18,-side*.08];b.Wing_L=[-.24,.2+side*.13,-.16+side*.11];b.Wing_R=[-.24,-.2+side*.13,.16+side*.11];b.WingTip_L=[0,.10,-side*.10];b.WingTip_R=[0,-.10,-side*.10];b.Thigh_L=[.28,0,-.08];b.Thigh_R=[.28,0,.08];b.Foot_L=[-.15,0,0];b.Foot_R=[-.15,0,0];b.Cape=[boost?-.32:-.14+.03*s,0,side*.05];b.CapeTip=[-.10+.09*s,0,side*.05];eyes(side*.38);f.BeakOpen=boost?.24:0;f.CheekSmile=boost?.28:.12;off[1]=.01*Math.abs(s);break}
 case 'run':case 'dash':case 'dodgeLeft':case 'dodgeRight':{
 const dash=name==='dash';b.Body=[dash?.20:.09,0,side*.10];b.Head=[-.06,side*.20,-side*.08];b.Thigh_L=[.46*run,0,0];b.Thigh_R=[-.46*run,0,0];b.Foot_L=[.22*foot,0,0];b.Foot_R=[-.22*foot,0,0];b.Wing_L=[-.19*run,0,-.25+side*.12];b.Wing_R=[.19*run,0,.25+side*.12];b.Cape=[dash?-.35:-.13+.11*run,0,0];b.CapeTip=[.11*foot,0,0];off[1]=.055*Math.abs(run);yaw=side*.48;break}
 case 'jump':case 'fly':b.Body=[-.1,0,0];b.Head=[-.12,0,0];b.Wing_L=[.12,0,.25+.32*flap];b.Wing_R=[.12,0,-.25-.32*flap];b.WingTip_L=[.12*flap,0,.18];b.WingTip_R=[.12*flap,0,-.18];b.Thigh_L=[.30,0,0];b.Thigh_R=[.30,0,0];b.Foot_L=[-.20,0,0];b.Foot_R=[-.20,0,0];b.Cape=[-.26,0,0];f.BeakOpen=.2;break;
 case 'land':b.Body=[.20,0,0];b.Head=[.10,0,0];b.Thigh_L=[.38,0,0];b.Thigh_R=[.38,0,0];off[1]=-.045;break;
 case 'stumble':case 'surprised':b.Body=[-.09,0,.10*s];b.Head=[-.10,.16*s,-.09*s];b.Wing_L=[.13,0,.22+.16*s];b.Wing_R=[.13,0,-.22+.16*s];f.BeakOpen=.48;f.BeakRound=.24;break;
 case 'celebrate':case 'laugh':b.Body=[-.05,0,.08*s];b.Head=[-.12,0,.08*s];b.Wing_L=[0,0,.38+.25*s];b.Wing_R=[0,0,-.38-.25*s];b.WingTip_L=[.15*c,0,.12];b.WingTip_R=[.15*c,0,-.12];f.BeakOpen=.34+.16*Math.abs(s);f.CheekSmile=.32;off[1]=.054*Math.abs(s);break;
 case 'lookBack':b.Head=[-.02,.42,0];b.Body=[0,.16,0];yaw=.62;eyes(.45);break;
 case 'wave':case 'point':case 'throw':b.Head=[-.03,.15,.06];b.Wing_L=[.06,.20,.38+(name==='point'?0:.22*s)];b.WingTip_L=[.12*c,0,.16];f.CheekSmile=.2;break;
 case 'think':case 'wait':b.Head=[.12,.14,.10];eyes(.22);f.BeakClose=.25;break;
 case 'disappointed':b.Head=[.20,0,.08];b.Body=[.10,0,0];f.LookDown=.35;f.CheekSmile=0;break;
 case 'sit':case 'sleep':b.Body=[.12,0,0];b.Thigh_L=[.48,0,0];b.Thigh_R=[.48,0,0];b.Head=[name==='sleep'?.24:.04,0,.08];off[1]=-.10;if(name==='sleep'){f.BlinkL=.8;f.BlinkR=.8}break;
 }
 const blink=(t+1.25)%4.8;if(blink>=0&&blink<.16&&name!=='sleep')f.BlinkL=f.BlinkR=Math.sin(blink/.16*Math.PI)*.55;
 for(const k in b)b[k]=b[k].map(v=>v*a);for(const k in f)f[k]=clamp(f[k]*a,0,1);
 return {bones:b,face:f,offset:off.map(v=>v*a),yaw:yaw*a};
}
