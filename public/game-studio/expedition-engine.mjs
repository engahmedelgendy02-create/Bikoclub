// Deterministic, fixed-step adventure engine. Coordinates are world pixels.
// Player is a 28 x 32 AABB with bottom y; no external physics dependency.
export const PROFILES=Object.freeze({
 junior:{age:'2–4',speed:155,jump:485,assist:true,hearts:5,goal:2},
 explorer:{age:'5–7',speed:170,jump:485,assist:false,hearts:4,goal:3},
 adventurer:{age:'8–11',speed:180,jump:485,assist:false,hearts:3,goal:4},
 master:{age:'12–15',speed:190,jump:485,assist:false,hearts:3,goal:5}
});
const make=(name,width,ground,platforms,gems,seal,check,storms,order)=>({name,width,ground,platforms,gems,seal,check,storms,order});
export const WORLDS=Object.freeze([
 make('sky',1460,[[0,280],[365,605],[695,960],[1050,1460]],[[120,244,100],[410,220,95],[775,239,115],[1120,214,115]],[[166,208],[449,188],[825,204],[1164,176],[1350,286]], [925,290], [735,306],[[530,585,301],[1220,1310,301]], [0,1,2]),
 make('forest',1660,[[0,300],[390,690],[790,1050],[1140,1370],[1460,1660]],[[175,245,95],[465,213,110],[860,228,95],[1200,235,100],[1500,218,100]],[[210,212],[510,176],[900,191],[1240,200],[1535,182]], [1010,290],[820,306],[[565,650,301],[1270,1345,301]], [2,0,1]),
 make('crystal',1890,[[0,320],[430,700],[805,1055],[1160,1450],[1560,1890]],[[170,236,110],[480,220,105],[860,214,110],[1220,225,105],[1630,210,125]],[[220,200],[525,184],[915,178],[1270,190],[1685,175]], [1410,290],[1185,306],[[580,680,301],[960,1035,301],[1740,1840,301]], [1,2,0])
]);
export const GROUND=322,GRAVITY=960,STEP=1/60;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function worldFor(profile,chapter){
 const w=WORLDS[chapter],p=PROFILES[profile];
 if(!w||!p)throw Error('Invalid expedition');
 if(!p.assist)return {...w,hazards:profile==='explorer'?[]:w.storms,sequence:profile==='master'?[[0,3,2,4,1],[2,1,4,0,3],[4,0,1,3,2]][chapter]:profile==='adventurer'?[...w.order,3]:[]};
 // Younger players get a continuous path, low stars and no damage/timers.
 return {...w,ground:[[0,w.width]],platforms:[],gems:w.gems.map(([x],i)=>[x,292-(i%2)*15]),hazards:[],sequence:[]};
}
export function begin(profile='explorer',chapter=0){
 const w=worldFor(profile,chapter);
 return {profile,chapter,x:44,y:GROUND,vx:0,vy:0,face:1,grounded:true,coyote:0,jumpBuffer:0,hearts:PROFILES[profile].hearts,time:0,gems:[],seal:false,code:0,checkpoint:false,invincible:0,status:'playing',reason:'',deaths:0};
}
const overlap=(x,a,b)=>x+12>a&&x-12<b;
export function sealInput(s,symbol){
 if(s.status!=='seal')return s;
 const order=worldFor(s.profile,s.chapter).sequence;
 const correct=symbol===order[s.code],code=correct?s.code+1:0;
 return {...s,code,seal:code===order.length,status:code===order.length?'playing':'seal',reason:correct?'correct':'retry'};
}
export function dismissSeal(s){return s.status==='seal'?{...s,status:'playing',code:0}:s;}
export function use(s){
 if(s.status!=='playing')return s;const w=worldFor(s.profile,s.chapter);
 if(Math.abs(s.x-w.seal[0])>45||Math.abs(s.y-w.seal[1])>65||s.seal)return s;
 return w.sequence.length?{...s,status:'seal',code:0,reason:''}:{...s,seal:true,reason:'seal'};
}
function damage(s,w){
 if(s.invincible>0)return s;
 const hp=s.hearts-1;
 return {...s,x:s.checkpoint?w.check[0]:44,y:GROUND,vx:0,vy:0,grounded:true,hearts:hp,invincible:1.4,deaths:s.deaths+1,status:hp<=0?'lost':'playing',reason:'hit'};
}
export function tick(s,input={},dt=STEP){
 if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return s;
 dt=Math.min(dt,STEP);const p=PROFILES[s.profile],w=worldFor(s.profile,s.chapter);
 const direction=Number(Boolean(input.right))-Number(Boolean(input.left)),vx=direction*p.speed;
 let x=clamp(s.x+vx*dt,14,w.width-15),vy=s.vy+GRAVITY*dt,grounded=false;
 let coyote=s.grounded?.1:Math.max(0,s.coyote-dt),jumpBuffer=input.jump?.13:Math.max(0,s.jumpBuffer-dt);
 if(jumpBuffer>0&&coyote>0){vy=-p.jump;jumpBuffer=0;coyote=0;}
 let y=s.y+vy*dt;
 if(vy>=0){
  const surfaces=[...w.ground.map(([a,b])=>[a,GROUND,b-a]),...w.platforms];
  const land=surfaces.filter(([a,h,wide])=>overlap(x,a,a+wide)&&s.y<=h+.5&&y>=h).sort((a,b)=>a[1]-b[1])[0];
  if(land){y=land[1];vy=0;grounded=true;}
 }
 const next={...s,x,y,vx,vy,grounded,coyote,jumpBuffer,face:direction||s.face,time:s.time+dt,invincible:Math.max(0,s.invincible-dt),reason:''};
 if(y>420)return damage({...next,invincible:0},w);
 for(const [i,[gx,gy]] of w.gems.entries())if(!next.gems.includes(i)&&Math.hypot(x-gx,y-19-gy)<29)next.gems=[...next.gems,i];
 if(x>=w.check[0]&&Math.abs(y-GROUND)<6)next.checkpoint=true;
 if(next.invincible<=0&&!p.assist)for(const [i,h] of w.hazards.entries()){const hx=hazardX(h,next.time,i);if(Math.abs(x-hx)<23&&Math.abs(y-18-h[2])<29)return damage(next,w);}
 if(input.use||p.assist)Object.assign(next,use(next));
 if(next.status==='playing'&&x>w.width-90&&Math.abs(y-GROUND)<6){
  if(next.gems.length>=p.goal&&next.seal)next.status='won';
  else next.reason=next.seal?'more-gems':'need-seal';
 }
 return next;
}
export function hazardX([a,b],time,i){return a+(b-a)*(.5+.5*Math.sin(time*2.15+i*1.7));}
export function hint(s){
 if(s.status==='seal')return 'sequence';
 if(s.status==='lost')return 'retry';
 if(!s.seal&&Math.abs(s.x-worldFor(s.profile,s.chapter).seal[0])<130)return 'seal';
 if(s.gems.length<PROFILES[s.profile].goal)return 'gems';
 if(!s.seal)return 'seal';
 return 'portal';
}
export function award(state,completed){if(state.status!=='won')return completed;const key=state.profile+':'+state.chapter;if(completed.includes(key))return completed;return [...completed,key];}
export function points(completed){return completed.length*20;}
