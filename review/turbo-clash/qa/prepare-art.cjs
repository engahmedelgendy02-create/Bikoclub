const sharp=require('sharp'),path=require('path');
(async()=>{const source=process.argv[2];if(!source)throw Error('Pass folder containing approved JPG originals');const out=path.resolve(__dirname,'../assets');for(const [id,name] of [[47396,'biko'],[47393,'bika'],[47394,'biki'],[47395,'biso'],[47397,'koko']]){
const img=path.join(source,id+'.jpg'),meta=await sharp(img).metadata();
for(const [pose,idx] of [['',0],['-back',3]]){const w=Math.floor(meta.width/5),h=meta.height;const {data,info}=await sharp(img).extract({left:idx*w,top:0,width:w,height:h}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
let queue=[],seen=new Uint8Array(w*h);function fill(x,y){if(x<0||y<0||x>=w||y>=h)return;let i=y*w+x;if(seen[i])return;seen[i]=1;let k=i*4,r=data[k],g=data[k+1],b=data[k+2];if(Math.min(r,g,b)<219||Math.max(r,g,b)-Math.min(r,g,b)>25)return;data[k+3]=0;queue.push(i)}
for(let x=0;x<w;x++){fill(x,0);fill(x,h-1)}for(let y=0;y<h;y++){fill(0,y);fill(w-1,y)}for(let i=0;i<queue.length;i++){let x=queue[i]%w,y=Math.floor(queue[i]/w);fill(x+1,y);fill(x-1,y);fill(x,y+1);fill(x,y-1)}
await sharp(data,{raw:info}).trim({background:'#00000000'}).resize({height:250}).webp({quality:88}).toFile(path.join(out,name+pose+'.webp'));}}
})()
