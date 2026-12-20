import {GARAGE_PAINTS,garagePaint} from './tuning.mjs';
export const STORAGE_KEY='biko-turbo-clash-collection-v2';
const bounded=(v,max)=>Number.isInteger(v)&&v>=0?Math.min(v,max):0;
export function cleanProgress(raw){
 let p=raw&&typeof raw==='object'?raw:{};
 return {stars:bounded(p.stars,100000),races:bounded(p.races,100000),gold:bounded(p.gold,100000),silver:bounded(p.silver,100000),bronze:bounded(p.bronze,100000)};
}
export function readProgress(storage){try{return cleanProgress(JSON.parse(storage.getItem(STORAGE_KEY)))}catch{return cleanProgress(null)}}
export function awardFinish(progress,result){const p=cleanProgress(progress);if(!result)return p;let earned=bounded(result.earned,1000);p.stars=Math.min(100000,p.stars+earned);p.races=Math.min(100000,p.races+1);const key=String(result.medal).toLowerCase();if(['gold','silver','bronze'].includes(key))p[key]=Math.min(100000,p[key]+1);return p}
export function writeProgress(storage,progress){try{storage.setItem(STORAGE_KEY,JSON.stringify(cleanProgress(progress)));return true}catch{return false}}
export function availablePaints(p){return GARAGE_PAINTS.map(x=>({...x,unlocked:cleanProgress(p).stars>=x.cost}))}
export function selectPaint(p,id){const paint=garagePaint(id);return cleanProgress(p).stars>=paint.cost?paint.id:'classic'}
