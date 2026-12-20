import assert from 'node:assert/strict';
import {MOTIONS,CATALOG,motionPose,createMotionClock} from './poses.mjs';
const signature=p=>JSON.stringify([Object.values(p.bones).flat(),Object.values(p.face),p.offset,p.yaw].map(a=>Array.isArray(a)?a.map(v=>+v.toFixed(4)):+a.toFixed(4)));
const seen=new Map();
for(const id of MOTIONS){
 const m=CATALOG[id];assert(m.en&&m.ar&&m.category&&m.duration>0);assert.equal(m.kind,'procedural');
 const frames=Array.from({length:13},(_,i)=>motionPose(id,m.duration*i/12,0,{blinkTime:0}));
 const sig=frames.map(signature).join('|');assert(!seen.has(sig),id+' duplicates '+seen.get(sig));seen.set(sig,id);
 for(const p of frames){for(const v of Object.values(p.bones).flat())assert(Number.isFinite(v)&&Math.abs(v)<=1);assert(p.face.BeakOpen+p.face.BeakClose<=1.0001);assert(Math.abs(p.yaw)<=1);assert(p.offset.every(v=>Math.abs(v)<=.16))}
 if(m.loop){const start=motionPose(id,0,0,{blinkTime:0}),end=motionPose(id,m.duration,0,{blinkTime:0});assert.equal(signature(start),signature(end),id+' loop seam')}
 else{assert.equal(signature(motionPose(id,m.duration,0,{blinkTime:0})),signature(motionPose(id,m.duration*5,0,{blinkTime:0})),id+' one-shot clamps')}
}
assert.equal(MOTIONS.length,48);
assert.equal(signature(motionPose('unknown',0)),signature(motionPose('idle',0)));
const clock=createMotionClock();let v=clock.update('drive',11);assert.equal(v.elapsed,0);
v=clock.update('jump',12);assert.equal(v.name,'jump');assert.equal(v.elapsed,0);
v=clock.update('jump',12.05);assert(v.elapsed>0&&v.elapsed<.1);
v=clock.update('drive',12.1);assert.equal(v.name,'land');assert.equal(v.elapsed,0);
for(let i=1;i<=8;i++)v=clock.update('drive',12.1+i*.1);assert.equal(v.name,'drive');
v=clock.update('jump',99);assert.equal(v.elapsed,0);assert(v.dt<=.1);
v=clock.update('stumble',99.02);assert.equal(v.name,'stumble');
v=clock.update('wave',0,{restart:true,autoLand:false});assert.equal(v.elapsed,0);assert.equal(v.dt,0);
console.log('PASS: '+seen.size+' distinct sampled procedural profiles, motion metadata, loops/one-shots, bounded joint/morph values and phase/landing clock.');
