import assert from 'node:assert/strict';
import {createState,start,step,useItem,passParcel,hint,ITEMS,RACERS,WORLDS,MODES,PROFILES} from '../assets/engine.mjs';
let n=0;function test(name,fn){fn();++n;console.log('PASS '+name)}
for(let world of WORLDS)for(let mode of MODES)for(let profile of Object.keys(PROFILES))test(world.id+' / '+mode.id+' / '+profile+' completes',()=>{
 const s=createState({world:world.id,mode:mode.id,profile});start(s);
 for(let i=0;i<11000&&!s.done;i++){let t=s.pickups.find(q=>!q.taken&&q.z>s.player.z-1&&q.z-s.player.z<65&&(mode.id!=='cops'||q.type==='badge'));let aim=t?Math.max(-1,Math.min(1,(t.lane-s.player.lane)*.7)):0;step(s,.065,{steer:aim});if(i%130===0&&s.inventory)useItem(s);if(s.mode==='hot'&&s.parcel===0)passParcel(s)}
 assert.ok(s.done);assert.ok(s.result.seconds>0);assert.ok(s.racers.every(r=>r.z>0));assert.ok(s.fuel>=0);assert.ok(s.rank>=1&&s.rank<=5);
 if(mode.id==='cops')assert.ok(s.badges>=5,'badge mission achieved');if(mode.id==='hot'&&profile==='junior')assert.ok(s.pops>=0);
});
for(let it of ITEMS)test('functional '+it.id,()=>{
 let s=createState();start(s);s.inventory=it.id;s.player.z=100;s.racers[1].z=103;s.racers[1].lane=0;s.racers.slice(2).forEach(r=>r.z=1000);
 assert.ok(useItem(s));assert.equal(s.inventory,null);if(it.id==='turbo')assert.ok(s.player.boost>0);else if(it.id==='shield')assert.ok(s.player.shield>0);else if(it.id==='ghost')assert.ok(s.player.ghost>0);else if(['oil','tnt'].includes(it.id)){assert.equal(s.patches.length,1);s.racers[1].z=91;step(s,.01);assert.ok(s.racers[1].slow>0)}else assert.ok(s.racers[1].slow>0);
});
test('fuel actually changes speed',()=>{let s=createState();start(s);for(let i=0;i<150;i++)step(s,.05);let full=s.player.v;s.fuel=0;s.pickups=[];for(let i=0;i<150;i++)step(s,.05);assert.ok(s.player.v<full*.8)});
test('brake, left and right change motion',()=>{let s=createState();start(s);for(let i=0;i<120;i++)step(s,.05);let v=s.player.v;for(let i=0;i<20;i++)step(s,.05,{steer:-1,brake:true});assert.ok(s.player.lane<0);assert.ok(s.player.v<v);for(let i=0;i<60;i++)step(s,.05,{steer:1});assert.ok(s.player.lane>0)});
test('pause prevents progress',()=>{let s=createState();start(s);s.paused=true;step(s,.05);assert.equal(s.player.z,0)});
test('parcel transfer requires actual nearby rival',()=>{let s=createState({mode:'hot'});start(s);s.racers.slice(1).forEach(r=>r.z=1000);assert.equal(passParcel(s),false);s.racers[1].z=3;s.racers[1].lane=0;assert.equal(passParcel(s),true);assert.equal(s.parcel,1);assert.equal(s.passes,1)});
test('item retained if no target',()=>{let s=createState();start(s);s.inventory='rocket';s.racers.slice(1).forEach(r=>r.z=1000);assert.equal(useItem(s),false);assert.equal(s.inventory,'rocket')});
test('five original roster entries selectable',()=>{for(let r of RACERS){let s=createState({driver:r.id});assert.equal(s.driver.id,r.id);assert.equal(new Set(s.racers.map(x=>x.id)).size,5)}});
test('contextual Biko help reflects mode',()=>{let s=createState({mode:'cops'});assert.match(hint(s),/badges/)});
console.log(n+' checks passed');
