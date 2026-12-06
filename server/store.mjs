import {mkdir} from 'node:fs/promises';
const ddl = [
  `CREATE TABLE IF NOT EXISTS nz_orders (
     code TEXT PRIMARY KEY, owner_hash TEXT NOT NULL, env TEXT NOT NULL, rev INTEGER NOT NULL,
     client_key TEXT NOT NULL, body TEXT NOT NULL, UNIQUE(owner_hash,env,client_key))`,
  `CREATE INDEX IF NOT EXISTS nz_order_owner ON nz_orders(owner_hash,env)`,
  `CREATE TABLE IF NOT EXISTS nz_evidence (
    id TEXT PRIMARY KEY, order_code TEXT NOT NULL, uploader TEXT NOT NULL, mime TEXT NOT NULL,
    bytes INTEGER NOT NULL, digest TEXT, created TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS nz_evidence_chunks (
    media TEXT NOT NULL, seq INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(media,seq))`,
  `CREATE TABLE IF NOT EXISTS nz_payments (
    id TEXT PRIMARY KEY, client_key TEXT UNIQUE NOT NULL, campaign TEXT NOT NULL, amount BIGINT NOT NULL,
    mode TEXT NOT NULL, status TEXT NOT NULL, authority TEXT UNIQUE, reference TEXT, created TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS nz_requests (
    code TEXT PRIMARY KEY, kind TEXT NOT NULL, place TEXT NOT NULL, quantity INTEGER NOT NULL,
    phone TEXT NOT NULL, note TEXT NOT NULL, status TEXT NOT NULL, created TEXT NOT NULL)`
];
let pending;
export async function store() {
  const opening = pending ??= open();
  try {
    return (await opening).query;
  } catch (error) {
    if (pending === opening) pending = undefined;
    throw error;
  }
}
export async function closeStore() {
  const opening = pending;
  pending = undefined;
  if (opening) {
    const connection = await opening;
    await connection.close();
  }
}
async function open() {
  let query, close;
  if (process.env.DATABASE_URL) {
    const {Pool}=await import('pg');
    const pool=new Pool({connectionString:process.env.DATABASE_URL,max:3,connectionTimeoutMillis:5000,allowExitOnIdle:true});
    close=()=>pool.end();
    query=async (sql,args=[]) => (await pool.query(sql,args)).rows;
  } else {
    if(process.env.NETLIFY || process.env.PAYMENT_MODE==='live') throw Error('DATABASE_URL required');
    const {DatabaseSync}=await import('node:sqlite');
    const dir=process.env.DATA_DIR||'data';
    await mkdir(dir,{recursive:true});
    const db=new DatabaseSync(dir+'/nazraneh.sqlite');
    close=()=>db.close();
    try {
      db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
    } catch (error) {
      db.close();
      throw error;
    }
    query=async(sql,args=[])=>{
      const params=[];
      const stmt=db.prepare(sql.replace(/\$(\d+)/g,(_,n)=>{params.push(args[Number(n)-1]);return '?';}));
      return stmt.all(...params);
    };
  }
  try {
    for (const sql of ddl) await query(sql);
    return {query, close};
  } catch (error) {
    await close();
    throw error;
  }
}
