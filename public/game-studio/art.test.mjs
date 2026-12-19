import assert from 'node:assert/strict';
import {artFor,DEFAULT_ART,publishedArt} from './art.mjs';
import {project} from './scene.mjs';
assert.deepEqual(artFor({},'dive'),DEFAULT_ART);
const row={id:'star-flight',characterFront:'/game-art/bati.webp',characterLeft:'javascript:alert(1)',characterRight:'https://bad.test/unsafe.png',backgroundUrl:'/game-art/valley.png'};
const a=artFor({arcade:[row]},'flight');assert.equal(a.characterFront,row.characterFront);assert.equal(a.characterLeft,row.characterFront);assert.equal(a.characterRight,row.characterFront);assert.equal(a.backgroundUrl,row.backgroundUrl);
assert.deepEqual(artFor({arcade:[row]},'race'),DEFAULT_ART);
for(const bad of ['/game-art/../file.png','/game-art/file.svg','//evil.test/a.webp','/game-art/a.webp?x=1'])assert.equal(artFor({arcade:[{...row,characterFront:bad}]},'flight').characterFront,DEFAULT_ART.characterFront);
assert.deepEqual(await publishedArt(async()=>({ok:true,json:async()=>({state:{arcade:[row]},draft:{arcade:[]}})})),{arcade:[row]});
assert.deepEqual(await publishedArt(async()=>{throw Error('offline')}),{});
for(const flight of [true,false]){assert.equal(project(1,0,flight).x,180);assert.equal(project(1,0,flight).y,270);assert.ok(project(0,38,flight).x>project(0,0,flight).x);assert.ok(project(2,38,flight).scale<project(2,0,flight).scale);}
console.log('PASS published owner art, fallback, invalid URLs, isolation and perspective');
