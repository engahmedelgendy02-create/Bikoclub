import test from 'node:test';
import assert from 'node:assert/strict';
import {start,apply,visitor,cards,review} from './engagement.mjs';

const game='game:maze', story='story:oasis', episode='episode:intro';
const seconds=Array.from({length:80},(_,i)=>i);
const events=[
  {type:'finish',id:game,event:{kind:'maze.exit',route:['start','key','exit']}},
  {type:'finish',id:story,event:{kind:'reader.end',page:6}},
  {type:'finish',id:episode,event:{kind:'player.coverage',seconds}}
];
const enroll={type:'participate',forMember:'child',value:true};
const board={type:'board',value:true};
const post={type:'comment',id:story,value:'أحببت النهاية'};
const approve={type:'moderate',ref:1,value:'approved'};

test('shared IDs, distinct localizations, private completion and duplicate replay',()=>{
  const initial=start();
  let s=initial;
  for (const e of events) {
    s=apply(s,'child',e);
    assert.deepEqual(apply(s,'child',structuredClone(e)),s);
  }
  const ar=cards(s,'child','child','ar'),en=cards(s,'adult','child','en');
  assert.deepEqual(ar.map(x=>x.id),en.map(x=>x.id));
  assert.ok(ar.every((x,i)=>x.done && en[i].done && x.title!==en[i].title));
  assert.throws(()=>cards(s,'peer','child','en'));
  assert.deepEqual(initial,start());
  assert.deepEqual(visitor(s),visitor(initial));
});
test('no generic, mismatched, skipped or replayed seconds, payment or unknown content',()=>{
  for(const a of [{type:'done'},{type:'purchase'},{type:'subscribe'},
    {...events[0],id:'game:unknown'},{...events[0],id:story},
    {...events[0],event:{kind:'maze.exit',route:['start','exit']}},
    {...events[1],event:{kind:'reader.end',page:5}},
    {...events[2],event:{kind:'player.coverage',seconds:Array(100).fill(99)}}])
    assert.throws(()=>apply(start(),'adult',a));
  assert.throws(()=>apply(start(),'guest',events[0]));
});
test('announced coverage threshold is owner controlled',()=>{
  const a={type:'watchPercent',value:81};
  assert.throws(()=>apply(start(),'peer',a));
  const s=apply(start(),'owner',a);
  assert.equal(visitor(s).watchPercent,81);
  assert.throws(()=>apply(s,'adult',events[2]));
  assert.equal(apply(s,'adult',{...events[2],event:{kind:'player.coverage',seconds:[...seconds,80]}}).completed.length,1);
});
test('one editable vote per member per item, real aggregates only',()=>{
  let s=start();
  assert.deepEqual(visitor(s).topRated,[]);
  for(const {id} of events){
    const vote={type:'rate',id,value:1};
    for(const value of [1,1,3])s=apply(s,'child',{...vote,value});
    s=apply(s,'adult',vote);
    assert.throws(()=>apply(s,'child',{...vote,value:4}));
  }
  assert.deepEqual(visitor(s).topRated,events.map(({id})=>({id,count:2,average:2})));
  assert.ok(cards(s,'child','child','en').every(x=>x.rating===3));
  assert.deepEqual(s.completed,[]);
});
test('child reactions only and no member access to review queue',()=>{
  assert.throws(()=>apply(start(),'child',post));
  assert.throws(()=>apply(start(),'child',{type:'react',id:story,value:'free text'}));
  const s=apply(start(),'child',{type:'react',id:story,value:'wow'});
  assert.equal(cards(s,'child','child','ar')[1].reaction,'wow');
  assert.throws(()=>review(s,'adult'));
});
test('no pending exposure, approval, report, disable, hide and reject',()=>{
  let s=apply(start(),'adult',post);
  assert.deepEqual(visitor(s),visitor(start()));
  assert.equal(review(s,'owner').comments[0].status,'pending');
  assert.throws(()=>apply(s,'adult',approve));
  s=apply(s,'owner',approve);
  assert.deepEqual(visitor(s).comments,[{id:story,ref:1,text:post.value}]);
  s=apply(s,'child',{type:'report',ref:1});
  assert.deepEqual(review(s,'owner').reports,[1]);
  const off={type:'comments',id:story,value:false};
  s=apply(s,'owner',off);
  assert.deepEqual(visitor(s).comments,[]);
  assert.throws(()=>apply(s,'adult',post));
  s=apply(s,'owner',{...off,value:true});
  s=apply(s,'owner',{...approve,value:'hidden'});
  s=apply(s,'adult',post);
  s=apply(s,'owner',{...approve,ref:2,value:'rejected'});
  assert.deepEqual(visitor(s).comments,[]);
  assert.throws(()=>apply(s,'owner',{...approve,ref:2}));
});
test('guardian opt-in, predefined aliases, independent standings and immediate opt-out',()=>{
  let s=apply(start(),'owner',board);
  for(const e of events)s=apply(s,'child',e);
  s=apply(s,'child',events[0]);
  assert.deepEqual(visitor(s).leaders,[]);
  for(const actor of ['peer','child'])assert.throws(()=>apply(s,actor,enroll));
  s=apply(s,'adult',{...enroll,alias:'ignored'});
  s=apply(s,'peer',{...enroll,forMember:'peer'});
  assert.deepEqual(visitor(s).leaders,[{alias:'Star',points:3},{alias:'Moon',points:0}]);
  s=apply(s,'adult',{...enroll,value:false});
  assert.deepEqual(visitor(s).leaders,[{alias:'Moon',points:0}]);
  s=apply(s,'owner',{...board,value:false});
  assert.deepEqual(visitor(apply(s,'owner',board)).leaders,[]);
});
