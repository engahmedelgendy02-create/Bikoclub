// Presentation only: no changes to racing physics, collision widths or rewards.
import {turboLane} from './engine.mjs';
// Racing-specific seated proportions, not standing-character height ratios.
// Image coordinates measured against the five original rear-kart artworks.
// h is relative to kart width; seat and occlusion y are fractions of kart height.
// Each driver is partly hidden by the actual cockpit/spoiler, never standing on it.
const seated=(h,seat,lip,rig,lift)=>Object.freeze({h,seat,lip:Object.freeze(lip),rig,lift});
export const SEATED_DRIVER=Object.freeze({
 biko:seated(.66,.60,[.43,.40,.40,.40,.43],1.10,0),
 bika:seated(.63,.58,[.41,.39,.39,.39,.41],1.05,0),
 biki:seated(.62,.60,[.54,.44,.36,.44,.54],1.03,.02),
 biso:seated(.61,.62,[.49,.49,.49,.49,.49],1.02,.03),
 koko:seated(.54,.49,[.36,.34,.34,.34,.36],.90,.12)
});
const seating=id=>SEATED_DRIVER[id]??SEATED_DRIVER.biko;
// Optional procedural 3D rigs/sprites have different body dimensions.
export const driverScale=id=>seating(id).rig;
export const driverSeatLift=id=>seating(id).lift;
export function kartDriverPlacement(id,carW,carH,aspect){
 const q=seating(id),height=carW*q.h,width=height*aspect;
 const y=carH*(q.seat-1)-height;
 return {x:-width*.5,y,width,height,visibleHeight:carH*(q.lip[2]-1)-y,
  lip:q.lip.map((v,i)=>[carW*(i/4-.5),carH*(v-1)])};
}
// A trailing kart entering the chase camera must not fill/obscure the frame.
// This is rendering only: its simulation, position and rank are unchanged.
export const chaseVisibility=delta=>Math.max(0,Math.min(1,(delta+6)/2.5));
export const TRACK_STYLE=Object.freeze({
 coast:{ground:'#d8bc8a',verge:'#69ad8b',shoulder:'#a0ae97',road:'#384451',curb:'#de785d',line:'#f3ebd7',mist:'#a5d6cf',water:'#419ca8'},
 desert:{ground:'#c49564',verge:'#d3a974',shoulder:'#b6a28b',road:'#51494b',curb:'#c55b40',line:'#f6e4c4',mist:'#e7bb92'},
 snow:{ground:'#bbd2df',verge:'#d2e4e9',shoulder:'#8eabbc',road:'#47566a',curb:'#88cbdc',line:'#f2f8fc',mist:'#c6dce7'},
 valley:{ground:'#36565d',verge:'#466e69',shoulder:'#536f7c',road:'#30384e',curb:'#a47fd5',line:'#d8e7ef',mist:'#657ca0'}
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function mixColor(a,b,t){
 t=clamp(t,0,1);const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
 return '#'+[16,8,0].map(n=>Math.round(((x>>n)&255)*(1-t)+((y>>n)&255)*t).toString(16).padStart(2,'0')).join('');
}
export function skySection(challenges,z0,z1){
 const ch=challenges.find(q=>q.kind==='sky'&&z0<q.end&&z1>q.z);
 if(!ch)return null;
 const a=turboLane(ch,Math.max(z0,ch.z)),b=turboLane(ch,Math.min(z1,ch.end));
 // Draw an actual connecting road from its entry to its exit; endpoints
 // follow the same lane function as the authoritative simulation.
 return {from:Math.max(z0,ch.z),to:Math.min(z1,ch.end),a,b,side:Math.sign(ch.lane)};
}
export function railAllowed(challenges,z0,z1,side){
 return !challenges.some(q=>q.kind==='sky'&&Math.sign(q.lane)===side&&z0<q.end+12&&z1>q.z-12);
}
export function propDistance(challenges,z,side,base){
 const ch=challenges.find(q=>q.kind==='sky'&&Math.sign(q.lane)===side&&z>=q.z-8&&z<=q.end+8);
 return ch?Math.max(base,Math.abs(turboLane(ch,clamp(z,ch.z,ch.end)))+4.5):base;
}
// Seeded neutral asphalt grain for the optional WebGL road texture;
// repeat in world-space, not on the camera. No downloads or external art.
export function asphaltPixels(size=64){
 if(!Number.isInteger(size)||size<4||size>256)throw Error('invalid texture size');
 const out=new Uint8Array(size*size*4);let x=0x9e3779b9;
 for(let i=0;i<out.length;i+=4){x^=x<<13;x^=x>>>17;x^=x<<5;const v=224+((x>>>0)%32);out.set([v,v,v,255],i)}
 return out;
}
