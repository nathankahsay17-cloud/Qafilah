import "../public/pilot/seller.js";
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createHmac,randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {start} from '../server/runtime.mjs';
import {install} from '../server/pilot.mjs';

const app='qafilah';
const wa={WA_PHONE_NUMBER_ID:'12345000',WA_ACCESS_TOKEN:'mock-access',WA_APP_SECRET:'test-only',WA_VERIFY_TOKEN:'mock-verify',META_GRAPH_VERSION:'v99.0',WA_BUSINESS_NUMBER:'97100000000'};
const envCode='test-setup-code';
const identity={action:'register',name:'Test seller',handle:'seller1',password:'test password 8471'};
const userPhone='971500000002';
const draft={shop:'Palm Farm',place:'Liwa',items:[{en:'Dates',ar:'تمر',unit:'box',qty:15,price:25}]};
const text='Palm Farm in Liwa has 15 boxes of dates at AED 25';
async function instance(t,env={}){
 const base=mkdtempSync(join(tmpdir(),app+'-'));
 const sent=[];
 const send=async(url,o={})=>{
  const x=new URL(url);
  if(x.hostname==='api.open-meteo.com')return Response.json(forecast());
  if(x.pathname==='/v1/responses'){
   const v=JSON.parse(o.body),fields=v.text.format.schema.properties;
   const data='boxes'in fields?{boxes:3}:'charge'in fields?{charge:250,kwh:1000,days:30,previous:null,tiered:false,tariff:.25}:'intent'in fields?{intent:'harvest',goal:10,budget:2,deadline:8,site:'liwa',lead:null,draw:null}:'mismatch'in fields?{en:'Dates',ar:'تمر',group:'Fruit',groupAr:'فاكهة',mismatch:false,aboutEn:'A box of dates.',aboutAr:'علبة تمر.'}:draft;
   return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(data)}]}]});
  }
  if(x.pathname==='/v1/audio/transcriptions')return Response.json({text});
  if(x.pathname==='/v1/audio/speech')return new Response('mock speech');
  if(x.pathname.endsWith('/messages')){
   sent.push(JSON.parse(o.body));return Response.json({messages:[{id:randomUUID()}]});
  }
  if(x.pathname.endsWith('/8273'))return Response.json({url:'https://lookaside.fbsbx.com/file',mime_type:'image/jpeg'});
  if(x.pathname.endsWith('/9112'))return Response.json({url:'https://lookaside.fbsbx.com/voice',mime_type:'audio/ogg'});
  if(x.pathname==='/file')return new Response(readFileSync(new URL('../public/pilot/media/demo-poster.jpg',import.meta.url)));
  if(x.pathname==='/voice')return new Response('voice note');
  if(x.pathname.endsWith('/media'))return Response.json({id:'123456'});
  if(x.pathname.endsWith('/'+wa.WA_PHONE_NUMBER_ID))return Response.json({id:wa.WA_PHONE_NUMBER_ID});
  throw Error('Unexpected API '+x.hostname);
 };
 const {server,ctx}=start({app,env:{PORT:'0',WASL_DATA:base,WASL_ADMIN_CODE:envCode,PUBLIC_ORIGIN:'https://example.test',...env},install,send});
 await once(server,'listening');
 t.after(async()=>{await new Promise(r=>server.close(r));rmSync(base,{recursive:true,force:true});});
 const baseURL='http://127.0.0.1:'+server.address().port;
 function client(){
  let cookie='';
  return async(path,data,status=200,headers={})=>{
   const form=data instanceof FormData;
   const body=form?data:typeof data==='string'?data:JSON.stringify(data);
   const res=await fetch(baseURL+'/api/'+path,{method:body?'POST':'GET',body,headers:{cookie,...(form?{}:{'Content-Type':'application/json'}),...headers}});
   if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
   const s=await res.text();
   assert.equal(res.status,status,path+' '+s.slice(0,110));
   return res.headers.get('content-type')?.includes('application/json')?JSON.parse(s):s;
  };
 }
 const request=client();let sequence=0;
 async function receive(data,id=randomUUID()){
  const m={from:userPhone,id,timestamp:String(Math.floor(Date.now()/1000)-40+sequence++),...(typeof data==='string'?{type:'text',text:{body:data}}:data)};
  const body=JSON.stringify({object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:wa.WA_PHONE_NUMBER_ID},messages:[m]}}]}]});
  await request('whatsapp',body,200,{'x-hub-signature-256':'sha256='+createHmac('sha256',wa.WA_APP_SECRET).update(body).digest('hex')});
  await flush();
 }
 async function flush(){
  for(let i=0;i<30;i++){
   await ctx.wa.flush();await new Promise(r=>setTimeout(r,5));
   if(!ctx.access.one("SELECT 1 FROM events WHERE status='waiting'"))return;
  }
  assert.fail('Message delivery pending');
 }
 async function link(){
  const {code}=await request('account',{action:'link'});
  await receive('LINK '+code);
  const pin=sent.at(-1).text.body.match(/\d{6}/)[0];
  await request('link',{pin:'wrong'},400);
  assert.equal((await request('link',{pin})).user.linked,true);
  await request('account',{action:'alerts',enabled:true});
 }
 return {request,client,receive,flush,link,ctx,sent,base,baseURL};
}
test('Registration, exclusive admin unlock, encrypted settings, recovery and revocation',async t=>{
 const {request:r,client,ctx,baseURL}=await instance(t);
 const other=client();
 await r('settings',null,403);
 const account=await r('account',identity);
 assert.ok(account.recovery);assert.equal(account.user.admin,false);
 await other('account',identity,409);
 await other('account',{...identity,action:'login'});
 await r('account',{action:'claim',code:envCode});
 await other('settings',undefined,403);
 const key=randomUUID(),saved=await r('settings',{action:'save',values:{OPENAI_API_KEY:key,...wa}});
 assert.ok(!JSON.stringify(saved).includes(key));assert.ok(!ctx.access.one("SELECT v FROM settings WHERE k='OPENAI_API_KEY'").v.includes(key));
 for(const kind of ['ai','meta',...(app==='qafilah'?['voice']:[])])assert.equal((await r('settings',{action:'test',kind})).ok,true);
 assert.equal((await r('account')).ai,true);
 await r('settings',{action:'save',remove:['OPENAI_API_KEY']});
 assert.equal((await r('account')).ai,false);
 await r('settings',{action:'save'},403,{origin:'https://other.test'});
 const recovery={...identity,action:'recover',password:'brand new password',code:account.recovery};
 await other('account',recovery);await r('account',recovery,401);
 assert.equal((await r('account')).user,null);
 await other('account',{action:'logout'});assert.equal((await other('account')).user,null);
 const bad=await fetch(baseURL+'/data/integration.key');assert.ok(!bad.ok);
});
test('Signed WhatsApp pairing, replay protection, consent and STOP',async t=>{
 const {request:r,receive,link,sent}=await instance(t,wa);await r('account',identity);
 assert.equal(await r('whatsapp?hub.mode=subscribe&hub.verify_token=mock-verify&hub.challenge=hi'),'hi');
 await r('whatsapp','{}',403);
 await link();await receive('STOP','one-stop');const n=sent.length;await receive('STOP','one-stop');assert.equal(sent.length,n);
 assert.equal((await r('account')).user.alerts,false);
 await r('account',{action:'unlink'});assert.equal((await r('account')).user.linked,false);
});
test('Concurrent requests for one item, release, expiration, inventory and household receipts',async t=>{
 const {request:seller,client,ctx}=await instance(t);
 const buyer=client(),other=client(),listing=randomUUID();
 const data={action:'publish',consent:true,listings:[{id:listing,en:'Dates',ar:'تمر',shop:'Palm Farm',place:'Liwa',unit:'box',lat:23.13,lon:53.78,qty:1,cents:2500,phone:userPhone}]};
 await seller('market',data,401);await seller('account',identity);await other('account',{...identity,handle:'other'});
 await seller('market',data,201);
 const order=()=>({action:'order',id:randomUUID(),buyer:randomUUID(),listing,qty:1});
 const x=order(),y=order();
 const attempts=await Promise.allSettled([buyer('market',x,201),other('market',y,201)]);
 assert.equal(attempts.filter(v=>v.status==='fulfilled').length,1);
 const winner=attempts[0].status==='fulfilled'?x:y;
 const stock=async()=>(await buyer('market')).listings[0].stock;
 assert.equal(await stock(),0);
 assert.deepEqual((await other('market')).orders,[]);
 await other('market',{action:'cancel',id:winner.id},409);
 await seller('market',{action:'cancel',id:winner.id});assert.equal(await stock(),1);
 const z=order();await buyer('market',z,201);
 ctx.feature.marketRaw.prepare("UPDATE q_orders SET at=? WHERE id=?").run(new Date(Date.now()-901000).toISOString(),z.id);
 assert.equal(await stock(),1);
 await seller('market',{action:'confirm',id:z.id},409);
 const next=order();await buyer('market',next,201);
 await seller('market',{action:'confirm',id:next.id});await seller('market',{action:'confirm',id:next.id});
 assert.equal((await seller('demand')).history.length,1);assert.equal((await buyer('market')).stats.cents,2500);
 await seller('market',{action:'inventory',id:listing,available:4,paused:true});
 assert.equal((await buyer('market')).listings.length,0);
 await seller('market',{action:'inventory',id:listing,available:4,paused:false});assert.equal(await stock(),4);
});
test('Signed audio, seller correction, image, exact pin, approval, linked seller and order alert',async t=>{
 const {request:r,client,receive,link,flush,sent}=await instance(t,{...wa,OPENAI_API_KEY:'mock'});
 await r('account',identity);
 await receive({type:'audio',audio:{id:'9112'}});
 assert.ok(sent.some(s=>s.type==='audio'));
 await receive('Make that 12 boxes');await receive({type:'image',image:{id:'8273'}});
 await receive('Publish');assert.equal((await r('market')).listings.length,0);
 await receive({type:'location',location:{latitude:23.13,longitude:53.78,name:'Liwa'}});
 assert.equal((await r('market')).listings.length,0);
 await receive('Publish','confirmed');await receive('Publish','confirmed');
 const rows=(await r('market')).listings;
 assert.equal(rows.length,1);assert.equal(rows[0].shop,'Palm Farm');assert.equal(rows[0].stock,12);assert.equal(rows[0].hasPhoto,1);
 await link();assert.equal((await r('market')).listings[0].mine,true);
 const id=randomUUID();await client()('market',{action:'order',listing:rows[0].id,id,qty:1},201);await flush();
 assert.ok(sent.at(-1).text.body.includes(id.slice(0,8)));
 await receive('PAID '+id.slice(0,8));
 assert.equal((await r('market')).stats.sales,1);
});
test('AI studio requires an account and returns reviewable photo and text fields',async t=>{
 const {request:r}=await instance(t,{OPENAI_API_KEY:'mock'});const f=new FormData();f.set('transcript',text);
 await r('analyze',f,401);
 await r('account',identity);
 assert.equal((await r('analyze',f)).draft.shop,'Palm Farm');
 f.set('file',new Blob([readFileSync(new URL('../public/pilot/media/demo-poster.jpg',import.meta.url))],{type:'image/jpeg'}),'example.jpg');
 assert.equal((await r('photo',f)).ar,'تمر');
 assert.equal((await r('market')).listings.length,0);
});
test('The weekly estimate uses dated paid units and excludes old records',()=>{
 const now=Date.now(),rows=[1,2,3,12,30].map(n=>({en:'Dates',ar:'تمر',unit:'box',qty:10,at:new Date(now-n*86400000).toISOString()}));
 const [d]=globalThis.QafilahDemand(rows,now);assert.equal(d.week,30);assert.equal(d.prior,10);assert.equal(d.estimate,21);
});
