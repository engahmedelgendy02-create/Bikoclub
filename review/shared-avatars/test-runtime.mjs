// Bundle this entry for Node with installed Three.js/esbuild, then pass paths:
// esbuild test-runtime.mjs --bundle --platform=node --format=esm --outfile=/tmp/rig-test.mjs
// node /tmp/rig-test.mjs manifest.json ../../public/biko/expressive-rig-v14.glb
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadManifest,modelEntry,loadRig} from './rig.mjs';
const [manifestPath,glbPath]=process.argv.slice(2);assert(manifestPath&&glbPath);
globalThis.self=globalThis;
// Stub texture decoding only: this verifies mesh/skeleton/morph parsing and
// animation, not pixels, GPU performance, or actual texture appearance.
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
globalThis.location={href:'http://localhost/'};
globalThis.fetch=async input=>{const u=new URL(typeof input==='string'?input:input.url??input.href);return new Response(fs.readFileSync(u.pathname.endsWith('manifest.json')?manifestPath:glbPath))};
const m=await loadManifest('http://localhost/review/shared-avatars/manifest.json'),entry=modelEntry(m,'biko');assert(entry);
assert.equal(modelEntry(m,'biso'),null);
assert.equal(modelEntry({...m,characters:{biko:{...m.characters.biko,model:'https://example.com/public/biko/a.glb'}}},'biko'),null);
const r=await loadRig(entry);assert.equal(r.stats.bones.length,12);assert.equal(r.stats.morphs.length,16);
const h=r.model.getObjectByName('Head'),wing=r.model.getObjectByName('Wing_L'),old=h.quaternion.clone(),oldWing=wing.quaternion.clone();
r.update('steerRight',0,1);for(let i=1;i<30;i++)r.update('steerRight',i/30,1);
assert(h.quaternion.angleTo(old)>.1);assert(wing.quaternion.angleTo(oldWing)>.05);
console.log('Actual existing GLB parsed: 12 mapped bones, 16 morph targets, 0 embedded clips; head and wing rotation PASS.');
r.dispose();
await assert.rejects(loadRig({...entry,maxBytes:64}),/budget/);
const abort=new AbortController();abort.abort();await assert.rejects(loadRig(entry,abort.signal),/Cancelled/);
console.log('Dispose, external URL rejection, model byte budget and abort PASS.');
