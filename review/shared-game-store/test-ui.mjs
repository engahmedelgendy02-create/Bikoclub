// Minimal DOM interaction fixture; no claim of browser layout validation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {clean,complete,demoGift} from './economy.mjs';
import {mountShop,mountHelper} from './store-ui.mjs';
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.style={};this.hidden=false;this.disabled=false;this.textContent='';this.className='';this.listeners={}}
 append(...n){this.children.push(...n)}replaceChildren(...n){this.children=n}
 setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.listeners[k]=v}
 focus(){document.activeElement=this}querySelector(tag){return flatten(this).find(x=>x.tagName===tag)||null}
 querySelectorAll(){return flatten(this).filter(x=>x.tagName==='button'&&!x.disabled)}
 click(){if(!this.disabled)this.onclick?.()}
}
const flatten=n=>[n,...n.children.flatMap(x=>flatten(x))];
globalThis.document={body:new Node('body'),createElement:t=>new Node(t),activeElement:null};
const find=(root,label)=>flatten(root).find(n=>n.tagName==='button'&&n.textContent.includes(label));
test('actual store UI opens/closes, shows locks and routes stage selection, buys and equips',()=>{
 let p=complete(clean(),'turbo','coast',2,'x').p;p=demoGift(p);let stage=null;
 const host=new Node('div'),shop=mountShop({game:'turbo',host,get:()=>p,set:v=>p=v,onSelect:id=>stage=id});
 const open=find(host,'Game shop');assert(open);open.click();const modal=document.body.children.at(-1);assert.equal(modal.hidden,false);
 const stages=flatten(modal).filter(n=>n.className==='bgs-stage');assert.equal(stages.length,4);assert(stages[2].disabled);assert(stages[3].disabled);
 const fuel=flatten(modal).find(n=>n.className==='bgs-card'&&flatten(n).some(x=>x.textContent==='Fuel flask'));
 find(fuel,'Get').click();assert.equal(p.bag['turbo-fuel'],1);
 const item=flatten(modal).find(n=>n.className==='bgs-card'&&flatten(n).some(x=>x.textContent==='Mint trail'));
 find(item,'Get').click();assert.equal(p.gift,5);const bought=flatten(modal).find(n=>n.className==='bgs-card'&&flatten(n).some(x=>x.textContent==='Mint trail'));
 find(bought,'Equip').click();assert.equal(p.equipped.turbo,'turbo-mint');
 flatten(modal).filter(n=>n.className==='bgs-stage')[1].click();assert.equal(stage,'desert');assert(modal.hidden);
});
test('helper is free-first, earned currency only, context-sensitive and once per shown card',()=>{
 let p=complete(clean(),'turbo','coast',2,'y').p,eligible=true,applied=0;
 const host=new Node('div'),helper=mountHelper({host,game:'turbo',portrait:'biko.webp',lang:()=> 'en',get:()=>p,set:v=>p=v,eligible:()=>eligible,apply:()=>{applied++;eligible=false;return true}});
 helper.show('Find free fuel.','turbo-fuel');const card=host.children[0];assert(!card.hidden);assert(flatten(card).some(n=>n.textContent==='Find free fuel.'));
 const use=find(card,'Fuel flask');assert(use);const old=p.coins;use.click();use.click();assert.equal(applied,1);assert.equal(p.coins,old-3);assert(card.hidden);
 helper.show('Keep playing freely.','turbo-mint');assert.equal(flatten(card).filter(n=>n.className==='bgs-btn bgs-buy').length,0);
});
