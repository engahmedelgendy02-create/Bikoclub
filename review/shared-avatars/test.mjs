import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MOTIONS,motionPose,raceMotion,castleMotion} from './poses.mjs';
const file=process.argv[2];assert(file,'Pass existing Biko GLB file path');
const buf=fs.readFileSync(file),json=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString());
const manifest=JSON.parse(fs.readFileSync(new URL('./manifest.json',import.meta.url)));
const bones=new Set(json.skins.flatMap(x=>x.joints.map(i=>json.nodes[i].name)));
for(const key of Object.values(manifest.characters.biko.boneMap))assert(bones.has(key),key);
const morphs=new Set(json.meshes.flatMap(m=>m.extras?.targetNames||[]));
let checks=0;
for(const name of MOTIONS){
 const samples=[0,.17,.36,.92,1.61].map(t=>motionPose(name,t,.8));
 for(const p of samples){for(const [k,values] of Object.entries(p.bones)){assert(bones.has(k));for(const x of values)assert(Number.isFinite(x)&&Math.abs(x)<=1)}for(const [k,v] of Object.entries(p.face)){assert(morphs.has(k));assert(Number.isFinite(v)&&v>=0&&v<=1)}assert(p.offset.every(Number.isFinite))}
 const reduced=motionPose(name,.27,.8,{reduced:true});assert(Math.abs(reduced.bones.Body[0])<=Math.abs(motionPose(name,.27,.8).bones.Body[0])+1e-10);
 checks++;
}
const base={started:true,done:false,paused:false,drifting:false,rank:1},r={order:0,steer:0};
for(const [input,expected] of [[{},'drive'],[{boost:2},'boost'],[{hit:1},'stumble'],[{hop:1},'jump'],[{steer:-1},'steerLeft'],[{steer:1},'steerRight'],[{slow:1},'brake'],[{finished:true},'celebrate']])assert.equal(raceMotion(base,{...r,...input}),expected);
assert.equal(raceMotion({...base,drifting:true},{...r,steer:1}),'driftRight');
assert.equal(castleMotion({status:'playing',x:0,target:1},{}),'dodgeRight');
assert.equal(castleMotion({status:'playing',x:0,target:0},{animation:'lookBack'}),'lookBack');
for(const id of Object.keys(manifest.characters).filter(x=>x!=='biko'))assert.equal(manifest.characters[id].status,'awaiting-approved-rig');
console.log(checks+' motion profiles sampled across 5 timestamps; existing GLB maps '+bones.size+' bones and '+morphs.size+' morph targets. State priority and no-fake-rig checks PASS.');
