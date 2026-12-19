import assert from 'node:assert/strict';
import {summarize,catalogue} from '../../public/biko-compass.mjs';
assert.deepEqual(summarize(null,null),{today:null,next:null,suggestion:null});
assert.equal(summarize('#ffe085','unsupported').suggestion,null);
assert.equal(summarize('__proto__','puzzles').today,null);
assert.equal(summarize('story','create').suggestion,catalogue.create);
assert.equal(summarize('story',null).suggestion,catalogue.story);
for (const a of Object.values(catalogue)) assert.ok(a.url.startsWith('/') && a.tip.length===2);
console.log('6 assertion groups passed: no inference without choice, color cannot become preference, invalid inputs, next choice, fallback, same-origin activity destinations.');
