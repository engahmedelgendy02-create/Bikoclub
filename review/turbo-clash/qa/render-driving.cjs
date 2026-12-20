const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('path'),fs=require('fs');
(async()=>{const assets=path.join(__dirname,'../assets'),{createState,start,step,shiftGear,setSignal}=await import('../assets/engine.mjs'),{createArt,makeRenderer}=await import('../assets/render.mjs');
const art=await createArt(n=>loadImage(path.join(assets,n)));const out=process.env.BIKO_RENDER_OUT||__dirname;
for(const [lighting,w,h] of [['day',320,568],['sunset',390,680],['night',430,760]]){
 const s=createState({world:'coast',lighting,transmission:'manual',profile:'master',seed:4});start(s);
 for(let k=0;k<3;k++){for(let j=0;j<100;j++)step(s,.025,{steer:Math.sin(j*.12)*.10});shiftGear(s,1)}
 setSignal(s,-1);for(let j=0;j<5;j++)step(s,.025,{brake:true});
 const c=createCanvas(w,h);makeRenderer(c,art).draw(s);const file=path.join(out,'BIKO_Turbo_'+lighting+'_render.jpg');fs.writeFileSync(file,c.toBuffer('image/jpeg',90));console.log(file,w,h,s.gear,s.player.v,s.skids.length);
}})().catch(e=>{console.error(e);process.exitCode=1});
