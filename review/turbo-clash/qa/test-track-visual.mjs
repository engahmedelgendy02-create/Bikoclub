import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,RACERS,turboLane} from '../assets/engine.mjs';
import {TRACK_STYLE,driverScale,driverSeatLift,kartDriverPlacement,SEATED_DRIVER,chaseVisibility,mixColor,skySection,railAllowed,propDistance,asphaltPixels} from '../assets/track-visual.mjs';
import {makeRenderer} from '../assets/render.mjs';
test('all worlds have distinct valid material palettes',()=>{
 assert.equal(Object.keys(TRACK_STYLE).length,4);assert.equal(new Set(Object.values(TRACK_STYLE).map(x=>x.road)).size,4);
 for(const s of Object.values(TRACK_STYLE))for(const c of Object.values(s))assert.match(c,/^#[\da-f]{6}$/i);
 assert.equal(mixColor('#000000','#ffffff',.5),'#808080');
});
test('sky channel matches authoritative lane at every clipped segment endpoint',()=>{
 for(const lane of [-3,3]){
  const ch={kind:'sky',z:435,end:545,lane};const cs=[ch];
  assert.equal(skySection(cs,420,430),null);
  for(let z=432;z<548;z+=4){
   const q=skySection(cs,z,z+4);if(!q)continue;
   assert.equal(q.a,turboLane(ch,q.from));assert.equal(q.b,turboLane(ch,q.to));
   assert(q.from>=ch.z&&q.to<=ch.end&&q.from<q.to);
   assert.equal(q.side,Math.sign(lane));
  }
  assert(!railAllowed(cs,430,446,Math.sign(lane)));
  assert(railAllowed(cs,430,446,-Math.sign(lane)));
  assert(railAllowed(cs,560,576,Math.sign(lane)));
  const z=490;assert(propDistance(cs,z,Math.sign(lane),10.7)>=Math.abs(turboLane(ch,z))+4.5);
 }
});
test('repeatable bounded asphalt texture has no transparency',()=>{
 const a=asphaltPixels(64),b=asphaltPixels(64);assert.deepEqual(a,b);
 assert.equal(a.length,64*64*4);let min=255,max=0;
 for(let i=0;i<a.length;i+=4){assert.equal(a[i+3],255);assert.equal(a[i],a[i+1]);min=Math.min(min,a[i]);max=Math.max(max,a[i])}
 assert(min>=224&&max<=255&&max>min);
 assert.throws(()=>asphaltPixels(1000));
});
test('per-character seat measurements retain visible natural proportions at the same distance',()=>{
 const specs={biko:[295,300,222,250],bika:[296,300,227,250],biki:[300,297,171,250],biso:[292,300,147,250],koko:[300,296,165,250]};
 assert.deepEqual(Object.keys(SEATED_DRIVER),Object.keys(specs));
 const fits={};
 for(const [id,[w,h,sw,sh]] of Object.entries(specs)){
  const carW=120,carH=carW*h/w*.75,fit=kartDriverPlacement(id,carW,carH,sw/sh);fits[id]=fit;
  assert(fit.width>carW*.30&&fit.width<carW*.67,id+' proportional width');
  assert(fit.visibleHeight>=carW*.38&&fit.visibleHeight<=carW*.58,id+' readable seated height');
  assert(fit.y<-carH&&fit.y+fit.height>-carH*.66,id+' head above cockpit, body inside');
  assert(fit.visibleHeight/fit.height>.64&&fit.visibleHeight/fit.height<.95,id+' body partially occluded');
  assert(fit.lip.every(([x,y])=>x>=-carW*.5&&x<=carW*.5&&y>=-carH&&y<=0));
 }
 assert(fits.koko.visibleHeight/fits.biko.visibleHeight>=.75);
 assert(fits.koko.visibleHeight/fits.biko.visibleHeight<=1);
 assert(driverScale('koko')/driverScale('biko')>.75);assert(driverSeatLift('koko')<.2);
});
test('actual software draw seats all five drivers in kart coordinates, preserves dimensions and state',()=>{
 const calls=[];const art=Object.fromEntries(RACERS.map(r=>[r.id,{rear:{id:r.id+'-driver',width:165,height:250},front:{width:100,height:100},kart:{id:r.id+'-kart',width:200,height:100}}]));
 const g=new Proxy({}, {get:(_obj,k)=>k==='drawImage'?(im,...args)=>calls.push({id:im.id,args}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});
 const state=createState({world:'coast'});for(const r of state.racers){r.z=state.player.z;r.lane=0}
 const before=JSON.stringify(state);makeRenderer({width:390,height:680,getContext:()=>g},art).draw(state);assert.equal(JSON.stringify(state),before);
 for(const r of RACERS){
  const car=calls.find(c=>c.id===r.id+'-kart'),d=calls.find(c=>c.id===r.id+'-driver');
  const [,,w,h]=car.args,fit=kartDriverPlacement(r.id,w,h,165/250);
  assert.deepEqual(d.args,[fit.x,fit.y,fit.width,fit.height]);
  assert.equal(car.args[2],calls.find(c=>c.id==='biko-kart').args[2]);
 }
 assert.equal(chaseVisibility(-6.45),0);assert.equal(chaseVisibility(-3.5),1);assert(chaseVisibility(-5)<.5);
});
