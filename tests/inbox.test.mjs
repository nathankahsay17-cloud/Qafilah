import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { openMarketDatabase } from '../server/sqlite.mjs';
import { handleInbox } from '../server/inbox.mjs';
import { verifySignature,transcribeAudio } from '../server/provider.mjs';
const config={WA_APP_SECRET:'test-secret',WA_VERIFY_TOKEN:'setup-token',WA_ACCESS_TOKEN:'mock-business-token',WA_PHONE_NUMBER_ID:'123456789',META_GRAPH_VERSION:'v99.0',OPENAI_API_KEY:'mock-openai-key',PUBLIC_ORIGIN:'https://pilot.invalid'};
const sample={object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:config.WA_PHONE_NUMBER_ID},messages:[{id:'wa-text-123',from:'12025550134',type:'text',text:{body:'15 boxes of Khalas dates in Mezaira’a, AED 25 a box'}}]}}]}]};
const signed=(body,okay=true)=>{const raw=JSON.stringify(body),sig='sha256='+createHmac('sha256',okay?config.WA_APP_SECRET:'other').update(raw).digest('hex');return new Request(config.PUBLIC_ORIGIN+'/api/whatsapp',{method:'POST',headers:{'x-hub-signature-256':sig},body:raw});};
test('optional signed inbox creates one short-lived seller draft, with no automatic listing',async()=>{
 const db=openMarketDatabase();let link,replyCount=0;
 const fetcher=async(url,opts)=>{
  if(String(url).includes('/responses'))return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({shop:null,items:[{en:'Khalas dates',ar:'تمر خلاص',qty:15,price:25,unit:'box'}],place:'Mezaira’a'})}]}]});
  if(String(url).includes('/messages')){replyCount++;const m=JSON.parse(opts.body);assert.equal(m.to,'12025550134');link=m.text.body.match(/https:\/\/\S+/)[0];return Response.json({messages:[{id:'mock-ack'}]});}
  assert.fail('Unexpected network dependency');
 };
 try{
  assert.equal((await handleInbox(signed(sample),db,{})).status,503);
  assert.equal(await (await handleInbox(new Request(config.PUBLIC_ORIGIN+'/api/whatsapp?hub.mode=subscribe&hub.verify_token=setup-token&hub.challenge=abc'),db,config)).text(),'abc');
  assert.equal((await handleInbox(signed(sample,false),db,config,fetcher)).status,403);
  assert.equal((await handleInbox(signed(sample),db,config,fetcher)).status,200);
  assert.equal((await handleInbox(signed(sample),db,config,fetcher)).status,200);assert.equal(replyCount,1);
  const token=new URL(link).hash.slice(7), read=t=>handleInbox(new Request(config.PUBLIC_ORIGIN+'/api/voice-draft',{method:'POST',body:JSON.stringify({token:t})}),db,config,fetcher);
  assert.equal(token.length,64);const result=await(await read(token)).json();assert.equal(result.draft.items[0].qty,15);
  assert.equal(db.prepare('SELECT count(*) AS n FROM q_listings').first().n,0);
  db.prepare('UPDATE q_drafts SET expires=0').run();assert.equal((await read(token)).status,404);
 }finally{db.close();}
});
test('audio pipeline only forwards supported bounded media to transcription',async()=>{
 const calls=[];const fetcher=async(url,opts)=>{
  calls.push(String(url));
  if(calls.length===1)return Response.json({url:'https://lookaside.fbsbx.com/mock-media',file_size:12,mime_type:'audio/ogg'});
  if(calls.length===2)return new Response(new Uint8Array(12));
  assert.equal(opts.body.get('response_format'),'json');assert.equal(opts.body.get('file').size,12);
  return Response.json({text:'عندي تمر خلاص'});
 };
 assert.equal(await transcribeAudio({mediaId:'12345',config,fetcher}),'عندي تمر خلاص');assert.equal(calls.length,3);
 const unsigned=await verifySignature(new Uint8Array([1]),'sha256=bad','a');assert.equal(unsigned,false);
 await assert.rejects(()=>transcribeAudio({mediaId:'12345',config,fetcher:async()=>Response.json({url:'https://unknown.invalid/audio',mime_type:'audio/ogg'})}),/Invalid media/);
});
