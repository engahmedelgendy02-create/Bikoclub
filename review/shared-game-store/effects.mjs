// The catalog's earned assists bind to the actual existing game state.
export function turboAssist(s,id,apply=false){
 if(!s?.started||s.done||s.paused)return false;
 if(id==='turbo-fuel'&&s.fuel<=70){if(apply)s.fuel=Math.min(100,s.fuel+30);return true}
 if(id==='turbo-shield'&&s.player.shield<=0){if(apply)s.player.shield=10;return true}
 if(id==='turbo-boost'&&s.player.boost<=0){if(apply)s.player.boost=3;return true}
 return false;
}
export function castleAssist(s,id,apply=false){
 if(s?.status!=='playing')return false;
 if(id==='castle-heart'&&s.hp<3){if(apply)s.hp++;return true}
 if(id==='castle-dash'&&s.chase&&s.chase.charge<3){if(apply)s.chase.charge++;return true}
 return false;
}
export function startTurbo(s,p){if(p.owned.includes('turbo-starter'))s.player.shield=5;return s}
export function startCastle(s,p){if(s.chase&&p.owned.includes('castle-starter'))s.chase.charge=Math.min(3,s.chase.charge+1);return s}
export const turboPaint=p=>({'turbo-mint':'mint','turbo-sunset':'sunset'})[p.equipped.turbo]||null;
export const castleBadge=p=>({'castle-gold':'🌟','castle-silver':'🌙'})[p.equipped.castle]||'';
