import {expire} from './market.mjs';
const result=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','Vary':'Authorization'}});
const deny=(message,status=400)=>result({error:message},status);
const types=new Set(['audio/mpeg','audio/mp4','audio/ogg','audio/webm']);
const validId=s=>typeof s==='string'&&/^[a-f0-9-]{16,80}$/i.test(s);
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
function timed(text){
 if(typeof text!=='string'||text.length>14000||!/^WEBVTT(?:\r?\n|$)/.test(text))return null;
 const blocks=text.replace(/\r/g,'').trim().split(/\n[ \t]*\n/).slice(1),cues=[];
 function seconds(s){const [h,m,rest]=s.split(':');return Number(h)*3600+Number(m)*60+Number(rest);}
 for(const block of blocks){const lines=block.trim().split('\n');let i=lines.findIndex(line=>line.includes('-->'));if(i<0||i>1)return null;
  const match=lines[i].trim().match(/^(\d{2}:[0-5]\d:[0-5]\d\.\d{3})\s+-->\s+(\d{2}:[0-5]\d:[0-5]\d\.\d{3})$/);
  if(!match)return null;const start=seconds(match[1]),end=seconds(match[2]),caption=lines.slice(i+1).join(' ').trim();if(!caption||caption.length>350||start<(cues.at(-1)?.end||0)||end<=start||end>90)return null;cues.push({start,end,text:caption});}
 return cues.length>0&&cues.length<=60?cues:null;
}
export async function handleStories(req,db){
 try{if(!db)return deny('Shared story service unavailable.',503);const u=new URL(req.url);
 if(req.method==='GET'){await expire(db);const id=u.searchParams.get('grower');if(!validId(id))return deny('Grower not found.',404);
  const story=await db.prepare('SELECT name,mime,audio,cues FROM q_growers WHERE id=? AND active=1').bind(id).first();if(!story)return deny('This story is unavailable.',404);
  const rows=await db.prepare("SELECT l.id,l.en,l.ar,l.unit,l.cents/100.0 AS price,l.qty-COALESCE((SELECT SUM(o.qty) FROM q_orders o WHERE o.listing=l.id AND o.status IN ('paid','requested')),0) AS stock FROM q_listings l JOIN q_growers g ON g.owner=l.owner WHERE g.id=? AND g.active=1 AND l.paused=0 ORDER BY l.at DESC,l.id DESC").bind(id).all();
  return result({...story,cues:JSON.parse(story.cues),listings:rows.results});}
 if(req.method!=='POST')return deny('Unsupported method.',405);if(req.headers.get('origin')&&req.headers.get('origin')!==u.origin)return deny('Invalid request origin.',403);
 const token=/^Bearer ([a-f0-9-]{32,100})$/i.exec(req.headers.get('authorization')||'')?.[1];if(!token)return deny('Seller access is required.',403);
 const raw=await req.text();if(raw.length>640000)return deny('Recording too large.',413);let d;try{d=JSON.parse(raw);}catch{return deny('Invalid story data.');}
 if(!validId(d?.grower))return deny('Invalid grower label.');const owner=await hash(token);
 if(d.action==='withdraw'){const removed=await db.prepare("UPDATE q_growers SET active=0,audio='',mime='',cues='[]',name='' WHERE id=? AND owner=?").bind(d.grower,owner).run();return removed.meta.changes?result({withdrawn:true}):deny('This label belongs to another seller or is unavailable.',403);}
 const cues=timed(d.captions);
 if(d.action!=='publish'||d.consent!==true||typeof d.name!=='string'||!d.name.trim()||d.name.length>80||!cues||!types.has(d.mime)||typeof d.audio!=='string'||d.audio.length<8||d.audio.length>600000||d.audio.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(d.audio))return deny('Provide your name, recording, valid timed English captions and approval.');
 const stored=await db.prepare('INSERT INTO q_growers(id,owner,name,mime,audio,cues,active) VALUES(?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET name=excluded.name,mime=excluded.mime,audio=excluded.audio,cues=excluded.cues,active=1 WHERE q_growers.owner=excluded.owner').bind(d.grower,owner,d.name.trim(),d.mime,d.audio,JSON.stringify(cues)).run();
 return stored.meta.changes?result({grower:d.grower},201):deny('This label belongs to another seller.',403);
 }catch{return deny('Shared story service unavailable. Please retry.',503);}
}
