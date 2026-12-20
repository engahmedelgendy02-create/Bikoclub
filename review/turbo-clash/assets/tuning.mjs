// Data contract to be mirrored by Super Admin; runtime is offline and anonymous.
export const WORLD_RULES={
 coast:{curve:[18,26,9],phase:[0,.7,1.4],rise:2.4,weather:'wave',hazard:'Splash zone',hazardTip:'A big wave is coming! Move away from the blue water.',gate:'Pearl gate',gateColor:'#52e8f7'},
 desert:{curve:[26,16,12],phase:[.2,1.1,.4],rise:4.1,weather:'gust',hazard:'Sand swirl',hazardTip:'Sand swirl ahead! Follow the open lane.',gate:'Sunstone gate',gateColor:'#ffe062'},
 snow:{curve:[22,28,12],phase:[.7,1.3,.2],rise:5.2,weather:'ice',hazard:'Icy patch',hazardTip:'Blue ice ahead. Steer gently onto the clear lane.',gate:'Crystal gate',gateColor:'#98eaff'},
 valley:{curve:[31,19,15],phase:[1.1,.5,1.4],rise:3.4,weather:'bounce',hazard:'Mushroom bounce',hazardTip:'Magic mushrooms ahead! Choose a clear lane or bounce.',gate:'Moon gate',gateColor:'#d9abff'}
};
export const RACER_TACTICS={
 biko:{pace:1.005,style:'balanced',quip:'Teamwork turns the tide!'},
 bika:{pace:1.018,style:'racing-line',quip:'Smooth turn. Super fast!'},
 biki:{pace:.985,style:'collector',quip:'Sparkles on the track!'},
 biso:{pace:1.025,style:'mischief',quip:'Oops! It was a silly trick!'},
 koko:{pace:.976,style:'bouncy',quip:'Boing! Wings on wheels!'}
};
export const RACE_TUNING=Object.freeze({gateSpacing:190,hazardSpacing:284,driftCharge:1.25,driftBoost:2.5,slipstreamSeconds:2.2,slipstreamBoost:1.7,gateBoost:2.1,maxEffects:26});
export const GARAGE_PAINTS=[{id:'classic',name:'Original',cost:0,color:null},{id:'pearl',name:'Pearl glow',cost:12,color:'#e3f5ff'},{id:'mint',name:'Mint flash',cost:26,color:'#45f4c6'},{id:'sunset',name:'Sunset trail',cost:45,color:'#ff9a58'}];
export function garagePaint(id){return GARAGE_PAINTS.find(x=>x.id===id)||GARAGE_PAINTS[0]}
// Only safe local assets, not arbitrary remote URLs or executable code.
export function validateArtManifest(raw,roster){
 if(!raw||raw.version!==1||typeof raw.characters!=='object')return null;
 const approved={};for(const r of roster){let v=raw.characters[r.id];if(!v||typeof v.portrait!=='string'||typeof v.rear!=='string'||![v.portrait,v.rear].every(p=>/^[a-z0-9][a-z0-9_-]{0,75}\.(webp|png|jpg)$/i.test(p)))return null;approved[r.id]={portrait:v.portrait,rear:v.rear}}
 return approved;
}
