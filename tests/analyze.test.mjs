import test from 'node:test';
import assert from 'node:assert/strict';
import {handleAnalyze} from '../server/analyze.mjs';

const api='https://pilot.invalid/api/analyze';
const config={OPENAI_API_KEY:'fixture',OPENAI_DRAFT_MODEL:'fixture-draft',OPENAI_TRANSCRIPTION_MODEL:'fixture-audio'};
const item={en:'Khalas dates',ar:'تمر خلاص',qty:12,unit:'box',price:25};
const example='Stall name: Oasis. 12 boxes of Khalas dates at AED 25 each. Pickup in Mezaira’a.';
function request(text=example,origin='https://pilot.invalid'){
 const form=new FormData();
 if(text instanceof Blob)form.append('audio',text,'voice.mp3');else form.set('transcript',text);
 return new Request(api,{method:'POST',headers:{Origin:origin},body:form});
}
const reply=(items=[item],other={})=>Response.json({
 status:'completed',
 output:[{type:'reasoning',summary:[]},{type:'message',content:[{type:'output_text',
 text:JSON.stringify({shop:'Oasis',place:'Mezaira’a',items,...other})}]}]
});
test('capability check exposes a boolean and keeps the server key private',async()=>{
 for(const settings of [{},{OPENAI_API_KEY:' '},config]){
  const r=await handleAnalyze(new Request(api),settings);
  assert.deepEqual(await r.json(),{available:settings===config});
  assert.equal(r.headers.get('Cache-Control'),'no-store');
 }
});
test('disabled AI, foreign origins, invalid text and unsupported audio never call the provider',async()=>{
 let calls=0;
 const stub=async()=>{calls++;return reply();};
 for(const [req,settings,status] of [[request(),{},503],[request('offer','https://elsewhere.invalid'),config,403],[request(''),config,400],
 [request('a'.repeat(1301)),config,400],[request(new Blob(['x'],{type:'image/png'})),config,400],[request(new Blob([],{type:'audio/wav'})),config,400]]){
  assert.equal((await handleAnalyze(req,settings,stub)).status,status);
 }
 assert.equal(calls,0);
});
test('text extraction uses strict structured output and returns separate bilingual products',async()=>{
 const tea={en:'Tea',ar:'شاي',unit:'cup',qty:3,price:7.5};
 const text=example+' Also 3 cups of tea for AED 7.50 each.';
 const result=await handleAnalyze(request(text),config,async(url,params)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');
  assert.equal(params.headers.Authorization,'Bearer fixture');
  const body=JSON.parse(params.body);
  assert.equal(body.input,text);assert.equal(body.store,false);assert.equal(body.model,'fixture-draft');
  assert.equal(body.text.format.strict,true);assert.equal(body.text.format.type,'json_schema');
  assert.deepEqual(body.text.format.schema.required,['shop','place','items']);
  return reply([item,tea]);
 });
 assert.equal(result.status,200);
 assert.deepEqual(await result.json(),{transcript:text,draft:{shop:'Oasis',place:'Mezaira’a',items:[item,tea]}});
});
test('a voice upload passes the Arabic transcript into the draft request',async()=>{
 const text='عندي ١٢ علبة تمر خلاص بسعر ٢٥ درهم في مزيرعة.';
 const calls=[];
 const result=await handleAnalyze(request(new Blob(['audio fixture'],{type:'audio/webm;codecs=opus'})),config,async(url,r)=>{
  calls.push(url);
  if(url.endsWith('transcriptions')){
   assert.equal(r.body.get('model'),'fixture-audio');assert.equal(await r.body.get('file').text(),'audio fixture');
   return Response.json({text});
  }
  assert.equal(JSON.parse(r.body).input,text);
  return reply([item],{shop:null,place:'مزيرعة'});
 });
 assert.equal(result.status,200);
 assert.deepEqual(calls,['https://api.openai.com/v1/audio/transcriptions','https://api.openai.com/v1/responses']);
 assert.deepEqual(await result.json(),{transcript:text,draft:{shop:null,place:'مزيرعة',items:[item]}});
});
test('unmentioned seller and pickup names, unsafe prices and fractional stock are removed',async()=>{
 const r=await handleAnalyze(request('I have Khalas dates'),config,async()=>reply([{...item,qty:3.5,price:12.012,unit:null}]));
 assert.deepEqual((await r.json()).draft,{shop:null,place:null,items:[{...item,qty:null,price:null,unit:null}]});
});
test('empty or oversized offers do not create a success message or a partial list',async()=>{
 for(const products of [[],Array(9).fill(item)]){
  const r=await handleAnalyze(request(),config,async()=>reply(products));
  assert.equal(r.status,422);assert.equal((await r.json()).draft,undefined);
 }
});
test('incomplete, refused and malformed answers leave the listing unpublished',async()=>{
 for(const result of [{status:'incomplete',output:[]},{status:'completed',output:[{type:'message',content:[{type:'refusal'}]}]},{}]){
  const r=await handleAnalyze(request(),config,async()=>Response.json(result));
  assert.equal(r.status,502);assert.equal((await r.json()).draft,undefined);
 }
});
test('private provider messages stay out of client errors',async()=>{
 for(const [code,status] of [[401,503],[429,429],[500,502]]){
  const r=await handleAnalyze(request(),config,async()=>new Response('private test message',{status:code}));
  assert.equal(r.status,status);assert.doesNotMatch(await r.text(),/fixture|private test message/);
 }
});
