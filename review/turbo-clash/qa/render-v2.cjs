const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const assets=path.join(__dirname,'../assets'),{createState,start,step,useItem,WORLDS,nearestChallenge}=await import('../assets/engine.mjs'),{createArt,makeRenderer}=await import('../assets/render.mjs');
 const art=await createArt(n=>loadImage(path.join(assets,n)));
 for(const w of WORLDS){assert.ok(art.worlds[w.id]);assert.ok(art.props[w.id])}for(const k of ['biko','bika','biki','biso','koko'])assert.ok(art[k].kart);
 const snap=(s,name,w=390,h=680)=>{const c=createCanvas(w,h);makeRenderer(c,art).draw(s);fs.writeFileSync(path.join(__dirname,name+'.jpg'),c.toBuffer('image/jpeg',88));console.log(name+' '+w+'x'+h+' z='+Math.round(s.player.z)+' racers='+s.racers.filter(r=>r.z>s.player.z-10&&r.z<s.player.z+100).length)};
 for(const world of WORLDS){let s=createState({world:world.id,mode:'race',profile:'master',seed:12});start(s);for(let i=0;i<104;i++)step(s,.025,{steer:.07});snap(s,world.id)}
 // A live race, follow actual entry lane then proceed through the route.
 let s=createState({world:'valley',profile:'explorer',seed:4});start(s);let sky=s.challenges.find(q=>q.kind==='sky'),gate=s.challenges.find(q=>q.kind==='gate'),gateCaptured=false,skyCaptured=false;
 for(let i=0;i<2000&&!skyCaptured;i++){
  let ahead=s.player.z<gate.z?gate:sky;
  let steer=Math.max(-1,Math.min(1,(ahead.lane-s.player.lane)*.62));step(s,.025,{steer});
  if(!gateCaptured&&s.player.z>gate.z-32){snap(s,'gate-approach');gateCaptured=true}
  if(s.skyLane&&Math.abs(s.player.lane)>7.8){snap(s,'sky-lane');skyCaptured=true}
 }
 assert.ok(skyCaptured,'actual side lane captured');assert.ok(gateCaptured);
 let drift=createState({world:'snow',profile:'master',seed:7});start(drift);for(let i=0;i<110;i++)step(drift,.025,{steer:0});for(let i=0;i<70;i++)step(drift,.025,{steer:i%30<15?.72:-.72,drift:true});step(drift,.025,{steer:0});assert.ok(drift.driftBoosts>0);snap(drift,'drift-boost',430,760);
 let hot=createState({world:'desert',mode:'hot',profile:'adventurer',seed:3});start(hot);for(let i=0;i<100;i++)step(hot,.025,{steer:0});snap(hot,'hot-potato',320,568);
 const c=createCanvas(390,680),render=makeRenderer(c,art),times=[];for(let i=0;i<35;i++){step(hot,.025);let a=performance.now();render.draw(hot);times.push(performance.now()-a)}times.sort((a,b)=>a-b);console.log('Native canvas render-only median '+times[Math.floor(times.length/2)].toFixed(1)+'ms; p95 '+times[Math.floor(times.length*.95)].toFixed(1)+'ms. Not a phone/browser benchmark.');
})().catch(e=>{console.error(e);process.exitCode=1});
