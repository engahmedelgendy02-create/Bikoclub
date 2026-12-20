const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('path'),fs=require('fs');
(async()=>{
 const {createState,start,step}=await import('../assets/engine.mjs'),{createArt,makeRenderer}=await import('../assets/render.mjs');
 const art=await createArt(n=>loadImage(path.join(__dirname,'../assets',n)));
 const out=process.env.BIKO_RENDER_OUT||__dirname;
 for(const [driver,world,lighting] of [['koko','coast','day'],['biko','desert','sunset'],['biko','snow','night'],['biko','valley','day']]){
  const s=createState({driver,world,lighting,profile:'master',seed:12});start(s);for(let i=0;i<104;i++)step(s,.025,{steer:.07});
  const c=createCanvas(390,680);makeRenderer(c,art).draw(s);
  const dest=path.join(out,'polish-'+driver+'-'+world+'-'+lighting+'.jpg');fs.writeFileSync(dest,c.toBuffer('image/jpeg',90));console.log(dest);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
