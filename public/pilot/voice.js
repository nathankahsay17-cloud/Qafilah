window.QafilahVoice = function setupVoice({setDraft, getItems}) {
  const {el, notice} = WaslUI, audio = el('voice-readback');
  let listening, handsFree = false, utterance, generation = 0;
  const normalize = s => String(s).toLowerCase().replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[َ-ْ]/g,'').replace(/[إأآ]/g,'ا').replace(/٫/g,'.').replace(/[،,!؟?]/g,' ').replace(/\.(?!\d)/g,' ').trim().replace(/\s+/g,' ');
  const numbers = {'اثنعش':12,'ثنعش':12,'اثنا عشر':12,'اثنتي عشرة':12,'خمسطعش':15,'خمسة عشر':15,'خمس عشرة':15,'twelve':12,'fifteen':15,'twenty five':25,'خمسة وعشرين':25};
  function stop(){handsFree=false;generation++;if(listening){listening.onend=null;listening.abort();listening=null;}audio.pause();window.speechSynthesis?.cancel();el('voice-mic').textContent='Start voice commands';}
  function enable(){for(const name of ['voice-correct','voice-publish','voice-replay'])el(name).disabled=!getItems().length;}
  function speak(){
    enable();const rows=getItems();if(!rows.length)return;
    const r=rows[0],place=el('place').value.trim();
    const exact=el('listing-form').matches(':valid')&&rows.length===1&&/khalas/i.test(r.en)&&r.ar==='تمر خلاص'&&r.unit==='box'&&r.price===25&&[12,15].includes(r.qty)&&/mezair|مزيرعة/i.test(place);
    const clip=exact?'review-'+r.qty:null,sample=window.QafilahSamples[clip];
    const complete=place&&rows.every(x=>x.qty>0&&x.price>0&&x.unit&&x.en&&x.ar)&&el('listing-form').matches(':valid');
    const ar=sample?.transcript_ar||rows.map(x=>(x.qty>0?x.qty+' × ':'الكمية غير محددة، ')+(x.ar||'منتج')+'، '+(x.price>0?'سعر الوحدة '+x.price+' درهم':'السعر غير محدد')).join('. ')+'. '+(place?'الاستلام من '+SiteLanguage.t(place):'مكان الاستلام غير محدد')+(complete?'. إذا كل شي صح، قولي انشري.':'. راجعي البيانات الناقصة قبل النشر.');
    const en=sample?.translation_en||rows.map(x=>(x.qty>0?x.qty+' × ':'Quantity needed · ')+(x.en||'Item')+(x.price>0?' at AED '+x.price:' · Price needed')+(x.unit?' per '+x.unit:' · Unit needed')).join(' · ')+(place?'. Pickup in '+place+'.':'. Pickup location needed.')+(complete?'':' Check the missing fields before publishing.');
    el('voice-ar').textContent=ar;el('voice-en').removeAttribute('data-start');el('voice-en').textContent=en;el('voice-indicator').textContent=clip?'Recorded Emirati-script readback':'Draft readback';
    const serial=++generation;audio.pause();window.speechSynthesis?.cancel();
    function next(){if(serial===generation&&handsFree)listen();}
    if(clip){audio.src='media/'+clip+'.mp3';audio.onended=next;audio.play().catch(()=>{el('voice-indicator').textContent='Audio unavailable · use Read my draft aloud to retry.';next();});}
    else if('speechSynthesis' in window){utterance=new SpeechSynthesisUtterance(ar);utterance.lang='ar-AE';const voices=speechSynthesis.getVoices();const v=voices.find(x=>/^ar-AE/i.test(x.lang))||voices.find(x=>/^ar/i.test(x.lang));if(v)utterance.voice=v;utterance.onend=next;utterance.onerror=()=>{if(serial===generation){el('voice-indicator').textContent='Audio unavailable on this browser. The full readback is shown.';next();}};speechSynthesis.speak(utterance);}
    else{el('voice-indicator').textContent='This browser displays the readback as text.';next();}
  }
  function command(raw){
    const t=normalize(raw),rows=getItems();if(!rows.length){notice('Start the date example or prepare a draft first.');return;}
    if(/^(publish( it| now| listing)?|confirm and publish|انشر[يه]?|انشر العرض|نشر|تاكيد النشر)$/.test(t)){
      stop();if(el('publish-listing').disabled){notice('Review the current offer before publishing.');return;}if(!el('listing-form').reportValidity()){notice('Check the highlighted listing field before publishing.');return;}
      el('listing-form').requestSubmit();return;
    }
    if(/^(repeat|read back|عيدي|عيد|اقرا|اقري)$/.test(t)){speak();return;}
    if(rows.length!==1){el('voice-indicator').textContent='For a multi-product draft, update the intended product below and replay the complete offer.';return;}
    const value=Number(t.match(/\b\d+(?:\.\d+)?\b/)?.[0]||Object.entries(numbers).find(([k])=>t.includes(k))?.[1]);
    if(/don't|do not|don't|لا تغير|لا تعدل/.test(t)){el('voice-indicator').textContent='The previous draft is still ready for review.';return;}
    const price=/price|dirham|سعر|درهم/.test(t),quantity=/box|quantity|make that|علب|كمي|خليها|خلها|عدد/.test(t);
    if((price===quantity)||(!Number.isFinite(value)||(!price&&!Number.isInteger(value))||Math.abs(value*100-Math.round(value*100))>.000001)||value<=0||value>(price?100000:10000)){el('voice-indicator').textContent='Say a single correction, for example “Make that 12 boxes”, or say “Publish”.';return;}
    const input=el((price?'price-':'qty-')+'0');input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));speak();
  }
  function listen(){
    if(!handsFree||listening)return;
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){stop();el('voice-indicator').textContent='Microphone recognition is unavailable here. Use the example buttons or type a command.';return;}
    const sr=new SR();listening=sr;sr.lang='ar-AE';let heard=false;
    el('voice-mic').textContent='Stop voice commands';el('voice-indicator').textContent='Listening for your correction or approval…';
    sr.onresult=e=>{heard=true;const t=e.results[0][0].transcript;listening=null;el('voice-text').value=t;command(t);};
    sr.onerror=()=>{stop();el('voice-indicator').textContent='Microphone unavailable. The example buttons and typed commands still work.';};
    sr.onend=()=>{if(listening===sr)listening=null;if(!heard&&handsFree){stop();el('voice-indicator').textContent='Listening ended. Start voice commands to try again.';}};
    try{sr.start();}catch{stop();el('voice-indicator').textContent='Microphone unavailable. Use the example commands.';}
  }
  el('voice-start').onclick=()=>{stop();el('sample-audio').pause();el('visibility').value='sample';el('visibility').dispatchEvent(new Event('change'));el('transcript').value='عندي خمسطعش علبة تمر خلاص، العلبة بخمسة وعشرين درهم، والاستلام من مزيرعة.';
    setDraft({shop:'Mezaira’a family stall',items:[{key:'khalas',en:'Khalas dates',ar:'تمر خلاص',unit:'box',qty:15,price:25,grower:'mezairaa'}],place:'Mezaira’a',lat:23.1445,lon:53.77694},'Sample');speak();};
  el('voice-mic').onclick=()=>{if(handsFree){stop();return;}if(!getItems().length){el('voice-start').click();handsFree=true;el('voice-mic').textContent='Stop voice commands';return;}audio.pause();window.speechSynthesis?.cancel();handsFree=true;listen();};
  el('voice-correct').onclick=()=>command('Make that 12 boxes');el('voice-publish').onclick=()=>command('Publish');el('voice-replay').onclick=speak;el('voice-apply').onclick=()=>command(el('voice-text').value);
  function reviewRecording(){handsFree=true;el('voice-mic').textContent='Stop voice commands';speak();}
  return {enable,stop,speak,reviewRecording};
};
