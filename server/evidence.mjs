import {createHash,randomBytes} from 'node:crypto';
import {error,response} from './workflow.mjs';

export const chunkSize=192*1024;
const sizes={'image/jpeg':6,'image/png':6,'image/webp':6,'video/mp4':48};
function magic(mime,b){
 if(mime==='image/jpeg')return b[0]===255&&b[1]===216&&b[2]===255;
 if(mime==='image/png')return b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
 if(mime==='image/webp')return b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';
 return mime==='video/mp4'&&b.toString('ascii',4,8)==='ftyp';
}
export async function mediaRecord(db,order,id){
 const [m]=await db('SELECT * FROM nz_evidence WHERE order_code=$1 AND id=$2',[order,id]);if(!m)error(404,'مدرک پیدا نشد.');return m;
}
export async function evidenceWrite(db,o,actor,b){
 if(actor.role!=='executor'||o.status!=='working')error(403,'بارگذاری فقط برای مجری سفارش در حال اجرا فعال است.');
 if(b.action==='init'){
  if(!Object.hasOwn(sizes,b.mime)||!Number.isInteger(b.bytes)||b.bytes<12||b.bytes>sizes[b.mime]*1024*1024)error(400,'نوع یا حجم فایل پذیرفته نیست.');
  const id=randomBytes(16).toString('hex');
  await db('INSERT INTO nz_evidence(id,order_code,uploader,mime,bytes,created) VALUES($1,$2,$3,$4,$5,$6)',[id,o.code,actor.id,b.mime,b.bytes,new Date().toISOString()]);
  return response({id,chunkSize});
 }
 const m=await mediaRecord(db,o.code,b.media);
 if(m.uploader!==actor.id)error(403,'این فایل به مجری دیگری تعلق دارد.');
 const count=Math.ceil(m.bytes/chunkSize);
 if(b.action==='chunk'){
  if(m.digest||!Number.isInteger(b.seq)||b.seq<0||b.seq>=count||typeof b.data!=='string')error(400,'بخش فایل معتبر نیست.');
  const bytes=Buffer.from(b.data,'base64'),len=b.seq===count-1?m.bytes-b.seq*chunkSize:chunkSize;
  if(bytes.length!==len||bytes.toString('base64')!==b.data)error(400,'دادهٔ بخش فایل معتبر نیست.');
  if(b.seq===0&&!magic(m.mime,bytes))error(400,'قالب واقعی فایل با نوع انتخابی سازگار نیست.');
  await db('INSERT INTO nz_evidence_chunks(media,seq,payload) VALUES($1,$2,$3) ON CONFLICT(media,seq) DO NOTHING',[m.id,b.seq,b.data]);
  const [saved]=await db('SELECT payload FROM nz_evidence_chunks WHERE media=$1 AND seq=$2',[m.id,b.seq]);if(saved.payload!==b.data)error(409,'محتوای بخش موجود متفاوت است.');
  return response({ok:true});
 }
 if(b.action!=='seal'||!/^([a-f0-9]{64})$/.test(b.digest||''))error(400,'اثر انگشت فایل معتبر نیست.');
 if(m.digest){if(m.digest!==b.digest)error(409,'فایل تغییر کرده است.');return response({id:m.id});}
 const hash=createHash('sha256');
 for(let i=0;i<count;i++){
  const [part]=await db('SELECT payload FROM nz_evidence_chunks WHERE media=$1 AND seq=$2',[m.id,i]);if(!part)error(409,'بارگذاری هنوز کامل نشده است.');hash.update(Buffer.from(part.payload,'base64'));
 }
 const digest=hash.digest('hex');if(digest!==b.digest)error(400,'اثر انگشت فایل دریافت‌شده با فایل انتخابی برابر نیست.');
 await db('UPDATE nz_evidence SET digest=$1 WHERE id=$2 AND digest IS NULL',[digest,m.id]);return response({id:m.id});
}
export async function readEvidence(db,m,seq){
 if(!m.digest)error(409,'مدرک هنوز آماده نیست.');
 if(seq===null)return response({mime:m.mime,bytes:m.bytes,digest:m.digest,chunkSize});
 const n=Number(seq);if(!/^\d+$/.test(seq)||!Number.isInteger(n)||n<0||n>=Math.ceil(m.bytes/chunkSize))error(400,'شمارهٔ بخش معتبر نیست.');
 const [r]=await db('SELECT payload FROM nz_evidence_chunks WHERE media=$1 AND seq=$2',[m.id,n]);return response({data:r.payload});
}
