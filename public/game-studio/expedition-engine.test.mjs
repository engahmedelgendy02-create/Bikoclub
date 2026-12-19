import assert from 'node:assert/strict';
import {begin,tick,worldFor,PROFILES,sealInput,use,award,points,GROUND,STEP,hazardX,hint} from './expedition-engine.mjs';
for(const profile of Object.keys(PROFILES))for(let chapter=0;chapter<3;chapter++){
 const w=worldFor(profile,chapter),s=begin(profile,chapter);
 assert.equal(s.hearts,PROFILES[profile].hearts);
 assert.equal(tick(s,{right:true}).x>s.x,true);
 assert.ok(w.gems.length>=PROFILES[profile].goal);
 let j=tick(s,{jump:true});assert.ok(j.y<GROUND);
 for(let i=0;i<70;i++)j=tick(j,{});assert.equal(j.grounded,true);
 let atSeal={...s,x:w.seal[0]};let opened=use(atSeal);
 if(w.sequence.length){assert.equal(opened.status,'seal');opened=sealInput(opened,(w.sequence[0]+1)%3);assert.equal(opened.code,0);for(const symbol of w.sequence)opened=sealInput(opened,symbol);}
 assert.equal(opened.seal,true);
 // Challenge gates demand both requirements; never award on a button click alone.
 const end={...s,x:w.width-60,gems:[0,1,2,3,4],seal:false};
 assert.notEqual(tick(end).status,'won');
 const done=tick({...end,seal:true});assert.equal(done.status,'won');
 const a=award(done,[]);assert.equal(points(a),20);assert.equal(award(done,a),a);assert.equal(award(s,a),a);
 if(profile==='junior'){let run=s;for(let i=0;i<3000&&run.status==='playing';i++)run=tick(run,{right:true});assert.equal(run.status,'won','guided full level '+chapter);}
 if(profile!=='junior'){let fall=tick({...s,y:430});assert.equal(fall.hearts,s.hearts-1);assert.equal(fall.x,44);}
 if(w.hazards.length){const h=w.hazards[0];assert.ok(hazardX(h,1,0)>=h[0]&&hazardX(h,1,0)<=h[1]);}
 console.log('PASS',profile,chapter+1,'physics, seal, exit, award');
}
const routes={
 explorer:['001000000100000010000001000000610000001000000000','10000100000010000001000000010000060001000000001000000000040','00010000010000000000100000010000100000001000000610000010000000000'],
 adventurer:['0010000010000000100000010000610000001000000000','000100040100000000010000001000006000100000100000010000040','01000010000001000010000001000010000001000000061000001000000000'],
 master:['00100004100000000001000000006100000010000000','0001000040100000010000000100000600100000001000000000020','10000100000010001000000010001000000100000061000001000000000']
};
const commands=[{right:true},{right:true,jump:true},{left:true},{left:true,jump:true},{jump:true},{},{use:true}];
for(const [profile,chapters] of Object.entries(routes))for(const [chapter,route] of chapters.entries()){
 let s=begin(profile,chapter),w=worldFor(profile,chapter);
 for(const digit of route){const action=commands[Number(digit)];for(let k=0;k<10;k++){s=tick(s,k===0?action:{left:action.left,right:action.right},STEP);if(s.status==='seal')for(const sym of w.sequence)s=sealInput(s,sym);}}
 assert.equal(s.status,'won',profile+' '+chapter+' executable full route');assert.equal(s.gems.length,5);assert.equal(s.deaths,0);console.log('PASS COMPLETE INPUT REPLAY',profile,chapter+1);
}
