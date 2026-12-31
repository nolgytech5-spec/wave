import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {Pool} from 'pg';
import app from './app.js';

const required=['DATABASE_URL','OWNER_PHONE','ADMIN_KEY'];
if(required.some(k=>!process.env[k])) throw new Error('Missing required environment configuration');
if(!/^\d{7,15}$/.test(process.env.OWNER_PHONE))throw new Error('OWNER_PHONE must contain digits, with country code');
if(process.env.ADMIN_KEY.length<24)throw new Error('ADMIN_KEY is too short');
const origin=process.env.RENDER_EXTERNAL_URL||process.env.PUBLIC_URL||'http://localhost:10000';
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:10000});
await pool.query('CREATE TABLE IF NOT EXISTS exchange_records (k text PRIMARY KEY, v text NOT NULL, version text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())');
const REQUESTS={
 async get(k){const {rows}=await pool.query('SELECT v,version FROM exchange_records WHERE k=$1',[k]);const r=rows[0];return r?{etag:r.version,json:async()=>JSON.parse(r.v),text:async()=>r.v}:null},
 async put(k,v,opts){const version=randomUUID();if(opts?.onlyIf?.absent){const result=await pool.query('INSERT INTO exchange_records(k,v,version) VALUES($1,$2,$3) ON CONFLICT(k) DO NOTHING RETURNING version',[k,v,version]);return result.rowCount?{etag:version}:null}if(opts?.onlyIf?.etagMatches){const result=await pool.query('UPDATE exchange_records SET v=$2,version=$3 WHERE k=$1 AND version=$4 RETURNING version',[k,v,version,opts.onlyIf.etagMatches]);return result.rowCount?{etag:version}:null}
  await pool.query('INSERT INTO exchange_records(k,v,version) VALUES($1,$2,$3) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v,version=EXCLUDED.version',[k,v,version]);return{etag:version}},
 async delete(k){await pool.query('DELETE FROM exchange_records WHERE k=$1',[k])},
 async list({prefix='',limit=100,cursor}){const {rows}=await pool.query('SELECT k FROM exchange_records WHERE starts_with(k,$1) AND k > $2 ORDER BY k LIMIT $3',[prefix,cursor||'',limit+1]);const page=rows.slice(0,limit);return{objects:page.map(r=>({key:r.k})),truncated:rows.length>limit,cursor:page.at(-1)?.k}}
};
const env={REQUESTS,OWNER_PHONE:process.env.OWNER_PHONE,ADMIN_KEY:process.env.ADMIN_KEY};
const maxBytes=300000;
const cleanup=async()=>{try{await pool.query("DELETE FROM exchange_records WHERE (starts_with(k,'invite/') AND created_at < now() - interval '14 days') OR (NOT starts_with(k,'invite/') AND created_at < now() - interval '7 days')")}catch{console.error('Expiry cleanup temporarily unavailable')}};
await cleanup();const timer=setInterval(cleanup,3600000);timer.unref();
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://local.invalid');if(path.pathname==='/health'){await pool.query('SELECT 1');res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});return res.end('ok')}
  const method=req.method||'GET',chunks=[];let size=0;
  if(!['GET','HEAD'].includes(method)){for await(const chunk of req){size+=chunk.length;if(size>maxBytes){res.writeHead(413,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:'Photo too large'}));return}chunks.push(chunk)}}
  const headers=new Headers();for(const [key,value] of Object.entries(req.headers)){if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value)}
  const target=new URL(path.pathname+path.search,origin);
  const request=new Request(target,{method,headers,...(!['GET','HEAD'].includes(method)?{body:Buffer.concat(chunks)}:{})});
  const result=await app.fetch(request,env);
  res.writeHead(result.status,Object.fromEntries(result.headers.entries()));res.end(Buffer.from(await result.arrayBuffer()));
 }catch{if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:'Temporary service error'}))}
});
server.listen(Number(process.env.PORT)||10000,'0.0.0.0',()=>console.log('Contact Exchange listening'));
process.on('SIGTERM',()=>server.close(()=>pool.end().then(()=>process.exit(0))));
