import test from 'node:test';
import assert from 'node:assert/strict';
import {openMarketDatabase} from '../server/sqlite.mjs';
import {handleStories} from '../server/stories.mjs';
import {handleMarket} from '../server/market.mjs';
const seller='a'.repeat(45),visitor='b'.repeat(45),buyer=crypto.randomUUID();
function call(handler,db,path,token,body){return handler(new Request('http://test.local/api/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined}),db);}
const voice={action:'publish',name:'Test date farm',grower:crypto.randomUUID(),mime:'audio/mpeg',audio:'SUQzBAAAAAAA',consent:true,captions:'WEBVTT\n\n1\n00:00:00.000 --> 00:00:02.500\nOur dates grow in Liwa.'};
test('approved story keeps its link across revisions, supports withdrawal, and rejects invalid captions or foreign updates',async()=>{
 const db=openMarketDatabase();try{const act=(body,t=seller)=>call(handleStories,db,'stories',t,body),read=()=>call(handleStories,db,'stories?grower='+voice.grower,'');
  assert.equal((await act({...voice,consent:false})).status,400);assert.equal((await act({...voice,captions:'not timed'})).status,400);
  assert.equal((await act(voice)).status,201);assert.equal((await act({...voice,name:'Updated farm'})).status,201);
  const data=await(await read()).json();assert.equal(data.name,'Updated farm');assert.equal(data.cues[0].end,2.5);assert.deepEqual(data.listings,[]);assert(!Object.hasOwn(data,'owner'));
  assert.equal((await act(voice,visitor)).status,403);assert.equal((await act({action:'withdraw',grower:voice.grower},visitor)).status,403);
  await act({action:'withdraw',grower:voice.grower});assert.equal((await read()).status,404);assert.equal(db.prepare('SELECT audio FROM q_growers').first().audio,'');
 }finally{db.close();}
});
test('a grower label shows current stock and attributes just paid same-grower label orders, including subsequent same-browser purchases',async()=>{
 const db=openMarketDatabase();try{const m=(body,token=seller)=>call(handleMarket,db,'market',token,body);await call(handleStories,db,'stories',seller,voice);
  const l={id:crypto.randomUUID(),shop:'Dates',en:'Dates',ar:'تمر',unit:'box',qty:4,cents:2500,place:'Liwa',lat:23.13,lon:53.78,phone:'12025550120'};
  await m({action:'publish',consent:true,listings:[l]});
  const request=async(story,anon=buyer)=>{const d={action:'order',id:crypto.randomUUID(),listing:l.id,qty:1,buyer:anon,fromStory:story};assert.equal((await m(d,visitor)).status,201);assert.equal((await m(d,visitor)).status,200);return d.id;};
  const pay=id=>m({action:'confirm',id});const total=async()=>(await(await m()).json()).attribution;
  const first=await request(voice.grower);assert.deepEqual(await total(),{cents:0,repeatCents:0});await pay(first);
  const second=await request(voice.grower);await pay(second);await pay(second);await pay(await request(crypto.randomUUID()));await pay(await request(voice.grower,crypto.randomUUID()));
  assert.deepEqual(await total(),{cents:7500,repeatCents:2500});const d=await(await call(handleStories,db,'stories?grower='+voice.grower,'')).json();assert.equal(d.listings[0].stock,0);
 }finally{db.close();}
});
