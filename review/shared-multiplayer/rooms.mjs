import {randomBytes,createHash} from 'node:crypto';
import {compactFrame} from './protocol.mjs';
import {createRace,tickRace,raceSnapshot,EMPTY_INPUT,COURSES,CHARACTERS} from './race-adapter.mjs';
export const VERSION=1;
const send=(peer,message)=>peer.send(message);
const hash=token=>createHash('sha256').update(token).digest('hex');
const id=()=>randomBytes(16).toString('hex');
const roomCode=prefix=>prefix+randomBytes(5).toString('hex').toUpperCase();
const token=()=>randomBytes(32).toString('base64url');
const charIds=new Set(CHARACTERS.map(r=>r.id)),courseIds=new Set(COURSES.map(r=>r.id));
const profiles=new Set(['junior','explorer','adventurer','master']);
// Explicit adapter registry. Castle uses the same lobby/transport lifecycle
// only when its server-authoritative cooperative simulation is supplied.
export const DEFAULT_ADAPTERS=Object.freeze({'turbo-clash':Object.freeze({courses:courseIds,profiles,characters:charIds,create:createRace,tick:tickRace,snapshot:raceSnapshot,frame:compactFrame})});
export const PRESETS=Object.freeze(['hello','ready','nice','thanks','again']);
const isObject=x=>x&&typeof x==='object'&&!Array.isArray(x);
const keys=(x,allowed)=>Object.keys(x).every(k=>allowed.includes(k));
const error=(peer,code)=>send(peer,{type:'error',code});
const validCode=x=>typeof x==='string'&&/^(?:[A-F0-9]{10}|[A-F0-9]{12})$/.test(x);
const validToken=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
const STOP_INPUT=Object.freeze({...EMPTY_INPUT,brake:true});
const validInput=m=>keys(m,['type','seq','steer','brake','drift'])&&Number.isSafeInteger(m.seq)&&m.seq>=0&&typeof m.steer==='number'&&Number.isFinite(m.steer)&&Math.abs(m.steer)<=1&&typeof m.brake==='boolean'&&typeof m.drift==='boolean';
export class Rooms {
 constructor({maxRooms=2000,maxPlayers=8000,lobbyMs=120000,resumeMs=30000,finishedMs=60000,now=()=>Date.now(),adapters=DEFAULT_ADAPTERS,shardPrefix=''}={}){
  if(!/^(?:[A-F0-9]{2})?$/.test(shardPrefix))throw Error('invalid shard prefix');this.shardPrefix=shardPrefix;this.publishCount=0;
  this.rooms=new Map();this.tokens=new Map();this.adapters=new Map(Object.entries(adapters));this.maxRooms=maxRooms;this.maxPlayers=maxPlayers;this.lobbyMs=lobbyMs;this.resumeMs=resumeMs;this.finishedMs=finishedMs;this.now=now;this.tickCount=0;this.metrics={created:0,joined:0,resumed:0,rejected:0,expired:0,ticks:0};
 }
 newPeer(write,close=()=>{}){return {id:id(),send:write,close,room:null,seat:null,closed:false,budget:50,budgetAt:this.now(),lastPreset:-Infinity,violations:0}}
 reject(p,code){this.metrics.rejected++;error(p,code)}
 allow(p){const now=this.now();p.budget=Math.min(50,p.budget+Math.max(0,now-p.budgetAt)*.03);p.budgetAt=now;if(p.budget<1)return false;p.budget--;return true}
 handle(p,m){
  if(p.closed)return;if(!this.allow(p)){if(++p.violations>=8){p.close(1008,'rate limit');return}this.reject(p,'rate_limited');return}
  if(!isObject(m)||typeof m.type!=='string'){this.reject(p,'bad_message');return}
  const now=this.now();
  if(m.type==='create'){
   const game=m.game??'turbo-clash',adapter=this.adapters.get(game);
   if(p.room||!adapter||!keys(m,['type','game','course','profile','capacity','character'])||!adapter.courses.has(m.course)||!adapter.profiles.has(m.profile)||!adapter.characters.has(m.character)||!Number.isInteger(m.capacity)||m.capacity<2||m.capacity>4)return this.reject(p,'bad_create');
   if(this.rooms.size>=this.maxRooms||this.tokens.size>=this.maxPlayers)return this.reject(p,'capacity');
   let code;do{code=roomCode(this.shardPrefix)}while(this.rooms.has(code));
   const room={code,phase:'lobby',game,adapter,course:m.course,profile:m.profile,capacity:m.capacity,seats:new Map(),controls:new Map(),created:now,touched:now,race:null,finishedAt:null};
   this.rooms.set(code,room);this.attach(p,room,m.character);this.metrics.created++;this.broadcast(room);return;
  }
  if(m.type==='join'){
   if(p.room||!keys(m,['type','code','character'])||!validCode(m.code)||typeof m.character!=='string')return this.reject(p,'bad_join');
   const room=this.rooms.get(m.code);
   if(!room||!room.adapter.characters.has(m.character)||room.phase!=='lobby'||room.seats.size>=room.capacity||this.tokens.size>=this.maxPlayers)return this.reject(p,'room_unavailable');
   this.attach(p,room,m.character);this.metrics.joined++;this.broadcast(room);return;
  }
  if(m.type==='resume'){
   if(p.room||!keys(m,['type','code','token'])||!validCode(m.code)||!validToken(m.token))return this.reject(p,'bad_resume');
   const found=this.tokens.get(hash(m.token)),room=this.rooms.get(m.code),seat=found?.seat;
   if(!room||found?.room!==room||!seat||seat.peer||seat.disconnectedAt===null||now-seat.disconnectedAt>this.resumeMs)return this.reject(p,'resume_unavailable');
   seat.peer=p;seat.disconnectedAt=null;seat.input=EMPTY_INPUT;seat.lastInput=now;p.room=room;p.seat=seat;room.touched=now;
   send(p,{type:'welcome',version:VERSION,code:room.code,slot:seat.slot,token:m.token,nextSeq:seat.seq+1,resumed:true});this.metrics.resumed++;this.broadcast(room);return;
  }
  const room=p.room,seat=p.seat;
  if(!room||!seat||seat.peer!==p)return this.reject(p,'not_in_room');
  if(m.type==='ready'){
   if(!keys(m,['type','ready'])||typeof m.ready!=='boolean'||room.phase!=='lobby')return this.reject(p,'bad_ready');
   seat.ready=m.ready;room.touched=now;
   if(room.seats.size===room.capacity&&Array.from(room.seats.values()).every(s=>s.ready&&s.peer)){
    room.race=room.adapter.create({course:room.course,profile:room.profile,seats:[...room.seats.values()]});room.phase='running';room.touched=now;
   }
   this.broadcast(room);return;
  }
  if(m.type==='input'){
   if(room.phase!=='running'||!validInput(m)||m.seq<=seat.seq||m.seq-seat.seq>10000)return this.reject(p,'bad_input');
   seat.seq=m.seq;seat.lastInput=now;seat.input={steer:m.steer,brake:m.brake,drift:m.drift};return;
  }
  if(m.type==='preset'){
   if(!keys(m,['type','value'])||!PRESETS.includes(m.value)||now-p.lastPreset<1800)return this.reject(p,'bad_preset');
   p.lastPreset=now;this.broadcast(room,{type:'preset',slot:seat.slot,value:m.value});return;
  }
  if(m.type==='leave'&&keys(m,['type'])){this.leave(p,true);send(p,{type:'left'});return}
  this.reject(p,'unknown_message');
 }
 attach(p,room,character){
  let slot=0;while(room.seats.has(slot))slot++;
  const secret=token(),seat={slot,character,ready:false,peer:p,digest:hash(secret),disconnectedAt:null,seq:-1,lastInput:this.now(),input:EMPTY_INPUT,forfeited:false};
  this.tokens.set(seat.digest,{room,seat});room.seats.set(slot,seat);room.touched=this.now();p.room=room;p.seat=seat;
  send(p,{type:'welcome',version:VERSION,code:room.code,slot,token:secret,nextSeq:0,resumed:false});
 }
 leave(p,explicit=false){
  const room=p.room,seat=p.seat;p.room=null;p.seat=null;
  if(!room||!seat||seat.peer!==p)return;
  seat.peer=null;seat.input=EMPTY_INPUT;seat.disconnectedAt=this.now();room.touched=this.now();
  if(explicit||room.phase==='lobby'){seat.ready=false;if(explicit){this.tokens.delete(seat.digest);if(room.phase==='lobby')room.seats.delete(seat.slot);else seat.forfeited=true}}
  if(!room.seats.size)this.remove(room);else this.broadcast(room);
 }
 disconnect(p){if(!p.closed){p.closed=true;this.leave(p,false)}}
 remove(room){if(this.rooms.get(room.code)!==room)return;this.rooms.delete(room.code);for(const seat of room.seats.values()){this.tokens.delete(seat.digest);if(seat.peer){const p=seat.peer;p.room=null;p.seat=null;send(p,{type:'closed',reason:'room_expired'});seat.peer=null}}this.metrics.expired++}
 state(room){return {type:'state',version:VERSION,phase:room.phase,game:room.game,capacity:room.capacity,course:room.course,profile:room.profile,seats:[...room.seats.values()].map(s=>({slot:s.slot,character:s.character,ready:s.ready,connected:!!s.peer,forfeited:s.forfeited,ack:s.seq})),race:room.race?room.adapter.snapshot(room.race):null}}
 broadcast(room,message=this.state(room)){for(const seat of room.seats.values())if(seat.peer)send(seat.peer,message)}
 tick(dt=.05,publish=true){
  const now=this.now();this.tickCount++;this.metrics.ticks++;
  for(const room of this.rooms.values()){
   if(room.phase==='lobby'){
    for(const seat of room.seats.values())if(!seat.peer&&seat.disconnectedAt!==null&&now-seat.disconnectedAt>this.resumeMs){this.tokens.delete(seat.digest);room.seats.delete(seat.slot)}
    if(!room.seats.size||now-room.created>this.lobbyMs){this.remove(room);continue}
   }else if(room.phase==='running'){
    const controls=room.controls;controls.clear();
    for(const seat of room.seats.values()){
     if(!seat.peer&&seat.disconnectedAt!==null&&now-seat.disconnectedAt>this.resumeMs){this.tokens.delete(seat.digest);seat.forfeited=true}
     // Disconnected or stale input slows to a safe stop. No invisible bot
     // finishes a player's race or earns rewards for them.
     controls.set(seat.slot,seat.peer&&now-seat.lastInput<=500?seat.input:STOP_INPUT);
    }
    room.adapter.tick(room.race,dt,controls);
    if(![...room.seats.values()].some(s=>s.peer||!s.forfeited)){this.remove(room);continue}
    if(room.race.finished){room.phase='finished';room.finishedAt=now;this.broadcast(room)}
   }else if(room.phase==='finished'&&now-room.finishedAt>this.finishedMs){this.remove(room);continue}
   if(publish&&this.tickCount%2===0)this.broadcast(room);
  }
 }
 publish(){this.publishCount++;for(const room of this.rooms.values()){if(room.phase==='running'&&room.adapter.frame){this.broadcast(room,room.adapter.frame(room.race,room.seats));}else if(room.phase==='running'||this.publishCount%10===0){this.broadcast(room)}}}
 counts(){return {...this.metrics,rooms:this.rooms.size,players:this.tokens.size,running:[...this.rooms.values()].filter(r=>r.phase==='running').length}}
}
