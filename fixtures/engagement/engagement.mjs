// Test-only identities and trusted event inputs. No I/O, accounts or persisted data.
const catalog = new Map([
  ['game:maze', ['متاهة الكنز','Treasure Maze']],
  ['story:oasis', ['الواحة السرية','The Secret Oasis']],
  ['episode:intro', ['قابل بيكو','Meet Biko']],
]);
const aliases = new Map([['adult','Comet'],['child','Star'],['peer','Moon']]);
const choices = ['like','love','wow'];
function check(ok) { if (!ok) throw Error('Not allowed in this fixture'); }
function member(id) { check(aliases.has(id)); }
function guardian(actor,id) { member(id); check(actor === (id==='child'?'adult':id)); }
function owner(actor) { check(actor==='owner'); }
function content(id) { check(catalog.has(id)); }

export function start() {
  return {completed:[], ratings:[], reactions:[], comments:[], reports:[],
    disabled:[], participants:[], boardEnabled:false, watchPercent:80};
}

// The fixture assumes a trusted game, reader or player supplied the event.
// The sample maze route is start -> key -> exit. Episode duration is 100s.
function qualifies(id,e,percent) {
  if (id==='game:maze') return e?.kind==='maze.exit' && Array.isArray(e.route)
    && e.route.length===3 && ['start','key','exit'].every((x,i)=>x===e.route[i]);
  if (id==='story:oasis') return e?.kind==='reader.end' && e.page===6;
  if (e?.kind!=='player.coverage' || !Array.isArray(e.seconds)) return false;
  // One marker per distinct second actually played. Seeking to the end is insufficient.
  return e.seconds.every(s=>Number.isInteger(s)&&s>=0&&s<100)
    && new Set(e.seconds).size>=percent;
}

export function apply(state, actor, action) {
  const {type,id,value}=action;
  const s=structuredClone(state);
  if (['finish','rate','react','comment','comments'].includes(type)) content(id);
  if (['finish','rate','react','comment','report'].includes(type)) member(actor);
  const mine=r=>r.member===actor && r.id===id;
  switch(type) {
    case 'finish':
      check(qualifies(id,action.event,s.watchPercent));
      if (!s.completed.some(mine)) s.completed.push({member:actor,id});
      break;
    case 'rate':
    case 'react': {
      const rating=type==='rate';
      check(rating?[1,2,3].includes(value):choices.includes(value));
      const key=rating?'ratings':'reactions';
      s[key]=s[key].filter(r=>!mine(r));
      s[key].push({member:actor,id,value});
      break;
    }
    case 'comment':
      check(actor==='adult' && !s.disabled.includes(id));
      check(typeof value==='string' && value.trim() && value.length<=160);
      s.comments.push({ref:s.comments.length+1,id,text:value.trim(),status:'pending'});
      break;
    case 'moderate': {
      owner(actor);
      const item=s.comments.find(c=>c.ref===action.ref);
      check(item && (item.status==='pending' && ['approved','rejected'].includes(value)
        || item.status==='approved' && value==='hidden'));
      item.status=value;
      break;
    }
    case 'report':
      check(published(s).some(c=>c.ref===action.ref));
      if (!s.reports.includes(action.ref)) s.reports.push(action.ref);
      break;
    case 'comments':
      owner(actor); check(typeof value==='boolean');
      s.disabled=s.disabled.filter(x=>x!==id);
      if (!value) s.disabled.push(id);
      break;
    case 'watchPercent':
      owner(actor); check(Number.isInteger(value)&&value>=1&&value<=100);
      s.watchPercent=value;
      break;
    case 'board':
      owner(actor); check(typeof value==='boolean');
      s.boardEnabled=value;
      if (!value) s.participants=[];
      break;
    case 'participate':
      guardian(actor,action.forMember);
      check(typeof value==='boolean' && (!value || s.boardEnabled));
      s.participants=s.participants.filter(x=>x!==action.forMember);
      if (value) s.participants.push(action.forMember);
      break;
    default: throw Error('Unknown action');
  }
  return s;
}

function published(s) {
  return s.comments.filter(c=>c.status==='approved'&&!s.disabled.includes(c.id))
    .map(({id,ref,text})=>({id,ref,text}));
}
export function review(s,actor) {
  owner(actor);
  return structuredClone({comments:s.comments,reports:s.reports});
}
export function cards(s,actor,subject,language) {
  member(subject); check(actor===subject || (actor==='adult'&&subject==='child'));
  check(['ar','en'].includes(language));
  return Array.from(catalog,([id,titles])=>{
    const mine=r=>r.member===subject&&r.id===id;
    return {id,title:titles[language==='ar'?0:1],done:s.completed.some(mine),
      rating:s.ratings.find(mine)?.value??null,reaction:s.reactions.find(mine)?.value??null};
  });
}
export function visitor(s) {
  const topRated=[];
  for (const id of catalog.keys()) {
    const votes=s.ratings.filter(r=>r.id===id);
    if(votes.length) topRated.push({id,count:votes.length,
      average:votes.reduce((n,r)=>n+r.value,0)/votes.length});
  }
  const leaders=s.boardEnabled?s.participants.map(m=>({
    alias:aliases.get(m),points:s.completed.filter(r=>r.member===m).length
  })).sort((a,b)=>b.points-a.points):[];
  return {watchPercent:s.watchPercent,comments:published(s),
    topRated:topRated.sort((a,b)=>b.average-a.average),leaders};
}
