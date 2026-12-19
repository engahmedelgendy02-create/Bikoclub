// Public, published owner content only. No draft, credentials or client uploads.
export const DEFAULT_ART=Object.freeze({characterFront:'/biko/front.webp',characterLeft:'/biko/left.webp',characterRight:'/biko/right.webp',backgroundUrl:'/club-scene/hero-wide.webp'});
export const GAME_IDS=Object.freeze({flight:'star-flight',race:'valley-dash',dive:'pearl-quest',island:'floating-island',expedition:'sky-expedition'});
const approved=/^\/(?:biko|club-stories-media|club-scene|game-art)\/[a-zA-Z0-9_-]+\.(?:webp|png|jpe?g)$/i;
export function artFor(state,mode){
 const row=Array.isArray(state?.arcade)?state.arcade.find(x=>x?.id===GAME_IDS[mode]):null;
 const art={...DEFAULT_ART};if(mode==='expedition')art.backgroundUrl='/game-art/expedition-sky.webp';
 for(const key of Object.keys(art))if(typeof row?.[key]==='string'&&approved.test(row[key]))art[key]=row[key];
 // If a new front is provided, never mix it with old Biko angles.
 if(art.characterFront!==DEFAULT_ART.characterFront){
  for(const key of ['characterLeft','characterRight'])if(!approved.test(row?.[key]??''))art[key]=art.characterFront;
 }
 return art;
}
export async function publishedArt(fetcher=globalThis.fetch){
 try{const r=await fetcher('/api/club-content',{cache:'no-store',credentials:'omit'});if(r.ok)return (await r.json()).state??{};}catch{}
 return {};
}
export function applyFront(img,art){img.onerror=()=>{img.onerror=null;img.src=DEFAULT_ART.characterFront;};img.src=art.characterFront;}
