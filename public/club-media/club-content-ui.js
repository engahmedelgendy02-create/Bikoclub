(() => {
  const kid=document.documentElement;
  const getLang=()=>kid.lang==='en'?'en':'ar';
  const trans=(ar,en)=>getLang()==='en'?en:ar;
  const safe=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}};
  const prop=(item,key)=>item[key+(getLang()==='en'?'En':'Ar')]||item[key+'En']||item[key+'Ar']||'';
  function node(tag,text,cls){
    const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;
  }
  const arcade=/^\/club-arcade(?:\.html)?\/?$/.test(location.pathname)&&document.getElementById('screen');
  const where=document.querySelector('[data-club-placement]')||(arcade&&(() => {
    const el=node('aside',null,'club-merch');el.dataset.clubPlacement='play';el.hidden=true;
    document.querySelector('main')?.append(el);return el;
  })());
  const gameIDs=new Set(['maze','space','slide','sequence','tic','paint','memory']);
  const validID=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9_-]{0,47}$/i.test(id);
  const canonGame=id=>id==='coloring'?'paint':id;
  function activeGame(){
    const hash=location.hash.slice(1);
    if(arcade){
      if(arcade.hidden||!gameIDs.has(hash))return '';
      const row=content.arcade?.find?.(entry=>entry.id===hash);
      return row?.visible===false?'':hash;
    }
    return ({'paint-title':'paint','match-title':'memory'})[hash]||'';
  }
  const shelf=document.getElementById('published-qas');
  const watch=document.getElementById('club-video-list');
  let content;
  let currentVideo=null;
  function storeLinks(){
    if(!where)return;
    const scope=where.dataset.clubPlacement;
    const context=scope==='stories'?new URLSearchParams(location.search).get('book')||'':scope==='play'?activeGame():'';
    const video=currentVideo?.productId;
    const ids=[...new Set((Array.isArray(content.products)?content.products:[]).filter(x=>x&&validID(x.id)&&safe(x.url)&&Array.isArray(x.placements)&&x.placements.includes(scope)&&
      (scope==='watch'?video===x.id:scope==='play'?(context?canonGame(x.contextId)===context:!x.contextId):!x.contextId||scope==='stories'&&x.contextId===context)).map(x=>x.id))].slice(0,8);
    where.hidden=ids.length===0;where.replaceChildren();
    if(!ids.length)return;
    const link=node('a',trans('اعرضها على ولي الأمر','Show a grown-up'),'small');
    const query=new URLSearchParams();
    if(ids.length===1)query.set('product',ids[0]);else query.set('products',ids.join(','));
    if(getLang()==='en')query.set('lang','en');
    link.href='/club-shop.html?'+query;
    where.append(link);
  }
  function responses(){
    if(!shelf)return;
    const all=(content.replies||[]).filter(row=>prop(row,'q')&&prop(row,'a'));
    shelf.hidden=!all.length;shelf.replaceChildren();
    if(!all.length)return;
    shelf.append(node('h2',trans('اسأل بيكو','Ask Biko')));
    const list=node('div',null,'club-merch-links');let custom=null;
    for(const row of all){
      const b=node('button',prop(row,'q'),'choice');b.type='button';
      b.addEventListener('click',()=>{
        const p=document.getElementById('reply'),audio=document.getElementById('voice-player');if(p)p.textContent=prop(row,'a');
        const text=document.getElementById('audio-state');const u=safe(prop(row,'audio'));
        if(audio){audio.pause();if(u){audio.src=u;audio.play().then(()=>{if(text)text.textContent=trans('استمع إلى بيكو…','Biko is speaking…');}).catch(()=>{if(text)text.textContent=trans('يمكنك قراءة الرد فوق.','You can read the answer above.');});}}
        if(!u&&text)text.textContent=trans('الرد مكتوب فوق.','Biko’s answer is written above.');
      });
      list.append(b);
    }
    shelf.append(list);
  }
  function watchList(){
    if(!watch)return;
    const starter={id:'intro',titleAr:'قابل بيكو',titleEn:'Meet Biko',local:true};
    const items=[starter,...(content.videos||[]).filter(v=>safe(v.url)&&prop(v,'title'))];watch.replaceChildren();
    const list=node('div',null,'dest-grid');
    for(const v of items){
      const b=node('button',prop(v,'title'),'dest-card watch-choice');b.type='button';
      b.addEventListener('click',()=>{
        currentVideo=v;const player=document.getElementById('club-screen');
        player.pause();player.removeAttribute('poster');if(safe(v.posterUrl))player.poster=safe(v.posterUrl);
        player.src=v.local?'/club-media/room-story-intro-'+getLang()+'.mp4':safe(v.url);player.hidden=false;
        document.getElementById('club-screen-title').textContent=prop(v,'title');player.play().catch(()=>{});
        storeLinks();
      });
      list.append(b);
    }
    watch.append(list);storeLinks();
  }
  function render(){if(!content)return;storeLinks();responses();watchList();}
  if(!where&&!shelf&&!watch)return;
  fetch('/api/club-content').then(r=>r.ok?r.json():null).then(d=>{content=d?.state||{};render();}).catch(()=>{content={};render();});
  new MutationObserver(render).observe(kid,{attributes:true,attributeFilter:['lang']});
  const refreshContext=()=>{if(content)storeLinks();};
  addEventListener('popstate',refreshContext);
  addEventListener('hashchange',refreshContext);
  if(arcade)new MutationObserver(refreshContext).observe(arcade,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('club-book-changed',()=>{if(content)storeLinks();});
})();
