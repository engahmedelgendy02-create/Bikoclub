// Review pilot: same approved Turbo course IDs/lengths, profile limits and
// curvature as the current game. This is a two-to-four-player head-to-head
// adapter, NOT the full single-player engine (pickups/pranks/rewards follow).
import {WORLDS,RACERS,PROFILES,trackCurvature,clamp} from '../turbo-clash/assets/engine.mjs';
export const COURSES=Object.freeze(WORLDS.map(w=>({id:w.id,name:w.name,length:w.length})));
export const CHARACTERS=Object.freeze(RACERS.map(r=>({id:r.id,name:r.name,color:r.color})));
export const EMPTY_INPUT=Object.freeze({steer:0,brake:false,drift:false});
export function createRace({course='coast',profile='explorer',seats}){
 const world=WORLDS.find(w=>w.id===course),difficulty=PROFILES[profile];
 if(!world||!Object.hasOwn(PROFILES,profile)||!Array.isArray(seats)||seats.length<2||seats.length>4)throw Error('invalid race configuration');
 return {world,profile:difficulty,target:world.length*2,elapsed:0,step:0,finished:false,racers:seats.map((s,i)=>({slot:s.slot,character:s.character,z:0,lane:(i-(seats.length-1)/2)*2.4,v:0,steer:0,boost:0,driftCharge:0,drifting:false,collision:0,finishTime:null}))};
}
export function tickRace(race,dt,bySlot){
 if(race.finished)return;dt=clamp(dt,0,.05);race.step++;race.elapsed+=dt;
 const max=race.profile.max,assist=race.profile.assist,road=race.world;
 for(const p of race.racers){
  if(p.finishTime!==null)continue;
  const control=bySlot.get(p.slot)??EMPTY_INPUT;
  p.boost=Math.max(0,p.boost-dt);p.collision=Math.max(0,p.collision-dt);
  p.steer+=(control.steer-p.steer)*Math.min(1,dt*8);
  const drift=control.drift&&Math.abs(control.steer)>.35&&p.v>12;
  if(drift){p.drifting=true;p.driftCharge=Math.min(1.5,p.driftCharge+dt)}
  else if(p.drifting){if(p.driftCharge>=.75)p.boost=1.6;p.drifting=false;p.driftCharge=0}
  const target=control.brake?0:(max+(p.boost>0?16:0))*(drift?.89:1)*(p.collision>0?.85:1);
  p.v+=(target-p.v)*Math.min(1,dt*(control.brake?2.5:p.boost>0?1.9:.95));
  p.lane=clamp(p.lane+p.steer*dt*(7+p.v*.075)*(drift?1.3:1)-trackCurvature(p.z,road)*p.v*p.v*dt*.12*(1-assist),-5.6,5.6);
  if(Math.abs(p.lane)>4.65&&assist<.85)p.v*=1-dt*.7;
  p.z=Math.min(race.target,p.z+p.v*dt);
  if(p.z>=race.target)p.finishTime=race.elapsed;
 }
 // Deterministic interaction in the shared scene. No client-supplied position,
 // finish, collision event, score, or rewards; all come from the server.
 for(let a=0;a<race.racers.length;a++)for(let b=a+1;b<race.racers.length;b++){
  const x=race.racers[a],y=race.racers[b];
  if(x.finishTime!==null||y.finishTime!==null||x.collision||y.collision)continue;
  if(Math.abs(x.z-y.z)<2.8&&Math.abs(x.lane-y.lane)<1.25){
   x.collision=y.collision=.55;x.v*=.88;y.v*=.88;
   const d=x.lane<=y.lane?-1:1;x.lane=clamp(x.lane+d*.55,-5.6,5.6);y.lane=clamp(y.lane-d*.55,-5.6,5.6);
  }
 }
 // Time cap prevents stalled rooms from consuming resources indefinitely.
 race.finished=race.racers.every(p=>p.finishTime!==null)||race.elapsed>=300;
}
export function raceSnapshot(race){
 const order=race.racers.slice().sort((a,b)=>a.finishTime!==null&&b.finishTime!==null?a.finishTime-b.finishTime:a.finishTime!==null?-1:b.finishTime!==null?1:b.z-a.z||a.slot-b.slot);
 const round=x=>Math.round(x*100)/100;
 return {course:race.world.id,target:race.target,tick:race.step,time:round(race.elapsed),finished:race.finished,racers:order.map((p,i)=>({slot:p.slot,character:p.character,rank:i+1,z:round(p.z),lane:round(p.lane),speed:round(p.v),steer:round(p.steer),drift:p.drifting,boost:p.boost>0,bump:p.collision>0,finish:p.finishTime===null?null:round(p.finishTime)}))};
}
