import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** D1-shaped adapter used by the dependency-free local server and regression suite. */
export function openMarketDatabase(path=':memory:'){
 const raw=new DatabaseSync(path);
 raw.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 raw.exec('CREATE TABLE IF NOT EXISTS q_migrations(name TEXT PRIMARY KEY)');
 const dir=fileURLToPath(new URL('../drizzle/',import.meta.url));
 for(const name of readdirSync(dir).filter(n=>n.endsWith('.sql')).sort()){
  if(raw.prepare('SELECT name FROM q_migrations WHERE name=?').get(name))continue;
  raw.exec('BEGIN IMMEDIATE');
  try{raw.exec(readFileSync(dir+'/'+name,'utf8'));raw.prepare('INSERT INTO q_migrations VALUES (?)').run(name);raw.exec('COMMIT');}catch(e){raw.exec('ROLLBACK');throw e;}
 }
 function prepare(query,values=[]){
  const stmt=raw.prepare(query);
  return {bind(...args){return prepare(query,args);},all(){return {results:stmt.all(...values)};},first(){return stmt.get(...values)||null;},run(){return {meta:{changes:stmt.run(...values).changes}};}};
 }
 return {raw,prepare,batch(stmts){raw.exec('BEGIN IMMEDIATE');try{const rs=stmts.map(s=>s.run());raw.exec('COMMIT');return rs;}catch(e){raw.exec('ROLLBACK');throw e;}},close(){raw.close();}};
}
