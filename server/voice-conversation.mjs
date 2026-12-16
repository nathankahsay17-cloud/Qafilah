import {extractDraft,replyAudio,replyText,transcribeAudio} from './provider.mjs';
import {intentFor,readyItems,reviewMessage,validPin} from './spoken-review.mjs';
import {handleMarket,expire} from './market.mjs';
const DAY=86400000, JOURNAL=7*DAY, enc=new TextEncoder();
const hex=data=>Array.from(new Uint8Array(data),b=>b.toString(16).padStart(2,'0')).join('');
export const digest=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
async function mac(secret,scope,s) {
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(await crypto.subtle.sign('HMAC',key,enc.encode('qafilah/'+scope+'/v1/'+s)));
}
const reviewToken=(secret,mid)=>mac(secret,'review',mid);
export const sellerKey=(secret,phone)=>mac(secret,'seller',phone);
const listingIds=(token,n)=>Promise.all(Array.from({length:n},(_,i)=>digest(token+'/listing/'+i)));
const error=(message,status)=>Object.assign(new Error(message),{status});
const rowsql='SELECT d.mid,d.phone,d.transcript,d.items,d.expires,v.lat,v.lon,v.state,v.version,v.disclosed,v.spoken FROM q_drafts d LEFT JOIN q_voice_reviews v ON v.mid=d.mid ';
function record(raw) {return raw&&{...raw,draft:raw.items?JSON.parse(raw.items):null};}
async function locked(db,phone,fn) {
 const now=Date.now(),key=crypto.randomUUID();
 await db.prepare('INSERT INTO q_voice_senders(phone,expires) VALUES (?,?) ON CONFLICT(phone) DO NOTHING').bind(phone,now+JOURNAL).run();
 const lease=await db.prepare('UPDATE q_voice_senders SET lock_id=?,lock_until=?,expires=? WHERE phone=? AND lock_until<=?').bind(key,now+300000,now+JOURNAL,phone,now).run();
 if(!lease.meta.changes)throw error('The review is busy. Retry in a moment.',503);
 try{
  const sender=await db.prepare('SELECT * FROM q_voice_senders WHERE phone=?').bind(phone).first();
  return await fn(sender,key);
 }finally{await db.prepare('UPDATE q_voice_senders SET lock_id=NULL,lock_until=0 WHERE phone=? AND lock_id=?').bind(phone,key).run();}
}
async function current(db,sender) {
 if(!sender.draft_mid)return null;
 return record(await db.prepare(rowsql+'WHERE d.mid=? AND d.phone=? AND d.expires>? AND v.state IS NOT NULL').bind(sender.draft_mid,sender.phone,Date.now()).first());
}
function reviewUrl(config,token) {
 const base=new URL(config.PUBLIC_ORIGIN);if(base.protocol!=='https:')throw Error('HTTPS public origin required');
 const url=new URL('/pilot/index.html',base.origin);url.hash='draft='+token;return url.href;
}
function readTurn(db,mid){return db.prepare('SELECT * FROM q_voice_turns WHERE mid=?').bind(mid).first();}
async function deliver(turn,db,config,fetcher) {
 if(!turn?.reply)return;
 if(!turn.text_id) {
  let body=turn.reply;
  if(turn.draft_mid){
   const reviewed=record(await db.prepare(rowsql+'WHERE d.mid=? AND d.phone=?').bind(turn.draft_mid,turn.phone).first());
   if(reviewed?.state==='review'&&reviewed.version===turn.version){
    const summary=(reviewed.draft?.items||[]).map(i=>i.en+' · '+(i.qty??'quantity needed')+' '+(i.unit||'units')+' · '+(i.price==null?'price needed':'AED '+i.price+' per '+(i.unit||'unit'))).join('\n');
    if(reviewed.draft?.hasPhoto)body+='\nYour photo will appear with the first product.';
    if(summary)body+='\n'+summary;
    if(turn.prompt)body+='\nSaying “Publish” makes your WhatsApp number and exact pickup location public with this offer.';
    else if(!validPin(reviewed.lat,reviewed.lon))body+='\nShare the exact pickup pin using WhatsApp’s location attachment.';
   }
  }
  if(turn.voice)body+='\nقراءة صوتية مولّدة آلياً · AI-generated voice';
  if(turn.draft_mid){const token=await reviewToken(config.WA_APP_SECRET,turn.draft_mid);body+='\nمراجعة خاصة · Private review\n'+reviewUrl(config,token);}
  const ack=await replyText({to:turn.phone,body,config,fetcher});
  const ops=[db.prepare('UPDATE q_voice_turns SET text_id=? WHERE mid=?').bind(ack,turn.mid)];
  if(turn.prompt)ops.push(db.prepare("UPDATE q_voice_reviews SET disclosed=1 WHERE mid=? AND version=? AND state='review'").bind(turn.draft_mid,turn.version));
  if(turn.draft_mid)ops.push(db.prepare('UPDATE q_drafts SET sent=1 WHERE mid=?').bind(turn.draft_mid));
  await db.batch(ops);
 }
 if(turn.voice&&!turn.audio_id){
  let ack;try{ack=await replyAudio({to:turn.phone,script:turn.reply,config,fetcher});}catch{ack='text-fallback';}
  await db.prepare('UPDATE q_voice_turns SET audio_id=? WHERE mid=?').bind(ack,turn.mid).run();
 }
}
// Publication and the conversation transition are one D1/SQLite transaction. IDs never depend on delivery attempts.
async function insertListings(db,r,config,rows,token) {
 const owner=await digest((config.lookupOwner?.(r.phone)||await sellerKey(config.WA_APP_SECRET,r.phone))),ids=await listingIds(token,rows.length),at=new Date().toISOString();
 const insert='INSERT INTO q_listings(id,owner,shop,en,ar,unit,cents,qty,place,lat,lon,phone,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)';
 const ops=rows.map((i,index)=>db.prepare(insert).bind(ids[index],owner,i.shop,i.en.trim(),i.ar.trim(),i.unit.trim(),Math.round(i.price*100),i.qty,i.place,i.lat,i.lon,r.phone,at));
 if(r.draft?.hasPhoto)ops.push(db.prepare('INSERT OR IGNORE INTO q_photos SELECT ?,jpeg FROM q_inbox_photos WHERE mid=?').bind(ids[0],r.mid));
 return {ids,ops};
}
function replaceDraft(db,r) {
 return [db.prepare('UPDATE q_drafts SET items=? WHERE mid=?').bind(JSON.stringify(r.draft),r.mid),
  db.prepare('UPDATE q_voice_reviews SET lat=?,lon=?,version=?,disclosed=0,spoken=? WHERE mid=?').bind(r.lat,r.lon,r.version,r.spoken,r.mid)];
}
export async function processNote(m,db,config,fetcher) {
 const now=Date.now();
 // Delivery retries older than the private review period can never change a later offer.
 if(m.stamp&&(m.stamp*1000<now-DAY||m.stamp*1000>now+300000))return;
 return locked(db,m.from,async(sender,lock)=>{
  const prior=await readTurn(db,m.id),r=await current(db,sender);
  if(prior){if(prior.phone===m.from&&(!prior.draft_mid||(r?.mid===prior.draft_mid&&r.version===prior.version)))await deliver(prior,db,config,fetcher);return;}
  const pending= r&&await db.prepare('SELECT * FROM q_voice_turns WHERE draft_mid=? AND version=? AND text_id IS NULL ORDER BY expires DESC LIMIT 1').bind(r.mid,r.version).first();
  if(pending){await deliver(pending,db,config,fetcher);if(pending.prompt)r.disclosed=1;}
  // Never apply a delayed or quoted command to another draft or an older revision.
  // WhatsApp timestamps have one-second resolution. Two unquoted turns in the same second must be re-sent.
  if(r&&!m.stamp&&!m.context)return;
  if(m.stamp&&sender.last_stamp&&(m.stamp<sender.last_stamp||(!m.context&&m.stamp===sender.last_stamp)))return;
  if(m.context){const parent=await db.prepare('SELECT draft_mid,version FROM q_voice_turns WHERE phone=? AND (text_id=? OR audio_id=?)').bind(m.from,m.context,m.context).first();if(!parent||parent.draft_mid!==r?.mid||parent.version!==r.version)return;}
  const transcript=m.type==='audio'?(await transcribeAudio({mediaId:m.mediaId,config,fetcher})).slice(0,1300):m.text||'';
  const action=intentFor(transcript,r?.draft?.items||[]),ops=[];
  let mid=r?.mid||null,version=r?.version||0,voice=m.type==='audio'||!!r?.spoken,notice={reply:'',prompt:0};
  const review=(lead='')=>reviewMessage(r,lead);
  const initial=!r&&m.type!=='image'&&m.type!=='location'&&action.kind!=='publish'&&action.kind!=='cancel';
  if(initial||(action.kind==='new'&&m.type!=='location')){
   if(r?.state==='review')ops.push(db.prepare("UPDATE q_voice_reviews SET state='closed',version=version+1,disclosed=0 WHERE mid=?").bind(r.mid));
   const token=await reviewToken(config.WA_APP_SECRET,m.id);
   // Old pre-upgrade messages already have a private link; a replay must not overwrite them.
   if(await db.prepare('SELECT mid FROM q_drafts WHERE mid=?').bind(m.id).first())return;
   let draft=null;try{draft=await extractDraft({transcript,config,fetcher});}catch{/* The private form remains usable if extraction is temporarily unavailable. */}
   mid=m.id;version=1;voice=m.type==='audio';
   ops.push(db.prepare('INSERT INTO q_drafts(mid,digest,phone,transcript,items,expires,lease,sent) VALUES(?,?,?,?,?,?,0,0)').bind(mid,await digest(token),m.from,transcript,draft?JSON.stringify(draft):null,now+DAY),
    db.prepare('INSERT INTO q_voice_reviews(mid,spoken) VALUES(?,?)').bind(mid,+voice));
   notice=reviewMessage({draft,lat:null,lon:null});
  }else if(!r){notice.reply='أرسل تفاصيل عرضك أول، مثل اسم المنتج والكمية والسعر، وبعدها نراجعه سوا.';}
  else if(r.state!=='review'){notice.reply=r.state==='published'?'عرضك منشور. لو عندك عرض ثاني، ابدأ بعبارة «عرض يديد»، وبعدها قول التفاصيل.':'المسودة مسكّرة. لعرض ثاني، ابدأ بعبارة «عرض يديد».';}
  else if(m.type==='location'){
   if(!validPin(m.lat,m.lon))notice=review('الموقع خارج منطقة التجربة. أرسل دبوس الاستلام الصحيح في الظفرة.');
   else{r.lat=m.lat;r.lon=m.lon;r.version=++version;r.spoken=+voice;r.draft ||= {place:null,items:[]};r.draft.place=m.name||r.draft.place||'Shared pickup pin';ops.push(...replaceDraft(db,r));notice=review('وصل دبوس الاستلام.');}
  }else if(m.type==='image'&&config.loadImage){
   if(!r.draft?.items?.length)notice=review('أكمل تفاصيل منتجك أولًا.');
   else{
    const jpeg=await config.loadImage(m.mediaId);
    r.draft.hasPhoto=true;r.version=++version;r.spoken=+voice;
    ops.push(db.prepare('INSERT OR REPLACE INTO q_inbox_photos(mid,jpeg) VALUES(?,?)').bind(r.mid,jpeg),...replaceDraft(db,r));
    notice=review('وصلت صورة المنتج الأول.');
   }
  }else if(action.kind==='correct'&&r.draft?.items?.[action.index]){
   r.draft.items[action.index][action.field]=action.val;r.version=++version;r.spoken=+voice;ops.push(...replaceDraft(db,r));notice=review('تم، عدّلت العرض.');
  }else if(action.kind==='publish'){
   if(!r.disclosed||!readyItems(r.draft?.items)||!validPin(r.lat,r.lon)||!/^[1-9]\d{7,14}$/.test(r.phone))notice=review('بعدنا ما نشرنا. راجع التفاصيل أول.');
   else{
    const token=await reviewToken(config.WA_APP_SECRET,r.mid), rows=r.draft.items.map(i=>({...i,shop:r.draft.shop||config.lookupName?.(r.phone)||'Local family stall',place:r.draft.place||'Shared pickup pin',lat:r.lat,lon:r.lon}));
    ops.push(...(await insertListings(db,r,config,rows,token)).ops,db.prepare("UPDATE q_voice_reviews SET state='published',version=version+1,disclosed=0 WHERE mid=?").bind(mid));
    version++;notice.reply='تم نشر عرضك. الزوار يقدرون يشوفون واتسابك ودبوس الاستلام ويتواصلون وياك. أرسل «تنبيه» لتلقّي إشعارات الطلبات أو «توقف» لإلغائها. Reply NOTIFY for order alerts, STOP to opt out.';
   }
  }else if(action.kind==='cancel'){ops.push(db.prepare("UPDATE q_voice_reviews SET state='closed',version=version+1,disclosed=0 WHERE mid=?").bind(mid));version++;notice.reply='تم إلغاء المسودة.';}
  else notice=review(action.kind==='ambiguous'?'حدّد اسم المنتج والتعديل المطلوب في كل مرة.':'هذي آخر تفاصيل مسودتك.');
  // This NOT NULL key acts as a lease fence. A stale worker rolls back the entire batch.
  const fence='INSERT INTO q_voice_turns(mid,phone,draft_mid,version,reply,voice,prompt,expires) VALUES((SELECT CASE WHEN lock_id=? AND lock_until>? THEN ? END FROM q_voice_senders WHERE phone=?),?,?,?,?,?,?,?)';
  ops.unshift(db.prepare(fence).bind(lock,Date.now(),m.id,m.from,m.from,mid,version,notice.reply,+voice,notice.prompt,now+JOURNAL));
  ops.push(db.prepare('UPDATE q_voice_senders SET draft_mid=?,last_stamp=MAX(last_stamp,?) WHERE phone=?').bind(mid,m.stamp||0,m.from));
  await db.batch(ops);await deliver(await readTurn(db,m.id),db,config,fetcher);
 });
}
export async function privateReview(db,config,input) {
 const token=input.token;
 const find=()=>db.prepare(rowsql+'WHERE d.digest=? AND d.expires>? AND d.transcript IS NOT NULL');
 const hashed=await digest(token),r=record(await find().bind(hashed,Date.now()).first());
 if(!r)throw error('This review link has expired or is invalid.',404);
 if(!input.action){
  const result={transcript:r.transcript,draft:r.draft,phone:r.phone};
  if(r.draft?.hasPhoto)result.photo=(await db.prepare('SELECT jpeg FROM q_inbox_photos WHERE mid=?').bind(r.mid).first())?.jpeg;
  if(r.state){result.review={state:r.state,version:r.version,lat:r.lat,lon:r.lon,ids:await listingIds(token,8)};}
  return result;
 }
 if(['orders','confirm','cancel'].includes(input.action)){await expire(db);
  if(r.state!=='published'||!config.WA_APP_SECRET)throw error('This private review has no published orders.',403);
  const ids=await listingIds(token,r.draft?.items?.length||0);
  const orders=ids.length?(await db.prepare('SELECT o.id,o.listing,o.qty,o.cents,o.status,o.at,o.paid_at AS paidAt,l.shop,l.en FROM q_orders o JOIN q_listings l ON l.id=o.listing WHERE l.id IN ('+ids.map(()=>'?').join(',')+') ORDER BY o.at DESC LIMIT 150').bind(...ids).all()).results:[];
  if(input.action==='orders')return {ids,orders:orders.map(o=>({...o,total:o.cents*o.qty/100}))};
  // The bearer of this private draft may confirm pickups from this offer only.
  if(!orders.some(o=>o.id===input.id))throw error('This order belongs to another offer.',403);
  const req=new Request('https://private.invalid/api/market',{method:'POST',headers:{Authorization:'Bearer '+(config.lookupOwner?.(r.phone)||await sellerKey(config.WA_APP_SECRET,r.phone))},body:JSON.stringify({action:input.action,id:input.id})});
  const response=await handleMarket(req,db),result=await response.json();if(!response.ok)throw error(result.error,response.status);return result;
 }
 if(input.action!=='publish'||input.consent!==true||!config.WA_APP_SECRET)throw error('Approve sharing the contact number and exact pickup pin.',400);
 return locked(db,r.phone,async(sender,lock)=>{
  const latest=record(await find().bind(hashed,Date.now()).first());
  if(!latest||latest.mid!==sender.draft_mid||latest.state==='closed')throw error('This draft is no longer active. Open the newest review link.',409);
  if(latest.state==='published')return {ids:await listingIds(token,latest.draft?.items?.length||0)};
  if(latest.state!=='review'||latest.version!==input.version)throw error('The seller changed this offer. Reopen the private link to review the new version.',409);
  const rows=input.listings;
  const items=Array.isArray(rows)?rows.map(i=>i&&({...i,price:Number.isSafeInteger(i.cents)?i.cents/100:null})):null;
  if(!readyItems(items)||items.some(i=>!validPin(i.lat,i.lon)||i.phone!==r.phone||typeof i.place!=='string'||!i.place.trim()||i.place.length>90||typeof i.shop!=='string'||!i.shop.trim()||i.shop.length>80)||!/^[1-9]\d{7,14}$/.test(r.phone))throw error('Check the products, original WhatsApp number and pickup coordinates.',400);
  if(input.removePhoto&&latest.draft)latest.draft.hasPhoto=false;
  const {ids,ops}=await insertListings(db,latest,config,items,token),first=items[0];
  const draft={place:first.place,items:items.map(({en,ar,qty,price,unit})=>({en,ar,qty,price,unit}))};
  const fence='INSERT INTO q_voice_turns(mid,phone,draft_mid,version,reply,voice,prompt,expires) VALUES((SELECT CASE WHEN lock_id=? AND lock_until>? THEN ? END FROM q_voice_senders WHERE phone=?),?,?,?,\'\',0,0,?)';
  const now=Date.now();
  await db.batch([db.prepare(fence).bind(lock,now,'web-'+crypto.randomUUID(),r.phone,r.phone,r.mid,latest.version+1,now+JOURNAL),...ops,
   db.prepare('UPDATE q_drafts SET items=? WHERE mid=?').bind(JSON.stringify(draft),r.mid),
   db.prepare("UPDATE q_voice_reviews SET state='published',version=version+1,disclosed=0,lat=?,lon=? WHERE mid=?").bind(first.lat,first.lon,r.mid)]);
  return {ids};
 });
}
export async function cleanInbox(db) {
 const now=Date.now();
 await db.batch([
  db.prepare('DELETE FROM q_drafts WHERE mid IN (SELECT mid FROM q_drafts WHERE expires<? LIMIT 250)').bind(now),
  db.prepare('DELETE FROM q_voice_turns WHERE mid IN (SELECT mid FROM q_voice_turns WHERE expires<? LIMIT 250)').bind(now),
  db.prepare('DELETE FROM q_voice_senders WHERE phone IN (SELECT phone FROM q_voice_senders WHERE expires<? AND lock_until<=? LIMIT 250)').bind(now,now)
 ]);
}
