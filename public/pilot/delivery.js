(function(root){
 'use strict';
 const locations=[
  ['Dubai','دبي'],['Abu Dhabi city','مدينة أبوظبي'],['Al Ain','العين'],['Sharjah','الشارقة'],
  ['Ajman','عجمان'],['Ras Al Khaimah','رأس الخيمة'],['Fujairah','الفجيرة'],
  ['Umm Al Quwain','أم القيوين'],['Madinat Zayed','مدينة زايد'],['Ruwais','الرويس'],
  ['Ghayathi','غياثي'],['Liwa','ليوا']
 ];
 function build(item,n,city,ar,demo){
  if(!item||!Number.isInteger(n)||n<1||n>item.stock||!Number.isInteger(city)||!locations[city])throw Error('quantity');
  const place=locations[city][ar?1:0], title=ar?(item.ar||item.en):item.en;
  const plurals=new Map([['box','boxes'],['piece','pieces'],['pack','packs'],['cup','cups'],['jar','jars'],['portion','portions'],['bag','bags'],['bottle','bottles']]);
  const unit=ar?({'box':'علبة','kg':'كغ','piece':'قطعة','bag':'كيس','jar':'مرطبان','pack':'عبوة','portion':'حصة','cup':'كوب'}[item.unit]||'وحدة'):(n>1?plurals.get(item.unit)||item.unit:item.unit);
  const price=Number(item.price);
  if(!Number.isFinite(price)||price<=0)throw Error('price');
  const subtotal=(Math.round(price*100)*n/100).toFixed(2).replace(/\.00$/,'');
  const message=ar?
   'السلام عليكم، وجدت رابطكم على عبوة قافلة. هل يمكن توصيل '+title+' إلى '+place+'؟ الكمية '+n+' × '+unit+'، وقيمة المنتجات '+subtotal+' درهم قبل التوصيل. يرجى تأكيد التوفر والسعر الإجمالي مع التوصيل وموعد الوصول المتوقع.':
   'Hello! I found your grower link on a Qafilah box. Can you deliver '+n+' '+unit+' of '+title+' to '+place+'? The listed price is AED '+subtotal+' before delivery. Please confirm availability, the total including delivery and when it could arrive.';
  if(!demo&&!/^[1-9]\d{7,14}$/.test(item.phone||''))throw Error('contact');
  return {message,url:demo?null:'https://wa.me/'+item.phone+'?text='+encodeURIComponent(message)};
 }
 if(typeof module==='object'&&module.exports)module.exports={build};
 if(typeof document==='undefined'){root.QafilahDelivery={build};return;}
 const el=id=>document.getElementById(id);
 const box=el('delivery');
 if(!box)return;
 const rtl=()=>root.SiteLanguage.rtl();
 const tr=(en,ar)=>rtl()?ar:en;
 let items=[],sample=true,open=false,revision=0;
 box.innerHTML='<h3 id="delivery-title"></h3><p id="delivery-explain"></p><button class="button" id="delivery-toggle" type="button" aria-controls="delivery-form" aria-expanded="false"></button>'+
  '<form id="delivery-form" hidden><div class="delivery-fields">'+
  '<label><span id="delivery-product-label"></span><select id="delivery-product" required></select></label>'+
  '<label><span id="delivery-city-label"></span><select id="delivery-city" required></select></label>'+
  '<label><span id="delivery-qty-label"></span><input required value="1" type="number" min="1" step="1" id="delivery-qty"></label></div>'+
  '<p id="delivery-limit" class="delivery-caption"></p><button type="submit" id="delivery-review" class="button primary"></button>'+
  '<p id="delivery-state" role="status" aria-live="polite"></p><div class="delivery-card" id="delivery-card" hidden>'+
  '<p id="delivery-message" dir="auto"></p><small id="delivery-note"></small>'+
  '<a class="button primary" target="_blank" rel="noopener noreferrer" id="delivery-whatsapp" hidden></a></div></form>';
 const txt=(id,t)=>{el('delivery-'+id).textContent=t;};
 const form=el('delivery-form'),btn=el('delivery-toggle'),product=el('delivery-product'),city=el('delivery-city'),qty=el('delivery-qty'),go=el('delivery-whatsapp');
 function clear(){
  revision++;
  el('delivery-card').hidden=true;
  go.removeAttribute('href');go.hidden=true;
  txt('message','');txt('state','');
  el('delivery-review').disabled=false;
 }
 function stock(){
  const item=items.find(i=>i.id===product.value);
  qty.max=String(item?.stock||0);
  txt('limit',tr(qty.max+' available. A quote does not hold stock or record a sale.', 'المتاح '+qty.max+'. الاستفسار لا يحجز الكمية ولا يسجّل عملية بيع.'));
 }
 function toggle(){
  form.hidden=!open;
  btn.setAttribute('aria-expanded',String(open));
  btn.textContent=open?tr('Close enquiry','إغلاق الاستفسار'):tr('Ask about delivery','استفسر عن التوصيل');
 }
 function render(){
  const previous=product.value,selected=city.value;
  clear();box.hidden=!items.length;
  if(!items.length){open=false;toggle();return;}
  txt('title',tr('Already back home?','عدت إلى مدينتك؟'));
  txt('explain',tr('Ask this grower for a delivery price and arrival date. Choose a city and keep your street address private.','اسأل المزارع عن تكلفة التوصيل وموعد الوصول. اختر المدينة فقط دون مشاركة عنوانك التفصيلي.'));
  txt('product-label',tr('Product','المنتج'));txt('city-label',tr('Destination','الوجهة'));txt('qty-label',tr('Quantity','الكمية'));
  txt('review',tr('Preview message','معاينة الرسالة'));txt('whatsapp',tr('Open WhatsApp','فتح واتساب'));
  product.replaceChildren(...items.map(i=>new Option((rtl()?i.ar||SiteLanguage.t(i.en):i.en)+' · '+i.price+tr(' AED',' د.إ'),i.id)));
  if(items.some(i=>i.id===previous))product.value=previous;
  else qty.value='1';
  city.replaceChildren(new Option(tr('Choose a city','اختر المدينة'),''),...locations.map((c,j)=>new Option(c[rtl()?1:0],String(j))));
  city.value=selected;toggle();stock();
 }
 btn.onclick=()=>{open=!open;clear();toggle();if(open)product.focus();};
 form.oninput=clear;
 product.onchange=()=>{clear();qty.value='1';stock();};
 city.onchange=clear;
 form.onsubmit=async e=>{
  e.preventDefault();clear();
  if(!form.checkValidity())return;
  const id=product.value,seq=revision;
  let chosen=items.find(i=>i.id===id);
  const n=Number(qty.value),dest=Number(city.value);
  el('delivery-review').disabled=true;
  try{
   if(!sample){
    txt('state',tr('Checking availability…','جارٍ التحقق من التوفر…'));
    const response=await fetch('/api/market',{cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(seq!==revision)return;
    if(!response.ok)throw Error('offline');
    const fresh=(await response.json()).listings.find(i=>i.id===id&&!i.paused);
    if(seq!==revision)return;
    if(!fresh||fresh.stock<n||fresh.price!==chosen.price||fresh.en!==chosen.en||fresh.unit!==chosen.unit||fresh.ar!==chosen.ar)throw Error('changed');
    chosen=fresh;
   }
   const preview=build(chosen,n,dest,rtl(),sample);
   txt('message',preview.message);
   txt('state',tr('Message ready for review','الرسالة جاهزة للمراجعة'));
   txt('note',sample?tr('Preview only. This example has no seller contact.','للمعاينة فقط. لا يوجد رقم بائع لهذا المثال.'):
    tr('Send in WhatsApp if you choose. Delivery depends on the grower’s reply.','يمكنك إرسال الرسالة عبر واتساب. يعتمد التوصيل على موافقة المزارع.'));
   if(preview.url){go.href=preview.url;go.hidden=false;}
   el('delivery-card').hidden=false;
   el('delivery-card').scrollIntoView({block:'nearest'});
  }catch(err){
   if(seq===revision)txt('state',err.message==='changed'?tr('The offer has changed. Refresh this page and check availability.','تغيّر العرض. حدّث الصفحة وتحقق من التوفّر.'):tr('Unable to check the offer. Refresh and try again.','تعذّر التحقّق من العرض. حدّث الصفحة وحاول مجددًا.'));
  }finally{if(seq===revision)el('delivery-review').disabled=false;}
 };
 document.addEventListener('site:language',render);
 root.QafilahDelivery={update(rows,demo){
  items=rows.filter(i=>i.stock>0).map(i=>({...i,ar:i.ar||SiteLanguage.t(i.en)}));
  sample=!!demo;render();
 }};
})(globalThis);
