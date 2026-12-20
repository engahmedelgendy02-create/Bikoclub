import test from 'node:test';
import assert from 'node:assert/strict';
import {create} from '../castle-engine.mjs';
import {CASTLE_CHARACTER_SCALE,projectedCharacterHeight,kokoFlightPlacement,visibleRoadSpans,draw} from '../castle-renderer.mjs';

test('character ratios stay consistent at every mobile width/depth',()=>{
 for(const w of [320,375,390,430,768])for(const k of [.045,.2,.5,.7,1,1.16]){
  const b=projectedCharacterHeight('biko',w,k),o=projectedCharacterHeight('koko',w,k);
  assert(Math.abs(o/b-CASTLE_CHARACTER_SCALE.koko)<1e-9);
  assert(o<b*.5);assert(projectedCharacterHeight('biso',w,k)<b);assert(projectedCharacterHeight('biki',w,k)<b);
 }
 assert.equal(projectedCharacterHeight('unknown',390),0);
});
test('Koko remains ahead during approach, throw and exit; no giant near-pass',()=>{
 const s=create(1,'normal','adventurer');
 for(let offset=-149;offset<=24;offset++){
  s.z=s.c.trap+offset;const p=kokoFlightPlacement(s);
  assert(p.z-s.z>=28&&p.z-s.z<=65);
 }
 s.z=s.c.trap+25;assert.equal(kokoFlightPlacement(s),null);
});
function capture(s,rigged=false,width=390,height=620){
 const calls=[],motions=[];
 const art=id=>({id,width:100,height:150});
 const img=Object.fromEntries(['biko','biki','biso','bisoRear','koko','castle'].map(id=>[id,art(id)]));
 if(rigged)img.rig={draw:()=>art('bikoRig'),drawOther:(id,motion)=>{motions.push([id,motion]);return art(id+'Rig')}};
 const g=new Proxy({}, {get:(_obj,k)=>k==='drawImage'?(im,...args)=>calls.push({id:im.id,args}):k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});
 draw(g,width,height,s,img,s.t,'ar');
 return {calls,motions};
}
test('actual render path bounds Koko relative to Biko in sprite and rig paths',()=>{
 for(const rigged of [false,true])for(const width of [320,390,430]){
  for(const offset of [-120,-60,-25,-1,0,24]){
   const s=create(1,'normal','adventurer');s.z=s.c.trap+offset;s.lock=-1;
   const {calls,motions}=capture(s,rigged,width);
   const b=calls.find(c=>c.id===(rigged?'bikoRig':'biko')),k=calls.find(c=>c.id===(rigged?'kokoRig':'koko'));
   assert(b&&k);
   assert(k.args.at(-1)<=b.args.at(-1)*.48);
   if(rigged&&offset<0&&offset>=-48)assert(motions.some(([id,motion])=>id==='koko'&&motion==='throw'));
  }
 }
});

test('road spans and rails share route geometry; locked shortcut never appears',()=>{
 const s=create(1,'normal','adventurer');s.z=s.c.fork-30;s.route=null;s.broken=false;
 let spans=visibleRoadSpans(s);assert.deepEqual(spans.map(x=>x.route),['long',null]);
 assert.equal(spans[0].from,s.c.fork);assert.equal(spans[1].to,s.c.fork);
 s.broken=true;spans=visibleRoadSpans(s);assert.deepEqual(spans.map(x=>x.route),['long','short',null]);
 s.route='short';assert.deepEqual(visibleRoadSpans(s).map(x=>x.route),['short']);
});
