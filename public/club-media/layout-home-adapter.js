// The Home owner can opt in by importing this module after agreeing on the existing gate markup.
import { covers,routes,validate } from './layout-v1.js';
export async function applyPublishedLayout(documentRoot=document,read=fetch){
  const targets=[...documentRoot.querySelectorAll('main a.world-gate[href]')];
  const byID=new Map(Object.entries(routes).map(([id,path])=>[id,targets.find(x=>x.getAttribute('href')===path)]));
  const anyCore=Array.from(byID).some(([id,node])=>id!=='quest'&&!node);
  if(anyCore)return false;
  const parents=new Set(Array.from(byID).filter(([id])=>id!=='quest').map(([,n])=>n.parentElement));
  if(parents.size!==1)return false;
  try{
    const response=await read('/api/club-layout/v1',{cache:'no-store'});
    if(!response.ok)return false;
    const row=await response.json(), data=validate({version:row.version,gates:row.gates},true);
    const parent=parents.values().next().value;
    const quest=byID.get('quest');
    // Apply settings only after all DOM targets needed for each gate are verified.
    const rows=data.gates.map(g=>[g,byID.get(g.id)]).filter(([,link])=>link);
    const nodes=rows.map(([g,link])=>[g,link,link.querySelector('.gate-copy strong'),link.querySelector('.gate-art img')]);
    if(nodes.some(([, , label,image])=>!label||!image))return false;
    for(const [g,link,label,image] of nodes){
      Object.assign(label.dataset,{ar:g.titleAr,en:g.titleEn});
      label.textContent=documentRoot.documentElement.lang==='en'?g.titleEn:g.titleAr;
      image.src=covers[g.cover];
      if(g.id!=='quest') parent.insertBefore(link,quest?.parentElement===parent?quest:null);
    }
    if(quest)quest.hidden=!data.gates.some(g=>g.id==='quest');
    return true;
  }catch{return false;}
}
