import {join} from 'node:path';
import {need,json,hash,string,day} from './access.mjs';
import {extract,attachment} from './ai.mjs';
import {openMarketDatabase} from './sqlite.mjs';
import {handleMarket,expire} from './market.mjs';
import {handleStories} from './stories.mjs';
import {handleBatches} from './batches.mjs';
import {handleAnalyze} from './analyze.mjs';
import {handleInbox} from './inbox.mjs';
import {processNote,cleanInbox,sellerKey} from './voice-conversation.mjs';
import {productJPEG} from './provider.mjs';

export function install(ctx){
 const {env,base,access:a,send,wa}=ctx;
 const market=openMarketDatabase(env.QAFILAH_DB||join(base,'market.sqlite'));
 const raw=market.raw;
 const one=(sql,...v)=>raw.prepare(sql).get(...v);
 const run=(sql,...v)=>raw.prepare(sql).run(...v);
 raw.exec('CREATE TABLE IF NOT EXISTS q_contacts(phone TEXT PRIMARY KEY,owner TEXT NOT NULL,inbound INTEGER,alerts INTEGER DEFAULT 0)');
 const lookupOwner=phone=>a.one('SELECT owner FROM members WHERE phone=?',phone)?.owner;
 const lookupName=phone=>a.one('SELECT name FROM members WHERE phone=?',phone)?.name;
 const config=()=>({...a.config(),lookupOwner,lookupName});
 function linked(u){
  const prior=one('SELECT owner FROM q_contacts WHERE phone=?',u.phone);
  if(!prior)return;
  market.batch([market.prepare('UPDATE q_listings SET owner=? WHERE owner=? AND phone=?').bind(hash(u.owner),prior.owner,u.phone),
    market.prepare('DELETE FROM q_contacts WHERE owner=? AND phone=?').bind(prior.owner,u.phone)]);
 }
 function contact(id){
  const r=one('SELECT * FROM q_contacts WHERE owner=?',id);
  return r?{...r,id}:null;
 }
 async function route({req,path,u,ip,post}){
  const url=new URL(req.url);
  if(path==='/api/analyze'){
   if(post)a.quota(u);
   return handleAnalyze(req,config(),send);
  }
  if(path==='/api/voice-draft')return handleInbox(req,market,config(),send);
  if(path==='/api/my-story'&&!post){
   need(u,'login',401);
   const key=hash('story'+u.owner).slice(0,32);
   return json({key,published:!!one('SELECT id FROM q_growers WHERE id=? AND owner=? AND active=1',key,hash(u.owner))});
  }
  if(path==='/api/photo'&&post){
   a.quota(u);const form=await req.formData();
   const item=string(form.get('product'),150);
   const result=await extract(config(),'Look at the actual product. Suggest brief accurate English and Arabic names, a category in each language, and one factual sentence of description in each language for a Liwa seller. Avoid invented freshness, origin, quality and price. Return mismatch true only if clearly different from the proposed item. If unidentifiable or a person return all fields null.',JSON.stringify({proposed:item||null}),{en:'string',ar:'string',group:'string',groupAr:'string',aboutEn:'string',aboutAr:'string',mismatch:'boolean'},await attachment(form.get('file')),send);
   need(result.en&&result.ar,'noProduct',422);return json(result);
  }
  if(path==='/api/image'&&!post){
   const r=one('SELECT jpeg FROM q_photos p JOIN q_listings l ON p.listing=l.id WHERE l.id=? AND l.paused=0',url.searchParams.get('id')||'');
   need(r,'missing',404);
   return new Response(Buffer.from(r.jpeg.split(',')[1],'base64'),{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, max-age=120'}});
  }
  if(path==='/api/demand'&&!post){
   need(u,'login',401);await expire(market);
   const history=raw.prepare("SELECT l.en,l.ar,l.unit,o.qty,o.paid_at AS at FROM q_orders o JOIN q_listings l ON o.listing=l.id WHERE l.owner=? AND o.status='paid' AND o.paid_at>=? ORDER BY o.paid_at DESC LIMIT 5000").all(hash(u.owner),new Date(Date.now()-day*28).toISOString());
   return json({history});
  }
  const target={'/api/market':handleMarket,'/api/batches':handleBatches,'/api/stories':handleStories}[path];
  need(target,'missing',404);
  const data=post?await req.json():null;
  if(post){
   if(path==='/api/stories'&&u)need(data?.grower===hash('story'+u.owner).slice(0,32),'denied',403);
   const guest=path==='/api/market'&&data?.action==='order'||path==='/api/batches'&&data?.action==='reserve';
   need(u||guest,'login',401);
   if(guest)a.allow('reserve'+ip,45,3600000);
   if(path==='/api/market'&&data.action==='order'){
    if(u)data.buyer=hash('buyer'+u.id);
    need(Number.isInteger(data.qty)&&data.qty>0,'invalid');
   }
  }
  let token=u?.owner;
  if(!token&&path==='/api/batches')token=/^Bearer ([\da-f-]{32,100})$/i.exec(req.headers.get('authorization')||'')?.[1];
  const headers={'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;
  const r=await target(new Request(req.url,{method:req.method,headers,body:post?JSON.stringify(data):undefined}),market);
  if(r.status===201&&path==='/api/market'&&data?.action==='order'){
   const o=one("SELECT o.id,o.qty,o.cents,l.en,l.ar,l.owner,l.shop,l.phone FROM q_orders o JOIN q_listings l ON o.listing=l.id WHERE o.id=?",data.id);
   const owner=o&&a.one('SELECT * FROM members WHERE phone=?',o.phone);
   const member=owner&&hash(owner.owner)===o.owner?owner:contact(o.owner);
   if(member&&member.phone===o.phone){
    const code=o.id.slice(0,8),cost=(o.qty*o.cents/100).toFixed(2);
    const body='قافلة · حجز '+code+' · '+o.qty+' × '+o.ar+' · '+cost+' درهم. أرسل PAID '+code+' بعد الدفع والاستلام خلال 15 دقيقة. Qafilah · '+o.en+' · Confirm only after payment and pickup.';
    wa.notify('order'+o.id,member,body,Date.now()+900000,o.id);
   }
  }
  return r;
 }
 async function message({m,u,c,reply}){
  const token=u?.owner||await sellerKey(c.WA_APP_SECRET,m.from),owner=hash(token);
  const cmd=string(m.text).toLowerCase();
  if(!u)run('INSERT INTO q_contacts(phone,owner,inbound) VALUES(?,?,?) ON CONFLICT(phone) DO UPDATE SET owner=excluded.owner,inbound=excluded.inbound',m.from,owner,Date.now());
  if(/^(notify|تنبيه|stop|توقف)$/.test(cmd)){
   const on=+/^(notify|تنبيه)$/.test(cmd);
   if(u)a.exec('UPDATE members SET alerts=? WHERE id=?',on,u.id);
   else run('UPDATE q_contacts SET alerts=? WHERE phone=?',on,m.from);
   await reply(on?'Order alerts enabled. Reply STOP to pause. · تم تفعيل تنبيهات الطلبات. أرسل توقف لإيقافها.':'Alerts paused · توقفت التنبيهات');return;
  }
  const match=/^(paid|cancel|تم الدفع|إلغاء)\s+([0-9a-f]{8})$/i.exec(cmd);
  if(match){
   const rows=raw.prepare("SELECT o.id FROM q_orders o JOIN q_listings l ON l.id=o.listing WHERE l.owner=? AND substr(o.id,1,8)=? AND l.phone=?").all(owner,match[2],m.from);
   if(rows.length!==1){await reply('Check the order reference. · تحقّق من رقم الطلب.');return;}
   const action=/^(paid|تم الدفع)$/.test(match[1])?'confirm':'cancel';
   const result=await handleMarket(new Request('https://market.invalid/api/market',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify({id:rows[0].id,action})}),market);
   await reply(result.ok?(action==='confirm'?'Paid pickup recorded · تم تسجيل الاستلام والدفع':'Hold released · تم إلغاء الحجز'):'Hold unavailable · الحجز غير متاح');return;
  }
  if(!c.OPENAI_API_KEY){await reply('Voice listings are temporarily offline. · الإعلانات الصوتية غير متاحة حاليًا.');return;}
  await cleanInbox(market);
  try{await processNote(m,market,{...c,lookupOwner,lookupName,loadImage:id=>productJPEG(id,c,send)},send);}
  catch(e){if(m.type!=='image')throw e;await reply('Send a JPEG under 500 KB after your offer. · أرسل صورة صغيرة بعد تفاصيل العرض.');}
 }
 const isHeld=id=>!!one("SELECT id FROM q_orders WHERE id=? AND status='requested' AND at>?",id,new Date(Date.now()-900000).toISOString());
 return {route,message,contact,linked,isHeld,marketRaw:raw,close:()=>market.close(),tick:async()=>{await expire(market);await cleanInbox(market);run('DELETE FROM q_contacts WHERE alerts=0 AND inbound<?',Date.now()-7*day);}};
}
