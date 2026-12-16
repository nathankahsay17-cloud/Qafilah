import {getIncoming,verifySignature,replyText} from './provider.mjs';
import {hash,need,safe,json,day,metaReady} from './access.mjs';
export function messaging(ctx){
 const {db,access:a,send,env}=ctx;
 const {one,exec}=a;
 const queue=(id,kind,entry)=>{
  const now=Date.now();
  return exec("INSERT OR IGNORE INTO events VALUES(?,?,?,'waiting',0,?,?)",id,kind,a.seal(JSON.stringify(entry)),now,now).changes;
 };
 const incoming=async req=>{
  const c=a.config();need(metaReady(c),'noWa',503);
  if(req.method==='GET'){
   const u=new URL(req.url).searchParams;
   need(u.get('hub.mode')==='subscribe'&&safe(u.get('hub.verify_token'),c.WA_VERIFY_TOKEN)&&u.has('hub.challenge'),'denied',403);
   return new Response(u.get('hub.challenge'),{headers:{'Content-Type':'text/plain'}});
  }
  const bytes=new Uint8Array(await req.arrayBuffer());
  need(await verifySignature(bytes,req.headers.get('x-hub-signature-256')||'',c.WA_APP_SECRET),'denied',403);
  const payload=JSON.parse(new TextDecoder().decode(bytes));
  for(const m of getIncoming(payload)){
   if(m.phoneNumberId!==c.WA_PHONE_NUMBER_ID)continue;
   if(m.stamp&&Math.abs(m.stamp*1000-Date.now())>=day)continue;
   queue('in-'+hash(m.id),'incoming',m);
  }
  return json({received:true});
 };
 function notify(id,u,body,until=Date.now()+3600000,order=null){
  if(!u?.alerts||!u.phone||!metaReady(a.config()))return false;
  return !!queue('out-'+hash(id),'outgoing',{id:u.id,phone:u.phone,body:body.slice(0,600),until,order});
 }
 async function run(row){
  const entry=JSON.parse(a.open(row.entry)),c=a.config();
  need(metaReady(c),'noWa',503);
  if(row.kind==='outgoing'){
   const u=one('SELECT * FROM members WHERE id=?',entry.id)||ctx.feature.contact?.(entry.id);
   if(!u?.alerts||u.phone!==entry.phone||entry.until<Date.now()||(entry.order&&!ctx.feature.isHeld?.(entry.order)))return 'expired';
   if(Date.now()-u.inbound<day-60000){
    await replyText({to:u.phone,body:entry.body,config:c,fetcher:send});return 'accepted';
   }
   if(!c.WA_TEMPLATE)return 'template';
   const r=await send('https://graph.facebook.com/'+c.META_GRAPH_VERSION+'/'+c.WA_PHONE_NUMBER_ID+'/messages',{method:'POST',headers:{Authorization:'Bearer '+c.WA_ACCESS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to:u.phone,type:'template',template:{name:c.WA_TEMPLATE,language:{code:c.WA_TEMPLATE_LANG||'en_US'},components:[{type:'body',parameters:[{type:'text',text:entry.body.replace(/\s+/g,' ')}]}]}}),signal:AbortSignal.timeout(14000)});
   need(r.ok&&(await r.json()).messages?.[0]?.id,'delivery',502);return 'accepted';
  }
  const m=entry;
  if(Date.now()-row.created>=day-60000)return 'expired';
  const reply=body=>replyText({to:m.from,body,config:c,fetcher:send});
  let u=one('SELECT * FROM members WHERE phone=?',m.from);
  const link=/^LINK\s+([a-f0-9]{24})$/i.exec(m.text?.trim()||'');
  if(link){
   const req=one('SELECT * FROM wa_links WHERE code=? AND expires>?',hash(link[1]),Date.now());
   if(!req||u&&u.id!==req.person){await reply('Link unavailable. Request a fresh link in your own account. · اطلب رابطًا جديدًا من حسابك.');return 'closed';}
   const member=one('SELECT * FROM members WHERE id=?',req.person);
   if(member.phone&&member.phone!==m.from){await reply('Unlink your previous number first. · افصل الرقم السابق أولًا.');return 'closed';}
   const pin=String(100000+Number.parseInt(hash(m.id+link[1]+c.WA_APP_SECRET).slice(0,10),16)%900000);
   exec("INSERT OR REPLACE INTO settings(k,v) VALUES(?,?)",'link-'+member.id,a.seal(JSON.stringify({phone:m.from,pin:hash(pin),expires:req.expires,link:req.code})));
   await reply('Enter '+pin+' in your own account only. Never share this code. · أدخل الرمز في حسابك فقط ولا تشاركه مع أحد.');return 'accepted';
  }
  if(u){
   exec('UPDATE members SET inbound=? WHERE id=?',Date.now(),u.id);
   if(/^(stop|توقف|إيقاف)$/i.test(m.text?.trim()||'')){
    exec('UPDATE members SET alerts=0 WHERE id=?',u.id);await reply('Alerts paused. · تم إيقاف التنبيهات.');return 'accepted';
   }
  }
  if(row.tries===0){
   a.allow('wa:'+m.from,Number(env.WA_DAILY_LIMIT)||40,day);
   a.allow('wa-all',Number(env.WA_TOTAL_LIMIT)||250,day);
  }
  return await ctx.feature.message({m,u,c,reply})||'accepted';
 }
 function confirm(u,code){
  a.allow('pair'+u.id,8,600000);
  const row=one('SELECT v FROM settings WHERE k=?','link-'+u.id);
  need(row,'badCode');const p=JSON.parse(a.open(row.v));
  need(p.expires>Date.now()&&safe(hash(String(code||'')),p.pin)&&one('SELECT 1 FROM wa_links WHERE code=? AND person=?',p.link,u.id),'badCode');
  need(!one('SELECT 1 FROM members WHERE phone=? AND id<>?',p.phone,u.id),'linked');
  ctx.feature.linked?.({...u,phone:p.phone});
  exec('UPDATE members SET phone=?,inbound=? WHERE id=?',p.phone,Date.now(),u.id);
  exec('DELETE FROM wa_links WHERE person=?',u.id);exec('DELETE FROM settings WHERE k=?','link-'+u.id);
  return json(a.profile(one('SELECT * FROM members WHERE id=?',u.id)));
 }
 let running=false;
 async function flush(){
  if(running)return;running=true;
  try{
   exec('DELETE FROM events WHERE created<?',Date.now()-day*7);
   for(let n=0;n<12;n++){
    const row=one("SELECT * FROM events WHERE status='waiting' AND next<=? ORDER BY rowid LIMIT 1",Date.now());
    if(!row)break;
    try{const state=await run(row);exec('UPDATE events SET status=?,entry=? WHERE id=?',state,'',row.id);}
    catch(e){
     const last=row.tries>=3||e.status===429;
     exec('UPDATE events SET status=?,tries=tries+1,next=?,entry=? WHERE id=?',last?'failed':'waiting',Date.now()+15000*3**row.tries,last?'':row.entry,row.id);
    }
   }
  }finally{running=false;}
 }
 return {incoming,notify,flush,confirm};
}
