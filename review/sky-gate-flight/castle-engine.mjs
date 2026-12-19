export const STAGES=[
 {name:'جسر الشلال',en:'Waterfall bridge',trap:145,fork:205,short:95,long:180,keys:[-1,0,1],theme:0},
 {name:'ممر بيسو',en:'Biso passage',trap:180,fork:240,short:115,long:215,keys:[1,-1,0],theme:1},
 {name:'ساحة القلعة',en:'Castle courtyard',trap:215,fork:275,short:125,long:245,keys:[0,1,-1],theme:2}
];
export const SPEEDS={explore:.8,normal:1,challenge:1.2};
export function create(stage=0,mode='normal'){
 const c=STAGES[stage];
 return {stage,mode,c,z:0,x:0,target:0,t:0,runTime:0,jump:0,hp:3,keys:0,score:0,hit:0,lock:null,broken:false,route:null,merge:null,end:null,checkpoint:null,status:'playing',notice:'start',serial:0,events:[],objects:[{z:65,l:c.keys[0],kind:'key'},{z:c.trap+25,l:0,kind:'barrier'}],extraLock:null};
}
function say(s,n){s.notice=n;s.serial++;s.events.push(n)}
export function move(s,d){if(s.status==='playing')s.target=Math.max(-1,Math.min(1,s.target+d))}
export function lane(s,l){if(s.status==='playing')s.target=Math.max(-1,Math.min(1,Math.round(l)))}
export function jump(s){if(s.status==='playing'&&s.jump===0)s.jump=.9}
function hurt(s){s.hit=.6;if(s.mode!=='explore'){s.hp--;if(!s.hp)s.status='retry'}say(s,'hit')}
function route(s){
 s.route=s.broken&&s.x<-.43?'short':'long';s.merge=s.c.fork+s.c[s.route];s.end=s.merge+115;
 s.objects.push({z:s.c.fork+45,l:s.c.keys[1],kind:'key'},{z:s.merge-32,l:s.route==='short'?1:-1,kind:'log'},{z:s.merge+44,l:s.c.keys[2],kind:'key'});
 if(s.stage>=1)s.objects.push({z:s.c.fork+76,l:0,kind:'log'});
 if(s.mode==='challenge')s.objects.push({z:s.merge+75,l:0,kind:'log'});
 say(s,s.route);
}
export function retry(s){
 if(!s.checkpoint||s.checkpoint.keys<1)return create(s.stage,s.mode);
 const p=s.checkpoint;s.z=p.z;s.x=s.target=0;s.keys=p.keys;s.score=p.score;s.hp=3;s.status='playing';s.hit=0;s.jump=0;s.extraLock=null;
 for(const a of s.objects)if(a.z>p.z)a.done=false;
 say(s,'checkpoint');return s;
}
export function tick(s,dt){
 if(s.status!=='playing')return;
 dt=Math.max(0,Math.min(.05,dt));const old=s.z,c=s.c,v=23*SPEEDS[s.mode];s.t+=dt;s.runTime+=dt;s.z+=v*dt;s.x+=(s.target-s.x)*Math.min(1,dt*10);s.jump=Math.max(0,s.jump-dt);s.hit=Math.max(0,s.hit-dt);
 const cross=z=>old<z&&s.z>=z;
 if(cross(c.trap-88))say(s,'lure');
 if(cross(c.trap-48)){s.lock=Math.round(s.x);say(s,'warning')}
 if(cross(c.trap)){if(s.lock===0){s.broken=true;s.score+=150;say(s,'broken')}else say(s,'missed');if(Math.abs(s.x-s.lock)<.48)hurt(s)}
 if(s.status!=='playing')return;
 if(cross(c.fork-38))say(s,s.broken?'choose':'detour');
 if(cross(c.fork))route(s);
 for(const a of s.objects){if(a.done||!cross(a.z))continue;a.done=true;if(a.kind==='barrier'&&s.broken)continue;if(Math.abs(s.x-a.l)>.48)continue;
 if(a.kind==='key'){s.keys++;s.score+=250;say(s,'key')}else if(a.kind==='barrier'){hurt(s)}else if(s.jump<.12||s.jump>.8){hurt(s)}else {s.score+=40;say(s,'jumped')}
 if(s.status!=='playing')return;
 }
 if(s.merge&&cross(s.merge)){s.checkpoint={z:s.merge,keys:s.keys,score:s.score};say(s,'checkpoint')}
 if(s.stage===2&&s.merge){if(cross(s.merge+13)){s.extraLock=Math.round(s.x);say(s,'warning2')}if(cross(s.merge+65)&&Math.abs(s.x-s.extraLock)<.48)hurt(s)}
 if(s.end&&s.z>=s.end&&s.status==='playing'){s.status=s.keys>=2?'won':'retry';say(s,s.status==='won'?(s.stage===2?'rescued':'won'):'needKeys')}
}
export const length=s=>s.end??s.c.fork+s.c.long+115;
