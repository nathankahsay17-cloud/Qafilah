import {getIncoming,verifySignature} from './provider.mjs';
import {privateReview,processNote,cleanInbox} from './voice-conversation.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
function active(config){return ['WA_APP_SECRET','WA_VERIFY_TOKEN','WA_ACCESS_TOKEN','WA_PHONE_NUMBER_ID','META_GRAPH_VERSION','OPENAI_API_KEY','PUBLIC_ORIGIN'].every(k=>typeof config[k]==='string'&&config[k].trim());}
export async function handleInbox(request,db,config={},fetcher=fetch){
 const url=new URL(request.url);
 try{
  if(url.pathname==='/api/voice-draft'){
   if(request.method!=='POST')return json({error:'Use the review link from your inbox.'},405);
   const origin=request.headers.get('Origin');if(origin&&origin!==url.origin)return json({error:'Review must open on this site.'},403);
   if(!db)return json({error:'The business inbox is not configured.'},503);
   const raw=await request.text();if(raw.length>22000)return json({error:'Review request too large.'},413);
   let input;try{input=JSON.parse(raw);}catch{return json({error:'Invalid review link.'},400);}
   if(typeof input?.token!=='string'||!/^[a-f0-9]{64}$/.test(input.token))return json({error:'Invalid review link.'},400);
   try{return json(await privateReview(db,config,input));}catch(e){if(e.status)return json({error:e.message},e.status);throw e;}
  }
  if(!active(config)||!db)return json({error:'The business inbox is not configured.'},503);
  if(request.method==='GET'){const t=url.searchParams.get('hub.verify_token'),c=url.searchParams.get('hub.challenge');return url.searchParams.get('hub.mode')==='subscribe'&&t===config.WA_VERIFY_TOKEN&&c!==null?new Response(c,{headers:{'Content-Type':'text/plain'}}):json({error:'Invalid verification.'},403);}
  if(request.method!=='POST')return json({error:'Unsupported method.'},405);
  const raw=new Uint8Array(await request.arrayBuffer());if(raw.byteLength>1048576)return json({error:'Payload too large.'},413);
  if(!await verifySignature(raw,request.headers.get('x-hub-signature-256')||'',config.WA_APP_SECRET))return json({error:'Invalid signature.'},403);
  let payload;try{payload=JSON.parse(new TextDecoder().decode(raw));}catch{return json({error:'Invalid JSON.'},400);}
  await cleanInbox(db);
  for(const m of getIncoming(payload)){if(m.phoneNumberId===config.WA_PHONE_NUMBER_ID)await processNote(m,db,config,fetcher);}
  return json({received:true});
 }catch{return json({error:'The voice draft could not be processed. Retry delivery.'},503);}
}
