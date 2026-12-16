(() => {
  'use strict';
  const root=document.documentElement;
  const key=root.dataset.site+'-language';
  const query=new URLSearchParams(location.search);
  let explicit=query.has('lang');
  const start=()=>{
    const code=query.get('lang');
    if(code==='ar'||code==='en')return code;
    try{const saved=localStorage.getItem(key);if(saved==='ar'||saved==='en'){explicit=true;return saved;}}catch{}
    return /^ar\b/i.test(navigator.language)?'ar':'en';
  };
  const rtl=()=>root.lang==='ar';
  function language(code){
    root.lang=code;
    root.dir=rtl()?'rtl':'ltr';
  }
  language(start());
  if(rtl())root.classList.add('language-pending');
  const strings=new Map(Object.entries(window.siteArabic));
  const isolate=value=>'\u2066'+value+'\u2069';
  const months='يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(' ');
  const dates=new Map('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map((m,i)=>[m,months[i]]));
  dates.set('Sept','سبتمبر');
  dates.set('AM','ص');dates.set('PM','م');dates.set('UAE','بتوقيت الإمارات');
  const date=s=>s.replace(/\b[A-Za-z]+\b/g,w=>dates.get(w)||w).replace(/, /g,'، ');
  const per=u=>({box:'للعلبة',cup:'للكوب',bag:'للكيس',plate:'للطبق',portion:'للحصّة',pot:'للدلّة',kg:'للكيلوغرام',piece:'للقطعة',bottle:'للزجاجة',tray:'للصينية',pack:'للعبوة',jar:'للمرطبان',unit:'للوحدة'}[u]||'لكل '+t(u));
  const offers=s=>s.split(' · ').map(t).join(' · ');
  const patterns=[
   [/^(\d+) offers · (.+)$/,(_,n,names)=>'عدد العروض '+n+' · '+names.split(', ').map(t).join('، ')],
   [/^(.+) · AED (.+) · (\d+) left$/,(_,item,a,n)=>offers(item)+' · '+a+' درهم · المتبقي '+n],
   [/^(\d+) listings$/,(_,n)=>'عدد الإعلانات '+n],
   [/^(.+) · (Demo|Market)$/,(_,v,s)=>t(v)+' · '+t(s)],
   [/^per (.+)$/,(_,u)=>per(u)],
   [/^(.+) · ([-\d.]+), ([-\d.]+) · (\d+) available$/,(_,place,lat,lon,n)=>t(place)+' · '+isolate(lat+', '+lon)+' · المتاح '+n],
   [/^(\d+) demo listings included$/,(_,n)=>'منها '+n+' إعلانات تجريبية'],
   [/^(GPS position|Simulated position) · (.+) of (.+) km$/,(_,s,a,b)=>t(s)+' · '+a+' من '+b+' كم'],
   [/^(.+) is about (.+) km ahead\. Estimated (.+) min at 40 km\/h\.$/,(_,s,d,m)=>t(s)+' على بُعد '+d+' كم أمامك. مدة الوصول المقدّرة '+m+' دقيقة بسرعة 40 كم/ساعة.'],
   [/^Item (\d+) · (.+)$/,(_,n,label)=>'المنتج '+n+' · '+t(label)],
   [/^Review (\d+) missing or invalid fields?$/,(_,n)=>'حقول ناقصة أو غير صالحة للمراجعة ('+n+')'],
   [/^Review draft · (\d+) to check$/,(_,n)=>'مراجعة المسوّدة · حقول تحتاج إلى مراجعة ('+n+')'],
   [/^Product (\d+)$/,(_,n)=>'المنتج '+n],
   [/^Use suggested AED (.+)$/,(_,a)=>'استخدم السعر المقترح ('+a+' درهم)'],
   [/^(.+) · (\d+) items?$/,(_,o,n)=>t(o)+' · '+(n==='1'?'منتج واحد':n==='2'?'منتجان':n+' منتجات')],
   [/^Check any wording the catalogue could not match — ([\s\S]+)$/,(_,text)=>'راجع الكلمات التي لم يتعرّف إليها الدليل — '+text],
   [/^Speech recognition could not finish .+$/,()=> 'لم يكتمل التعرّف على الصوت. يمكنك كتابة النص.'],
   [/^(.+) · AED (.+) per (.+) · (\d+) available$/,(_,shop,a,u,n)=>t(shop)+' · '+a+' درهم '+per(u)+' · المتاح '+n],
   [/^Pre-order prepared · AED (.+)\. The seller can confirm the final pickup in the sales ledger\.$/,(_,a)=>'أُعدّ الطلب المسبق بقيمة '+a+' درهم. يمكن للبائع تأكيد الاستلام في سجل المبيعات.'],
   [/^(\d+) paid pickups? across (\d+) seller accounts?$/,(_,n,s)=>'عمليات استلام مدفوعة ('+n+') · حسابات البائعين ('+s+')'],
   [/^(.+) · (\d+) units? · Ref (.+)$/,(_,shop,n,id)=>t(shop)+' · الكمية '+n+' · المرجع '+isolate(id)],
   [/^(\d+) shared batches · (\d+) pending cook approvals$/,(_,n,m)=>'عروض مشتركة ('+n+') · بانتظار تأكيد المطبخ ('+m+')'],
   [/^(.+) · (.+) · (.+) UAE · AED (.+)$/,(_,s,p,c,a)=>t(s)+' · '+t(p)+' · '+date(c)+' بتوقيت الإمارات · '+a+' درهم'],
   [/^(\d+) \/ (\d+) reserved · (.+)$/,(_,n,m,s)=>'المحجوز '+n+' من '+m+' · '+t(s)],
   [/^(\d+) available · AED (.+) per (.+)$/,(_,n,a,u)=>'المتاح '+n+' · '+a+' درهم '+per(u)],
   [/^Reorder (.+)$/,(_,v)=>'إعادة طلب '+t(v)],
   [/^Unexpected token|^Unexpected end of JSON|^JSON.parse:/,()=> 'تعذّر قراءة ردّ الخادم. تأكّد من تشغيل خادم قافلة.'],
   [/^signal timed out|^The operation was aborted|^The user aborted|^Request timed out/i,()=> 'انتهت مهلة الطلب أو أُلغي. أعد المحاولة.']
  ];
  function t(value){
    const s=String(value??'');
    if(strings.has(s))return strings.get(s);
    if(/^AED [\d.,]+$/.test(s))return s.slice(4)+' درهم';
    if(/^\d{1,2}:\d\d\s*(AM|PM)$/.test(s))return date(s);
    if(!/[a-z]/i.test(s))return s;
    for(const [pattern,render] of patterns){
      const match=s.match(pattern);
      if(match)return render(...match);
    }
    return s;
  }
  const originals=new WeakMap();
  function render(node,field,raw,write,custom){
    if(raw==null||!raw.trim())return;
    let state=originals.get(node);
    const old=state?.get(field);
    const en=old&&raw===old.view?old.source:raw;
    const view=rtl()?(custom??en.replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,text,b)=>a+t(text)+b)):en;
    if(!state){state=new Map();originals.set(node,state);}
    state.set(field,{source:en,view});
    if(view!==raw)write(view);
  }
  function text(node){
    const parent=node.parentElement;
    if(!parent||!node.data.trim()||parent.closest('style,script,textarea,noscript,[data-original],#voice-en:not([data-start]),#voice-ar,#language-switch,#meter-rows small,.filename'))return;
    render(node,'text',node.data,value=>node.data=value,parent.dataset.arText);
  }
  const attributes=['placeholder','aria-label','aria-description','aria-valuetext','title','alt','content'];
  function translateLink(a){
    const href=a.getAttribute('href');
    if(!href||!/^\.?\/?(story|guide|index)\.html(?:[?#]|$)/.test(href))return;
    const url=new URL(href,location.href);
    if(explicit||rtl())url.searchParams.set('lang',root.lang);
    else url.searchParams.delete('lang');
    const next=href.split(/[?#]/)[0]+url.search+url.hash;
    if(next!==href)a.setAttribute('href',next);
  }
  const presets=new WeakMap();
  function preset(input,value,arabic=t(value)){
    if(!input)return;
    presets.delete(input);
    if(!value||!arabic||value===arabic)return;
    const p={en:value,ar:arabic};
    presets.set(input,p);
    input.value=p[root.lang];
  }
  function canonical(input){
    const p=presets.get(input);
    return p&&input.value===p.ar?p.en:input.value;
  }
  function filePicker(input){
    if(input.closest("[data-original]"))return;
    if(input.id==='ai-audio'||input.parentElement.classList.contains('attachment'))return;
    const wrap=document.createElement('span');
    wrap.className='attachment';
    const btn=document.createElement('span'),file=document.createElement('span');
    btn.className='button small';btn.textContent='Choose file';
    input.before(wrap);wrap.append(btn,file,input);
    const display=()=>{
      const name=input.files?.[0]?.name;
      file.className=name?'filename':'';
      file.textContent=name||'No file selected';
    };
    input.addEventListener('change',display);display();
  }
  function element(e){
    if(e.closest("[data-original]"))return;
    if(e.matches('script,style,link,[data-original],#language-switch'))return;
    for(const a of attributes){
      if(!e.hasAttribute(a)||(a==='content'&&e.name!=='description'))continue;
      render(e,a,e.getAttribute(a),value=>e.setAttribute(a,value));
    }
    if(e.tagName==='A')translateLink(e);
    if(e.tagName==='INPUT'){
      if(e.type==='file')filePicker(e);
      if(e.id.startsWith('en-')){e.dir='ltr';e.lang='en';}
      if(e.id.startsWith('ar-'))e.dir='rtl';
      const p=presets.get(e);
      if(p&&(p.ar===e.value||p.en===e.value))e.value=p[root.lang];
    }
  }
  function apply(node){
    if(node.nodeType===3)return text(node);
    if(node.nodeType!==1)return;
    element(node);
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
    let next;
    while((next=walker.nextNode()))next.nodeType===3?text(next):element(next);
  }
  const updates=new MutationObserver(batch=>{
    for(const m of batch){
      if(!m.target.isConnected)continue;
      if(m.type==='childList'){for(const n of m.addedNodes)if(n.isConnected)apply(n);}
      else if(m.type==='characterData')text(m.target);
      else element(m.target);
    }
  });
  function observe(){
    updates.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[...attributes,'href']});
  }
  function updateButton(){
    const button=document.getElementById('language-switch');
    button.lang=rtl()?'en':'ar';
    button.dir=rtl()?'ltr':'rtl';
    button.querySelector('span').textContent=rtl()?'English':'العربية';
    button.setAttribute('aria-label',rtl()?'Switch to English':'التبديل إلى العربية');
    button.title=rtl()?'التبديل إلى الإنجليزية':'Switch to Arabic';
  }
  function prepare(){
    if(!root.classList.contains('language-pending'))return;
    try{updateButton();apply(root);observe();}
    finally{root.classList.remove('language-pending');}
  }
  function paint(){
    updates.disconnect();
    updateButton();
    for(const input of document.querySelectorAll('input[data-lang-error],textarea[data-lang-error]'))clearError(input);
    apply(root);
    observe();
    document.dispatchEvent(new CustomEvent('site:language',{detail:root.lang}));
    window.dispatchEvent(new Event('resize'));
  }
  function clearError(input){
    if(input.hasAttribute('data-lang-error')){input.setCustomValidity('');input.removeAttribute('data-lang-error');}
  }
  function init(){
    if(window.QafilahCatalog){
      for(const row of [...QafilahCatalog.catalog,...QafilahCatalog.places])strings.set(row.en,row.ar);
    }
    for(const input of document.querySelectorAll('input[type=file]'))filePicker(input);
    for(const id of ['batch-note','batch-title','batch-shop','batch-place']){
      const input=document.getElementById(id);if(input)preset(input,input.value);
    }
    document.addEventListener('input',e=>{
      if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement){
        presets.delete(e.target);clearError(e.target);
      }
    },true);
    document.addEventListener('change',e=>{if(e.target instanceof HTMLInputElement)clearError(e.target);},true);
    document.addEventListener('invalid',e=>{
      const f=e.target,v=f.validity;
      if(!rtl()||!v||v.customError)return;
      const msg=v.valueMissing?(f.type==='checkbox'?'يرجى تأكيد هذا الخيار.':f.type==='file'?'اختر ملفًا أولًا.':'يرجى تعبئة هذا الحقل.'):
        v.rangeUnderflow?'أدخِل قيمة لا تقلّ عن '+f.min+'.':v.rangeOverflow?'أدخِل قيمة لا تزيد على '+f.max+'.':
        v.badInput||v.stepMismatch?'أدخِل رقمًا صالحًا ضمن النطاق المحدّد.':'تحقّق من صيغة هذا الحقل.';
      f.dataset.langError='';f.setCustomValidity(msg);
      setTimeout(()=>clearError(f),0);
    },true);
    document.getElementById('language-switch').addEventListener('click',()=>{
      explicit=true;
      language(rtl()?'en':'ar');
      try{localStorage.setItem(key,root.lang);}catch{}
      if(location.protocol==='https:'||location.protocol==='http:'||query.has('lang')){
        const url=new URL(location.href);url.searchParams.set('lang',root.lang);
        try{history.replaceState(history.state,'',url);}catch{}
      }
      paint();
    });
    paint();
    root.classList.remove('language-pending');
  }
  window.SiteLanguage={prepare,rtl,t,preset,canonical,local:s=>rtl()?t(s):s};
  document.addEventListener('DOMContentLoaded',init,{once:true});
})();
