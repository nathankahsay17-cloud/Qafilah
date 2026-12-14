import { createServer } from 'node:http';
import { existsSync, mkdirSync, statSync, createReadStream } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleBatches } from './batches.mjs';
import { handleStories } from './stories.mjs';
import { handleMarket } from './market.mjs';
import { openMarketDatabase } from './sqlite.mjs';
import { handleInbox } from './inbox.mjs';
import { handleAnalyze } from './analyze.mjs';

const base=fileURLToPath(new URL('../public',import.meta.url));
const data=process.env.QAFILAH_DB||fileURLToPath(new URL('../data/market.sqlite',import.meta.url));
mkdirSync(dirname(data),{recursive:true});
const db=openMarketDatabase(data);
const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||4174);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.mp4':'video/mp4','.vtt':'text/vtt','.md':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,process.env.PUBLIC_ORIGIN||('http://'+(req.headers.host||'localhost')));
  if(['/api/batches','/api/stories','/api/market','/api/whatsapp','/api/voice-draft','/api/analyze'].includes(url.pathname)){
   const buffers=[];let size=0;
   const limit=url.pathname==='/api/analyze'?13*1048576:1048576;
   for await(const chunk of req){size+=chunk.length;if(size>limit){res.writeHead(413);res.end();return;}buffers.push(chunk);}
   const body=Buffer.concat(buffers);
   const r=new Request(url,{method:req.method,headers:req.headers,body:body.length?body:undefined});
   const routes={'/api/market':handleMarket,'/api/batches':handleBatches,'/api/stories':handleStories};
   const result=url.pathname==='/api/analyze'?await handleAnalyze(r,process.env):routes[url.pathname]?await routes[url.pathname](r,db):await handleInbox(r,db,process.env);
   res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));return;
  }
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
  if(url.pathname==='/'){res.writeHead(302,{Location:'/pilot/index.html'});res.end();return;}
  let p=resolve(base,'.'+decodeURIComponent(url.pathname));if(!p.startsWith(base+sep)){res.writeHead(403);res.end();return;}
  if(existsSync(p)&&statSync(p).isDirectory())p=resolve(p,'index.html');
  if(!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end('File not found');return;}
  const len=statSync(p).size,headers={'Content-Type':types[extname(p)]||'application/octet-stream','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');let start=0,end=len-1;
  if(m){start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),len-1):len-1;if(start>end||start>=len){res.writeHead(416,{'Content-Range':'bytes */'+len});res.end();return;}headers['Content-Range']='bytes '+start+'-'+end+'/'+len;}
  headers['Content-Length']=Math.max(0,end-start+1);res.writeHead(m?206:200,headers);
  if(req.method==='HEAD'||len===0)res.end();else createReadStream(p,{start,end}).pipe(res);
 }catch{if(!res.headersSent)res.writeHead(400);res.end('Request unavailable');}
});
server.listen(port,host,()=>console.log('Qafilah is running at http://'+host+':'+port));
