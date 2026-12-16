import {randomBytes,createHash,scrypt,timingSafeEqual,createCipheriv,createDecipheriv} from 'node:crypto';
import {promisify} from 'node:util';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';

export const rand=(n=32)=>randomBytes(n).toString('hex');
export const hash=x=>createHash('sha256').update(x).digest('hex');
export const safe=(a,b)=>timingSafeEqual(Buffer.from(hash(String(a)),'hex'),Buffer.from(hash(String(b)),'hex'));
export function fail(message,status=400){throw Object.assign(Error(message),{status,expose:true});}
export function need(condition,code='invalid',status=400){if(!condition)fail(code,status);}
export const json=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
export const day=86400000;
export const string=(v,n=200)=>typeof v==='string'?v.trim().slice(0,n):'';
const derive=promisify(scrypt);
let inUse=0;
async function password(value,salt){
 need(inUse<3,'busy',429);inUse++;
 try{return (await derive(value,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})).toString('hex');}
 finally{inUse--;}
}
export const metaKeys=['WA_APP_SECRET','WA_VERIFY_TOKEN','WA_ACCESS_TOKEN','WA_PHONE_NUMBER_ID','META_GRAPH_VERSION','WA_BUSINESS_NUMBER','WA_TEMPLATE','WA_TEMPLATE_LANG'];
export const aiKeys=['OPENAI_API_KEY','OPENAI_DRAFT_MODEL','OPENAI_TRANSCRIPTION_MODEL','OPENAI_SPEECH_MODEL','OPENAI_SPEECH_VOICE'];
const optional=['WA_TEMPLATE','WA_TEMPLATE_LANG','WA_BUSINESS_NUMBER'];
export const metaReady=c=>metaKeys.filter(x=>!optional.includes(x)).every(x=>c[x])&&/^https:\/\//.test(c.PUBLIC_ORIGIN||'');
const all=[...metaKeys,...aiKeys];
const visible=new Set(all.filter(x=>!['WA_APP_SECRET','WA_VERIFY_TOKEN','WA_ACCESS_TOKEN','OPENAI_API_KEY'].includes(x)));
export function access({db,base,app,origin,env,host}){
 db.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS members(id TEXT PRIMARY KEY,handle TEXT UNIQUE NOT NULL,name TEXT NOT NULL,salt TEXT NOT NULL,verifier TEXT NOT NULL,recovery TEXT UNIQUE NOT NULL,owner TEXT UNIQUE NOT NULL,admin INTEGER DEFAULT 0,phone TEXT UNIQUE,alerts INTEGER DEFAULT 0,lang TEXT DEFAULT 'en',inbound INTEGER DEFAULT 0,state TEXT DEFAULT '{}',revision INTEGER DEFAULT 0);CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,person TEXT REFERENCES members(id) ON DELETE CASCADE,expires INTEGER);CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);CREATE TABLE IF NOT EXISTS wa_links(code TEXT PRIMARY KEY,person TEXT UNIQUE,expires INTEGER);CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY,hits INTEGER,until_ms INTEGER);CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,kind TEXT,entry TEXT,status TEXT,tries INTEGER,next INTEGER,created INTEGER);");
 const exec=(sql,...params)=>db.prepare(sql).run(...params),one=(sql,...params)=>db.prepare(sql).get(...params);
 function allow(k,max,window){
  const now=Date.now();
  exec('DELETE FROM limits WHERE until_ms<=?',now);
  const r=one('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET hits=hits+1 RETURNING hits',hash(k),now+window);
  need(r.hits<=max,'rate',429);
 }
 const cookie='wasl_'+app;
 const isTLS=origin.startsWith('https://'),local=['127.0.0.1','localhost','::1'].includes(host);
 const setup=String(env.WASL_ADMIN_CODE||(local&&!isTLS?rand(10):''));
 if(setup)need(setup.length>=12,'longerAdminCode');
 if(!one('SELECT 1 FROM members WHERE admin=1')&&!env.WASL_ADMIN_CODE)console.log(local&&!isTLS?'Private administrator setup code for '+app+'   '+setup:'Set WASL_ADMIN_CODE privately to enable administrator setup.');
 const keypath=join(base,'integration.key');
 if(!env.WASL_MASTER_KEY&&!existsSync(keypath))writeFileSync(keypath,rand(),{mode:0o600,flag:'wx'});
 const key=Buffer.from(String(env.WASL_MASTER_KEY||readFileSync(keypath,'utf8')).trim(),'hex');
 if(key.length!==32)throw Error('WASL_MASTER_KEY must be 64 hex characters.');
 function seal(s){
  const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv),body=Buffer.concat([c.update(s,'utf8'),c.final()]);
  return Buffer.concat([iv,c.getAuthTag(),body]).toString('base64');
 }
 function open(s){
  const b=Buffer.from(s,'base64'),d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));d.setAuthTag(b.subarray(12,28));
  return Buffer.concat([d.update(b.subarray(28)),d.final()]).toString('utf8');
 }
 function config(){
  const c={PUBLIC_ORIGIN:origin};
  for(const k of all){
   const row=one('SELECT v FROM settings WHERE k=?',k);
   c[k]=row?open(row.v):String(env[k]||'').trim();
  }
  return c;
 }
 function settings(){
  const c=config();
  return {origin,available:all.filter(k=>c[k]),values:Object.fromEntries([...visible].map(k=>[k,c[k]])),queue:db.prepare("SELECT status,count(*) n FROM events GROUP BY status").all()};
 }
 function updateSettings(values,remove=[]){
  const filtered={};
  for(const k of all){
   if(remove.includes(k)){filtered[k]='';continue;}
   if(!values?.[k])continue;
   const value=string(values[k],4097);
   need(value.length>0&&value.length<=4096&&!/\s/.test(value),'credential');
   if(visible.has(k))need(/^[a-zA-Z0-9_:.+-]{1,120}$/.test(value),'credential');
   if(k==='META_GRAPH_VERSION')need(/^v\d{1,3}\.\d+$/.test(value),'credential');
   if(['WA_PHONE_NUMBER_ID','WA_BUSINESS_NUMBER'].includes(k))need(/^\d{5,26}$/.test(value),'credential');
   filtered[k]=value;
  }
  db.exec('BEGIN IMMEDIATE');
  try{for(const [k,v] of Object.entries(filtered))exec('INSERT OR REPLACE INTO settings VALUES(?,?)',k,seal(v));db.exec('COMMIT');}
  catch(e){db.exec('ROLLBACK');throw e;}
  return settings();
 }
 function session(req){
  const t=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1);
  return t?one('SELECT m.*,s.token FROM members m JOIN sessions s ON m.id=s.person WHERE s.token=? AND s.expires>?',hash(t),Date.now()):null;
 }
 function profile(u){
  const c=config();
  return {app,user:u?{id:u.id,name:u.name,handle:u.handle,admin:!!u.admin,linked:!!u.phone,tail:u.phone?.slice(-4),alerts:!!u.alerts,lang:u.lang}:null,
   ai:!!c.OPENAI_API_KEY,wa:!!metaReady(c),business:c.WA_BUSINESS_NUMBER||'',canClaim:!!setup&&!one('SELECT 1 FROM members WHERE admin=1'),secure:isTLS||local};
 }
 function authCookie(raw){return cookie+'='+raw+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+(raw?1209600:0)+(isTLS?'; Secure':'');}
 function signed(id,recovery){
  const token=rand();
  exec('DELETE FROM sessions WHERE expires<=?',Date.now());
  exec('INSERT INTO sessions VALUES(?,?,?)',hash(token),id,Date.now()+14*day);
  return json({...profile(one('SELECT * FROM members WHERE id=?',id)),recovery},200,{'Set-Cookie':authCookie(token)});
 }
 async function account(req,u,ip){
  if(req.method==='GET')return json(profile(u));
  need(isTLS||local,'https',403);
  const d=await req.json(),op=d?.action;
  if(op==='logout'){if(u)exec('DELETE FROM sessions WHERE token=?',u.token);return json({ok:true},200,{'Set-Cookie':authCookie('')});}
  if(op==='claim'){
   need(u,'login',401);allow('claim'+ip,6,10*60000);
   need(setup&&safe(d.code,setup)&&!one('SELECT 1 FROM members WHERE admin=1'),'badCode',403);
   exec('UPDATE members SET admin=1 WHERE id=?',u.id);exec('DELETE FROM sessions WHERE person=?',u.id);
   return signed(u.id);
  }
  if(op==='link'||op==='unlink'||op==='alerts'){
   need(u,'login',401);
   if(op==='link'){
    need(metaReady(config()),'noWa');allow('link'+u.id,6,600000);
    const code=rand(12);
    exec('DELETE FROM wa_links WHERE expires<=?',Date.now());
    exec('INSERT OR REPLACE INTO wa_links VALUES(?,?,?)',hash(code),u.id,Date.now()+600000);
    exec('UPDATE members SET lang=? WHERE id=?',d.lang==='ar'?'ar':'en',u.id);
    return json({code});
   }
   if(op==='unlink'){exec('DELETE FROM wa_links WHERE person=?',u.id);exec('UPDATE members SET phone=NULL,alerts=0,inbound=0 WHERE id=?',u.id);}
   else{need(u.phone,'noLink');exec('UPDATE members SET alerts=?,lang=? WHERE id=?',+(d.enabled===true),d.lang==='ar'?'ar':'en',u.id);}
   return json(profile(one('SELECT * FROM members WHERE id=?',u.id)));
  }
  need(['register','login','recover'].includes(op));allow('auth'+ip,45,600000);
  const handle=string(d.handle,60).normalize('NFKC').toLowerCase(),pw=d.password,name=string(d.name,61);
  need(/^[\p{L}\p{N}_.-]{3,32}$/u.test(handle),'handle');
  need(typeof pw==='string'&&pw.length>=10&&pw.length<=128,'password');
  const current=one('SELECT * FROM members WHERE handle=?',handle);
  const salt=op==='login'&&current?current.salt:rand(16),verifier=await password(pw,salt);
  if(op==='login'){need(current&&safe(verifier,current.verifier),'wrong',401);return signed(current.id);}
  const recovery=rand(16);
  if(op==='register'){
   need(name.length>=1&&name.length<=60,'name');
   need(!current,'taken',409);
   const id=rand(16);
   const added=exec('INSERT OR IGNORE INTO members(id,handle,name,salt,verifier,recovery,owner,lang) VALUES(?,?,?,?,?,?,?,?)',id,handle,name,salt,verifier,hash(recovery),rand(),d.lang==='ar'?'ar':'en');
   need(added.changes,'taken',409);
   return signed(id,recovery);
  }
  need(current&&safe(hash(string(d.code)),current.recovery),'wrong',401);
  need(exec('UPDATE members SET salt=?,verifier=?,recovery=? WHERE id=? AND recovery=?',salt,verifier,hash(recovery),current.id,current.recovery).changes,'wrong',401);
  exec('DELETE FROM sessions WHERE person=?',current.id);
  return signed(current.id,recovery);
 }
 function quota(u){need(u,'login',401);allow('ai'+u.id,Number(env.USER_AI_LIMIT)||25,day);allow('totalAI',Number(env.TOTAL_AI_LIMIT)||200,day);}
 return {allow,exec,one,config,settings,updateSettings,session,profile,account,quota,seal,open};
}
