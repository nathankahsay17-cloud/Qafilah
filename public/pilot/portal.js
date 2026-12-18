window.Portal=(()=>{
'use strict';
const $=id=>document.getElementById(id),ar=()=>SiteLanguage.rtl(),t=(en,arabic)=>ar()?arabic:en;
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q=document.documentElement.dataset.site==='qafilah',brand=q?'Qafilah':'Ghayth';
let acc={user:null},online=false,pending=false,settings=null;
const errors={
 inventoryChanged:['Stock changed during editing. Reload and check the available quantity.','تغير المخزون أثناء التعديل. أعد التحميل وراجع الكمية المتاحة.'],offline:['Start the local server to use accounts.','شغّل الخادم المحلي لاستخدام الحسابات.'],login:['Please sign in first.','سجّل الدخول أولًا.'],wrong:['Check your username and password or recovery code.','تحقّق من اسم المستخدم وكلمة المرور أو رمز الاسترداد.'],denied:['Administrator access required.','يلزم حساب المشرف.'],handle:['Use 3 to 32 letters, numbers, dots, hyphens or underscores.','استخدم من ٣ إلى ٣٢ حرفًا أو رقمًا أو نقطة أو شرطة أو شرطة سفلية دون مسافات.'],password:['Use 10 to 128 characters for your password.','اختر كلمة مرور من ١٠ إلى ١٢٨ حرفًا.'],name:['Enter a display name.','أدخل اسم العرض.'],taken:['Username already in use. Try another or sign in.','هذا الاسم مستخدم. اختر اسمًا آخر أو سجّل الدخول.'],badCode:['Invalid or expired code.','الرمز غير صالح أو منتهي الصلاحية.'],credential:['Check the format of the settings. Use digits only for phone numbers.','تحقّق من إعدادات الربط واستخدم الأرقام فقط للهاتف.'],rate:['Request limit reached. Try again later.','وصلت إلى حد الطلبات. حاول لاحقًا.'],noAI:['The administrator needs to connect OpenAI first.','يجب أن يربط المشرف خدمة OpenAI أولًا.'],noWa:['Complete WhatsApp setup with a public HTTPS address.','أكمل إعداد واتساب عبر عنوان HTTPS عام.'],noLink:['Link WhatsApp and turn on alerts in your account.','اربط واتساب وفعّل التنبيهات من حسابك.'],metaTest:['Meta could not verify this phone ID. Check the version, token and permissions.','تعذّر التحقق من معرّف الهاتف. راجع الإصدار والرمز والأذونات.'],providerKey:['OpenAI declined this key. Replace it and retry.','رفضت الخدمة المفتاح. استبدله وحاول ثانية.'],provider:['Provider unavailable. Check the selected model and credentials.','تعذّرت الاستجابة. راجع النموذج وبيانات الربط.'],providerLimit:['Check your OpenAI project limits and billing.','راجع حدود مشروع OpenAI والفوترة.'],badFile:['Unsupported or oversized attachment.','الملف كبير أو غير مدعوم.'],billEmpty:['No clear electricity data. Enter the amounts manually.','لا توجد بيانات كهرباء واضحة. أدخل القيم يدويًا.'],conflict:['A newer version exists. Reload before editing again.','هناك نسخة أحدث. أعد التحميل قبل التعديل.'],device:['Name the device. Up to 20 devices per account.','أدخل اسم الجهاز. يُسمح بعشرين جهازًا لكل حساب.'],timeout:['Request timed out. Try again.','انتهت مهلة الطلب. حاول مجددًا.'],weather:['No fresh forecast available.','لا تتوفر توقعات حديثة.'],invalid:['Check the details and try again.','تحقّق من البيانات وحاول مجددًا.']};
function message(x){return t(...(errors[x?.message||x]||errors.invalid));}
async function api(path,d){
 const body=d instanceof FormData?d:JSON.stringify(d);
 const opts=d?{method:'POST',body,headers:d instanceof FormData?{}:{'Content-Type':'application/json'}}:{};
 let r,o;try{r=await fetch('/api/'+path,{...opts,cache:'no-store'});o=await r.json();}catch{throw Error('offline');}
 if(!r.ok)throw Error(o.error||'invalid');return o;
}
const button=(id,label,cl='btn',extra='')=>'<button type="button" class="'+cl+'" data-act="'+id+'" '+extra+'>'+label+'</button>';
const input=(name,label,attrs='')=>'<label>'+label+'<input name="'+name+'" '+attrs+'></label>';
const dialog=document.createElement('dialog');dialog.id='account-panel';dialog.className='fresh';dialog.dataset.original='';dialog.setAttribute('aria-labelledby','portal-title');
dialog.innerHTML='<div class="rim"><strong id="portal-title"></strong><button data-act="close" type="button">×</button></div><div id="portal-body"></div><p role="status" id="portal-msg"></p>';
document.body.append(dialog);
const box=$('portal-body'),msg=$('portal-msg'),opener=$('account-open');
const notify=(text,bad=false)=>{msg.textContent=text;msg.classList.toggle('bad',bad);};
function label(){opener.textContent=acc.user?.name||t('Sign in','الدخول');opener.title=t('My account','حسابي');}
function update(a){acc=a;label();window.dispatchEvent(new Event('wasl:account'));}
async function refresh(){try{const r=await api('account');if(!r?.app||r.app!==document.documentElement.dataset.site)throw Error('offline');online=true;update(r);}catch{online=false;label();}}
function page(content){
 $('portal-title').textContent=brand+'  /  '+t('Account','الحساب');dialog.querySelector('.rim button').ariaLabel=t('Close','إغلاق');
 box.innerHTML=content;dialog.scrollTop=0;notify('');
 if(!dialog.open)dialog.showModal();
}
function auth(kind){
 const signup=kind==='register',reset=kind==='recover',login=kind==='login';
 const title=signup?t('Create an account','أنشئ حسابًا'):reset?t('Reset your password','إعادة ضبط كلمة المرور'):t('Welcome back','مرحبًا بعودتك');
 page('<h2>'+title+'</h2><p>'+(q?t('Explore the route as a guest. Sign in to publish and manage your own stall.','تصفّح المسار كضيف. سجّل الدخول للنشر وإدارة متجرك.'):t('Explore as a guest. Sign in to save site settings, meter logs and linked sensors.','جرّب كضيف. سجّل الدخول لحفظ إعدادات المواقع والعدادات والحساسات.'))+'</p><form class="flow" data-form="'+kind+'">'+
 (signup?input('name',t('Display name','اسم العرض'),'required maxlength="60" autocomplete="nickname" dir="auto"'):'')+
 input('handle',t('Username','اسم المستخدم'),'required minlength="3" maxlength="32" autocomplete="username" autocapitalize="none" dir="auto" placeholder="'+t('3 to 32 characters, no spaces','٣ إلى ٣٢ حرفًا دون مسافات')+'"')+
 (reset?input('code',t('Recovery code','رمز الاسترداد'),'required dir="ltr" autocomplete="one-time-code"'):'')+
 input('password',t((reset?'New password':'Password')+' · 10+ characters',reset?'كلمة مرور جديدة من ١٠ أحرف أو أكثر':'كلمة المرور من ١٠ أحرف أو أكثر'),'required type="password" minlength="10" maxlength="128" autocomplete="'+(login?'current':'new')+'-password"')+
 '<label><input type="checkbox" id="reveal">'+t('Show password','عرض كلمة المرور')+'</label><button class="solid">'+(login?t('Sign in','تسجيل الدخول'):title)+'</button></form>'+
 (login?button('register',t('Create an account','إنشاء حساب'))+button('recover',t('Forgot your password?','نسيت كلمة المرور؟'),'plain'):button('login',t('Sign in instead','العودة إلى تسجيل الدخول'),'plain'))+button('close',t('Continue as guest','المتابعة كضيف'),'plain'));
}
function home(){
 const u=acc.user;
 if(!online)return page('<h2>'+t('You’re in preview mode','أنت في وضع المعاينة')+'</h2><p>'+t('To sign in, open Terminal in the '+brand+' folder and run','لتسجيل الدخول افتح الطرفية في مجلد '+brand+' وشغّل')+'</p><code>node server/local.mjs</code><p>'+t('Open the address shown in Terminal.','افتح العنوان الظاهر في الطرفية.')+'</p>'+button('close',t('Continue as guest','المتابعة كضيف')));
 if(!u)return auth('login');
 page('<div><h2>'+e(u.name)+'</h2><p>@'+e(u.handle)+(u.admin?' · '+t('Administrator','المشرف'):'')+'</p></div>'+
 '<div class="soft flow"><strong>'+t('WhatsApp updates','تحديثات واتساب')+'</strong><p>'+(q?t('Get pickup requests and manage orders from your phone.','تلقّ طلبات الاستلام وأدر الطلبات من هاتفك.'):t('Ask about your farm and receive water alerts.','اسأل عن مزرعتك وتلقّ تنبيهات المياه.'))+'</p>'+
 (u.linked?'<b dir="ltr">•••• '+e(u.tail)+'</b>'+button('alerts',u.alerts?t('Turn off notifications','إيقاف التنبيهات'):t('Allow WhatsApp notifications','السماح بتنبيهات واتساب'))+button('unlink',t('Unlink phone','فصل الهاتف'),'plain'):acc.wa?button('link',t('Link WhatsApp','ربط واتساب')):'<small>'+t('Awaiting business setup.','بانتظار إعداد حساب الأعمال.')+'</small>')+'</div>'+
 '<p>OpenAI · '+(acc.ai?t('Configured','تم الإعداد'):t('Offline tools available','الأدوات المحلية متاحة'))+'</p>'+
 (u.admin?button('integrations',t('Manage integrations','إدارة الربط'),'solid'):acc.canClaim?'<details><summary>'+t('Administrator setup','إعداد المشرف')+'</summary><form class="flow" data-form="claim">'+input('code',t('Private code shown in the server terminal','الرمز الخاص الظاهر في طرفية الخادم'),'type="password" required autocomplete="off"')+'<button class="btn">'+t('Unlock settings','فتح الإعدادات')+'</button></form></details>':'')+
 button('logout',t('Sign out','تسجيل الخروج'),'plain warn'));
}
const fields={
 OPENAI_API_KEY:['OpenAI API key','مفتاح OpenAI API'],OPENAI_DRAFT_MODEL:['Text and vision model','نموذج النص والصور'],OPENAI_TRANSCRIPTION_MODEL:['Transcription model','نموذج التفريغ الصوتي'],OPENAI_SPEECH_MODEL:['Speech model','نموذج النطق'],OPENAI_SPEECH_VOICE:['Voice','الصوت'],
 WA_PHONE_NUMBER_ID:['Phone number ID','معرّف رقم الهاتف'],WA_BUSINESS_NUMBER:['Business number with country code','رقم الأعمال مع رمز الدولة'],META_GRAPH_VERSION:['Graph API version (vXX.0)','إصدار Graph API ‏(vXX.0)'],WA_ACCESS_TOKEN:['Access token','رمز الوصول'],WA_APP_SECRET:['Meta app secret','سر تطبيق ميتا'],WA_VERIFY_TOKEN:['Webhook verification token','رمز تحقّق الربط'],WA_TEMPLATE:['Approved alert template · optional','قالب تنبيه معتمد · اختياري'],WA_TEMPLATE_LANG:['Template language code','رمز لغة القالب']};
function integrations(s){
 settings=s;
 const entries=Object.keys(fields);
 const field=k=>input(k,t(...fields[k]),'dir="ltr" autocomplete="off" spellcheck="false" type="'+(k in s.values?'text':'password')+'" value="'+e(s.values[k])+'" placeholder="'+(s.available.includes(k)?t('Saved · enter to replace','محفوظ · أدخل قيمة للاستبدال'):k)+'"');
 const check=(id,text)=>button('test-'+id,text,'btn');
 page(button('home',t('Back to account','العودة للحساب'),'plain')+'<h2>'+t('Integrations','الربط الخارجي')+'</h2><p>'+t('Saved on the server. Blank fields retain existing settings. Save before testing. Provider fees may apply.','الحفظ على الخادم. اترك الحقل فارغًا للاحتفاظ بقيمته. احفظ قبل الاختبار. قد تُطبّق رسوم الخدمة.')+'</p><form class="flow" data-form="settings"><div class="soft flow">'+field(entries[0])+'<details><summary>'+t('Model overrides','تخصيص النماذج')+'</summary><div class="flow">'+entries.slice(1,5).map(field).join('')+'</div></details><div class="rowx">'+check('ai',t('Test AI','اختبار الذكاء الاصطناعي'))+(q?check('voice',t('Test voice','اختبار الصوت')):'')+button('off-ai',t('Disconnect','فصل'),'plain warn')+'</div></div>'+
 '<details><summary>WhatsApp Business</summary><div class="flow"><p>'+t('Subscribe to messages using this callback. Set PUBLIC_ORIGIN to the public HTTPS address before starting the server.','اشترك في الرسائل بهذا الرابط. اضبط PUBLIC_ORIGIN على عنوان HTTPS العام قبل تشغيل الخادم.')+'</p><code>'+e(s.origin)+'/api/whatsapp</code>'+entries.slice(5).map(field).join('')+'<div class="rowx">'+check('meta',t('Check number','فحص الرقم'))+button('off-wa',t('Disconnect','فصل'),'plain warn')+'</div><small>'+t('Message queue','طابور الرسائل')+' · '+e(s.queue.map(x=>x.status+' '+x.n).join(' · ')||'0')+'</small></div></details><button class="solid">'+t('Save settings','حفظ الإعدادات')+'</button></form>');
}
async function run(action,d={}){
 if(pending)return;
 if(action==='close'){dialog.close();return;}
 if(['register','recover','login'].includes(action)&&!d.handle)return auth(action);
 if(action==='home')return home();
 pending=true;notify(t('Working…','جارٍ التنفيذ…'));
 try{
  if(action==='integrations')return integrations(await api('settings'));
  if(action.startsWith('test-')){
   const r=await api('settings',{action:'test',kind:action.slice(5)});
   return notify(t('Connection check passed. ','نجح فحص الاتصال. ')+(r.sample||''));
  }
  if(action==='settings'||action.startsWith('off-')){
   const remove=action==='settings'?[]:Object.keys(fields).filter(k=>k.startsWith('OPENAI')===(action==='off-ai'));
   if(remove.length&&!confirm(t('Remove this connection?','هل تريد فصل هذه الخدمة؟')))return notify('');
   integrations(await api('settings',{action:'save',values:d,remove}));await refresh();notify(t('Saved.','تم الحفظ.'));return;
  }
  if(action==='logout'&&window.FarmSync)await FarmSync();
  const r=action==='pin'?await api('link',d):await api('account',{...d,action,enabled:!acc.user?.alerts,lang:ar()?'ar':'en'});
  if(action==='logout'){location.reload();return;}
  if(action==='link'){
   const text='LINK '+r.code;
   page('<h2>'+t('Verify your phone','تأكيد الهاتف')+'</h2><p>'+t('Send this message to the business within ten minutes. Enter the reply here.','أرسل الرسالة إلى رقم الأعمال خلال عشر دقائق ثم أدخل رمز الرد هنا.')+'</p><code>'+text+'</code>'+(acc.business?'<a class="solid" href="https://wa.me/'+encodeURIComponent(acc.business)+'?text='+encodeURIComponent(text)+'" target="_blank" rel="noopener">WhatsApp ↗</a>':'')+'<form class="flow" data-form="pin">'+input('pin',t('Code with 6 digits','رمز من ستة أرقام'),'required inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code"')+'<button class="solid">'+t('Verify','تأكيد')+'</button></form>'+button('home',t('Back','عودة'),'plain'));return;
  }
  const {recovery,...profile}=r;update(profile);
  if(recovery)return page('<h2>'+t('Your account is ready','حسابك جاهز')+'</h2><p>'+t('Keep this recovery code private. You can use it once. You need it to reset your password. It won’t appear again.','احفظ رمز الاسترداد في مكان خاص لإعادة ضبط كلمة المرور. يُستخدم مرة واحدة ولن يظهر مجددًا.')+'</p><code>'+recovery+'</code>'+button('home',t('I saved my code','حفظت الرمز'),'solid')+button('close',t('Continue','متابعة'),'plain'));
  if(action==='login')dialog.close();else home();
 }catch(x){notify(message(x),true);}finally{pending=false;}
}
dialog.addEventListener('close',()=>{box.replaceChildren();settings=null;});
dialog.addEventListener('click',ev=>{const b=ev.target.closest('[data-act]');if(b)run(b.dataset.act);});
dialog.addEventListener('submit',ev=>{ev.preventDefault();run(ev.target.dataset.form,Object.fromEntries(new FormData(ev.target)));});
dialog.addEventListener('change',ev=>{if(ev.target.id==='reveal')ev.target.form.password.type=ev.target.checked?'text':'password';});
document.addEventListener('site:language',label);
window.addEventListener('focus',async()=>{
 if(!online||pending)return;
 try{const r=await api('account');if((r.user?.id||'')!==(acc.user?.id||''))location.reload();else if(r.user?.linked!==acc.user?.linked||r.user?.alerts!==acc.user?.alerts||acc.ai!==r.ai)update(r);}catch{}
});
document.addEventListener('click',event=>{
 const item=event.target.closest('nav .nav');if(item)item.scrollIntoView({block:'nearest',inline:'nearest'});
});
const ready=location.protocol==='file:'?Promise.resolve():refresh();
opener.onclick=async()=>{await ready;home();};label();
return {api,e,t,ar,ready,message,refresh,get online(){return online;},get account(){return acc;},open:home,button,input};
})();
