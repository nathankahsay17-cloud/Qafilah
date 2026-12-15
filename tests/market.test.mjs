import test from 'node:test';
import assert from 'node:assert/strict';
import { handleMarket } from '../server/market.mjs';
import { openMarketDatabase } from '../server/sqlite.mjs';

test('shared listings, seller-only confirmation, stock bounds and repeat requests',async()=>{
 const db=openMarketDatabase();try{
  const token='a'.repeat(48),other='b'.repeat(48),lid=crypto.randomUUID(),oid=crypto.randomUUID();
  const r={id:lid,shop:'Test market',en:'Khalas dates',ar:'تمر خلاص',unit:'box',cents:2500,qty:2,place:'Test pickup',lat:23.13,lon:53.78,phone:'12025550134'};
  const call=(auth,body)=>handleMarket(new Request('https://test.invalid/api/market',{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined}),db);
  assert.equal((await call(token,{action:'publish',consent:false,listings:[r]})).status,400);
  assert.equal((await call(token,{action:'publish',consent:true,listings:[r]})).status,201);
  assert.equal((await call(token,{action:'publish',consent:true,listings:[r]})).status,201);
  assert.equal((await call(other,{action:'publish',consent:true,listings:[r]})).status,409);
  const order={action:'order',id:oid,listing:lid,qty:2};assert.equal((await call(other,order)).status,201);assert.equal((await call(other,order)).status,200);
  const second={...order,id:crypto.randomUUID(),qty:1};assert.equal((await call(other,second)).status,201);
  assert.equal((await (await call(other)).json()).orders.length,0);
  assert.equal((await call(other,{action:'confirm',id:oid})).status,403);
  assert.equal((await (await call(token)).json()).stats.cents,0);
  assert.equal((await call(token,{action:'confirm',id:oid})).status,200);
  assert.equal((await call(token,{action:'confirm',id:oid})).status,200);
  assert.equal((await call(token,{action:'confirm',id:second.id})).status,409);
  const state=await (await call(token)).json();assert.equal(state.listings.length,1);assert.equal(state.listings[0].stock,0);assert.equal(state.stats.cents,5000);assert.equal(state.stats.sales,1);
  assert.equal((await call(other,{...order,id:crypto.randomUUID()})).status,409);
 }finally{db.close();}
});
