(function(){
"use strict";
const {el,esc,icon,dec,nav,metric,fact,field,load,save,notice,csv,id}=WaslUI;
const catalog=QafilahCatalog;
const locale=SiteLanguage;
const productMarkup=item=>'<bdi data-ar-text="'+esc(item.ar||locale.t(item.en))+'">'+esc(item.en)+'</bdi>';
const readUnit=i=>locale.canonical(el('unit-'+i)).trim();
// Local files and static previews cannot serve the market and AI endpoints.
const staticPreview=location.protocol==='file:'||/(^|\.)(github\.io|githack\.com)$/i.test(location.hostname);
if(staticPreview){
 const shared=el('visibility').querySelector('option[value="shared"]');
 shared.disabled=true;shared.textContent='Shared market requires the server';
 el('live-ledger').disabled=true;
 el('live-ledger').title='Start the Qafilah server to view shared orders';
}
const sample=(code,shop,en,ar,unit,price,qty,f,key)=>{const [lat,lon]=LiwaMap.pointAt(f);return {id:code,shop,en,ar,unit,price,qty,lat,lon,place:f<.1?'Mezaira’a':f>.64?'Moreeb approach':'Liwa festival road',key,sample:true,mine:false,phone:''};};
const seeds=[
 sample('example-1','Oasis date stall','Khalas dates','تمر خلاص','box',25,15,.065,'khalas'),
 sample('example-2','Um Salem’s kitchen','Arabic coffee','قهوة عربية','cup',7,22,.33,'coffee'),
 sample('example-3','Liwa palm workshop','Woven palm basket','سلة خوص','piece',65,4,.72,'basket')
];
seeds[0].grower='mezairaa';
const amount=n=>Number(n).toLocaleString('en-GB',{maximumFractionDigits:2});
const api='/api/market', localKey='qafilah-demo-v1',ownerName='qafilah-owner-v1';
let owner=load(ownerName,'');if(!/^[0-9a-f-]{32,100}$/i.test(owner)){owner=id().replaceAll('-','')+id().replaceAll('-','');save(ownerName,owner);}
const buyer=load('qafilah-buyer-v1','')||id();save('qafilah-buyer-v1',buyer);
const storyOrigin=new URLSearchParams(location.search).get('fromStory')||'';
function loadDemo(){const d=load(localKey,{});return {listings:Array.isArray(d?.listings)?d.listings:[],orders:Array.isArray(d?.orders)?d.orders:[]};}
let local=loadDemo(),remote={listings:[],orders:[],stats:{sales:0,cents:0,households:0}}, connected=false, pendingSync=false;
let saved=load('qafilah-saved-v1',[]);if(!Array.isArray(saved))saved=[];
let page='market', selected=seeds[0].id, lang='ar', map, layers, dot, watch=null, gps=null, fraction=0, filter='all', pinMap,pinMarker;
let inboxDraft=null, inboxReceipt=null, inboxOrderIds=new Set();
let drafting=[], transcriptReview='', mode=staticPreview?'demo':'shared', orderItem=null, orderId=null, recognition=null;
const pageText={
 market:['Community market · Al Dhafra','Liwa route market','Discover family-run stalls, find a pickup along the route and keep buying after the festival.','Open vendor studio','mic','studio'],
 studio:['Community market · Seller workspace','Voice to storefront','Turn an Arabic or English voice note into bilingual listings at your pickup pin.','Explore the market','map','market'],
 community:['Family market · Al Dhafra','From kitchen to customer','Visitors can unlock a shared meal, hear the grower behind a date box and order again.','Visit the vendor studio','mic','studio'],
 ledger:['Community market · Seller receipts','Community sales ledger','Track which pre-orders became paid pickups for Al Dhafra households.','Explore the market','map','market']
};
function apiHeaders(){return {'Content-Type':'application/json','Authorization':'Bearer '+owner};}
async function reviewRequest(token,action={}){
 const r=await fetch('/api/voice-draft',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,...action}),signal:AbortSignal.timeout(10000)});
 const data=await r.json();if(!r.ok)throw Error(data.error||'This private review is unavailable.');return data;
}
async function send(action){if(['confirm','cancel'].includes(action.action)&&inboxReceipt&&inboxOrderIds.has(action.id))return reviewRequest(inboxReceipt,{action:action.action,id:action.id});const r=await fetch(api,{method:'POST',headers:apiHeaders(),body:JSON.stringify(action),signal:AbortSignal.timeout(10000)});const body=await r.json();if(!r.ok)throw Error(body.error==='holdGone'?'Hold expired or unavailable.':body.error==='login'?Portal.message('login'):body.error||'The market could not save this change.');return body;}
async function sync(){
 if(staticPreview||pendingSync)return;pendingSync=true;
 try{const r=await fetch(api,{cache:'no-store',headers:apiHeaders(),signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error('offline');const d=await r.json();if(!Array.isArray(d.listings)||!Array.isArray(d.orders)||!d.stats)throw Error('offline');if(!connected&&page==='market'&&!location.hash.startsWith('#listing=')&&selected===seeds[0].id&&d.listings.some(x=>x.stock&&!x.paused))selected=d.listings.find(x=>x.stock&&!x.paused).id;remote=d;connected=true;
  if(inboxReceipt){try{const scoped=await reviewRequest(inboxReceipt,{action:'orders'});inboxOrderIds=new Set(scoped.orders.map(o=>o.id));remote.orders=[...scoped.orders,...remote.orders.filter(o=>!inboxOrderIds.has(o.id))];}catch{inboxOrderIds.clear();}}
 }
 catch{connected=false;}finally{pendingSync=false;setStatus();if(page==='market')drawMarket();if(page==='ledger')drawLedger();if(page==='community')community.refresh();}
}
function setStatus(){el('status').className='chip '+(connected?'green':'gold');el('status').innerHTML='<i class="dot"></i>'+(connected?'Shared market online':'Browser demo');}
function allListings(){
 const demo=[...local.listings,...seeds].map(l=>({...l,stock:l.paused?0:Math.max(0,l.qty-local.orders.filter(o=>o.listing===l.id&&(o.status==='paid'||ShopHeld(o))).reduce((s,o)=>s+o.qty,0))}));
 return [...remote.listings.map(l=>l.paused?{...l,stock:0}:l),...demo];
}
function current(){return allListings().find(l=>l.id===selected);}
function go(v){if(location.hash.slice(1)!==v)location.hash=v;else display(v,true);}
function display(raw,scroll=false){
 let v=raw;if(v.startsWith('listing=')){selected=decodeURIComponent(v.slice(8));v='market';}page=Object.hasOwn(pageText,v)?v:'market';nav(page);
 const [k,h,sub,bt,ico]=pageText[page];el('hero-kicker').textContent=k;el('hero-title').textContent=h;el('hero-sub').textContent=sub;el('hero-action').innerHTML=icon(ico)+esc(bt);
 el('metrics').hidden=page!=='market';if(page==='market'){drawMarket();setTimeout(()=>map?.invalidateSize(),50);}else if(page==='ledger'){drawLedger();sync();}else if(page==='community'){community.draw();community.refresh();}else if(pinMap){setTimeout(()=>pinMap.invalidateSize(),30);}
 if(page!=='studio'){cancelAnalysis();if(aiRecording||recordingStart)clearRecording();voice.stop();if(recognition)recognition.stop();}if(scroll)window.scrollTo(0,0);
}
function projection(listing){return LiwaMap.projectOnRoute([listing.lat,listing.lon]);}
function distanceAhead(l){let p=projection(l);return p.alongKm-fraction*LiwaMap.routeKm;}
function matches(l){const x=distanceAhead(l);return (!gps||gps.offRouteKm<=3)&&x>=-.05&&projection(l).offRouteKm<=2&&l.stock>0;}
function nextStops(){return allListings().filter(matches).sort((a,b)=>distanceAhead(a)-distanceAhead(b));}
function showRoute(){
 if(map)return;map=L.map('market-map',{scrollWheelZoom:false,minZoom:6,maxZoom:16});LiwaMap.add(map,{theme:'sand',route:true});layers=L.layerGroup().addTo(map);fitRoute();
 map.on('zoomend',()=>{if(page==='market')drawMap(displayList());});
}
function fitRoute(){map?.fitBounds(L.latLngBounds(LiwaMap.route),{padding:[26,24],maxZoom:12});}
function pick(v,fly=false){selected=v;drawMarket();const l=current();if(l&&fly&&map){map.panTo([l.lat,l.lon]);}}
function drawMap(list){
 showRoute();layers.clearLayers();
 // A 24 px marker can cover a different seller at the route's overview zoom.
 const groups=[];
 for(const item of list){
  if(item.stock<=0)continue;
  const point=map.latLngToLayerPoint([item.lat,item.lon]);
  const near=groups.find(g=>Math.abs(g.point.x-point.x)<27&&Math.abs(g.point.y-point.y)<27);
  if(near)near.items.push(item);
  else groups.push({point,items:[item]});
 }
 for(const {items:group} of groups){
  const l=group[0],active=group.some(item=>item.id===selected);
  const label=group.length>1?group.length+' offers · '+[...new Set(group.map(x=>x.shop))].join(', '):l.shop;
  const m=L.marker([l.lat,l.lon],{title:label,icon:L.divIcon({className:'stall-pin'+(active?' sel':''),iconSize:[24,24],iconAnchor:[12,12],html:group.length>1?String(group.length):'•'})}).addTo(layers);
  const box=document.createElement('div');
  Object.assign(box.style,{display:'grid',gap:'6px',maxHeight:'185px',overflowY:'auto'});
  for(const item of group){
   const b=document.createElement('button');b.type='button';b.className='button small';
   b.dataset.arText=(group.length>1?locale.t(item.shop)+' · ':'')+(item.ar||locale.t(item.en))+' · '+amount(item.price)+' درهم · المتبقي '+item.stock;
   b.textContent=(group.length>1?item.shop+' · ':'')+item.en+' · AED '+amount(item.price)+' · '+item.stock+' left';
   Object.assign(b.style,{whiteSpace:'normal',overflowWrap:'anywhere',height:'auto',minHeight:'40px',maxWidth:'min(245px, 56vw)'});
   b.addEventListener('click',()=>{map.closePopup();pick(item.id);});
   box.append(b);
  }
  m.bindPopup(box,{maxWidth:252});m.bindTooltip(esc(label));
  if(group.length===1)m.on('click',()=>{selected=l.id;drawStalls();drawDetail();});
 }
 if(dot)dot.remove();const pt=gps?[gps.lat,gps.lon]:LiwaMap.pointAt(fraction);dot=L.marker(pt,{interactive:false,keyboard:false,zIndexOffset:-600,title:gps?'Your approximate position':'Simulated route position',icon:L.divIcon({className:'trip-pin',iconSize:[15,15],iconAnchor:[7,7]})}).addTo(map);
}
function displayList(){let list=allListings();if(filter==='shared')return list.filter(x=>!x.sample&&!x.paused);if(filter==='ahead')return nextStops();if(filter==='saved')list=list.filter(l=>saved.includes(l.id));if(filter==='mine')list=list.filter(l=>l.mine);return list;}
function itemIcon(l){return /coffee|قهوة/.test(l.en.toLowerCase()+' '+l.ar)?'coffee':/basket|craft/.test(l.en.toLowerCase())?'basket':'palm';}
function drawStalls(){const list=displayList();el('count').textContent=list.length+' listings';el('stalls').innerHTML=list.length?list.map(l=>'<button class="pick '+(l.id===selected?'selected':'')+'" data-listing="'+esc(l.id)+'" aria-pressed="'+(l.id===selected)+'"><span class="sym '+(itemIcon(l)==='palm'?'':'gold')+'">'+icon(itemIcon(l))+'</span><span><strong>'+productMarkup(l)+'</strong><small>'+esc(l.shop)+' · '+(l.sample?'Demo':'Market')+'</small></span><span class="end">'+amount(l.price)+'<small>AED</small></span></button>').join(''):'<p class="empty">No listings match this view.</p>';}
function drawDetail(){
 const l=filter==='shared'&&current()?.sample?null:current();if(!l){el('detail').innerHTML='<p class="empty">Select an available listing.</p>';return;}
 const dirs='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(l.lat+','+l.lon);
 el('detail').innerHTML='<div class="detail-card">'+(seller.thumb(l)||(l.sample&&l.key==='khalas'?'<img src="media/dates.webp" alt="Sample box of Khalas dates">':'<span class="sym gold">'+icon(itemIcon(l))+'</span>'))+'<div><div class="kicker">'+(l.sample?(l.mine?'Demo · This browser only':'Demo stall'):'Shared market · Visible to visitors')+'</div><h3>'+esc(l.shop)+'</h3><p>'+productMarkup(l)+' <span class="detail-ar" lang="ar">· '+esc(l.ar)+'</span></p></div><div class="price">AED '+amount(l.price)+'<br><small class="hint">per '+esc(l.unit)+'</small></div></div>'+seller.description(l)+'<div class="line"></div><p class="description">'+icon('pin')+' '+esc(l.place)+' · '+esc(l.lat.toFixed(5))+', '+esc(l.lon.toFixed(5))+' · '+esc(l.stock)+' available</p><div class="detail-actions"><button class="button primary" type="button" data-order="1" '+(!l.stock?'disabled':'')+'>'+(l.stock?icon('wa')+'WhatsApp pre-order':l.paused?'Paused':'Sold out')+'</button><a class="button" href="'+dirs+'" rel="noreferrer" target="_blank">'+icon('compass')+'Directions</a><button class="button small" type="button" data-save="1">'+(saved.includes(l.id)?'Saved for later':'Save for later')+'</button></div>';
}
function drawMarket(){
 const list=allListings(), shared=remote.stats;el('metrics').innerHTML=metric('Market listings',list.filter(l=>l.stock>0).length,'',list.filter(l=>l.sample).length+' demo listings included','store')+metric('Upcoming stops',new Set(nextStops().map(x=>x.lat.toFixed(5)+','+x.lon.toFixed(5))).size,'','Along your selected route','route')+metric('Confirmed pickups',shared.sales,'','Shared market receipts','orders')+metric('Direct seller receipts',amount(shared.cents/100),'AED','Seller-confirmed payments','wallet');
 drawStalls();drawMap(displayList());drawDetail();
 el('trip-caption').textContent=(gps?'GPS position':'Simulated position')+' · '+amount(Math.round(fraction*LiwaMap.routeKm*10)/10)+' of '+LiwaMap.routeKm.toFixed(1)+' km';
 let next=nextStops()[0];el('prompt').textContent=gps&&gps.offRouteKm>3?'Your position is outside this festival corridor. Move the slider to preview the route.':next?next.shop+' is about '+Math.max(0,distanceAhead(next)).toFixed(1)+' km ahead. Estimated '+Math.max(1,Math.ceil(Math.max(0,distanceAhead(next))/40*60))+' min at 40 km/h.':'No available stops ahead on this route.';
}
function stopGPS(){if(watch!==null)navigator.geolocation?.clearWatch(watch);watch=null;gps=null;el('position').innerHTML=icon('pin')+'Use my location';}
el('position').onclick=()=>{if(watch!==null){stopGPS();drawMarket();return;}if(!navigator.geolocation){notice('GPS is unavailable. Use the trip preview slider.');return;}el('position').innerHTML=icon('pin')+'Stop location';watch=navigator.geolocation.watchPosition(p=>{const point=[p.coords.latitude,p.coords.longitude],proj=LiwaMap.projectOnRoute(point);gps={lat:point[0],lon:point[1],...proj};fraction=proj.fraction;el('trip').value=Math.round(fraction*100);if(page==='market')drawMarket();},()=>{stopGPS();notice('Location is unavailable. The route slider works without GPS.');},{maximumAge:60000,timeout:12000,enableHighAccuracy:false});};
el('trip').oninput=e=>{stopGPS();fraction=Number(e.target.value)/100;drawMarket();};el('filter').onchange=e=>{filter=e.target.value;const match=displayList();if(match.length&&!match.some(l=>l.id===selected))selected=match[0].id;drawMarket();};el('route-reset').onclick=fitRoute;
el('stalls').onclick=e=>{const b=e.target.closest('[data-listing]');if(b)pick(b.dataset.listing,true);};
el('detail').onclick=e=>{if(e.target.closest('[data-order]')){openOrder();return;}if(e.target.closest('[data-save]')){saved=saved.includes(selected)?saved.filter(s=>s!==selected):[...saved,selected];save('qafilah-saved-v1',saved);drawMarket();}};
function setLang(v){lang=v;el('ar-mode').classList.toggle('active',v==='ar');el('en-mode').classList.toggle('active',v==='en');el('sample-audio').src='media/vendor-'+v+'.mp3';el('transcript').placeholder=v==='ar'?'عندي تمر خلاص في مزيرعة…':'I have 15 boxes of Khalas dates…';}
el('ar-mode').onclick=()=>setLang('ar');el('en-mode').onclick=()=>setLang('en');
let draftSource='';
function checkSource(){
 const stale=!el('listing-form').hidden&&(recordingStart||!!aiRecording||!!recordedAudio||!!activeAnalysis||draftSource!==el('transcript').value.trim());
 el('draft-outdated').hidden=!stale;
 el('publish-listing').disabled=stale;
 el('voice-publish').disabled=stale||el('listing-form').hidden;
 return !stale;
}
function returnToOffer(){
 const target=el('studio-input');
 target.scrollIntoView({block:'start'});el('transcript').focus({preventScroll:true});
}
el('update-offer').onclick=returnToOffer;
el('create-offer').onclick=returnToOffer;
el('restore-offer').onclick=()=>{
 cancelAnalysis();clearRecording();el('transcript').value=draftSource;checkSource();
 statusAI('Current draft kept. Review it before publishing.');
};
function reviewFields(){
 const form=el('listing-form');
 if(form.hidden)return;
 const fields=[];
 function check(id,label){
  const input=el(id);
  const missing=!input.value.trim()||!input.validity.valid||
    (id==='phone'&&!/^[1-9]\d{7,14}$/.test(input.value.replace(/[\s()+-]/g,'').replace(/^00/,'')));
  input.dataset.needed=String(missing);
  if(missing)fields.push({id,label});
 }
 drafting.forEach((_,i)=>{
  const prefix=drafting.length>1?'Item '+(i+1)+' · ':'';
  for(const [id,label] of [['en','English name'],['ar','Arabic name'],['qty','Quantity'],['price','Unit price'],['unit','Unit']])check(id+'-'+i,prefix+label);
 });
 check('shop','Stall name');check('place','Pickup location');
 check('lat','Latitude');check('lon','Longitude');
 if(el('visibility').value==='shared'){
  check('phone','WhatsApp number');
  if(!el('consent').checked)fields.push({id:'consent',label:'Permission to publish'});
 }
 const summary=el('draft-check'),title=document.createElement('strong');
 summary.className='note mt'+(fields.length?' gold':'');
 title.textContent=fields.length?'Review '+fields.length+' missing or invalid '+(fields.length===1?'field':'fields'):'All required fields filled';
 summary.replaceChildren(title);
 if(fields.length){
  const links=document.createElement('div');links.className='gap-links';
  for(const {id,label} of fields){
   const go=document.createElement('button');go.type='button';go.textContent=label;
   go.onclick=()=>{el(id).focus({preventScroll:true});el(id).scrollIntoView({block:'center'});};
   links.append(go);
  }
  summary.append(links);
 }else summary.append('Confirm the prices and pickup pin before publishing.');
 el('see-draft').textContent=fields.length?'Review draft · '+fields.length+' to check':'Review completed draft';
 el('see-draft').hidden=false;
}
function usePin(lat,lon,source){
 const valid=Number.isFinite(lat)&&lat>=22&&lat<=25&&Number.isFinite(lon)&&lon>=51&&lon<=55;
 el('lat').value=valid?lat:'';el('lon').value=valid?lon:'';
 el('pin-source').textContent=valid?source:'Choose a pickup pin on the map or enter its coordinates.';
 if(pinMap&&pinMarker){
  if(valid){
   pinMarker.setLatLng([lat,lon]).addTo(pinMap);
   if(!el('pin-map').hidden)pinMap.panTo([lat,lon],{animate:false});
  }else pinMarker.remove();
 }
}
function setDraft(result,origin='Local catalogue'){
 cancelAnalysis();clearRecording();voice.stop();el('sample-audio').pause();
 el('voice-ar').textContent='راجعي العرض قبل النشر';
 el('voice-en').setAttribute('data-start','');el('voice-en').textContent='Select “Read my draft aloud” to review this offer.';
 el('voice-indicator').textContent='';
 el('voice-text').value='';
 el('phone').value='';
 seller.reset(origin==='WhatsApp');
 if(origin!=='Sample'&&origin!=='WhatsApp'){
 el('visibility').value=Portal.account.user&&connected?'shared':'sample';el('visibility').dispatchEvent(new Event('change'));
 }
 if(origin==='Sample'){
  el('visibility').value='sample';
  el('visibility').dispatchEvent(new Event('change'));
 }
 inboxDraft=null;
 drafting=result.items.length?result.items.map(x=>({...x,id:id()})):[{id:id(),en:'',ar:'',unit:'',qty:null,price:null}];
 transcriptReview=result.unmatchedText||'';
 el('shop').value=result.shop||(origin==='WhatsApp'?'':Portal.account.user?.name||'');
 el('consent').checked=false;
 el('place').value=result.place||'';
 locale.preset(el('shop'),origin==='Sample'?result.shop:'');
 locale.preset(el('place'),result.place);
 usePin(result.lat,result.lon,result.placeKey==='pin'?'Pin from the offer. Check the exact point.':result.verifiedPin?'Seller-supplied pickup pin.':'Suggested landmark. Check the exact pickup pin.');
 el('draft-items').innerHTML=drafting.map((it,i)=>'<div class="draft-card"><h4>Product '+(i+1)+'</h4><div class="formgrid">'+
  field('English name','en-'+i,it.en,'text','required maxlength="90"')+
  field('Arabic name','ar-'+i,it.ar,'text','required maxlength="90" dir="auto" lang="ar"')+
  field('Quantity available','qty-'+i,it.qty??'','number','required min="1" max="10000" step="1"')+
  field('Price per unit (AED)','price-'+i,it.price??'','number','required min=".01" max="100000" step=".01"')+
  field('Unit','unit-'+i,it.unit??'','text','required maxlength="24"')+
  '</div><div class="meta" id="price-help-'+i+'"></div></div>').join('');
 drafting.forEach((item,i)=>{
  locale.preset(el('unit-'+i),item.unit);
  const help=el('price-help-'+i),price=el('price-'+i);
  function priceNote(){
   const qty=Number(el('qty-'+i).value);
   const suggestion=item.key?catalog.suggestPrice(item.key,qty,readUnit(i)):null;
   if(price.value!==''){
    help.textContent=item.price!=null&&Number(price.value)===item.price?'Price from the offer. Verify before publishing.':'Review this unit price before publishing.';
   }else if(suggestion!=null){
    const use=document.createElement('button');use.type='button';use.className='button small price-choice';
    use.textContent='Use suggested AED '+suggestion;
    use.onclick=()=>{price.value=suggestion;price.dispatchEvent(new Event('input',{bubbles:true}));price.focus();};
    help.replaceChildren('Price missing. The catalogue suggests a price you can edit. ',use);
   }else help.textContent='Enter the price for one unit in AED.';
  }
  for(const key of ['price','qty','unit'])el(key+'-'+i).addEventListener('input',priceNote);
  priceNote();
 });
 el('draft-count').textContent=origin+' · '+drafting.length+(drafting.length===1?' item':' items');
 el('voice-state').textContent=origin;
 el('draft-empty').hidden=true;el('listing-form').hidden=false;el('studio-error').hidden=true;
 el('draft-note').textContent=transcriptReview?'Check any wording the catalogue could not match — '+transcriptReview:'Your offer stays a draft until you publish it.';
 draftSource=el('transcript').value.trim();voice.enable();reviewFields();checkSource();
}
el('see-draft').onclick=()=>{el('draft-wrap').focus({preventScroll:true});el('draft-wrap').scrollIntoView({block:'start'});};
el('place').oninput=()=>{
 const known=catalog.pickup(el('place').value);
 usePin(known.lat,known.lon,known.placeKey==='pin'?'Pin from the offer.':'Suggested landmark. Check the exact pickup pin.');
};
for(const name of ['lat','lon'])el(name).addEventListener('input',()=>{
 const lat=el('lat').valueAsNumber,lon=el('lon').valueAsNumber;
 if(el('lat').validity.valid&&el('lon').validity.valid)usePin(lat,lon,'Manually entered pickup pin.');
 else {pinMarker?.remove();el('pin-source').textContent='Check both coordinates or choose a point on the map.';}
});
el('listing-form').addEventListener('input',()=>{cancelAnalysis();reviewFields();});
function parse(sample=false){
 const transcript=el('transcript').value.trim();
 if(!transcript){notice('Enter a transcript or play the example voice note.');return;}
 const parsed=catalog.parse(transcript);
 if(sample)parsed.shop='Mezaira’a family stall';
 setDraft(parsed,sample?'Sample':'Local catalogue');
 el('voice-state').textContent=sample?'Example transcript':'Local catalogue';
 statusAI(sample?'Sample loaded. Check the bilingual listings.':parsed.items.length?'Local catalogue match. Review the filled fields.':'No catalogue match. Complete the form manually or use configured AI.');
}
el('simulate-note').onclick=()=>{
 el('transcript').value=lang==='ar'?catalog.sampleAr:catalog.sampleEn;parse(true);
 el('sample-audio').currentTime=0;el('sample-audio').play().catch(()=>{});
};
el('parse-note').onclick=()=>parse(false);
el('manual').onclick=()=>{setDraft({items:[]},'Manual entry');statusAI('Enter the product and pickup details in the draft.');};
let aiRecording=null,recordedAudio=null,previewURL='',aiAvailable=false,activeAnalysis=null;
let recordingStart=false,recordingGeneration=0;
const transcriptInput=el('transcript');
function statusAI(message,error=false){
 el('ai-status').textContent=message;el('ai-status').dataset.error=String(error);
}
function aiControls(){
 checkSource();
 const audio=!!recordedAudio, waiting=!!activeAnalysis, busy=!!aiRecording||recordingStart;
 el('ai-tools').hidden=el('ai-analyze').hidden=!aiAvailable;
 el('ai-clear').hidden=!audio;
 el('ai-analyze').disabled=busy||waiting;
 el('ai-record').disabled=recordingStart||waiting;
 el('ai-audio').disabled=busy||waiting;
 el('parse-note').disabled=busy||waiting||audio;
 el('record-note').disabled=busy||waiting;
 el('ai-analyze').textContent=waiting?'Analyzing…':audio?'Analyze recording with AI':'Analyze with AI';
 el('parse-note').className=aiAvailable?'button soft':'button primary';
 el('parse-note').textContent=aiAvailable?'Use local catalogue':'Build listing draft';
}
async function checkAI(){
 const retry=el('ai-retry');
 retry.disabled=true;
 let server=false;
 try{
  if(!staticPreview){
   const response=await fetch('/api/analyze',{cache:'no-store',signal:AbortSignal.timeout(5200)});
   if(response.ok&&(response.headers.get('content-type')||'').includes('application/json')){
    const data=await response.json();server=typeof data.available==='boolean';aiAvailable=data.available===true;
   }
  }
 }catch{aiAvailable=false;}
 retry.disabled=false;
 el('ai-reconnect').hidden=aiAvailable||!server;
 el('ai-mode').className='chip '+(aiAvailable?'green':'gold');
 el('ai-mode').textContent=aiAvailable?'AI configured':'Local catalogue';
 if(!aiAvailable){
  statusAI(server?'AI is off on this server. Use the local catalogue or configure the server key.':'Local demo. Try the sample or type a familiar product. AI and audio uploads require the Qafilah server.');
 }else statusAI('Choose AI for a new offer or match familiar products locally.');
 aiControls();
}
el('ai-retry').onclick=checkAI;
function cancelAnalysis(){
 if(activeAnalysis){activeAnalysis.abort();activeAnalysis=null;statusAI('Analysis cancelled. Your latest changes are intact.');aiControls();}
}
function clearRecording(){
 recordingGeneration++;
 if(aiRecording){
  if(aiRecording.state!=='inactive')aiRecording.stop();
  aiRecording.stream.getTracks().forEach(t=>t.stop());aiRecording=null;
 }
 recordingStart=false;el('ai-record').textContent='Record voice for AI';
 recordedAudio=null;el('ai-audio').value='';
 const preview=el('ai-preview');
 if(previewURL){preview.pause();preview.removeAttribute('src');preview.load();URL.revokeObjectURL(previewURL);previewURL='';}
 preview.hidden=true;aiControls();
}
function chooseRecording(blob){
 if(!blob?.size||blob.size>12*1024*1024){
  clearRecording();statusAI('Select a non-empty recording up to 12 MB.',true);return;
 }
 recordedAudio=blob;previewURL=URL.createObjectURL(blob);
 el('ai-preview').src=previewURL;el('ai-preview').hidden=false;
 statusAI('Recording selected. Listen to it or remove it to use the text instead.');aiControls();
}
el('ai-audio').onchange=()=>{
 const file=el('ai-audio').files[0];
 if(file){clearRecording();chooseRecording(file);}
};
el('ai-clear').onclick=()=>{cancelAnalysis();clearRecording();statusAI('Recording removed. You can analyze the text now.');};
transcriptInput.addEventListener('input',()=>{
 cancelAnalysis();checkSource();
 if(recordedAudio){clearRecording();statusAI('Recording removed. Your edited text will be used.');}
 else if(aiAvailable)statusAI('Choose AI or the local catalogue to update your draft.');
});
el('ai-record').onclick=async()=>{
 if(aiRecording){if(aiRecording.state==='recording')aiRecording.stop();return;}
 if(!aiAvailable||recordingStart||activeAnalysis)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){statusAI('Upload a recording or type the offer on this browser.');return;}
 clearRecording();const generation=recordingGeneration;
 recordingStart=true;aiControls();let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(generation!==recordingGeneration){stream.getTracks().forEach(t=>t.stop());return;}
  const chunks=[],recorder=new MediaRecorder(stream);aiRecording=recorder;
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  recorder.onerror=()=>{clearRecording();statusAI('The recording failed. Try uploading a voice note.',true);};
  recorder.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop());
   if(generation!==recordingGeneration)return;
   aiRecording=null;el('ai-record').textContent='Record voice for AI';
   chooseRecording(new Blob(chunks,{type:recorder.mimeType||'audio/webm'}));
  };
  el('sample-audio').pause();voice.stop();
  recorder.start();el('ai-record').textContent='Stop recording';statusAI('Recording your offer…');
 }catch{
  stream?.getTracks().forEach(t=>t.stop());aiRecording=null;
  statusAI('Microphone unavailable. Upload a voice note or type an offer.',true);
 }finally{if(generation===recordingGeneration){recordingStart=false;aiControls();}}
};
el('ai-analyze').onclick=async()=>{
 if(Portal.online&&!Portal.account.user)return Portal.open();
 if(!aiAvailable||aiRecording||recordingStart||activeAnalysis)return;
 const audio=recordedAudio,transcript=transcriptInput.value.trim();
 if(!audio&&!transcript){statusAI('Record, upload or type an offer first.',true);transcriptInput.focus();return;}
 const request=new AbortController();activeAnalysis=request;aiControls();
 const timeout=setTimeout(()=>request.abort(),85000);
 statusAI(audio?'Transcribing your recording and preparing a draft…':'Preparing a bilingual draft…');
 el('sample-audio').pause();voice.stop();
 try{
  const form=new FormData();
  if(audio)form.set('audio',audio,'seller-note.'+(audio.name?.split('.').pop()||'webm'));
  else form.set('transcript',transcript);
  const response=await fetch('/api/analyze',{method:'POST',body:form,signal:request.signal});
  const data=await response.json().catch(()=>null);
  if(activeAnalysis!==request)return;
  if(!response.ok||!data?.draft?.items?.length||typeof data.transcript!=='string'){
   if(data?.transcript&&audio){transcriptInput.value=data.transcript;clearRecording();}
   statusAI(data?.error||'No complete AI draft returned. Try the local catalogue.',true);
   if([401,403,404,503].includes(response.status))el('ai-reconnect').hidden=false;
   return;
  }
  activeAnalysis=null;
  const draft=catalog.fromAnalysis(data.transcript,data.draft);
  transcriptInput.value=data.transcript;
  setDraft(draft,'AI draft');
  el('voice-state').textContent='AI draft ready';
  statusAI('Review the draft. You can edit all products and the pickup pin.');
  voice.speak();
 }catch(error){
  if(activeAnalysis===request)statusAI(request.signal.aborted?'AI timed out. Retry or use the local catalogue.':'Could not reach the AI service. Retry or use the local catalogue.',true);
 }finally{
  clearTimeout(timeout);if(activeAnalysis===request)activeAnalysis=null;aiControls();
 }
};
window.addEventListener('pagehide',()=>{cancelAnalysis();clearRecording();});
checkAI();
el('record-note').onclick=()=>{
 if(recognition){recognition.stop();return;}const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){notice('This browser has no speech recognition. Type a transcript or play the sample.');el('transcript').focus();return;}
 const r=new SR();r.lang=lang==='ar'?'ar-AE':'en-US';r.interimResults=false;r.continuous=false;recognition=r;el('voice-state').textContent='Listening…';el('record-note').innerHTML=icon('mic')+'Stop recording';
 r.onresult=e=>{const t=Array.from(e.results,x=>x[0].transcript).join(' ').trim();el('transcript').value=t;if(t){parse();voice.reviewRecording();}};
 r.onerror=e=>{el('voice-state').textContent='Microphone unavailable';notice('Speech recognition could not finish ('+e.error+'). You can type the transcript.');};
 r.onend=()=>{recognition=null;el('record-note').innerHTML=icon('mic')+'Use microphone';if(['Listening…',locale.t('Listening…')].includes(el('voice-state').textContent))el('voice-state').textContent='Recording ended';};
 try{r.start();}catch{recognition=null;el('record-note').innerHTML=icon('mic')+'Use microphone';el('voice-state').textContent='Microphone unavailable';notice('Microphone access is unavailable.');}
};
el('set-pin').onclick=()=>{
 const container=el('pin-map');container.hidden=!container.hidden;if(container.hidden)return;
 const lat=el('lat').valueAsNumber,lon=el('lon').valueAsNumber;
 const pinned=Number.isFinite(lat)&&Number.isFinite(lon)&&el('lat').validity.valid&&el('lon').validity.valid;
 const pos=pinned?[lat,lon]:[23.1445,53.77694];
 if(!pinMap){
  pinMap=L.map(container,{scrollWheelZoom:false});LiwaMap.add(pinMap,{theme:'sand',route:true});
  pinMarker=L.circleMarker(pos,{radius:7,weight:2,color:'#fff',fillColor:'#21644a',fillOpacity:1});
  pinMap.on('click',e=>{
   cancelAnalysis();usePin(+e.latlng.lat.toFixed(5),+e.latlng.lng.toFixed(5),'Pickup point chosen on the map.');reviewFields();
  });
 }
 if(pinned)pinMarker.setLatLng(pos).addTo(pinMap);else pinMarker.remove();
 pinMap.setView(pos,pinned?12:10);setTimeout(()=>pinMap.invalidateSize(),30);
};
el('visibility').onchange=()=>{const live=el('visibility').value==='shared';el('phone-field').hidden=el('consent-field').hidden=!live;el('phone').required=el('consent').required=live;reviewFields();};
function studioError(message){el('studio-error').textContent=message;el('studio-error').hidden=false;}

el('listing-form').onsubmit=async e=>{
 e.preventDefault();if(!checkSource()){notice('Update the draft or keep the previous one before publishing.');return;}let live=el('visibility').value==='shared',btn=el('publish-listing');if(btn.disabled)return;el('studio-error').hidden=true;
 const shop=locale.canonical(el('shop')).trim(),place=locale.canonical(el('place')).trim(),lat=Number(el('lat').value),lon=Number(el('lon').value),phone=el('phone').value.replace(/[\s()+-]/g,'').replace(/^00/,'');
 if(live&&!inboxDraft&&!Portal.account.user&&Portal.online){Portal.open();return;}
 if(live&&(!connected||!el('consent').checked||!/^[1-9]\d{7,14}$/.test(phone))){studioError(connected?'Enter your full international WhatsApp number and approve publication.':'Shared service is unavailable. Try again later or choose a browser demo.');return;}
 const items=drafting.map((d,i)=>({id:d.id,key:d.key,grower:!live?d.grower:undefined,shop,place,lat,lon,phone:live?phone:'',en:el('en-'+i).value.trim(),ar:el('ar-'+i).value.trim(),unit:readUnit(i),qty:+el('qty-'+i).value,price:+el('price-'+i).value,cents:Math.round(+el('price-'+i).value*100),mine:true,sample:!live}));
 if(!seller.prepare(items[0],live))return;
 if(items.some(x=>!x.en||!x.ar||!x.unit)||!shop||!place){studioError('Complete the stall, pickup and both product names.');return;}
 btn.disabled=true;try{
  if(live){
   if(inboxDraft){const done=await reviewRequest(inboxDraft.token,{action:'publish',version:inboxDraft.version,consent:true,listings:items,removePhoto:!seller.photo});items.forEach((x,i)=>x.id=done.ids[i]);inboxReceipt=inboxDraft.token;inboxDraft=null;}
   else{await send({action:'publish',listings:items,consent:true,photo:seller.photo});}mode='shared';await sync();
  }
  else{mode='demo';local=loadDemo();const added=items.filter(x=>!local.listings.some(l=>l.id===x.id));const changed={...local,listings:[...added,...local.listings]};if(!save(localKey,changed))throw Error('Browser storage could not save this demo.');local=changed;}
  seller.reset();selected=items[0].id;filter='all';el('filter').value='all';el('listing-form').hidden=true;el('draft-empty').hidden=false;el('draft-count').textContent='Draft';checkSource();el('see-draft').hidden=true;el('sample-audio').pause();go('market');notice(live?'Published to the shared market. Visitors can see your listings.':'Saved to this browser only. Other visitors cannot see your demo listings.');
 }catch(err){studioError(err.message);}finally{btn.disabled=false;}
};
function openOrder(){
 if(el('hold-notice'))el('hold-notice').hidden=true;
 const l=current();if(!l?.stock)return;orderItem=l;orderId=id();el('order-name').dataset.arText=l.ar||locale.t(l.en);el('order-name').textContent=l.en;el('order-info').textContent=l.shop+' · AED '+amount(l.price)+' per '+l.unit+' · '+l.stock+' available';el('order-qty').value=1;el('order-qty').max=l.stock;el('order-qty').readOnly=false;el('prepare-order').hidden=false;el('prepare-order').disabled=false;el('wa-ready').hidden=true;el('order-note').textContent=l.sample?'Demo pre-order. WhatsApp will let you choose a recipient.':'The prefilled message opens a chat with this seller. Review and send it in WhatsApp.';el('order-dialog').showModal();
}
el('close-order').onclick=()=>el('order-dialog').close();
el('order-form').onsubmit=async e=>{
 e.preventDefault();const l=orderItem,qty=+el('order-qty').value,btn=el('prepare-order');if(!l||btn.hidden||btn.disabled)return;btn.disabled=true;
 try{
  if(l.sample){local=loadDemo();const a=allListings().find(x=>x.id===l.id);if(!a||qty>a.stock)throw Error('That quantity is unavailable.');const attributed=!!l.grower&&storyOrigin===l.grower;const entry={id:orderId,listing:l.id,buyer,grower:l.grower||'',fromStory:attributed,repeat:attributed&&local.orders.some(o=>o.status==='paid'&&o.buyer===buyer&&o.grower===l.grower),qty,total:qty*l.price,shop:l.shop,en:l.en,ar:l.ar,at:new Date().toISOString(),status:'requested'};if(!local.orders.some(o=>o.id===orderId)){const fresh={...local,orders:[entry,...local.orders]};if(!save(localKey,fresh))throw Error('Browser storage is unavailable.');local=fresh;}mode='demo';}
  else{await send({action:'order',id:orderId,listing:l.id,qty,buyer,fromStory:storyOrigin});await sync();mode='shared';}
  const message=locale.rtl()?'مرحبًا '+locale.t(l.shop)+'، أودّ طلب '+qty+' × '+(l.ar||locale.t(l.en))+' مسبقًا بمبلغ '+amount(qty*l.price)+' درهم. الاستلام في '+locale.t(l.place)+' ('+l.lat+', '+l.lon+'). رقم الطلب في قافلة '+orderId.slice(0,8)+'. يرجى تأكيد التوفّر.':'Hello '+l.shop+'! I would like to pre-order '+qty+' × '+l.en+' ('+l.ar+') for AED '+amount(qty*l.price)+'. Pickup: '+l.place+' ('+l.lat+', '+l.lon+'). Qafilah reference '+orderId.slice(0,8)+'. Please confirm availability.';
  el('wa-link').href='https://wa.me/'+(l.sample?'':l.phone)+'?text='+encodeURIComponent(message);el('wa-hint').textContent=l.sample?'Recipient picker for this example. No seller phone is assigned.':'Addressed to the WhatsApp contact this seller provided.';el('wa-ready').hidden=false;if(el('hold-notice'))el('hold-notice').hidden=false;btn.hidden=true;el('order-qty').readOnly=true;el('order-note').textContent='Pre-order prepared · AED '+amount(qty*l.price)+'. The seller can confirm the final pickup in the sales ledger.';
 }catch(err){el('order-note').textContent=err.message;}finally{btn.disabled=false;}
};
function ledgerOrders(){return (mode==='demo'?local.orders:remote.orders).map(o=>o.status==='requested'&&!ShopHeld(o)?{...o,status:'expired'}:o);}
function drawLedger(){
 el('live-ledger').classList.toggle('active',mode==='shared');el('demo-ledger').classList.toggle('active',mode==='demo');const orders=ledgerOrders(),r=orders.filter(o=>o.status==='paid'),demo=mode==='demo';
 const value=demo?r.reduce((s,o)=>s+o.total,0):remote.stats.cents/100;
 el('income').innerHTML='<div class="amount">AED '+amount(value)+'</div><p class="description">'+(demo?'Demo receipts on this device':remote.stats.sales+(remote.stats.sales===1?' paid pickup across ':' paid pickups across ')+remote.stats.households+(remote.stats.households===1?' seller account':' seller accounts'))+'</p>';
 const attributed=demo?{cents:r.filter(o=>o.fromStory).reduce((n,o)=>n+o.total*100,0),repeatCents:r.filter(o=>o.fromStory&&o.repeat).reduce((n,o)=>n+o.total*100,0)}:remote.attribution||{};
 el('income').innerHTML+=fact('Paid pickups from grower labels','AED '+amount((attributed.cents||0)/100))+fact('From recognised returning buyers','AED '+amount((attributed.repeatCents||0)/100))+'<p class="hint">A return is recognised on the same browser after a previous paid pickup from this grower.</p>';
 el('order-list').innerHTML=orders.length?orders.map(o=>'<div class="receipt"><div class="actions"><div><strong>'+productMarkup({en:o.en,ar:o.ar||allListings().find(x=>x.id===o.listing)?.ar})+'</strong><p class="hint">'+esc(o.shop)+' · '+o.qty+(o.qty===1?' unit · Ref ':' units · Ref ')+esc(o.id.slice(0,8))+'</p></div><b>AED '+amount(o.total)+'</b></div><div class="actions mt"><span class="chip '+(o.status==='paid'?'green':'gold')+'">'+(o.status==='paid'?'Paid pickup':o.status==='requested'?'Requested':o.status==='expired'?'Expired':'Cancelled')+'</span>'+(o.status!=='requested'?'':seller.hold(o)+'<button class="button small" type="button" data-confirm="'+esc(o.id)+'">Confirm paid pickup</button>')+'</div></div>').join(''):'<p class="empty">'+(demo?'Prepare a pre-order from a demo stall to try its receipt flow.':'Your shared orders appear here after you sign in. Confirm only after payment and pickup.')+'</p>';
 el('export').disabled=!r.length;seller.ledger();
}
el('order-list').onclick=async e=>{
 const b=e.target.closest('[data-confirm],[data-cancel]');if(!b)return;const cancel=!!b.dataset.cancel,oid=b.dataset.confirm||b.dataset.cancel;b.disabled=true;
 try{if(mode==='demo'){local=loadDemo();const order=local.orders.find(o=>o.id===oid);const l=allListings().find(x=>x.id===order?.listing);if(!order||!l)throw Error('Order unavailable.');if(order.status!=='paid'){if(!ShopHeld(order))throw Error('Hold expired or unavailable.');const changed={...local,orders:local.orders.map(o=>o.id===oid?{...o,status:cancel?'cancelled':'paid',paidAt:cancel?null:new Date().toISOString()}:o)};if(!save(localKey,changed))throw Error('Browser storage is unavailable.');local=changed;}}
 else{await send({action:cancel?'cancel':'confirm',id:oid});await sync();}drawLedger();notice(cancel?'Hold released.':'Paid pickup recorded.');}catch(err){notice(err.message);}finally{b.disabled=false;}
};
el('live-ledger').onclick=()=>{mode='shared';drawLedger();sync();};el('demo-ledger').onclick=()=>{mode='demo';drawLedger();};el('export').onclick=()=>csv('qafilah-'+mode+'-receipts.csv',[locale.rtl()?['المرجع','البسطة','المنتج','الكمية','الإجمالي بالدرهم','وقت الدفع بالتوقيت العالمي']:['reference','stall','product','quantity','gross AED','paid UTC'],...ledgerOrders().filter(o=>o.status==='paid').map(o=>[o.id,locale.local(o.shop),locale.rtl()?(o.ar||allListings().find(x=>x.id===o.listing)?.ar||locale.t(o.en)):o.en,o.qty,o.total,o.paidAt])]);
el('hero-action').onclick=()=>go(pageText[page][5]);document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>go(b.dataset.view));window.addEventListener('hashchange',()=>display(location.hash.slice(1),true));window.addEventListener('storage',e=>{if(e.key===localKey){local=loadDemo();if(page==='market')drawMarket();if(page==='ledger')drawLedger();}});window.addEventListener('pagehide',stopGPS);
window.addEventListener('qafilah:review',event=>{
 const d=event.detail, parsed=catalog.parse(d.transcript);el('transcript').value=d.transcript;
 const aiItems=d.draft?.items?.filter(x=>x&&typeof x.en==='string'&&typeof x.ar==='string').slice(0,8);
 if(aiItems?.length){parsed.items=aiItems.map(x=>({en:x.en,ar:x.ar,unit:x.unit||'',qty:x.qty,price:x.price,suggested:null}));if(!parsed.place&&d.draft?.place)parsed.place=d.draft.place;}
 if(d.review?.state==='closed'){inboxDraft=null;el('listing-form').hidden=true;el('draft-empty').hidden=false;notice('This draft was closed. Open the latest WhatsApp review link.');return;}
 if(d.review?.state==='published'){inboxReceipt=d.privateToken;inboxDraft=null;mode='shared';go('ledger');sync();notice('Your offer is published. This private link can manage its pickups.');return;}
 if(d.review){parsed.lat=d.review.lat;parsed.lon=d.review.lon;if(d.draft?.place)parsed.place=d.draft.place;}
 parsed.shop=d.draft?.shop||parsed.shop;parsed.verifiedPin=!!d.review;setDraft(parsed,'WhatsApp');seller.inbox(d.photo);if(d.review&&d.privateToken){inboxDraft={token:d.privateToken,version:d.review.version};el('consent').checked=false;}
 el('phone').value=d.phone||'';el('visibility').value='shared';el('visibility').dispatchEvent(new Event('change'));el('voice-state').textContent='WhatsApp draft received';
});
const voice=QafilahVoice({setDraft,getItems:()=>el('listing-form').hidden?[]:drafting.map((d,i)=>({en:el('en-'+i).value,ar:el('ar-'+i).value,qty:el('qty-'+i).value?Number(el('qty-'+i).value):null,price:el('price-'+i).value?Number(el('price-'+i).value):null,unit:readUnit(i)}))});
const community=QafilahCommunity({headers:apiHeaders,online:()=>connected});
window.addEventListener('pagehide',()=>voice.stop());
const seller=SellerDesk({
 get mode(){return mode;},get page(){return page;},get local(){return local;},get remote(){return remote;},get canPublish(){return !!inboxDraft;},
 allListings,ledgerOrders,send,sync,drawLedger,drawMarket,reviewFields,checkAI,studioError,
 update(id,available,paused){local=loadDemo();const old=local.listings.find(l=>l.id===id);if(!old)return;
 const reserved=local.orders.filter(o=>o.listing===id&&(o.status==='paid'||ShopHeld(o))).reduce((n,o)=>n+o.qty,0);
 const next={...local,listings:local.listings.map(l=>l.id===id?{...l,qty:available+reserved,paused}:l)};
 if(!save(localKey,next))throw Error('offline');local=next;}
});
dec();setStatus();display(location.hash.slice(1));sync();if(!staticPreview){let lastUpdate=Date.now();setInterval(()=>{const delay=connected&&(page==='ledger'||page==='community')?3500:15000;if(!document.hidden&&Date.now()-lastUpdate>=delay){lastUpdate=Date.now();sync();}},1000);window.addEventListener('focus',()=>{if(!document.hidden)sync();});}
})();
