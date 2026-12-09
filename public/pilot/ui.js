(function(){
"use strict";
const shapes={
 drop:'M12 3C9 7 5.5 11 5.5 15a6.5 6.5 0 0 0 13 0c0-4-3.5-8-6.5-12ZM9 16a3 3 0 0 0 3 2',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 leaf:'M20 3C11 2 4 5 4 12c0 4 3 6 6 6 7 0 10-7 10-15ZM3 21l12-12',sun:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',refresh:'M20 7v5h-5M4 17v-5h5M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1',
 pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM15.5 8.5l-2 5-5 2 2-5z',
 sliders:'M3 6h8m4 0h6M3 12h3m4 0h11M3 18h12m4 0h2M11 3v6M7 9v6m9 0v6',bars:'M3 20h18M6 16V9m5 7V4m5 12v-6',
 palm:'M12 21c1-6 1-10 0-13M4 11c2-5 4-6 8-3 4-4 7-3 9 0M3 8c3-6 6-6 9 0 2-7 6-6 8-5M12 8c4 0 6 3 7 6M12 8c-4 0-6 3-7 6',camp:'M2 20 12 4l10 16H2ZM9 20l3-6 3 6',
 tank:'M5 6c0-4 14-4 14 0v12c0 4-14 4-14 0zM5 6c0 4 14 4 14 0',wallet:'M3 6h17v13H3zM3 6l13-3 2 3m-4 5h6v4h-6z',
 store:'M3 10h18L18 4H6zM5 10v10h14V10M9 20v-6h5v6',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8',
 orders:'M5 4h14v17l-3-2-4 2-4-2-3 2zM8 9h8m-8 4h6',basket:'M2 10h20l-3 10H5zM6 10l4-6m8 6-4-6m-4 10v3m4-3v3',coffee:'M3 7h14v6c0 4-3 6-7 6s-7-2-7-6zM17 9h1a3 3 0 0 1 0 6h-1M2 22h17',
 route:'M2 6h12a4 4 0 1 1 0 8H9a3 3 0 1 0 0 6h10',map:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16',plus:'M12 4v16M4 12h16',check:'m4 12 5 5L20 6',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 wa:'M20 11.5a8.5 8.5 0 0 1-12.8 7.3l-4.2 1.1 1.1-4.1A8.5 8.5 0 1 1 20 11.5Zm-12-3c1 4 3.3 6 6.7 6.5l1-1.6-2.1-1.2-1 1c-1.4-.6-2.5-1.6-3.3-3l.9-1-1.1-2z', play:'m8 4 12 8-12 8z',close:'M5 5l14 14m0-14L5 19',list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1'
};
const el=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="'+(shapes[name]||shapes.grid)+'"/></svg>';
const dec=(scope=document)=>scope.querySelectorAll('[data-icon]').forEach(x=>{x.innerHTML=icon(x.dataset.icon);});
function nav(v){document.querySelectorAll('[data-page]').forEach(p=>p.hidden=p.dataset.page!==v);document.querySelectorAll('.nav').forEach(b=>{b.classList.toggle('active',b.dataset.view===v);if(b.dataset.view===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}
const metric=(label,value,unit,detail,kind)=>'<div class="metric"><div class="label">'+icon(kind)+esc(label)+'</div><b>'+esc(value)+(unit?'<em>'+esc(unit)+'</em>':'')+'</b><small>'+esc(detail)+'</small></div>';
const fact=(label,value)=>'<div class="fact"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
const field=(label,id,value,type='text',attrs='')=>'<label class="field">'+esc(label)+'<input type="'+type+'" id="'+id+'" value="'+esc(value)+'" '+attrs+'></label>';
function load(k,d){try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}}
let timer;function notice(m){let n=el('notice');n.textContent=m;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,5200);}
function csv(name,rows){function cell(x){let s=String(x??'');if(/^[=+@\t\r]/.test(s)||/^-[^\d]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}let u=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
const id=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
window.WaslUI={el,esc,icon,dec,nav,metric,fact,field,load,save,notice,csv,id};
})();