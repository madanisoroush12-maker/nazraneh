import {store} from '../server/store.mjs';
const db=await store();
const [code,status]=process.argv.slice(2);
if(!code){
 const rows=await db('SELECT code,kind,place,quantity,phone,note,status,created FROM nz_requests ORDER BY created DESC LIMIT 100');
 console.table(rows);
}else{
 if(!['received','reviewing','scheduled','completed','closed'].includes(status))throw Error('Use received, reviewing, scheduled, completed or closed.');
 const rows=await db('UPDATE nz_requests SET status=$1 WHERE code=$2 RETURNING code,status',[status,code.toUpperCase()]);
 if(!rows.length)throw Error('Unknown request');console.table(rows);
}
