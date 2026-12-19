import { jsonResponse as json, requireOwner, smallJson } from './club-content';
import { defaults, validate } from '../public/club-media/layout-v1.js';

type Row = { revision:number; published_revision:number; previous_revision:number|null;
  draft:string|null; published:string|null; previous:string|null; updated_at:string };
const decode=(raw:string|null)=>raw===null?defaults():validate(JSON.parse(raw));
function view(row:Row,admin:boolean){
  const published=decode(row.published);
  if(!admin)return json({version:1,revision:row.published_revision,
    gates:published.gates.filter((g:{visible:boolean})=>g.visible)});
  return json({revision:row.revision,publishedRevision:row.published_revision,
    previousRevision:row.previous_revision,updatedAt:row.updated_at,draft:decode(row.draft),published});
}

export async function clubLayout(req:Request,env:Cloudflare.Env){
  const url=new URL(req.url);
  const admin=url.pathname==='/api/club-admin/layout/v1';
  if(!admin&&url.pathname!=='/api/club-layout/v1')return json({error:'Unknown route'},404);
  if(admin){
    const status=requireOwner(req);
    if(status!==200)return json({error:'Owner required'},status);
  }
  if(req.method!=='GET'&&(!admin||req.method!=='PUT'))return json({error:'Method not allowed'},405);
  const db=env.DB;
  if(!db)return json({error:'Layout unavailable'},503);
  try {
    if(req.method==='PUT'){
      if(req.headers.get('origin')!==url.origin||
        req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
        return json({error:'Same-origin JSON required'},403);
      let body, payload;
      try {
        body=await smallJson(req);
        if(!body||!Number.isSafeInteger(body.baseRevision)||body.baseRevision<0||
          !['draft','publish','restore'].includes(body.mode))throw Error();
        if(body.mode!=='restore')payload=JSON.stringify(validate(body.layout));
      }catch{return json({error:'Invalid layout or revision'},400);}
      // SQLite evaluates every RHS against the old row, including the previous snapshot.
      const update=body.mode==='restore'
        ? db.prepare(`UPDATE club_layout SET draft=previous,revision=revision+1,updated_at=CURRENT_TIMESTAMP
            WHERE id=1 AND revision=? AND previous_revision IS NOT NULL RETURNING *`).bind(body.baseRevision)
        : body.mode==='publish'
        ? db.prepare(`UPDATE club_layout SET previous=published, previous_revision=published_revision,
            published=?,draft=?,published_revision=revision+1,revision=revision+1,updated_at=CURRENT_TIMESTAMP
            WHERE id=1 AND revision=? RETURNING *`).bind(payload,payload,body.baseRevision)
        : db.prepare(`UPDATE club_layout SET draft=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP
            WHERE id=1 AND revision=? RETURNING *`).bind(payload,body.baseRevision);
      const result=await update.first<Row>();
      if(!result)return json({error:'Revision conflict or no previous publication'},409);
      return view(result,true);
    }
    const row=await db.prepare('SELECT * FROM club_layout WHERE id=1').first<Row>();
    if(row)return view(row,admin);
  }catch{return json({error:'Layout unavailable'},503);}
  return json({error:'Layout unavailable'},503);
}
