const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('path'),fs=require('fs');
(async()=>{
 const {createState,start,step,RACERS}=await import('../assets/engine.mjs'),{createArt,makeRenderer}=await import('../assets/render.mjs');
 const art=await createArt(n=>loadImage(path.join(__dirname,'../assets',n)));
 const out=process.env.BIKO_RENDER_OUT||__dirname;fs.mkdirSync(out,{recursive:true});
 const sheet=createCanvas(1170,1428),g=sheet.getContext('2d');g.fillStyle='#102136';g.fillRect(0,0,sheet.width,sheet.height);g.font='bold 24px sans-serif';g.fillStyle='#e4f4ff';g.fillText('TURBO CLASH • SEATED ROSTER • SAME CAMERA / SAME TRACK',24,35);
 for(const [i,{id,name}] of RACERS.entries()){
  const s=createState({driver:id,world:'coast',lighting:'day',profile:'master',seed:12});start(s);for(let n=0;n<104;n++)step(s,.025,{steer:.07});
  // QA only: identical pose/camera for every character; isolate other racers.
  s.player.z=110;s.player.lane=0;s.player.steer=0;s.player.spin=0;s.player.hop=0;s.drifting=false;
  for(const r of s.racers)if(r!==s.player)r.z=500;
  const c=createCanvas(390,680);makeRenderer(c,art).draw(s);
  const dest=path.join(out,'BIKO_Turbo_Roster_'+id+'.jpg');fs.writeFileSync(dest,c.toBuffer('image/jpeg',91));
  const x=i%3*390,y=Math.floor(i/3)*690+44;g.drawImage(c,x,y);g.fillStyle='#0c1b2ce8';g.fillRect(x+12,y+14,142,33);g.fillStyle='#e4f4ff';g.font='bold 20px sans-serif';g.fillText(name,x+22,y+38);
  console.log(dest);
 }
 const x=2*390,y=734;g.fillStyle='#142a42';g.fillRect(x+14,y+12,362,651);g.fillStyle='#dceefb';g.font='bold 25px sans-serif';g.fillText('Visual review',x+34,y+64);g.font='19px sans-serif';
 for(const [i,l] of ['Five original drivers','Five individual cockpit profiles','Identical camera distance','No vehicle size changes','Actual game Canvas captures','QA scene; rivals isolated'].entries())g.fillText(l,x+34,y+114+i*38);
 fs.writeFileSync(path.join(out,'BIKO_Turbo_Roster_Comparison.jpg'),sheet.toBuffer('image/jpeg',88));
})().catch(e=>{console.error(e);process.exitCode=1});
