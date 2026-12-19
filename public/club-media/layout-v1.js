// Shared by the owner preview and isolated consumer. IDs never supply a destination.
export const routes = Object.freeze({
  room: '/club-biko.html', cinema: '/club-watch.html', play: '/club-arcade.html',
  books: '/club-stories.html', quest: '/club-quests.html'
});
export const covers = Object.freeze({
  room: '/club-scene/gate-room.webp', cinema: '/club-scene/gate-cinema.webp',
  play: '/club-scene/gate-play.webp', books: '/club-scene/gate-books.webp',
  quest: '/club-scene/gate-quest.webp'
});
export function defaults() {
  return {version:1,gates:[
    ['room','بيت شجرة بيكو','Biko’s Treehouse'],
    ['cinema','سينما بيكو','Biko Cinema'],
    ['play','جزيرة اللعب','Game Island'],
    ['books','أرض الحكايات','Story Land'],
    ['quest','مسار المغامرة','Adventure Trail']
  ].map(([id,titleAr,titleEn])=>({id,titleAr,titleEn,cover:id,visible:true}))};
}

function exact(o,keys) {
  return o && typeof o==='object' && !Array.isArray(o) &&
    Object.keys(o).length===keys.length && keys.every(k=>Object.hasOwn(o,k));
}
function title(value) {
  if(typeof value!=='string'||!value.trim()||value.length>40||
     /[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]|javascript\s*:/iu.test(value))
    throw Error('Invalid title');
  return value.trim();
}
export function validate(input, published=false) {
  if(!exact(input,['version','gates']) || input.version!==1 || !Array.isArray(input.gates) ||
     !(input.gates.length===5 || published && input.gates.length===4)) throw Error('Invalid layout');
  const seen=new Set();
  const gates=input.gates.map((g,i)=>{
    if(!exact(g,['id','titleAr','titleEn','cover','visible']) ||
       typeof g.id!=='string'||!Object.hasOwn(routes,g.id)||seen.has(g.id)||
       typeof g.cover!=='string'||!Object.hasOwn(covers,g.cover)||
       typeof g.visible!=='boolean'||(i===4)!==(g.id==='quest')||
       (!g.visible&&(published||g.id!=='quest'))) throw Error('Invalid gate');
    seen.add(g.id);
    return {id:g.id,titleAr:title(g.titleAr),titleEn:title(g.titleEn),cover:g.cover,visible:g.visible};
  });
  return {version:1,gates};
}

// Render into the dedicated fixture/preview container only.
export function draw(container,layout,lang,preview=false) {
  const data=validate(layout,!preview);
  container.dir=lang==='en'?'ltr':'rtl';
  container.lang=lang;
  container.replaceChildren();
  for(const g of data.gates.filter(g=>g.visible)){
    const item=document.createElement(preview?'div':'a');
    if(!preview)item.href=routes[g.id];
    item.dataset.gate=g.id;
    const img=document.createElement('img');
    img.src=covers[g.cover];img.alt='';img.width=480;img.height=320;
    item.append(img,document.createTextNode(lang==='en'?g.titleEn:g.titleAr));
    container.append(item);
  }
}
