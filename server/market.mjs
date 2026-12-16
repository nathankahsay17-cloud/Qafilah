const idPattern=/^[A-Za-z0-9-]{16,80}$/;
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Vary':'Authorization'}});
const fail=(message,status=400)=>response({error:message},status);
const hash=async input=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))),v=>v.toString(16).padStart(2,'0')).join('');
const clean=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.trim().length<=n?s.trim():null;
const intval=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const now=()=>new Date().toISOString();
export async function expire(db){
 await db.prepare("UPDATE q_orders SET status='expired' WHERE status='requested' AND at<=strftime('%Y-%m-%dT%H:%M:%fZ','now','-15 minutes')").run();
}
const remaining="l.qty-COALESCE((SELECT SUM(o.qty) FROM q_orders o WHERE o.listing=l.id AND o.status IN ('paid','requested')),0)";
const publicFields='l.id,l.shop,l.en,l.ar,l.unit,l.cents,l.place,l.lat,l.lon,l.phone,l.at,l.paused,l.about_en AS aboutEn,l.about_ar AS aboutAr,l.category,EXISTS(SELECT 1 FROM q_photos WHERE listing=l.id) AS hasPhoto,';
async function market(db,owner){
 const listings=await db.prepare("SELECT "+publicFields+remaining+" AS stock, CASE WHEN l.owner=? THEN 1 ELSE 0 END AS mine FROM q_listings l WHERE l.paused=0 OR l.owner=? ORDER BY l.at DESC,l.id DESC LIMIT 400").bind(owner,owner).all();
 const mine=owner?await db.prepare("SELECT o.id,o.listing,o.qty,o.cents,o.status,o.at,o.paid_at AS paidAt,l.shop,l.en,l.ar FROM q_orders o JOIN q_listings l ON l.id=o.listing WHERE l.owner=? ORDER BY o.at DESC LIMIT 150").bind(owner).all():{results:[]};
 const stats=await db.prepare("SELECT COUNT(*) AS sales,COALESCE(SUM(o.qty*o.cents),0) AS cents,COUNT(DISTINCT l.owner) AS households FROM q_orders o JOIN q_listings l ON l.id=o.listing WHERE o.status='paid'").first();
 const attribution=await db.prepare("SELECT COALESCE(SUM(CASE WHEN s.via<>'' THEN o.cents*o.qty ELSE 0 END),0) AS cents,COALESCE(SUM(CASE WHEN s.via<>'' AND s.is_repeat=1 THEN o.cents*o.qty ELSE 0 END),0) AS repeatCents FROM q_orders o JOIN q_order_sources s ON s.order_id=o.id WHERE o.status='paid'").first();
 return response({attribution,listings:listings.results.map(l=>({...l,price:l.cents/100,mine:!!l.mine,sample:false})),orders:mine.results.map(o=>({...o,total:o.cents*o.qty/100})),stats});
}
function validListing(row){
 if(!row||!idPattern.test(row.id)||!clean(row.shop,80)||!clean(row.en,90)||!clean(row.ar,90)||!clean(row.unit,24)||!clean(row.place,90))return false;
 return intval(row.qty,1,10000)&&intval(row.cents,1,10000000)&&Number.isFinite(row.lat)&&row.lat>=22&&row.lat<=25&&Number.isFinite(row.lon)&&row.lon>=51&&row.lon<=55&&/^[1-9]\d{7,14}$/.test(row.phone);
}
export async function handleMarket(request,db){
 try{
  if(!db)return fail('Shared market is temporarily unavailable.',503);
  await expire(db);
  const auth=request.headers.get('Authorization')??'';
  const token=/^Bearer ([a-fA-F0-9-]{32,100})$/.exec(auth)?.[1],owner=token?await hash(token):'';
  if(request.method==='GET')return await market(db,owner);
  if(request.method!=='POST')return fail('Unsupported method.',405);
  if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return fail('Invalid request origin.',403);
  const raw=await request.text();if(raw.length>850000)return fail('Request too large.',413);
  let data;try{data=JSON.parse(raw);}catch{return fail('Invalid JSON.');}
  if(data?.action==='publish'){
   const rows=data.listings;
   if(!owner)return fail('Seller access is required.',403);
   if(data.consent!==true||!Array.isArray(rows)||!rows.length||rows.length>8||new Set(rows.map(x=>x?.id)).size!==rows.length||rows.some(r=>!validListing(r)))return fail('Check products, prices, contact, pickup coordinates and consent.');
   const photo=data.photo;
   if(photo&&(!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(photo)||photo.length>700000))return fail('badFile');
   const stamp=now(),ids=rows.map(row=>row.id);
   const existing=await db.prepare('SELECT id,owner FROM q_listings WHERE id IN ('+ids.map(()=>'?').join(',')+')').bind(...ids).all();
   if(existing.results.some(r=>r.owner!==owner))return fail('Listing ID conflict.',409);
   const insert='INSERT INTO q_listings (id,owner,shop,en,ar,unit,cents,qty,place,lat,lon,phone,at,about_en,about_ar,category) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING';
   const ops=rows.map(r=>db.prepare(insert).bind(r.id,owner,r.shop.trim(),r.en.trim(),r.ar.trim(),r.unit.trim(),r.cents,r.qty,r.place.trim(),r.lat,r.lon,r.phone,stamp,clean(r.aboutEn,350)||'',clean(r.aboutAr,350)||'',clean(r.category,60)||''));
   if(photo)ops.push(db.prepare('INSERT OR IGNORE INTO q_photos SELECT id,? FROM q_listings WHERE id=? AND owner=?').bind(photo,ids[0],owner));
   await db.batch(ops);
   return response({ids},201);
  }
  if(data?.action==='order'){
   if(!idPattern.test(data.id)||!idPattern.test(data.listing)||!intval(data.qty,1,10000))return fail('Specify a listing and a positive quantity.');
   const existing=await db.prepare('SELECT id,listing,qty FROM q_orders WHERE id=?').bind(data.id).first();
   if(existing)return existing.listing===data.listing&&existing.qty===data.qty?response({id:data.id}):fail('Order ID conflict.',409);
   const sql="INSERT INTO q_orders(id,listing,qty,cents,status,at) SELECT ?,l.id,?,l.cents,'requested',? FROM q_listings l WHERE l.id=? AND l.paused=0 AND "+remaining+">=? ON CONFLICT(id) DO NOTHING";
   const insert=db.prepare(sql).bind(data.id,data.qty,now(),data.listing,data.qty);
   let row;
   if(typeof data.buyer==='string'&&idPattern.test(data.buyer)){
    const buyer=await hash(data.buyer),grower=typeof data.fromStory==='string'&&idPattern.test(data.fromStory)?data.fromStory:'';
    const source=db.prepare(`INSERT OR IGNORE INTO q_order_sources(order_id,buyer,via,is_repeat)
     SELECT o.id,?,COALESCE((SELECT g.id FROM q_growers g WHERE g.id=? AND g.owner=l.owner AND g.active=1),''),
     EXISTS(SELECT 1 FROM q_order_sources prev JOIN q_orders paid ON paid.id=prev.order_id JOIN q_listings prior ON prior.id=paid.listing
      WHERE prev.buyer=? AND paid.status='paid' AND prior.owner=l.owner AND paid.id<>o.id)
     FROM q_orders o JOIN q_listings l ON l.id=o.listing WHERE o.id=? AND o.listing=? AND o.qty=? AND changes()>0`).bind(buyer,grower,buyer,data.id,data.listing,data.qty);
    [row]=await db.batch([insert,source]);
   }else row=await insert.run();
   if(!row.meta.changes){const retried=await db.prepare('SELECT listing,qty FROM q_orders WHERE id=?').bind(data.id).first();if(!retried||retried.listing!==data.listing||retried.qty!==data.qty)return fail('That quantity is no longer available.',409);}
   return response({id:data.id},201);
  }
  if(data?.action==='inventory'){
   if(!owner||!idPattern.test(data.id))return fail('login',403);
   const row=await db.prepare("SELECT l.qty,l.paused,"+remaining+" AS available FROM q_listings l WHERE id=? AND owner=?").bind(data.id,owner).first();
   if(!row)return fail('denied',403);
   if(data.previous!=null&&data.previous!==row.available)return fail('inventoryChanged',409);
   if(!intval(data.available,0,10000)||row.qty-row.available+data.available>1000000)return fail('invalid');
   const r=await db.prepare("UPDATE q_listings AS l SET qty=qty-("+remaining+")+?,paused=? WHERE id=? AND owner=?").bind(data.available,+(data.paused===true),data.id,owner).run();
   return response({ok:!!r.meta.changes});
  }
  if(data?.action==='cancel'){
   if(!owner||!idPattern.test(data.id))return fail('login',403);
   const r=await db.prepare("UPDATE q_orders SET status='cancelled' WHERE id=? AND status='requested' AND listing IN (SELECT id FROM q_listings WHERE owner=?)").bind(data.id,owner).run();
   return r.meta.changes?response({status:'cancelled'}):fail('holdGone',409);
  }
  if(data?.action==='confirm'){
   if(!owner||!idPattern.test(data.id))return fail('Seller access is required.',403);
   const owned=await db.prepare('SELECT o.status FROM q_orders o JOIN q_listings l ON l.id=o.listing WHERE o.id=? AND l.owner=?').bind(data.id,owner).first();
   if(!owned){const present=await db.prepare('SELECT id FROM q_orders WHERE id=?').bind(data.id).first();return present?fail('This order belongs to another seller.',403):fail('holdGone',409);}if(owned.status==='paid')return response({id:data.id,status:'paid'});
   const sql="UPDATE q_orders SET status='paid',paid_at=? WHERE id=? AND status='requested' AND EXISTS (SELECT 1 FROM q_listings l WHERE l.id=q_orders.listing AND l.owner=? AND "+remaining+">=0)";
   const r=await db.prepare(sql).bind(now(),data.id,owner).run();
   if(!r.meta.changes){const recent=await db.prepare('SELECT status FROM q_orders WHERE id=?').bind(data.id).first();if(recent?.status!=='paid')return fail('There is insufficient unclaimed stock for this order.',409);}
   return response({id:data.id,status:'paid'});
  }
  return fail('Unknown market action.');
 }catch{return fail('Shared market is temporarily unavailable. Please retry.',503);}
}
