// Isolated local test server only; never deploy or use these synthetic headers in production.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { clubLayout } from './bundled-worker.mjs';
const db=new DatabaseSync(':memory:');
db.exec(fs.readFileSync('drizzle/0002_club_layout.sql','utf8'));
const owner=process.env.FIXTURE_OWNER;
if(!owner)throw Error('Synthetic configured owner required');
const origin='http://127.0.0.1:8341';
const DB={prepare(query){const prep=db.prepare(query);return {first:()=>prep.get(),bind:(...args)=>({first:()=>prep.get(...args)})};}};
http.createServer(async(req,res)=>{
 const {pathname}=new URL(req.url,origin);
 if(pathname.startsWith('/api/')){
   let body='';for await(const chunk of req)body+=chunk;
   const h=new Headers(req.headers);h.delete('oai-authenticated-user-id');h.delete('oai-authenticated-user-email');
   if(h.has('x-qa')){h.set('oai-authenticated-user-id','synthetic-user');h.set('oai-authenticated-user-email',h.get('x-qa')==='owner'?owner:'visitor@example.invalid');}
   const r=await clubLayout(new Request(origin+pathname,{method:req.method,headers:h,body:body||undefined}),{DB});
   res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return;
 }
 if(!/^\/[\w./-]+$/.test(pathname)||pathname.includes('..'))return res.writeHead(404).end();
 if(pathname==='/qa-layout-fixture.html'){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   const body=fs.readFileSync('public/club.html','utf8');
   res.end(body+'<script type="module">import {applyPublishedLayout} from "/club-media/layout-home-adapter.js";await applyPublishedLayout();document.documentElement.dataset.layoutReady="true";</script>');return;
 }
 const f=path.join('public',pathname);
 if(!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',({js:'text/javascript',html:'text/html; charset=utf-8',css:'text/css',webp:'image/webp'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
}).listen(8341,'127.0.0.1');
