// Private terminal input for local use. Hosted services can use npm start with a server secret.
import {createInterface} from 'node:readline/promises';
import {Writable} from 'node:stream';

async function readKey(){
 if(!process.stdin.isTTY||!process.stderr.isTTY){
  throw Error('Use a terminal or set OPENAI_API_KEY in the server environment.');
 }
 const silent=new Writable({write(_chunk,_encoding,done){done();}});
 const prompt=createInterface({input:process.stdin,output:silent,terminal:true,historySize:0});
 const cancel=new AbortController();
 prompt.once('SIGINT',()=>cancel.abort());
 try{
  process.stderr.write('Paste your OpenAI API key and press Return (hidden) ');
  return (await prompt.question('',{signal:cancel.signal})).trim();
 }finally{
  prompt.close();process.stderr.write('\n');
 }
}
try{
 const key=process.env.OPENAI_API_KEY?.trim()||await readKey();
 if(!key||/\s/.test(key))throw Error('A non-empty key is required. Run npm start for the local demo.');
 process.env.OPENAI_API_KEY=key;
}catch(error){
 console.error(error.name==='AbortError'?'Cancelled.':error.message);
 process.exit(1);
}
await import('./local.mjs');
