// Synthesized, original short arcade sounds. No recordings or network.
export function createAudio(){
 let ctx=null,engine=null,gain=null,enabled=false;
 function start(){try{if(!ctx){const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return false;ctx=new A();engine=ctx.createOscillator();gain=ctx.createGain();engine.type='triangle';engine.frequency.value=44;gain.gain.value=0;engine.connect(gain).connect(ctx.destination);engine.start()}ctx.resume().catch(()=>{});enabled=true;return true}catch{return false}}
 function setMotion(s){if(!ctx||!gain)return;let p=s?.player;let volume=(enabled&&s?.started&&!s.paused&&!s.done) ? .018 : 0;gain.gain.setTargetAtTime(volume,ctx.currentTime,.08);if(p)engine.frequency.setTargetAtTime(44+p.v*2.8+(p.boost?36:0),ctx.currentTime,.09)}
 function tone(freq,next,dur=.17,delay=0,type='sine'){if(!enabled||!ctx)return;try{let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(next,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.065,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+dur+.01);o.onended=()=>{o.disconnect();g.disconnect()}}catch{}}
 function cue(kind){if(['gate','drift','draft','turbo','lap','star','clear','overtake','finish'].includes(kind)){tone(440,650,.09);tone(620,880,.18,.08)}else if(['bomb','bounce','ramp','parcel','dizzy'].includes(kind))tone(250,110,.26,0,'triangle');else if(['wave','gust','ice','freeze'].includes(kind))tone(180,92,.18);else tone(560,740,.12)}
 return {start,cue,setMotion,stop(){enabled=false;setMotion(null)},get enabled(){return enabled}};
}
