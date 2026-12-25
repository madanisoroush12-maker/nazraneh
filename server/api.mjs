import features from '../content/features.json' with {type:'json'};
import {randomBytes,createHash} from 'node:crypto';
import catalog from '../content/campaigns.json' with {type:'json'};
import {store} from './store.mjs';
import {ordersApi} from './orders-api.mjs';
const orderRoutes=new Set(['passport','estimate','orders','account','team','gallery','public-media','order','evidence','order-pay','order-action']);

const codes=new Set(catalog.map(c=>c.id));
const kinds=new Set(['اطعام و توزیع اقلام','مزار و یادبود','زیارت نیابتی','همکاری سازمانی']);
const fail=(s,m)=>{throw Object.assign(new Error(m),{http:s});};
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
const id=prefix=>prefix+'-'+randomBytes(12).toString('hex').toUpperCase();
export const digits=v=>String(v??'').replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);
const normAmount=v=>digits(v).replace(/[,،٬\s]/g,'');
function config(){
  const hosted=!!process.env.NETLIFY;
  const mode=process.env.PAYMENT_MODE||(hosted?'off':'local');
  const origin=(process.env.SITE_ORIGIN||(!hosted?'http://localhost:4173':'')).replace(/\/$/,'');
  const merchant=process.env.ZARINPAL_MERCHANT_ID;
  const bank=mode==='sandbox'?'https://sandbox.zarinpal.com':'https://api.zarinpal.com';
  const pay=mode==='sandbox'?bank:'https://www.zarinpal.com';
  const preview=hosted && !!process.env.CONTEXT && process.env.CONTEXT!=='production';
  const ready=mode==='local' ? !hosted : ['live','sandbox'].includes(mode) && !!merchant && /^https:\/\/[\w.-]+(?::\d+)?$/.test(origin) && !(mode==='live' && preview) && (!hosted || !!process.env.DATABASE_URL);
  return {mode,origin,merchant,bank,pay,ready};
}
async function provider(c,method,body) {
  try {
    const res=await fetch(c.bank+'/pg/v4/payment/'+method+'.json',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({merchant_id:c.merchant,...body}),signal:AbortSignal.timeout(9000)});
    const result=await res.json();
    if(!res.ok || !result.data?.code)fail(502,'پاسخ قطعی از درگاه دریافت نشد. دوباره پیگیری کنید.');
    return result.data;
  } catch(e){if(e.http)throw e;fail(502,'ارتباط با درگاه برقرار نشد. دوباره تلاش کنید.');}
}
function bankUrl(row,c){return c.pay+'/pg/StartPay/'+encodeURIComponent(row.authority);}
async function start(b,c,db,serviceTitle=null){
  if(!c.ready)fail(503,'دریافت کمک پس از تنظیم درگاه فعال می‌شود.');
  const raw=normAmount(b.amount), amount=Number(raw);
  if((!serviceTitle&&!codes.has(b.campaign))||!/^\d+$/.test(raw)||!Number.isSafeInteger(amount)||amount<100000||amount>10000000000)fail(400,'مبلغ باید بین ۱۰۰٬۰۰۰ و ۱۰٬۰۰۰٬۰۰۰٬۰۰۰ ریال باشد.');
  if(!/^[a-f0-9-]{36}$/i.test(b.key||''))fail(400,'شناسهٔ درخواست معتبر نیست.');
  let [row]=await db(`INSERT INTO nz_payments (id,client_key,campaign,amount,mode,status,created)
    VALUES ($1,$2,$3,$4,$5,'creating',$6) ON CONFLICT(client_key) DO NOTHING RETURNING *`,[id('NZ'),b.key,b.campaign,amount,c.mode,new Date().toISOString()]);
  if(!row){
    [row]=await db('SELECT * FROM nz_payments WHERE client_key=$1',[b.key]);
    if(row.campaign!==b.campaign||Number(row.amount)!==amount||row.mode!==c.mode)fail(409,'جزئیات درخواست تغییر کرده است.');
    if(row.status==='paid')return json({receipt:row.id});
    if(row.status==='creating' && Date.now()-Date.parse(row.created)<45000)fail(409,'درخواست در حال آماده‌سازی است. چند لحظه دیگر تلاش کنید.');
    if(row.status!=='pending')return json({restart:true},409);
  }else{
    try{
      const answer=c.mode==='local'?{code:100,authority:id('LOCAL')} : await provider(c,'request',{amount,currency:'IRR',callback_url:c.origin+'/api/callback',description:serviceTitle?'سفارش نذرانه · '+serviceTitle:'مشارکت در پویش '+catalog.find(x=>x.id===b.campaign).title});
      if(Number(answer.code)!==100 || !/^[A-Za-z0-9-]{8,100}$/.test(answer.authority||''))fail(502,'درگاه درخواست را نپذیرفت.');
      [row]=await db("UPDATE nz_payments SET authority=$1,status='pending' WHERE id=$2 RETURNING *",[answer.authority,row.id]);
    }catch(e){await db("UPDATE nz_payments SET status='failed' WHERE id=$1 AND status='creating'",[row.id]);throw e;}
  }
  return json({id:row.id,url:c.mode==='local'?'/test-payment/?code='+row.id:bankUrl(row,c)});
}
async function verify(row,c,db){
  if(row.status==='paid')return row;
  if(row.mode!==c.mode || c.mode==='local'||!c.ready)fail(503,'امکان استعلام این تراکنش در این محیط وجود ندارد.');
  const d=await provider(c,'verify',{amount:Number(row.amount),authority:row.authority});
  if(![100,101].includes(Number(d.code)) || !/^\d+$/.test(String(d.ref_id??'')))fail(422,'تأیید پرداخت از درگاه دریافت نشد. وضعیت همچنان قابل پیگیری است.');
  const [paid]=await db("UPDATE nz_payments SET status='paid',reference=$1 WHERE id=$2 AND status<>'paid' RETURNING *",[String(d.ref_id),row.id]);
  return paid||row;
}
function receipt(row){return {type:row.campaign.startsWith('order:')?'order-payment':'donation',code:row.id,campaign:row.campaign,amount:Number(row.amount),status:row.status,reference:row.reference,mode:row.mode,created:row.created};}
function back(code){
  return new Response(null,{status:303,headers:{Location:'/track/?code='+encodeURIComponent(code),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
async function input(req,limit=5500){
  if(!req.headers.get('content-type')?.includes('application/json'))fail(415,'قالب درخواست نامعتبر است.');
  const raw=await req.text();if(raw.length>limit)fail(413,'متن درخواست طولانی است.');
  try{const b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw Error();return b;}catch{fail(400,'اطلاعات درخواست معتبر نیست.');}
}
async function findPayment(db,code){
  const [r]=await db('SELECT * FROM nz_payments WHERE id=$1',[code]);
  if(!r)fail(404,'درخواستی با این کد پیدا نشد.');
  return r;
}
// Apply public visibility at both HTTP entry points. Existing receipts and
// gateway callbacks still use the same payment engine when giving is hidden.
export function publicHandler(req){
  if(!features.giving && ['/api/donate','/api/summary'].includes(new URL(req.url).pathname)){
    return json({error:'این مسیر فعال نیست.'},404);
  }
  return handler(req);
}
export async function handler(req){
  try{
    const url=new URL(req.url),p=url.pathname,c=config(),method=req.method;
    if(p==='/api/config'&&method==='GET')return json({mode:c.ready?c.mode:'off'});
    if(method==='POST' && req.headers.get('origin') && req.headers.get('origin')!==url.origin)fail(403,'مبدأ درخواست معتبر نیست.');
    const db=await store();
    if(orderRoutes.has(p.slice(5)))return await ordersApi(req,{db,c,input,start});
    if(method==='GET' && p==='/api/summary'){
      const rows=await db("SELECT campaign,COUNT(*) AS n,SUM(amount) AS total FROM nz_payments WHERE mode=$1 AND status='paid' AND campaign NOT LIKE 'order:%' GROUP BY campaign",[c.mode]);
      return json({mode:c.mode,rows:rows.map(r=>({campaign:r.campaign,count:Number(r.n),total:Number(r.total)}))});
    }
    if(method==='POST' && p==='/api/donate')return await start(await input(req),c,db);
    if(method==='GET' && p==='/api/callback'){
      const [row]=await db('SELECT * FROM nz_payments WHERE authority=$1',[url.searchParams.get('Authority')||'']);
      if(!row||row.mode!==c.mode||row.mode==='local')fail(404,'تراکنش شناخته نشد.');
      if(url.searchParams.get('Status')==='OK'){
        try{await verify(row,c,db);}catch(e){if(![422,502,503].includes(e.http))throw e;}
      }else if(url.searchParams.get('Status')==='NOK')await db("UPDATE nz_payments SET status='cancelled' WHERE id=$1 AND status='pending'",[row.id]);
      return back(row.id);
    }
    if(method==='POST' && p==='/api/local-result'){
      if(c.mode!=='local'||!c.ready)fail(404,'این مسیر فعال نیست.');
      const b=await input(req),r=await findPayment(db,b.code);
      if(r.mode!=='local'||!['confirm','cancel'].includes(b.action))fail(400,'درخواست نامعتبر است.');
      const ok=b.action==='confirm';
      await db("UPDATE nz_payments SET status=$1,reference=$2 WHERE id=$3 AND status='pending'",[ok?'paid':'cancelled',ok?'TEST-'+r.id.slice(-10):null,r.id]);return json({code:r.id});
    }
    if(method==='POST' && p==='/api/recheck'){
      const r=await findPayment(db,(await input(req)).code);await verify(r,c,db);return json(receipt(await findPayment(db,r.id)));
    }
    if(method==='POST' && p==='/api/services'){
      const b=await input(req),place=String(b.place||'').trim(),phone=digits(b.phone).trim(),q=Number(digits(b.quantity)),note=String(b.note||'').trim();
      if(!kinds.has(b.kind)||place.length<2||place.length>120||!/^09\d{9}$/.test(phone)||!Number.isInteger(q)||q<1||q>10000||note.length>600)fail(400,'نوع خدمت، محل، تعداد و شمارهٔ همراه را بررسی کنید.');
      if(!/^[a-f0-9-]{36}$/i.test(b.key||''))fail(400,'شناسهٔ درخواست معتبر نیست.');
      const code='SR-'+createHash('sha256').update('service/'+b.key).digest('hex').slice(0,24).toUpperCase();
      const saved=await db("INSERT INTO nz_requests(code,kind,place,quantity,phone,note,status,created) VALUES($1,$2,$3,$4,$5,$6,'received',$7) ON CONFLICT(code) DO NOTHING RETURNING code",[code,b.kind,place,q,phone,note,new Date().toISOString()]);
      if(!saved.length){
        const [old]=await db('SELECT kind,place,quantity,phone,note FROM nz_requests WHERE code=$1',[code]);
        if(old.kind!==b.kind||old.place!==place||Number(old.quantity)!==q||old.phone!==phone||old.note!==note)fail(409,'جزئیات درخواست تغییر کرده است.');
      }
      return json({code},saved.length?201:200);
    }
    if(method==='GET'&&p==='/api/track'){
      const code=(url.searchParams.get('code')||'').trim().toUpperCase();
      if(!/^(NZ|SR)-[0-9A-F]{24}$/.test(code))fail(404,'کد پیگیری پیدا نشد.');
      if(code.startsWith('NZ-'))return json(receipt(await findPayment(db,code)));
      const [r]=await db('SELECT code,kind,status,created FROM nz_requests WHERE code=$1',[code]);if(!r)fail(404,'درخواستی با این کد پیدا نشد.');return json({type:'service',...r});
    }
    fail(404,'این مسیر وجود ندارد.');
  }catch(e){if(!e.http)console.error('Request error:',e.name,e.code||'unknown');return json({error:e.http?e.message:'سرویس فعلاً در دسترس نیست. لطفاً دوباره تلاش کنید.'},e.http||503);}
}
