import {createHash,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import catalog from '../content/services.json' with {type:'json'};

export const feeKeys=['goods','execution','transport','documentation','support','platform'];
export const digit=s=>String(s??'').replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);
export function error(status,message){throw Object.assign(new Error(message),{http:status});}
export const hash=s=>createHash('sha256').update(s).digest('hex');
const now=()=>new Date().toISOString();
export const response=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store',...headers}});
export function customer(req){
 const raw=req.headers.get('cookie')?.match(/(?:^|;\s*)nz_owner=([a-f0-9]{64})(?:;|$)/)?.[1];
 return raw?hash('account:'+raw):null;
}
export function passport(req,b){
 if(b.action==='logout')return response({ok:true},200,{'Set-Cookie':'nz_owner=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'});
 if(b.action!=='restore'&&customer(req))return response({ok:true});
 const raw=b.action==='restore'?String(b.key||'').trim().toLowerCase():randomBytes(32).toString('hex');
 if(!/^[a-f0-9]{64}$/.test(raw))error(400,'کلید بازیابی باید ۶۴ نویسه باشد.');
 return response({ok:true,...(b.action==='restore'?{}:{key:raw})},200,{'Set-Cookie':'nz_owner='+raw+'; HttpOnly; Path=/; SameSite=Lax; Max-Age=31536000'+(new URL(req.url).protocol==='https:'?'; Secure':'')});
}
export function roster(){
 const rows=JSON.parse(process.env.NZ_TEAM||'[]');
 return rows.filter(s=>['admin','executor','reviewer'].includes(s.role)&&/^[\w-]{1,60}$/.test(s.id)&&typeof s.key==='string'&&s.key.length>=32);
}
export function staff(req){
 const key=req.headers.get('authorization')?.replace(/^Bearer /,'')||'';
 if(key.length<32)return null;
 const person=roster().find(p=>timingSafeEqual(Buffer.from(hash(p.key)),Buffer.from(hash(key))));
 return person?{id:person.id,role:person.role}:null;
}
export function own(req){const owner=customer(req);if(!owner)error(401,'ابتدا پروندهٔ شخصی را باز کنید.');return owner;}
function textField(v,min,max,label){
 const s=typeof v==='string'?v.trim():'';
 if(s.length<min||s.length>max)error(400,'مقدار '+label+' را بررسی کنید.');
 return s;
}
export function lines(input){
 const quote={};
 for(const k of feeKeys){
  const n=digit(input?.[k]).replace(/[,٬]/g,'');
  if(!/^\d{1,11}$/.test(n))error(400,'تمام ردیف‌های هزینه را با رقم وارد کنید.');
  quote[k]=Number(n);
 }
 const total=Object.values(quote).reduce((a,b)=>a+b,0);
 if(total<100000||total>10000000000)error(400,'جمع پیش‌فاکتور باید از صد هزار تا ده میلیارد ریال باشد.');
 return {...quote,total};
}
export function orderFields(b){
 const s=catalog.find(s=>s.id===b.service);
 if(!s||!s.items.includes(b.item))error(400,'خدمت و نوع اجرا را انتخاب کنید.');
 const quantity=Number(digit(b.quantity)),phone=digit(b.phone).replace(/[\s()-]/g,'');
 if(!Number.isInteger(quantity)||quantity<1||quantity>100000||!/^\+?\d{10,15}$/.test(phone))error(400,'تعداد یا شمارهٔ تماس معتبر نیست.');
 const date=String(b.date||'');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date<new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date()))error(400,'تاریخ اجرا باید امروز یا پس از آن باشد.');
 return {service:s.id,item:b.item,quantity,phone,date,place:textField(b.place,2,220,'نشانی'),window:textField(b.window,0,80,'بازه زمانی'),intention:textField(b.intention,0,250,'نیت'),note:textField(b.note,0,600,'توضیحات')};
}
export function estimate(fields){
 const s=catalog.find(x=>x.id===fields.service);
 if(s.id==='occasion'||fields.quantity>1000)return null;
 return lines({goods:s.unitPrices[s.items.indexOf(fields.item)]*fields.quantity,execution:500000,transport:300000,documentation:150000,support:100000,platform:200000});
}
function event(o,action,by){o.events.push({action,by,at:now()});}
export async function insertOrder(db,owner,b,env){
 const f=orderFields(b),key=String(b.key||'');
 if(!/^[a-f\d-]{36}$/i.test(key))error(400,'شناسهٔ درخواست نامعتبر است.');
 const quote=env==='local'?estimate(f):null;
 const o={code:'NO-'+randomBytes(10).toString('hex').toUpperCase(),...f,status:quote?'quoted':'registered',quote,payKey:randomUUID(),executor:null,report:null,complaints:[],events:[],customerConsent:false,publication:null,created:now()};
 event(o,'registered','customer');if(quote)event(o,'quoted','local');
 await db('INSERT INTO nz_orders(code,owner_hash,env,rev,client_key,body) VALUES($1,$2,$3,0,$4,$5) ON CONFLICT(owner_hash,env,client_key) DO NOTHING',[o.code,owner,env,key,JSON.stringify(o)]);
 const [r]=await db('SELECT * FROM nz_orders WHERE owner_hash=$1 AND env=$2 AND client_key=$3',[owner,env,key]);const old=JSON.parse(r.body);
 if(Object.entries(f).some(([k,v])=>old[k]!==v))error(409,'درخواست قبلی جزئیات متفاوتی دارد.');
 return old.code;
}
export async function getOrder(db,code,env){
 const [r]=await db('SELECT * FROM nz_orders WHERE code=$1 AND env=$2',[code,env]);if(!r)error(404,'سفارش پیدا نشد.');
 return r;
}
export async function save(db,r,o){
 const changed=await db('UPDATE nz_orders SET body=$1,rev=rev+1 WHERE code=$2 AND rev=$3 RETURNING rev',[JSON.stringify(o),r.code,r.rev]);
 if(!changed.length)error(409,'سفارش هم‌زمان تغییر کرده است. صفحه را تازه کنید.');
}
export function access(r,req){
 const team=staff(req),o=JSON.parse(r.body);
 if(team&& (team.role!=='executor'||team.id===o.executor))return team;
 if(customer(req)===r.owner_hash)return {id:'customer',role:'customer'};
 error(403,'دسترسی به این پرونده مجاز نیست.');
}
export async function syncPaid(db,r){
 const o=JSON.parse(r.body);
 if(o.status!=='quoted')return r;
 const [pay]=await db("SELECT id,reference,amount FROM nz_payments WHERE campaign=$1 AND mode=$2 AND status='paid' ORDER BY created LIMIT 1",['order:'+o.code,r.env]);
 if(!pay||Number(pay.amount)!==o.quote?.total)return r;
 o.status='paid';o.payment={id:pay.id,ref:pay.reference};event(o,'paid','gateway');
 try{await save(db,r,o);}catch(e){if(e.http!==409)throw e;}
 return getOrder(db,r.code,r.env);
}
export function projection(r,actor){
 const o=JSON.parse(r.body);delete o.payKey;
 if(actor.role==='customer'&&o.status!=='completed')o.report=null;
 if(actor.role!=='admin'&&actor.role!=='reviewer')delete o.reviewLog;
 if(actor.role==='customer'){delete o.settlement;delete o.reviewNote;}
 if(actor.role==='executor'){delete o.complaints;delete o.payment;delete o.quote;delete o.settlement;}
 return {...o,rev:r.rev,mode:r.env};
}
export function transition(o,b,actor){
 const {role,id}=actor;
 const requireState=(roles,statuses)=>{if(!roles.includes(role)||!statuses.includes(o.status))error(409,'این عملیات در این مرحله یا برای این نقش مجاز نیست.');};
 const action=b.action;
 if(action==='quote'){requireState(['admin'],['registered','quoted']);if(o.paymentLocked)error(409,'پرداخت آغاز شده و قیمت قطعی است.');o.quote=lines(b.lines);o.status='quoted';}
 else if(action==='assign'){requireState(['admin'],['paid','assigned']);if(!roster().some(p=>p.role==='executor'&&p.id===b.executor))error(400,'مجری تأییدشده را انتخاب کنید.');o.executor=b.executor;o.schedule=textField(b.schedule,5,120,'زمان هماهنگ‌شده');o.status='assigned';}
 else if(action==='begin'){requireState(['executor'],['assigned']);o.status='working';}
 else if(action==='submit'){requireState(['executor'],['working']);
 const time=Date.parse(b.performedAt);if(!Number.isFinite(time)||time>Date.now()+300000||time<Date.parse(o.created)-300000)error(400,'زمان واقعی اجرا را در محدودهٔ عمر سفارش وارد کنید.');
 o.report={text:textField(b.text,15,3500,'شرح اجرا'),actual:textField(b.actual,2,220,'محل واقعی'),performedAt:new Date(time).toISOString(),submittedAt:now(),media:Array.isArray(b.media)?[...new Set(b.media)]:[],permit:b.permit===true};if(o.report.media.length>4)error(400,'حداکثر چهار مدرک انتخاب کنید.');if(!o.report.media.length)o.report.alternative=textField(b.alternative,8,500,'شاهد یا روش جایگزین مستندسازی');else if(!o.report.permit)error(400,'مجوز تصویربرداری و رعایت حریم خصوصی را ثبت کنید.');o.status='review';}
 else if(action==='approve'||action==='return'){requireState(['reviewer'],['review']);if(id===o.executor)error(403,'کنترل کیفیت باید مستقل باشد.');o.reviewNote=textField(b.note,8,700,'یادداشت کنترل کیفیت');(o.reviewLog??=[]).push({text:o.reviewNote,decision:action,at:now(),by:id,report:o.report});o.status=action==='approve'?'completed':'working';if(action==='approve')o.report.approvedAt=now();}
 else if(action==='consent'){requireState(['customer'],['completed']);o.customerConsent=b.allow===true;if(!o.customerConsent)o.publication=null;}
 else if(action==='publish'){requireState(['reviewer'],['completed']);if(!o.customerConsent||b.people!==true||b.anonymous!==true)error(400,'رضایت مشتری، رضایت افراد حاضر و بازبینی اطلاعات هویتی لازم است.');const media=b.media||null;if(media&&!o.report.media.includes(media))error(400,'مدرک انتخابی متعلق به گزارش نیست.');o.publication={id:randomBytes(12).toString('hex'),text:textField(b.text,12,800,'خلاصهٔ عمومی'),media,by:id,at:now()};}
 else if(action==='unpublish'){requireState(['reviewer','admin'],['completed']);o.publication=null;}
 else if(action==='complain'){if(role!=='customer')error(403,'این اقدام مخصوص مشتری است.');if(o.complaints.some(c=>!c.answer))error(409,'یک درخواست پشتیبانی باز وجود دارد.');o.complaints.push({text:textField(b.text,6,600,'پیام'),at:now()});}
 else if(action==='resolve'){if(!['admin','reviewer'].includes(role))error(403,'دسترسی مجاز نیست.');const item=o.complaints.find(c=>!c.answer);if(!item)error(409,'درخواست بازی وجود ندارد.');item.answer=textField(b.text,4,700,'پاسخ');item.answeredAt=now();}
 else if(action==='settle'){requireState(['admin'],['completed']);if(o.settlement)error(409,'تسویه قبلاً ثبت شده است.');o.settlement={amount:o.quote.execution,ref:textField(b.reference,3,100,'مرجع تسویه'),at:now(),by:id};}
 else error(400,'عملیات شناخته نشد.');
 event(o,action,id);
}
