window.QafilahCommunity=function setupCommunity({headers,online}){
  const {el,esc,id,load,save,notice}=WaslUI,key='qafilah-batch-demo-v1',profileKey='qafilah-story-profile-v1';
  let grower=load(profileKey,'')||id(),published=false;
  const clock = stamp=>new Date(stamp).toLocaleString('en-GB',{timeZone:'Asia/Dubai',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  function url(key){return QafilahQR.storyURL(key,QafilahQR.labelBase());}
  function drawLabel(){
    el('story-qr').src=QafilahQR.toDataURL(url('mezairaa'));
    const base=QafilahQR.labelBase();el('qr-address').value=base;
    if(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname))el('label-host-hint').textContent='This address works on this device only. Use a published address to scan with a phone.';
    else if((base.startsWith('https://raw.githack.com/')||base.startsWith('https://rawcdn.githack.com/')))el('label-host-hint').textContent='The sample QR opens the public grower story online. If a notice appears, choose “Open the page”. Orders on this device stay local.';
    else if(location.protocol==='file:')el('label-host-hint').textContent='The printed label uses the saved website. A phone must be able to reach that address.';
    else el('label-host-hint').textContent='';
  }
  document.addEventListener('site:language',()=>{el('story-qr').src=QafilahQR.toDataURL(url('mezairaa'));});
  el('qr-apply').onclick=()=>{try{const raw=el('qr-address').value.trim();const u=new URL(raw);if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw Error();const target=QafilahQR.storyURL('mezairaa',u.href);QafilahQR.toDataURL(target);localStorage.setItem('qafilah-label-address-v1',u.href);drawLabel();notice('Printed label address updated.');}catch{notice('Enter the full HTTP or HTTPS address of your pilot index.html.');}};
  el('qr-reset').onclick=()=>{try{localStorage.removeItem('qafilah-label-address-v1');}catch{}drawLabel();};drawLabel();
  function draw(){const s=load(key,{}),n=s.reserved?6:5;el('batch-count').textContent=n+' / 6';el('batch-dots').innerHTML=Array.from({length:6},(_,i)=>'<i class="'+(i<n?'filled':'')+'"></i>').join('');el('batch-reserve').disabled=!!s.reserved;el('batch-reserve').textContent=s.reserved?'Your portion is reserved':'Reserve the sixth portion';el('batch-confirm').hidden=!s.reserved||!!s.confirmed;
    el('batch-status').textContent=s.confirmed?'Batch confirmed · pickup at 4:00 PM.':s.reserved?'Minimum reached. The cook can now confirm the batch.':'One more portion unlocks the cook’s decision.';
    el('batch-inbox').textContent=s.confirmed?'Confirmed for the six visitors. No payment has been recorded.':s.reserved?'1 approval request · Prepare six portions for 4:00 PM?':'No requests yet. Five visitors have reserved.';}
  function change(value){if(save(key,value))draw();else notice('Browser storage is unavailable.');}
  el('batch-reserve').onclick=()=>{if(!load(key,{}).reserved)change({reserved:true,confirmed:false});};
  el('batch-confirm').onclick=()=>{if(load(key,{}).reserved)change({reserved:true,confirmed:true});};el('batch-reset').onclick=()=>change({});
  window.addEventListener('storage',e=>{if(e.key===key)draw();});
  async function req(path,body){const resp=await fetch('/api/'+path,{method:body?'POST':'GET',headers:headers(),body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(12000)});const data=await resp.json().catch(()=>({}));if(!resp.ok)throw Error(data.error||'The shared service is unavailable.');return data;}
  let busy=false;
  async function refresh(){if(!el('shared-kitchen').open)return;if(!online()){el('shared-batch-status').textContent='Shared batches need the connected market. The sixth-portion demo above works offline.';return;}
    try{const data=await req('batches');el('shared-batch-status').textContent=data.batches.length+' shared batches · '+data.inbox.length+' pending cook approvals';
      el('shared-batches').innerHTML=data.batches.map(x=>'<div class="shared-batch"><div><strong>'+esc(x.title)+'</strong><small>'+esc(x.shop)+' · '+esc(x.place)+' · '+esc(clock(x.pickupAt))+' UAE · AED '+esc((x.cents/100).toFixed(2))+'</small><small>'+esc(x.reserved)+' / '+esc(x.minimum)+' reserved · '+esc(x.status)+'</small></div>'+(x.mine&&x.status==='awaiting'?'<button class="button small" data-decision="confirm" data-batch="'+esc(x.id)+'">Confirm batch</button><button class="button small" data-decision="decline" data-batch="'+esc(x.id)+'">Decline</button>':!x.mine&&x.available>0&&!x.myReserved&&['open','awaiting','confirmed'].includes(x.status)?'<button class="button small" data-reserve="'+esc(x.id)+'">Reserve one</button>':'')+'</div>').join('');}
    catch(e){el('shared-batch-status').textContent=e.message;}}
  const today=new Date(Date.now()+4*3600000),day=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()+(today.getUTCHours()>=15?1:0))).toISOString().slice(0,10);
  el('batch-deadline').value=day+'T15:00';el('batch-pickup').value=day+'T16:00';
  function parse(){let t=el('batch-note').value.toLowerCase().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));const m=t.match(/(?:if|minimum|at least)\s+(\d+|six)|(?:إذا|اذا|على الأقل)\s*(?:حجزوا?\s*)?(\d+|ستة|ست)/);const word=m?.[1]||m?.[2];if(word)el('batch-min').value=/^\d+$/.test(word)?word:6;
    const pickup=t.match(/(?:at|الساعة)\s*(\d{1,2}|four|أربع|اربع)(?::(\d{2}))?\s*(pm|am|العصر|المساء)?/);if(pickup){let h=/^\d/.test(pickup[1])?+pickup[1]:4;if(['pm','العصر','المساء'].includes(pickup[3])&&h<12)h+=12;if(pickup[3]==='am'&&h===12)h=0;if(h<24){el('batch-pickup').value=day+'T'+String(h).padStart(2,'0')+':'+(pickup[2]||'00');}}
    if(/regag|رقاق|رقاق|رڨاق/.test(t))el('batch-title').value='Fresh regag';if(el('batch-title').value==='Fresh regag')SiteLanguage.preset(el('batch-title'),'Fresh regag');el('shared-batch-status').textContent='Review the kitchen, threshold and pickup fields before opening the batch.';}
  el('batch-parse').onclick=parse;el('batch-listen').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){notice('Type the cook’s offer or use the recorded example.');return;}const r=new R();r.lang='ar-AE';r.onresult=e=>{el('batch-note').value=e.results[0][0].transcript;parse();};r.onerror=()=>notice('Microphone unavailable. Enter the offer in the field.');try{r.start();}catch{notice('Microphone unavailable.');}};
  el('shared-kitchen').ontoggle=refresh;
  let createId=id(), reserveIds={};
  async function action(body){if(busy)return;busy=true;try{if(!online())throw Error('This action needs the shared market server.');await req('batches',body);if(body.action==='create')createId=id();await refresh();}catch(e){el('shared-batch-status').textContent=e.message;}finally{busy=false;}}
  el('batch-create').onsubmit=e=>{e.preventDefault();if(Portal.online&&!Portal.account.user)return Portal.open();action({action:'create',id:createId,shop:el('batch-shop').value,title:el('batch-title').value,place:el('batch-place').value,minimum:+el('batch-min').value,capacity:+el('batch-max').value,cents:Math.round(+el('batch-price').value*100),deadline:new Date(el('batch-deadline').value+':00+04:00').toISOString(),pickupAt:new Date(el('batch-pickup').value+':00+04:00').toISOString()});};
  el('shared-batches').onclick=e=>{const x=e.target.closest('button');if(!x)return;const b=x.dataset.reserve||x.dataset.batch;if(x.dataset.reserve){reserveIds[b]??=id();action({action:'reserve',id:reserveIds[b],batch:b,qty:1});}else action({action:'decide',batch:b,decision:x.dataset.decision});};
  async function profile(){
   if(!Portal.account.user)return;
   const value=await Portal.api('my-story');grower=value.key;published=value.published;ownLink();
  }
  window.addEventListener('wasl:account',()=>profile().catch(()=>{}));
  Portal.ready.then(()=>profile().catch(()=>{}));
  function ownLink(){el('own-story-link').href='story.html?grower='+encodeURIComponent(grower);el('own-story-link').hidden=!published;}
  function b64(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(f);});}
  el('story-form').onsubmit=async e=>{e.preventDefault();if(Portal.online&&!Portal.account.user)return Portal.open();try{if(!online())throw Error('Publishing a family recording needs the shared market server.');await profile();const f=el('story-audio-file').files[0],t=el('story-caption-file').files[0];if(f.size>450000||t.size>14000)throw Error('Use a recording under 450 KB and a short WebVTT caption file.');await req('stories',{action:'publish',grower,name:el('story-name').value,audio:await b64(f),mime:f.type.split(';')[0],captions:await t.text(),consent:el('story-consent').checked});published=true;ownLink();el('story-result').textContent='Story published. Keep this label when updating your recording or stock.';}catch(e){el('story-result').textContent=e.message;}};
  el('story-withdraw').onclick=async()=>{try{if(!online())throw Error('Connect to the shared market to withdraw your story.');await req('stories',{action:'withdraw',grower});published=false;ownLink();el('story-result').textContent='The recording and captions have been withdrawn.';}catch(e){el('story-result').textContent=e.message;}};
  ownLink();draw();return {draw,refresh};
};
