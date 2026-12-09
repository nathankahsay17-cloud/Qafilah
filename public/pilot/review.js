(function(){
 const key='draft=';
 function token(){const hash=location.hash.slice(1);return hash.startsWith(key)?hash.slice(key.length):null;}
 async function recover(){
  const value=token();if(!value)return;
  history.replaceState(null,'',location.pathname+location.search+'#studio');
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  try{
   const r=await fetch('/api/voice-draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:value}),cache:'no-store'});
   const data=await r.json();if(!r.ok)throw Error(data.error||'Draft unavailable');
   window.dispatchEvent(new CustomEvent('qafilah:review',{detail:{...data,privateToken:value}}));
  }catch(e){WaslUI.notice(e.message||'This inbox draft is unavailable.');}
 }
 recover();window.addEventListener('hashchange',recover);
})();