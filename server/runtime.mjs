import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {dirname,extname,resolve,sep,join} from 'node:path';
import {mkdirSync,statSync,createReadStream,readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {access,need,json,metaReady} from './access.mjs';
import {messaging} from './messaging.mjs';
import {extract,speech} from './ai.mjs';

const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript; charset=utf-8','.json':'application/json','.vtt':'text/vtt; charset=utf-8','.mp4':'video/mp4','.mp3':'audio/mpeg','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml'};
const root=fileURLToPath(new URL('../',import.meta.url));
export function start({app,install,env=process.env,send=fetch}){
 const q=app==='qafilah',port=Number(env.PORT||(q?4174:4173)),host=env.HOST||'127.0.0.1';
 const base=resolve(env.WASL_DATA||(q&&env.QAFILAH_DB&&env.QAFILAH_DB!==':memory:'?dirname(env.QAFILAH_DB):join(homedir(),'.team-wasl',app)));
 const assets=resolve(root,q?'public':'dist');
 const origin=new URL(env.PUBLIC_ORIGIN||('http://'+host+':'+port)).origin;
 const isTLS=origin.startsWith('https:');
 if(!isTLS&&!['127.0.0.1','localhost'].includes(host))throw Error('Set PUBLIC_ORIGIN to your HTTPS address before hosting.');
 if([base,...(q&&env.QAFILAH_DB?[resolve(env.QAFILAH_DB)]:[])].some(p=>p===assets||p.startsWith(assets+sep)))throw Error('Keep data outside the web folder.');
 mkdirSync(base,{recursive:true,mode:0o700});
 const db=new DatabaseSync(join(base,app+'.sqlite'));
 const ctx={root,base,assets,db,host,origin,env,app,send};
 const a=ctx.access=access(ctx);
 const wa=ctx.wa=messaging(ctx);
 const feature=ctx.feature=install(ctx);
 async function routes(req,ip){
  const path=new URL(req.url).pathname,post=req.method==='POST';
  if(path==='/api/whatsapp')return wa.incoming(req);
  if(post){
   const from=req.headers.get('origin');
   need(!from||from===origin||(!isTLS&&['http://localhost:'+port,'http://127.0.0.1:'+port].includes(from)),'denied',403);
   need(!['cross-site','same-site'].includes(req.headers.get('sec-fetch-site'))||from===origin,'denied',403);
  }
  const u=a.session(req);
  if(path==='/api/account')return a.account(req,u,ip);
  if(path==='/api/status'&&!post)return json({app,ok:true});
  if(path==='/api/link'&&post){need(u,'login',401);return wa.confirm(u,(await req.json()).pin);}
  if(path==='/api/settings'){
   need(u?.admin,'denied',403);
   if(!post)return json(a.settings());
   const d=await req.json();
   if(d.action==='save')return json(a.updateSettings(d.values||{},d.remove||[]));
   if(d.action==='test'){
    a.allow('checks'+u.id,24,3600000);
    const c=a.config();
    if(d.kind==='meta'){
     need(c.WA_PHONE_NUMBER_ID&&c.META_GRAPH_VERSION&&c.WA_ACCESS_TOKEN,'noWa',400);
     const r=await send('https://graph.facebook.com/'+c.META_GRAPH_VERSION+'/'+c.WA_PHONE_NUMBER_ID+'?fields=id,display_phone_number',{headers:{Authorization:'Bearer '+c.WA_ACCESS_TOKEN},signal:AbortSignal.timeout(12000)});
     need(r.ok&&(await r.json()).id===c.WA_PHONE_NUMBER_ID,'metaTest',502);
     return json({ok:true,webhook:metaReady(c)});
    }
    if(d.kind==='voice'){
     need(q,'invalid');
     const note=readFileSync(join(assets,'pilot/media/vendor-ar.mp3'));
     return json({ok:true,sample:await speech(c,new Blob([note],{type:'audio/mpeg'}),send)});
    }
    if(d.kind==='ai'){
     const answer=await extract(c,'Return the number of boxes from the offer.','3 boxes of dates',{boxes:'number'},null,send);
     need(answer.boxes===3,'provider',502);return json({ok:true});
    }
   }
   need(false);
  }
  if(path==='/api/state'&&!q){
   need(u,'login',401);
   if(!post)return json({state:JSON.parse(u.state),revision:u.revision,owner:u.id});
   const d=await req.json(),s=JSON.stringify(d.state);
   need(!d.owner||d.owner===u.id,'conflict',409);
   need(d.state&&typeof d.state==='object'&&!Array.isArray(d.state)&&s.length<=380000,'invalid');
   need(a.exec('UPDATE members SET state=?,revision=revision+1 WHERE id=? AND revision=?',s,u.id,d.revision).changes,'conflict',409);
   return json({revision:d.revision+1});
  }
  return feature.route({req,path,u,ip,post});
 }
 const server=createServer(async(req,res)=>{
  try{
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('Referrer-Policy','no-referrer');
   res.setHeader('X-Frame-Options','DENY');
   res.setHeader('Cache-Control','no-store');
   if(!isTLS)need(['127.0.0.1:'+req.socket.localPort,'localhost:'+req.socket.localPort].includes(req.headers.host),'denied',403);
   const url=new URL(req.url,origin);
   need(url.origin===origin,'denied',403);
   if(url.pathname.startsWith('/api/')){
    need(['GET','POST'].includes(req.method),'method',405);
    const ip=env.TRUST_PROXY==='1'&&req.headers['x-real-ip']?String(req.headers['x-real-ip']).slice(0,64):req.socket.remoteAddress,parts=[];let count=0;
    const limit=['/api/analyze','/api/advisor','/api/bill','/api/photo'].includes(url.pathname)?13631488:['/api/whatsapp','/api/stories','/api/state','/api/market','/api/voice-draft'].includes(url.pathname)?1048576:65536;
    if(req.method==='POST')a.allow('requests:'+ip,500,60000);
    for await(const part of req){count+=part.length;need(count<=limit,'tooLarge',413);parts.push(part);}
    const r=new Request(url,{method:req.method,headers:req.headers,body:count?Buffer.concat(parts):undefined});
    const response=await routes(r,ip);
    need(response instanceof Response,'missing',404);
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
    if(url.pathname==='/api/whatsapp')setImmediate(()=>wa.flush().catch(()=>{}));return;
   }
   need(['GET','HEAD'].includes(req.method),'method',405);
   if(q&&url.pathname==='/'){res.writeHead(302,{Location:'/pilot/index.html'+url.search});res.end();return;}
   let p=resolve(assets,'.'+decodeURIComponent(url.pathname));
   need(p===assets||p.startsWith(assets+sep),'missing',404);
   if(statSync(p).isDirectory())p=resolve(p,'index.html');
   const size=statSync(p).size;
   let start=0,end=size-1,status=200;
   res.setHeader('Content-Type',types[extname(p)]||'application/octet-stream');
   res.setHeader('Accept-Ranges','bytes');
   const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
   if(range){
    start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
    end=range[1]&&range[2]?Math.min(Number(range[2]),size-1):size-1;
    if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}
    status=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
   }
   res.writeHead(status,{'Content-Length':Math.max(0,end-start+1)});
   if(!size||req.method==='HEAD')res.end();else createReadStream(p,{start,end}).on('error',()=>res.destroy()).pipe(res);
  }catch(e){if(res.headersSent)return res.end();const code=e.expose?e.status:e.code==='ENOENT'?404:e.name==='TimeoutError'?504:400;
   res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.expose?e.message:code===504?'timeout':'invalid'}));}
 });
 const tick=setInterval(()=>wa.flush().catch(()=>{}),5000);tick.unref();
 const monitor=setInterval(()=>Promise.resolve(feature.tick?.()).catch(()=>{}),60000);monitor.unref();
 server.on('close',()=>{clearInterval(tick);clearInterval(monitor);feature.close?.();db.close();});
 server.listen(port,host,()=>console.log((q?'Qafilah':'Ghayth')+'  '+origin+'/'));
 return {server,ctx};
}
