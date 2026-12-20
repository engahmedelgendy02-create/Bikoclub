// Shared review protocol. Frame carries complete dynamic race values; static
// metadata/roster arrive in a reliable state message. A missed frame never
// corrupts the next one. No client-supplied scores/positions.
export const FLAG={drift:1,boost:2,bump:4};
export function compactFrame(race,seats){
 const round=x=>Math.round(x*100)/100;
 const ordered=race.racers.slice().sort((a,b)=>a.finishTime!==null&&b.finishTime!==null?a.finishTime-b.finishTime:a.finishTime!==null?-1:b.finishTime!==null?1:b.z-a.z||a.slot-b.slot);
 return {type:'frame',version:1,t:race.step,s:round(race.elapsed),r:ordered.map(p=>[p.slot,round(p.z),round(p.lane),round(p.v),round(p.steer),(p.drifting?1:0)|(p.boost>0?2:0)|(p.collision>0?4:0),p.finishTime===null?null:round(p.finishTime),seats.get(p.slot)?.seq??-1])};
}
export function applyFrame(previous,message){
 if(message?.type==='state')return message;
 if(message?.type!=='frame'||message.version!==1||previous?.phase!=='running'||!previous.race||!Number.isSafeInteger(message.t)||message.t<previous.race.tick||!Number.isFinite(message.s)||!Array.isArray(message.r)||message.r.length!==previous.seats.length)return null;
 const bySlot=new Map(previous.seats.map(s=>[s.slot,s])),seen=new Set(),racers=[],acks=new Map();
 for(const [i,a] of message.r.entries()){
  if(!Array.isArray(a)||a.length!==8)return null;
  const [slot,z,lane,speed,steer,flags,finish,ack]=a,seat=bySlot.get(slot);
  if(!seat||seen.has(slot)||![z,lane,speed,steer].every(Number.isFinite)||!Number.isSafeInteger(flags)||flags<0||flags>7||!Number.isSafeInteger(ack)||ack< -1||(finish!==null&&!Number.isFinite(finish)))return null;
  seen.add(slot);acks.set(slot,ack);racers.push({slot,character:seat.character,rank:i+1,z,lane,speed,steer,drift:!!(flags&1),boost:!!(flags&2),bump:!!(flags&4),finish});
 }
 return {...previous,seats:previous.seats.map(s=>({...s,ack:acks.get(s.slot)})),race:{...previous.race,tick:message.t,time:message.s,racers}};
}
// Render-only interpolation; never mutate authoritative state, extrapolate
// beyond the latest frame, or interpolate rank/finish/ack.
export function interpolatedRace(previous,current,fraction){
 if(!current||!previous||previous.course!==current.course||previous.tick>=current.tick||!Number.isFinite(fraction))return current;
 const p=Math.min(1,Math.max(0,fraction)),from=new Map(previous.racers.map(r=>[r.slot,r]));
 return {...current,racers:current.racers.map(r=>{const a=from.get(r.slot);return !a||a.finish!==null||r.finish!==null?r:{...r,z:a.z+(r.z-a.z)*p,lane:a.lane+(r.lane-a.lane)*p,speed:a.speed+(r.speed-a.speed)*p,steer:a.steer+(r.steer-a.steer)*p}})};
}
export function shardForCode(code,shards){
 if(!Array.isArray(shards)||!shards.length)return /^[A-F0-9]{10}$/.test(code)?null:undefined;
 if(!/^[A-F0-9]{12}$/.test(code))return undefined;
 const prefix=code.slice(0,2);return shards.includes(prefix)?prefix:undefined;
}
