import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {openMarketDatabase} from '../server/sqlite.mjs';
import {handleInbox} from '../server/inbox.mjs';
import {handleMarket} from '../server/market.mjs';
import {intentFor} from '../server/spoken-review.mjs';
const config={WA_APP_SECRET:'fixture-secret',WA_VERIFY_TOKEN:'fixture-check',WA_ACCESS_TOKEN:'fixture-wa',WA_PHONE_NUMBER_ID:'100200300',META_GRAPH_VERSION:'v99.0',OPENAI_API_KEY:'fixture-speech',PUBLIC_ORIGIN:'https://qafilah.invalid'};
const sample={en:'Khalas dates',ar:'تمر خلاص',unit:'box',qty:15,price:25};
const phone='971500000001',other='971500000002';
function pilot(){
 const db=openMarketDatabase(),sent=[],spoken=[],media=new Map(),base=Math.floor(Date.now()/1000)-30;let ack=0,sequence=0;
 const services={tts:true,failText:false,wait:null};
 const fetcher=async(url,options)=>{
  const path=new URL(url).pathname;
  if(path==='/v1/audio/speech'){
   const input=JSON.parse(options.body);assert.equal(input.response_format,'mp3');assert.match(input.instructions,/Emirati/);spoken.push(input.input);
   return services.tts?new Response(new Uint8Array([73,68,51,1,2,3]),{headers:{'content-type':'audio/mpeg'}}):new Response('service down',{status:503});
  }
  if(path==='/v1/audio/transcriptions'){
   const file=options.body.get('file');return Response.json({text:await file.text()});
  }
  if(path==='/v1/responses'){
   if(services.wait)await services.wait;
   return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({shop:null,place:'Mezaira’a',items:[{...sample}]})}]}]});
  }
  if(path.endsWith('/media')){
   assert.equal(options.body.get('file').type,'audio/mpeg');assert.equal(options.body.get('type'),'audio/mpeg');assert.equal(options.body.get('messaging_product'),'whatsapp');return Response.json({id:'123400'});
  }
  if(path.endsWith('/messages')){
   const m=JSON.parse(options.body);if(m.type==='text'&&services.failText){services.failText=false;return new Response('delivery unavailable',{status:503});}
   const id='out-'+(++ack);sent.push({...m,id});if(m.type==='audio')assert.equal(m.audio.id,'123400');return Response.json({messages:[{id}]});
  }
  const mid=path.split('/').pop();if(!media.has(mid))assert.fail('Unexpected HTTP request '+url);
  if(new URL(url).host==='lookaside.fbsbx.com')return new Response(media.get(mid));
  return Response.json({url:'https://lookaside.fbsbx.com/files/'+mid,mime_type:'audio/ogg',file_size:100});
 };
 async function post(message){
  const raw=JSON.stringify({object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:config.WA_PHONE_NUMBER_ID},messages:[message]}}]}]});
  const sig=createHmac('sha256',config.WA_APP_SECRET).update(raw).digest('hex');
  return handleInbox(new Request(config.PUBLIC_ORIGIN+'/api/whatsapp',{method:'POST',headers:{'x-hub-signature-256':'sha256='+sig},body:raw}),db,config,fetcher);
 }
 function msg(type,value,over={}){
  const n=++sequence,m={id:'in-'+n,from:phone,timestamp:String(base+n),type,...over};
  if(type==='audio'){const id=String(1000+n);media.set(id,value);m.audio={id};}else if(type==='text')m.text={body:value};else m.location=value;
  return m;
 }
 const link=()=>new URL(sent.filter(m=>m.type==='text'&&m.text.body.includes('https:')).at(-1).text.body.match(/https:\/\/\S+/)[0]).hash.slice(7);
 const review=(token,extra={})=>handleInbox(new Request(config.PUBLIC_ORIGIN+'/api/voice-draft',{method:'POST',body:JSON.stringify({token,...extra})}),db,config,fetcher);
 const listings=()=>db.prepare('SELECT * FROM q_listings ORDER BY at,id').all().results;
 return {db,sent,spoken,services,base,post,msg,link,review,listings};
}
test('15 → 12 → exact pickup → spoken Publish creates one correctly priced bilingual listing',async t=>{
 const p=pilot();t.after(()=>p.db.close());
 const first=p.msg('audio','عندي خمسطعش علبة تمر خلاص في مزيرعة، العلبة بخمسة وعشرين درهم');assert.equal((await p.post(first)).status,200);
 assert.equal(p.sent.filter(m=>m.type==='audio').length,1);assert.match(p.spoken[0],/15 علبة/);assert.match(p.spoken[0],/25 درهم/);assert.doesNotMatch(p.spoken[0],/12 علبة/);
 const token=p.link();assert.equal((await(await p.review(token)).json()).review.lat,null);
 const amend=p.msg('audio','خلّ الكمية ١٢ علبة');assert.equal((await p.post(amend)).status,200);assert.match(p.spoken.at(-1),/12 علبة/);
 const before=p.sent.length;await p.post(amend);assert.equal(p.sent.length,before);
 await p.post(p.msg('audio','publish'));assert.equal(p.listings().length,0);assert.match(p.spoken.at(-1),/موقع الاستلام الدقيق/);
 await p.post(p.msg('location',{latitude:10,longitude:20}));assert.equal((await(await p.review(token)).json()).review.lat,null);
 await p.post(p.msg('location',{latitude:23.13,longitude:53.78,name:'Liwa farm gate'}));assert.match(p.spoken.at(-1),/رقم واتسابك وموقع الاستلام الدقيق/);assert.match(p.sent.filter(m=>m.type==='text').at(-1).text.body,/WhatsApp number and exact pickup location public/);
 await p.post(p.msg('text','do not publish'));assert.equal(p.listings().length,0);
 const publish=p.msg('audio','انشر');await p.post(publish);await p.post(publish);
 await p.post(p.msg('audio','Publish'));const [l]=p.listings();assert.equal(p.listings().length,1);assert.equal(l.qty,12);assert.equal(l.cents,2500);assert.equal(l.ar,sample.ar);assert.equal(l.lat,23.13);assert.equal(l.lon,53.78);assert.equal(l.phone,phone);
 const reviewed=await(await p.review(token)).json();assert.equal(reviewed.review.state,'published');assert.equal(reviewed.draft.items[0].qty,12);
 const pub=await(await handleMarket(new Request('https://qafilah.invalid/api/market'),p.db)).json();assert.equal(pub.listings.find(i=>i.id===l.id).stock,12);
});
test('corrects unit price; replays, stale times and quoted superseded offers cannot change a newer draft',async t=>{
 const p=pilot();t.after(()=>p.db.close());await p.post(p.msg('text','I have 15 boxes of Khalas dates at 25 AED.'));
 const oldReply=p.sent.at(-1).id,old=p.link();const change=p.msg('text','change the price to 30 dirhams');await p.post(change);
 let found=await(await p.review(old)).json();assert.equal(found.draft.items[0].price,30);assert.equal(found.draft.items[0].qty,15);
 await p.post(p.msg('text','new offer: 15 boxes of dates at 25 AED'));const latest=p.link();assert.notEqual(latest,old);assert.equal((await(await p.review(old)).json()).review.state,'closed');
 await p.post(p.msg('audio','make that 12 boxes',{context:{id:oldReply}}));await p.post(change);await p.post(p.msg('text','change the price to 7 dirhams',{timestamp:change.timestamp}));
 await p.post(p.msg('text','make that 12 boxes',{from:other,context:{id:oldReply}}));
 found=await(await p.review(latest)).json();assert.equal(found.draft.items[0].qty,15);assert.equal(found.draft.items[0].price,25);assert.equal(p.listings().length,0);
});
test('text + private link survive a speech outage and a failed text delivery can be retried',async t=>{
 const p=pilot();t.after(()=>p.db.close());p.services.tts=false;p.services.failText=true;const first=p.msg('audio','I have 15 boxes of dates at 25 AED.');
 assert.equal((await p.post(first)).status,503);assert.equal(p.listings().length,0);assert.equal(p.sent.length,0);
 assert.equal((await p.post(first)).status,200);assert.equal(p.sent.length,1);assert.equal(p.sent[0].type,'text');assert.match(p.sent[0].text.body,/15 علبة/);assert.match(p.sent[0].text.body,/Private review/);assert.ok(p.link());
 await p.post(first);assert.equal(p.sent.length,1);assert.equal(p.spoken.length,1);
});
test('private-page publication and voice share one revision and stable IDs',async t=>{
 const p=pilot();t.after(()=>p.db.close());await p.post(p.msg('audio','15 boxes of Khalas at AED 25.'));const token=p.link();
 let data=await(await p.review(token)).json();const firstVersion=data.review.version;
 const rows=[{...sample,phone,shop:'Family dates',place:'Farm gate',lat:23.15,lon:53.78,cents:2500}];
 await p.post(p.msg('audio','make that twelve boxes'));
 assert.equal((await p.review(token,{action:'publish',consent:true,version:firstVersion,listings:rows})).status,409);
 const current=(await(await p.review(token)).json()).review.version,body={action:'publish',version:current,consent:true,listings:[{...rows[0],qty:12}]};
 assert.equal((await p.review(token,{...body,consent:false})).status,400);assert.equal((await p.review(token,{...body,listings:[{...rows[0],phone:other}]})).status,400);
 const req=await p.review(token,body);assert.equal(req.status,200);const done=await req.json();assert.equal(done.ids[0],p.listings()[0].id);
 await p.post(p.msg('audio','publish'));await p.review(token,body);assert.equal(p.listings().length,1);assert.equal(p.listings()[0].qty,12);
 const orderId='order-sample-987654321';assert.equal((await handleMarket(new Request(config.PUBLIC_ORIGIN+'/api/market',{method:'POST',body:JSON.stringify({action:'order',id:orderId,listing:done.ids[0],qty:1})}),p.db)).status,201);
 const ledger=await(await p.review(token,{action:'orders'})).json();assert.equal(ledger.orders[0].id,orderId);
 assert.equal((await p.review(token,{action:'confirm',id:'order-from-another-seller'})).status,403);assert.equal((await p.review(token,{action:'confirm',id:orderId})).status,200);
});
test('a simultaneous correction retries after the active sender turn completes',async t=>{
 const p=pilot();t.after(()=>p.db.close());let release;p.services.wait=new Promise(r=>release=r);
 const a=p.msg('text','I have boxes of dates'),b=p.msg('text','make that 12 boxes'),initial=p.post(a);
 while(!p.db.prepare('SELECT lock_id FROM q_voice_senders WHERE phone=?').bind(phone).first()?.lock_id)await new Promise(r=>setTimeout(r,1));
 assert.equal((await p.post(b)).status,503);release();assert.equal((await initial).status,200);assert.equal((await p.post(b)).status,200);
 assert.equal((await(await p.review(p.link())).json()).draft.items[0].qty,12);
});
test('natural correction and explicit approval commands stay unambiguous',()=>{
 assert.deepEqual(intentFor('Make that 12 boxes',[sample]),{kind:'correct',index:0,field:'qty',val:12});assert.equal(intentFor('قول لا تنشر',[sample]).kind,'review');
 assert.deepEqual(intentFor('خل السعر ٣٠٫٥٠ درهم',[sample]),{kind:'correct',index:0,field:'price',val:30.5});
 assert.equal(intentFor('make it 12',[sample,{...sample,en:'Coffee',ar:'قهوة'}]).kind,'ambiguous');
 assert.equal(intentFor('set quantity to -2 boxes',[sample]).kind,'review');assert.equal(intentFor('publish someday',[sample]).kind,'review');
});
