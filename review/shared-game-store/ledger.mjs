// Review-only internal server module. Never expose actor objects or verifier
// methods to browsers. Integrate authenticated server principals, payment
// webhooks and authoritative game/content verifiers before production use.
import {DatabaseSync} from 'node:sqlite';
import {clean,complete,grantActivity,buy,equip,useAssist} from './economy.mjs';
import {DEFAULT_POLICY,validatePolicy} from './policy.mjs';
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,90}$/.test(v);
const validActor=a=>a&&validId(a.id)&&['admin','parent','child','game-verifier','content-verifier','gift-verifier'].includes(a.role);
const error=code=>({ok:false,reason:code});
export function createLedger(path=':memory:'){
 const db=new DatabaseSync(path);db.exec(`
 PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS policy (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS children (id TEXT PRIMARY KEY, parent_id TEXT NOT NULL, state TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS event_log (seq INTEGER PRIMARY KEY AUTOINCREMENT, child_id TEXT NOT NULL REFERENCES children(id), event_key TEXT NOT NULL, actor_id TEXT NOT NULL, kind TEXT NOT NULL, earned_delta INTEGER NOT NULL, gift_delta INTEGER NOT NULL, revision INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(child_id,event_key));
 `);
 db.prepare('INSERT OR IGNORE INTO policy VALUES(1,?,?)').run(1,JSON.stringify(DEFAULT_POLICY));
 const transaction=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}};
 const getPolicy=()=>JSON.parse(db.prepare('SELECT payload FROM policy WHERE id=1').get().payload);
 const getChild=id=>validId(id)?db.prepare('SELECT * FROM children WHERE id=?').get(id):undefined;
 function access(actor,row,roles){if(!validActor(actor)||!row||!roles.includes(actor.role))return false;if(actor.role==='child')return row.id===actor.id;if(actor.role==='parent')return row.parent_id===actor.id;return true}
 function mutate(actor,id,roles,kind,eventKey,fn){
  if(!validId(eventKey))return error('event-id');
  return transaction(()=>{const row=getChild(id);if(!access(actor,row,roles))return error('forbidden');const p=clean(JSON.parse(row.state)),key=kind+':'+eventKey;
   if(db.prepare('SELECT seq FROM event_log WHERE child_id=? AND event_key=?').get(id,key))return {...error('duplicate'),p};
   const policy=getPolicy(),r=fn(p,policy);if(!r.ok)return r;
   const next=clean(r.p);db.prepare('UPDATE children SET state=? WHERE id=?').run(JSON.stringify(next),id);
   db.prepare('INSERT INTO event_log(child_id,event_key,actor_id,kind,earned_delta,gift_delta,revision) VALUES(?,?,?,?,?,?,?)').run(id,key,actor.id,kind,next.coins-p.coins,next.gift-p.gift,policy.revision);
   return {...r,p:next}
  })
 }
 return {
  register(actor,id,parentId){if(!validActor(actor)||actor.role!=='admin'||!validId(id)||!validId(parentId)||id===parentId)return error('forbidden');return transaction(()=>{let r=db.prepare('INSERT OR IGNORE INTO children VALUES(?,?,?)').run(id,parentId,JSON.stringify(clean()));return r.changes===1?{ok:true}:error('exists')})},
  policy(actor){return validActor(actor)&&actor.role==='admin'?{ok:true,policy:getPolicy()}:error('forbidden')},
  updatePolicy(actor,raw,expectedRevision){if(!validActor(actor)||actor.role!=='admin')return error('forbidden');const r=validatePolicy(raw);if(!r.ok)return r;return transaction(()=>{const prev=getPolicy();if(prev.revision!==expectedRevision)return error('revision-conflict');if(prev.revision>=1_000_000)return error('revision-limit');r.policy.revision=prev.revision+1;db.prepare('UPDATE policy SET revision=?,payload=? WHERE id=1').run(r.policy.revision,JSON.stringify(r.policy));return r})},
  wallet(actor,id){const row=getChild(id);return access(actor,row,['admin','parent','child'])?{ok:true,p:clean(JSON.parse(row.state))}:error('forbidden')},
  // Only a server-owned game verifier can submit an authoritative result.
  // A client-provided rating or token count is NOT proof.
  recordGame(actor,id,proof){if(!proof||!validId(proof.runId)||!Number.isInteger(proof.rating)||proof.rating<1||proof.rating>3||!Number.isInteger(proof.collected)||proof.collected<0||proof.collected>200||typeof proof.game!=='string')return error('invalid-proof');return mutate(actor,id,['game-verifier'],'game',proof.runId,(p,policy)=>complete(p,proof.game,proof.stage,proof.rating,proof.runId,{policy,collected:proof.collected}))},
  // Trusted verifier must establish played/read/solved completion; ID is stable.
  recordActivity(actor,id,kind,contentId){if(!['video','story','puzzle'].includes(kind)||!validId(contentId))return error('invalid-proof');return mutate(actor,id,['content-verifier'],kind,contentId,(p,policy)=>grantActivity(p,kind,contentId,{policy,verified:true}))},
  // Deliberately NOT a payment endpoint. Only a separately authorized server
  // gift verifier may credit after parental approval/settled payment in future.
  recordGift(actor,id,proof){if(!proof||!validId(proof.giftId)||!validId(proof.parentId)||!Number.isInteger(proof.amount)||proof.amount<=0||proof.amount>100)return error('invalid-proof');return mutate(actor,id,['gift-verifier'],'gift',proof.giftId,(p,policy)=>{if(getChild(id).parent_id!==proof.parentId)return error('wrong-parent');if(p.gift+proof.amount>policy.parentGiftCap)return error('gift-cap');p.gift+=proof.amount;return{ok:true,p}})},
  purchase(actor,id,sku,requestId){return mutate(actor,id,['child','parent'],'purchase',requestId,(p,policy)=>buy(p,sku,policy))},
  equip(actor,id,sku,requestId){return mutate(actor,id,['child','parent'],'equip',requestId,p=>equip(p,sku))},
  consume(actor,id,sku,requestId,eligible){return mutate(actor,id,['game-verifier'],'consume',requestId,(p,policy)=>useAssist(p,sku,eligible===true,policy))},
  history(actor,id){const row=getChild(id);return access(actor,row,['admin','parent'])?{ok:true,events:db.prepare('SELECT seq,event_key,kind,earned_delta,gift_delta,revision,created_at FROM event_log WHERE child_id=? ORDER BY seq').all(id)}:error('forbidden')},
  close(){db.close()}
 }
}
