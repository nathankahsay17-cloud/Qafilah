import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {start} from '../server/runtime.mjs';
import {install} from '../server/pilot.mjs';
import '../public/pilot/catalog.js';
import '../public/pilot/delivery.js';

const home = mkdtempSync(join(tmpdir(),'qafilah-replay-'));
const env = {PORT:'0', HOST:'127.0.0.1', WASL_DATA:home, WASL_ADMIN_CODE:randomUUID()};
const denyOutbound = async()=>{ throw new Error('Outside connections disabled for this replay'); };
const {server} = start({app:'qafilah',env,install,send:denyOutbound});
const trace=[];
try {
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  function client() {
    let cookie='';
    return async (endpoint,payload,expected=200)=>{
      const r=await fetch(base+'/api/'+endpoint,{
        method:payload?'POST':'GET',
        headers:{'Content-Type':'application/json',cookie},
        body:payload?JSON.stringify(payload):undefined
      });
      if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
      const body=await r.json();
      assert.equal(r.status,expected,endpoint+' returned '+r.status+' '+(body.error||''));
      return body;
    };
  }
  const seller=client(), guest=client(), buyer=randomUUID();
  await seller('account',{action:'register',handle:'liwadates',name:'Sample farm',password:randomUUID()});
  const {key:grower}=await seller('my-story');
  const transcript='عندي ١٥ صندوق تمر خلاص بسعر ٢٥ درهم للصندوق في ليوا';
  const draft=globalThis.QafilahCatalog.parse(transcript);
  assert.equal(draft.items.length,1);
  const item=draft.items[0];
  assert.deepEqual([item.qty,item.price,item.key,draft.placeKey],[15,25,'khalas','liwa']);
  const listing={id:randomUUID(),shop:'Sample farm',phone:'12025550120',en:item.en,ar:item.ar,
    unit:item.unit,qty:12,cents:100*item.price,place:draft.place,lat:draft.lat,lon:draft.lon};
  const publish={action:'publish',consent:true,listings:[listing]};
  assert.equal((await guest('market')).listings.length,0);
  await seller('market',publish,201);
  const file=name=>readFileSync(new URL('../public/pilot/media/'+name,import.meta.url));
  const story={action:'publish',grower,name:listing.shop,mime:'audio/mpeg',consent:true,
    audio:file('heritage-ar.mp3').toString('base64'),captions:file('heritage-en.vtt').toString('utf8')};
  await seller('stories',{...story,consent:false},400);
  await seller('stories',story,201);
  const path='stories?grower='+grower;
  const page=await guest(path);
  assert.ok(page.cues.length && page.audio===story.audio);
  assert.equal(page.listings[0].id,listing.id);
  async function verify(step,expected) {
    const {listings,stats,attribution}=await guest('market');
    const stock=listings.find(x=>x.id===listing.id).stock;
    const numbers=[stock,stats.sales,stats.cents/100,attribution.cents/100,attribution.repeatCents/100];
    assert.deepEqual(numbers,expected,step);
    const refreshed=await guest(path);
    assert.equal(refreshed.listings.find(x=>x.id===listing.id).stock,stock);
    trace.push({step,stock,pickups:stats.sales,paid_AED:numbers[2],label_AED:numbers[3],repeat_label_AED:numbers[4]});
  }
  const order=(qty,fromStory='')=>({action:'order',listing:listing.id,buyer,id:randomUUID(),qty,fromStory});
  const confirm=id=>seller('market',{action:'confirm',id});
  await verify('Publish 12 after reviewing 15',[12,0,0,0,0]);
  const {build}=globalThis.QafilahDelivery;
  const active=(await guest('market')).listings.find(x=>x.id===listing.id);
  const quote=build(active,2,0,false,false);
  const destination=new URL(quote.url);
  assert.equal(destination.origin,'https://wa.me');
  assert.equal(destination.pathname,'/'+listing.phone);
  assert.equal(destination.searchParams.get('text'),quote.message);
  assert.match(quote.message,/2 boxes of Khalas dates to Dubai/);
  assert.match(quote.message,/AED 50/);
  assert.match(build(active,2,0,true,false).message,/تمر خلاص.*دبي/);
  assert.equal(build(active,2,0,false,true).url,null);
  assert.throws(()=>build(active,13,0,false,false));
  assert.throws(()=>build(active,0,0,false,false));
  assert.throws(()=>build({...active,phone:''},1,0,false,false));
  await verify('Preview delivery request',[12,0,0,0,0]);
  const abandoned=order(1);
  await guest('market',abandoned,201);
  await verify('Hold one box',[11,0,0,0,0]);
  await seller('market',{action:'cancel',id:abandoned.id});
  await verify('Cancel hold',[12,0,0,0,0]);
  const first=order(1);
  await guest('market',first,201);
  await guest('market',first);
  await verify('Retry same order',[11,0,0,0,0]);
  await confirm(first.id);
  await verify('Confirm direct pickup',[11,1,25,0,0]);
  const next=order(1,grower);
  await guest('market',next,201);
  await verify('Return through grower link and hold',[10,1,25,0,0]);
  await confirm(next.id);
  await verify('Confirm return pickup',[10,2,50,25,25]);
  await confirm(next.id);
  await guest('market',order(11),409);
  await verify('Retry confirmation and reject oversell',[10,2,50,25,25]);
  const {history}=await seller('demand');
  assert.equal(history.length,2);
  await seller('stories',{action:'withdraw',grower});
  await guest(path,undefined,404);
  assert.equal((await guest('market')).stats.cents,5000);
  console.log('Simulated transactions | Arabic transcript | manual correction | local SQLite');
  console.table(trace);
  console.log('Passed. The withdrawn story is no longer public. No payment, message or live AI call was made.');
} finally {
  if(server.listening) await new Promise(resolve=>server.close(resolve));
  rmSync(home,{recursive:true,force:true});
}
