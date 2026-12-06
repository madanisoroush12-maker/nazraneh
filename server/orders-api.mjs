import {randomUUID} from 'node:crypto';
import {access,customer,error,estimate,getOrder,insertOrder,orderFields,own,passport,projection,response,roster,save,staff,syncPaid,transition} from './workflow.mjs';
import {evidenceWrite,mediaRecord,readEvidence} from './evidence.mjs';

export async function ordersApi(req,{db,c,input,start}){
 const url=new URL(req.url),p=url.pathname.slice('/api/'.length),post=req.method==='POST',get=req.method==='GET';
 if(p==='passport'&&post){
  const b=await input(req);
  if(b.action==='restore'){
   const {hash}=await import('./workflow.mjs');
   const [r]=await db('SELECT code FROM nz_orders WHERE owner_hash=$1 LIMIT 1',[hash('account:'+String(b.key||'').trim().toLowerCase())]);
   if(!r)error(404,'پرونده‌ای با این کلید پیدا نشد.');
  }
  return passport(req,b);
 }
 if(p==='estimate'&&post){const f=orderFields(await input(req));return response({quote:c.mode==='local'?estimate(f):null,mode:c.mode});}
 if(p==='orders'&&post)return response({code:await insertOrder(db,own(req),await input(req),c.mode)},201);
 if(p==='account'&&get){
  const owner=customer(req);if(!owner)return response({open:false,orders:[]});
  const rows=await db('SELECT * FROM nz_orders WHERE owner_hash=$1 AND env=$2 ORDER BY code',[owner,c.mode]);
  const orders=[];for(const row of rows){const o=JSON.parse((await syncPaid(db,row)).body);orders.push({code:o.code,item:o.item,date:o.date,status:o.status,created:o.created});}
  return response({open:true,orders:orders.sort((a,b)=>b.created.localeCompare(a.created))});
 }
 if(p==='team'&&get){
  const actor=staff(req);if(!actor)error(401,'کلید دسترسی تیم معتبر نیست.');
  const rows=await db('SELECT * FROM nz_orders WHERE env=$1',[c.mode]),orders=[];
  for(const row of rows){const o=JSON.parse((await syncPaid(db,row)).body);
   if(actor.role==='executor'&&o.executor!==actor.id)continue;
   orders.push({code:o.code,item:o.item,status:o.status,date:o.date,created:o.created,open:o.complaints.some(i=>!i.answer)});}
  return response({actor,executors:actor.role==='admin'?roster().filter(x=>x.role==='executor').map(x=>x.id):[],orders:orders.sort((a,b)=>b.created.localeCompare(a.created))});
 }
 if(p==='gallery'&&get){
  const rows=await db('SELECT body FROM nz_orders WHERE env=$1',[c.mode]);
  const samples=rows.map(r=>JSON.parse(r.body)).filter(o=>o.customerConsent&&o.status==='completed'&&o.publication).map(o=>({id:o.publication.id,text:o.publication.text,hasMedia:!!o.publication.media,at:o.publication.at,service:o.service}));
  return response({samples,mode:c.mode});
 }
 if(p==='public-media'&&get){
  const rows=await db('SELECT body FROM nz_orders WHERE env=$1',[c.mode]);
  const o=rows.map(r=>JSON.parse(r.body)).find(o=>o.customerConsent&&o.status==='completed'&&o.publication?.id===url.searchParams.get('sample'));
  if(!o?.publication?.media)error(404,'نمونه موجود نیست.');
  return readEvidence(db,await mediaRecord(db,o.code,o.publication.media),url.searchParams.get('seq'));
 }
 const b=post?await input(req,p==='evidence'?280000:10000):{};
 let r=await getOrder(db,post?b.code:url.searchParams.get('code'),c.mode);
 const actor=access(r,req);r=await syncPaid(db,r);const o=JSON.parse(r.body);
 if(p==='order'&&get){
  const data=projection(r,actor);
  if(actor.role==='executor'&&o.status==='working')data.uploads=(await db('SELECT id,mime,bytes,digest FROM nz_evidence WHERE order_code=$1 AND uploader=$2 AND digest IS NOT NULL',[o.code,actor.id]));
  return response(data);
 }
 if(p==='evidence'&&post)return evidenceWrite(db,o,actor,b);
 if(p==='evidence'&&get){
  const mid=url.searchParams.get('media'),m=await mediaRecord(db,o.code,mid);
  if(actor.role==='customer'&&(o.status!=='completed'||!o.report?.media.includes(mid)))error(403,'گزارش هنوز در دسترس نیست.');
  if(actor.role==='executor'&&actor.id!==m.uploader)error(403,'مدرک مجاز نیست.');
  return readEvidence(db,m,url.searchParams.get('seq'));
 }
 if(p==='order-pay'&&post){
  if(actor.role!=='customer')error(403,'پرداخت فقط برای صاحب سفارش است.');
  if(o.payment)return response({receipt:o.payment.id});
  if(o.status!=='quoted'||!o.quote||!c.ready)error(409,'پرداخت پیش‌فاکتور در حال حاضر ممکن نیست.');
  if(!o.paymentLocked){
   if(b.rev!==r.rev)error(409,'پیش‌فاکتور تغییر کرده است. مبلغ و ردیف‌های تازه را بررسی و دوباره تأیید کنید.');
   o.paymentLocked=true;await save(db,r,o);r=await getOrder(db,o.code,c.mode);}
  const [old]=await db('SELECT * FROM nz_payments WHERE client_key=$1',[o.payKey]);
  if(old&&(['failed','cancelled'].includes(old.status)||(old.status==='creating'&&Date.now()-Date.parse(old.created)>60000))){
   o.payKey=randomUUID();await save(db,r,o);
  }
  return start({campaign:'order:'+o.code,amount:o.quote.total,key:o.payKey},c,db,o.item);
 }
 if(p==='order-action'&&post){
  if(Number(b.rev)!==r.rev)error(409,'نسخهٔ پرونده تغییر کرده است. صفحه را تازه کنید.');
  if(b.action==='submit'){
   if(!Array.isArray(b.media)||b.media.length>4)error(400,'فهرست مدارک معتبر نیست.');
   for(const mid of b.media){const m=await mediaRecord(db,o.code,mid);if(m.uploader!==actor.id||!m.digest)error(400,'مدرک آمادهٔ ثبت نیست.');}
  }
  transition(o,b,actor);await save(db,r,o);return response({ok:true});
 }
 error(404,'مسیر موجود نیست.');
}
