function ShopHeld(o){return o.status==='requested'&&Date.now()-Date.parse(o.at)<900000;}
function predictDemand(history,now=Date.now()){
 const result=new Map();
 for(const row of history){
  const age=(now-Date.parse(row.at))/86400000;
  if(!(age>=0&&age<28&&row.qty>0))continue;
  const id=String(row.en).trim().toLowerCase()+'|'+row.unit;
  if(!result.has(id))result.set(id,{en:row.en,ar:row.ar,unit:row.unit,week:0,prior:0,days:new Set()});
  const group=result.get(id);
  group[age<7?'week':'prior']+=Number(row.qty);group.days.add(new Date(Date.parse(row.at)+14400000).toISOString().slice(0,10));
 }
 return [...result.values()].map(v=>({...v,estimate:Math.round(.65*v.week+.35*v.prior/3),enough:v.days.size>=3})).sort((x,y)=>y.estimate-x.estimate);
}
globalThis.QafilahDemand=predictDemand;
function SellerDesk(a){
 const P=Portal,{api,t,e,ar,button:b}=P,$=id=>document.getElementById(id);
 const photoPanel=$('images'),desk=$('seller-panel'),bar=$('start-selling');
 let photo='',original=null,locked=false,info={},suggest=null,status='',busy=false,version=0,history=[],last='',scenario=false,percent=0,renderKey='',generation=0;
 const sentence=()=>ar()?info.aboutAr:info.aboutEn;
 function welcome(){
  const u=P.account.user,wa=P.account.wa&&P.account.business;
  bar.innerHTML='<div class="rowx apart"><div><div class="tagline">'+(u?e(u.name):t('Start selling','ابدأ البيع'))+'</div><p>'+(u?t('Review your offer and choose who can see it.','راجع العرض واختر من يستطيع رؤيته.'):t('Try a private draft as a guest. Sign in to share a stall with visitors.','جرّب مسودة خاصة كضيف. سجّل الدخول لتُظهر متجرك للزوار.'))+'</p></div><div class="rowx">'+(wa&&P.account.ai?'<a class="btn" target="_blank" rel="noopener" href="https://wa.me/'+encodeURIComponent(wa)+'">'+t('Sell on WhatsApp','بِع على واتساب')+' ↗</a>':'')+b('account',u?u.admin?t('Integration settings','إعدادات الربط'):t('My account','حسابي'):t('Sign in or register','الدخول أو التسجيل'))+'</div></div>';
 }
 bar.onclick=ev=>{if(ev.target.closest('[data-act]'))P.open();};
 function reset(isInbox=false){
  version++;locked=isInbox;photo='';original=null;info={};suggest=null;status='';busy=false;photos();
 }
 function inbox(data){locked=true;photo=data||'';photos();}
 function photos(){
  const ai=P.account.ai&&P.account.user;
  if(locked&&!photo){photoPanel.innerHTML='';return;}
  const has=!!photo;
  photoPanel.innerHTML='<article class="soft flow"><div class="rowx apart"><strong>'+t('Product photo','صورة المنتج')+'</strong><small>'+t('First item · optional','المنتج الأول · اختياري')+'</small></div>'+
   (has?'<img class="portrait" src="'+e(photo)+'" alt="'+t('Product preview','معاينة المنتج')+'">':'')+
   '<div class="rowx">'+(!locked?'<label class="btn pickfile">'+(has?t('Replace','استبدال'):t('Add a photo','إضافة صورة'))+'<input id="photo-file" type="file" accept="image/jpeg,image/png,image/webp"></label>':'')+(has?b('remove',t('Remove','إزالة'),'plain warn'):'')+'</div>'+
   (has&&!locked?'<div class="flow"><label>'+t('Brightness','السطوع')+'<input id="light" type="range" value="'+(info.light||100)+'" min="70" max="140"></label><label><input type="checkbox" id="matte" '+(info.matte?'checked':'')+'>'+t('Clean plain background','تنظيف الخلفية السادة')+'</label><p>'+t('Check the edges before publishing. Use a real product photo without personal details.','تحقّق من الحواف قبل النشر. استخدم صورة حقيقية للمنتج دون بيانات شخصية.')+'</p><div class="rowx">'+b('restore',t('Reset edits','إلغاء التعديلات'))+b(ai?'photo-ai':'account',ai?t('Analyze photo with AI','تحليل الصورة بالذكاء الاصطناعي'):t('AI settings','إعدادات الذكاء الاصطناعي'),'solid',busy?'disabled':'')+'</div>'+(ai?'<small>'+t('Analysis sends the preview and product name to OpenAI.','يُرسل التحليل المعاينة واسم المنتج إلى OpenAI.')+'</small>':'')+'</div>':'')+
   '<p role="status" class="warn" id="photo-status">'+e(status)+'</p>'+
   (suggest?'<div class="flow"><strong>'+e(ar()?suggest.ar:suggest.en)+'</strong><small>'+e(ar()?suggest.groupAr:suggest.group)+'</small><p>'+e(ar()?suggest.aboutAr:suggest.aboutEn)+'</p>'+(suggest.mismatch?'<strong class="warn">'+t('The photo may show another product. Check the name and photo.','قد تكون الصورة لمنتج مختلف. تحقّق من الاسم والصورة.')+'</strong>':'')+
    b('apply-info',t('Use suggested names and description','استخدم الأسماء والوصف المقترحين'))+'</div>':'')+
   (!locked&&has?'<details '+(sentence()?'open':'')+'><summary>'+t('Bilingual description','وصف باللغتين')+'</summary><div class="flow"><label>'+t('English','الإنجليزية')+'<textarea id="aboutEn" dir="ltr" maxlength="350">'+e(info.aboutEn)+'</textarea></label><label>'+t('Arabic','العربية')+'<textarea id="aboutAr" dir="rtl" maxlength="350">'+e(info.aboutAr)+'</textarea></label></div></details>':'')+'</article>';
 }
 function edit(){
  if(!original)return;
  const can=document.createElement('canvas'),w=can.width=original.width,h=can.height=original.height,ctx=can.getContext('2d');
  ctx.fillStyle='#faf8f1';ctx.fillRect(0,0,w,h);ctx.drawImage(original,0,0);
  const image=ctx.getImageData(0,0,w,h),d=image.data;
  if(info.matte){
   const colors=[0,w-1,w*h-w,w*h-1].map(i=>[d[4*i],d[4*i+1],d[4*i+2]]);
   const bg=colors.find(c=>colors.filter(k=>k.reduce((sum,v,j)=>sum+Math.abs(v-c[j]),0)<90).length>=3);
   if(bg){
    const visit=new Uint8Array(w*h),queue=new Int32Array(w*h);let count=0;
    function add(k){
     if(visit[k])return;visit[k]=1;
     if(Math.abs(d[4*k]-bg[0])+Math.abs(d[4*k+1]-bg[1])+Math.abs(d[4*k+2]-bg[2])<82)queue[count++]=k;
    }
    for(let x=0;x<w;x++){add(x);add(w*(h-1)+x);}
    for(let y=0;y<h;y++){add(y*w);add(y*w+w-1);}
    for(let i=0;i<count;i++){const k=queue[i];if(k%w)add(k-1);if(k%w!==w-1)add(k+1);if(k>=w)add(k-w);if(k<w*(h-1))add(k+w);}
    if(count<.92*w*h)for(let i=0;i<count;i++){const k=4*queue[i];d[k]=250;d[k+1]=248;d[k+2]=241;}
   }
  }
  const factor=(info.light||100)/100;
  if(factor!==1)for(let k=0;k<d.length;k+=4)for(let j=0;j<3;j++)d[k+j]*=factor;
  ctx.putImageData(image,0,0);let quality=.87;
  do{photo=can.toDataURL('image/jpeg',quality);quality-=.12;}while(photo.length>685000&&quality>.2);
  if(photo.length>700000){photo='';throw Error('badFile');}
 }
 async function upload(file){
  const seq=++version;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12582912)throw Error('badFile');
  const img=new Image(),url=URL.createObjectURL(file);img.src=url;
  try{await img.decode();}catch{throw Error('badFile');}finally{URL.revokeObjectURL(url);}
  if(seq!==version)return;
  const sc=Math.min(1,900/Math.max(img.width,img.height));original=document.createElement('canvas');original.width=Math.max(1,Math.round(img.width*sc));original.height=Math.max(1,Math.round(img.height*sc));
  original.getContext('2d').drawImage(img,0,0,original.width,original.height);suggest=null;info={};status='';edit();
 }
 photoPanel.oninput=ev=>{
  const v=ev.target;
  if(v.id==='light'||v.id==='matte'){
   info.light=+$('light').value;info.matte=$('matte').checked;edit();photoPanel.querySelector('img').src=photo;
  }else if(['aboutEn','aboutAr'].includes(v.id))info[v.id]=v.value;
 };
 photoPanel.onchange=async ev=>{
  const f=ev.target.files?.[0];if(!f||busy)return;
  busy=true;
  try{await upload(f);}catch(x){status=t('Use a valid JPG, WebP or PNG up to 12 MB.','اختر صورة JPG أو WebP أو PNG بحجم لا يتجاوز ١٢ ميغابايت.');}finally{busy=false;photos();}
 };
 photoPanel.onclick=async ev=>{
  const action=ev.target.closest('[data-act]')?.dataset.act;
  if(!action||busy)return;
  if(action==='account')return P.open();
  if(action==='remove')return reset(locked);
  if(action==='restore'){info.matte=false;info.light=100;edit();}
  if(action==='photo-ai'){
   const seq=version;
   busy=true;status=t('Checking product…','جارٍ فحص المنتج…');photos();
   try{
    const fd=new FormData();fd.set('product',$('en-0').value||$('ar-0').value);
    const bytes=Uint8Array.from(atob(photo.split(',')[1]),c=>c.charCodeAt(0));fd.set('file',new Blob([bytes],{type:'image/jpeg'}),'product.jpg');
    const r=await api('photo',fd);if(version!==seq)return;suggest=r;status='';
   }catch(x){if(version===seq)status=x.message==='noProduct'?t('No product identified. Try a clearer photo.','تعذّر تحديد المنتج. جرّب صورة أوضح.'):P.message(x);}
   finally{if(version===seq)busy=false;}
  }
  if(action==='apply-info'&&suggest){
   for(const k of ['en','ar'])$(k+'-0').value=suggest[k].slice(0,90);
   for(const k of ['aboutEn','aboutAr'])info[k]=(suggest[k]||'').slice(0,350);
   info.category=(suggest.group||'').slice(0,60);suggest=null;a.reviewFields();$('en-0').dispatchEvent(new Event('input',{bubbles:true}));
  }
  photos();
 };
 function prepare(item,live){
  if(busy){a.studioError(t('Wait for the photo to finish.','انتظر اكتمال تجهيز الصورة.'));return false;}
  if(suggest?.mismatch&&!confirm(t('The photo may not match. Continue?','قد لا تتطابق الصورة. هل تريد المتابعة؟')))return false;
  if(photo&&!locked){item.aboutEn=info.aboutEn||'';item.aboutAr=info.aboutAr||'';item.category=info.category||'';if(!live)item.photo=photo;}
  return true;
 }
 function thumb(l){
  if(l.paused)return '';
  const url=l.hasPhoto?'/api/image?id='+encodeURIComponent(l.id):/^data:image\/jpeg;base64,/.test(l.photo)?l.photo:'';
  return url?'<img class="real-photo" src="'+e(url)+'" alt="'+e(ar()?l.ar:l.en)+'">':'';
 }
 function description(l){const text=(ar()?l.aboutAr:l.aboutEn)||l.aboutEn||l.aboutAr;return text?'<p class="real-about" data-original dir="auto">'+e(text)+'</p>':'';}
 function hold(o){
  const minutes=Math.ceil((Date.parse(o.at)+900000-Date.now())/60000);
  return '<small data-original>'+Math.max(0,minutes)+t(' min left',' دقيقة متبقية')+'</small><button type="button" class="button small" data-cancel="'+e(o.id)+'">Cancel hold</button>';
 }
 function forecast(){
  if(!$('forecast-data'))return;
  const rows=scenario?[{en:'Khalas dates',ar:'تمر خلاص',unit:'box',week:18,prior:33,estimate:16,enough:true},{en:'Regag bread',ar:'خبز رقاق',unit:'piece',week:12,prior:24,estimate:11,enough:true}]:predictDemand(history);
  $('forecast-data').innerHTML=(scenario?'<strong class="tagline">'+t('Illustrative festival scenario','سيناريو افتراضي للمهرجان')+'</strong>':'')+
   (rows.length?rows.slice(0,6).map(r=>'<div class="forecast"><strong>'+e(ar()?r.ar:r.en)+'</strong><p>'+t('Last 7 days','آخر ٧ أيام')+' · '+r.week+' '+e(SiteLanguage.local(r.unit))+'</p><div class="amountx">'+(r.enough?'≈ '+Math.round(r.estimate*(1+percent/100))+' '+e(SiteLanguage.local(r.unit)):t('Early data','بيانات أولية'))+'</div></div>').join(''):'<p>'+t('Confirm paid pickups on three different days for a product to see a weekly estimate.','أكّد الاستلام والدفع لمنتج في ثلاثة أيام مختلفة لرؤية تقدير أسبوعي.')+'</p>')+
   '<small>'+t('The estimate gives 65% weight to last week and 35% to the average of the three weeks before it. It excludes holds.','٦٥٪ للأسبوع الأخير و٣٥٪ لمتوسط الأسابيع الثلاثة السابقة. الحجوزات المؤقتة مستبعدة.')+'</small>';
  $('growth-value').textContent=(percent>0?'+':'')+percent+'%';
 }
 function ledger(force=false){
  const demo=a.mode==='demo',u=P.account.user;
  const own=demo?a.local.listings.filter(l=>l.mine).map(l=>({...l,stock:Math.max(0,l.qty-a.local.orders.filter(o=>o.listing===l.id&&(o.status==='paid'||ShopHeld(o))).reduce((n,o)=>n+o.qty,0))})):a.remote.listings.filter(l=>l.mine);
  const orders=a.ledgerOrders().filter(o=>o.status==='paid');
  const key=JSON.stringify([u?.id,demo,orders.length,orders[0]?.id,own.map(l=>[l.id,l.paused,l.stock])]);
  if(key!==last){
   last=key;const seq=++generation;history=[];
   if(demo)history=orders.map(o=>({...o,unit:a.allListings().find(l=>l.id===o.listing)?.unit||'',at:o.paidAt}));
   else if(u)api('demand').then(r=>{if(seq===generation){history=r.history;forecast();}}).catch(()=>{if(seq===generation&&$('forecast-data'))$('forecast-data').textContent=t('History unavailable.','سجل المبيعات غير متاح.');});
  }
  if(!force&&(key===renderKey||desk.querySelector('.inventory:focus-within')))return;
  renderKey=key;
  desk.innerHTML='<div class="stock-grid"><article class="panel flow"><div class="tagline">'+(demo?t('Private demo','تجربة خاصة'):t('Shared market','السوق المشترك'))+'</div><h3>'+t('My inventory','مخزوني')+'</h3><p>'+t('Enter units still available after active holds. Pausing hides a listing. Unpaid holds expire in 15 minutes.','أدخل الوحدات المتاحة بعد الحجوزات الحالية. الإيقاف يخفي الإعلان. تنتهي الحجوزات غير المدفوعة بعد ١٥ دقيقة.')+'</p>'+
   (own.length?own.map(l=>'<form class="inventory" data-item="'+e(l.id)+'"><div><strong>'+e(ar()?l.ar:l.en)+'</strong><p>'+e(l.shop)+'</p></div><label>'+t('Available','المتاح')+'<input type="number" name="available" min="0" max="10000" step="1" required value="'+l.stock+'"></label><label><input type="checkbox" name="paused" '+(l.paused?'checked':'')+'>'+t('Pause','إيقاف')+'</label><button class="btn">'+t('Save','حفظ')+'</button></form>').join(''):!demo&&!u?b('account',t('Sign in to manage listings','سجّل الدخول لإدارة الإعلانات')):'<a class="btn" href="#studio">'+t('Create a listing','إنشاء إعلان')+'</a>')+'<small role="status" id="inventory-note"></small></article>'+
   '<article class="panel flow"><div class="rowx apart"><h3>'+t('Next week’s demand','الطلب للأسبوع المقبل')+'</h3><label><input type="checkbox" id="scenario" '+(scenario?'checked':'')+'>'+t('Sample sales','مبيعات افتراضية')+'</label></div><label>'+t('Expected change','التغيّر المتوقع')+' <span id="growth-value"></span><input id="growth" type="range" min="-50" max="100" step="5" value="'+percent+'"></label><div class="flow" id="forecast-data"></div></article></div>';
  forecast();
 }
 desk.onclick=ev=>{if(ev.target.closest('[data-act=account]'))P.open();};
 desk.oninput=ev=>{if(['growth','scenario'].includes(ev.target.id)){percent=+$('growth').value;scenario=$('scenario').checked;forecast();}};
 desk.onsubmit=async ev=>{
  ev.preventDefault();const f=ev.target,id=f.dataset.item,available=+f.available.value,paused=f.paused.checked;
  f.querySelector('button').disabled=true;
  try{
   const previous=+f.available.defaultValue;
   if(a.mode==='demo')a.update(id,available,paused);
   else{await a.send({action:'inventory',id,available,paused,previous});await a.sync();}
   ledger(true);$('inventory-note').textContent=t('Inventory saved.','تم حفظ المخزون.');
  }catch(x){$('inventory-note').textContent=P.message(x);}
  finally{f.querySelector('button').disabled=false;}
 };
 window.addEventListener('wasl:account',()=>{welcome();photos();a.checkAI();a.sync();if(!$('listing-form').hidden&&!$('shop').value&&P.account.user)$('shop').value=P.account.user.name;});
 document.addEventListener('site:language',()=>{welcome();photos();if(a.page==='market')a.drawMarket();if(a.page==='ledger'){a.drawLedger();ledger(true);}});
 setInterval(()=>{if(document.hidden)return;if(a.page==='ledger'&&a.mode==='demo')a.drawLedger();
 const holds=a.local.orders.filter(o=>o.status==='requested'&&!ShopHeld(o));
 if(a.page==='market'&&holds.length&&holds.some(o=>Date.now()-Date.parse(o.at)<918000))a.drawMarket();
 },15000);
 welcome();
 return {reset,inbox,prepare,thumb,description,hold,ledger,get photo(){return photo;}};
}
