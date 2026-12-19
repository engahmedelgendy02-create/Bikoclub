import assert from 'node:assert/strict';import {MODES,startRun,steer,activateBoost,advance,startDive,swim,DIVE} from './adventures-engine.mjs';
for(const mode of ['flight','race']){
let s=startRun(mode);assert.equal(steer(steer(s,-1),-1).lane,0);assert.equal(activateBoost(s),s);
for(let j=0;j<2000&&s.status==='running';j++){let next=MODES[mode].tracks.find((x,i)=>!s.passed.includes(i));if(next){let lane=next.kind==='gem'?next.lane:(next.lane+1)%3;while(s.lane!==lane)s=steer(s,Math.sign(lane-s.lane));}s=advance(s,.08);}
assert.equal(s.status,'won');assert.ok(s.gems>=MODES[mode].collect);assert.equal(s.health,3);
let fail=startRun(mode);fail={...fail,health:1,lane:MODES[mode].tracks.find(x=>x.kind!=='gem').lane,distance:MODES[mode].tracks.find(x=>x.kind!=='gem').at-0.5,gems:0};fail=advance(fail,.25);assert.equal(fail.status,'lost');
let boosted=activateBoost({...startRun(mode),boost:2});assert.equal(boosted.boost,0);assert.ok(boosted.boostTime>0);assert.ok(advance(boosted,.1).distance>advance(startRun(mode),.1).distance);console.log('PASS '+mode+' finish, collection, collision loss, bounds, boost');}
let start=startDive(),todo=[[start,[]]],seen=new Set(),goal;while(todo.length){let [s,p]=todo.shift(),key=[s.position,s.oxygen,[...s.pearls].sort(),[...s.bubbles].sort()].join('|');if(seen.has(key)||s.status==='lost')continue;seen.add(key);if(s.status==='won'){goal=p;break}for(let d of ['up','down','left','right'])todo.push([swim(s,d),[...p,d]]);}assert.ok(goal,'dive requires solvable route');let s=start;for(let d of goal)s=swim(s,d);assert.equal(s.status,'won');assert.equal(s.pearls.length,3);assert.equal(swim(start,'left'),start);assert.equal(swim({...start,oxygen:1},'up').status,'lost');console.log('PASS dive oxygen, boundaries, all pearls and exit:',goal.join(' '));
for(const mode of ['flight','race'])for(const level of ['challenge','expert']){
 let s=startRun(mode,level);
 for(let i=0;i<2000&&s.status==='running';i++){
  let x=MODES[mode].tracks.find((v,j)=>!s.passed.includes(j));
  if(x){const lane=x.kind==='gem'?x.lane:(x.lane+1)%3;while(s.lane!==lane)s=steer(s,lane-s.lane);}
  s=advance(s,.07);
 }
 assert.equal(s.status,'won'); assert.equal(s.health,3);console.log('PASS '+mode+' '+level+' full route');
}
