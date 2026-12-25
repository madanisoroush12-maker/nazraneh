import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {handler} from '../server/api.mjs';
import {closeStore} from '../server/store.mjs';
const dir=process.env.DATA_DIR=await mkdtemp(join(tmpdir(),'nazraneh-intent-'));
delete process.env.DATABASE_URL;delete process.env.NETLIFY;process.env.PAYMENT_MODE='local';process.env.SITE_ORIGIN='https://test.example';
const workers=['admin','executor','reviewer','other'].map(id=>({id,role:id==='other'?'executor':id,key:randomBytes(32).toString('hex')}));
process.env.NZ_TEAM=JSON.stringify(workers);
after(async()=>{await closeStore();await rm(dir,{recursive:true,force:true});});
async function call(path,body,who,status=200){
 const headers={};if(body)headers['Content-Type']='application/json';
 if(who?.cookie)headers.Cookie=who.cookie;if(who?.key)headers.Authorization='Bearer '+who.key;
 const r=await handler(new Request('https://test.example/api/'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined}));
 const data=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(data));return {data,cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
const api=async(...args)=>(await call(...args)).data;
const person=()=>call('passport',{action:'open'});
const fields=()=>({service:'distribution',item:'تسبیح',place:'مشهد، محل مجاز توزیع',date:new Date(Date.now()+4*86400000).toISOString().slice(0,10),quantity:'۱۰۰',phone:'+4915112345678',intention:'خصوصی',note:'',key:randomUUID()});
const get=(code,a)=>api('order?code='+code,null,a);
async function act(code,who,action,fields={},expected=200){const o=await get(code,who);return api('order-action',{code,rev:o.rev,action,...fields},who,expected);}
const [admin,exec,review,other]=workers;
async function payOrder(code,p,extra={},expected=200){const order=await get(code,p);return api('order-pay',{code,rev:order.rev,...extra},p,expected);}
test('private case, account recovery, date, international contact and six server-priced components',async()=>{
 const p=await person(),f=fields();await api('orders',f,null,401);
 const {code}=await api('orders',f,p,201);assert.equal((await api('orders',f,p,201)).code,code);
 await api('orders',{...f,item:'خرما'},p,409);await api('estimate',{...f,date:'2020-02-31'},null,400);
 const o=await get(code,p);assert.equal(o.quote.goods,9500000);assert.equal(o.quote.total,10750000);
 assert.equal((await api('account',null,p)).orders[0].code,code);
 await api('order?code='+code,null,await person(),403);await api('order?code='+code,null,other,403);
 const restored=await call('passport',{action:'restore',key:p.data.key});assert.equal((await get(code,restored)).intention,'خصوصی');
});
test('service payment, assignment, proof digest, independent review, public consent withdrawal and complaint',async()=>{
 const p=await person(),{code}=await api('orders',fields(),p,201);
 await act(code,admin,'assign',{executor:exec.id,schedule:'پنجشنبه عصر'},409);
 await payOrder(code,p,{rev:-1},409);
 const {id}=await payOrder(code,p,{amount:1});assert.equal((await payOrder(code,p)).id,id);
 const r=await api('track?code='+id);assert.equal(r.type,'order-payment');assert.equal(r.amount,10750000);
 await api('local-result',{code:id,action:'confirm'});assert.equal((await get(code,p)).status,'paid');
 assert.deepEqual((await api('summary')).rows,[]);
 await act(code,admin,'assign',{executor:exec.id,schedule:'پنجشنبه عصر'});
 await api('order?code='+code,null,other,403);await act(code,exec,'begin');
 const buf=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6vRkAAAAASUVORK5CYII=','base64');
 const {id:media}=await api('evidence',{action:'init',code,mime:'image/png',bytes:buf.length},exec);
 await api('evidence',{code,action:'chunk',media,seq:0,data:buf.toString('base64')},exec);
 await api('evidence',{code,action:'seal',media,digest:'a'.repeat(64)},exec,400);
 await api('evidence',{code,action:'seal',media,digest:createHash('sha256').update(buf).digest('hex')},exec);
 await api('evidence?code='+code+'&media='+media,null,p,403);
 const evidence={text:'تعداد اقلام و محل اجرا ثبت و با برنامه تطبیق داده شد.',actual:'مشهد',media:[media],performedAt:new Date().toISOString(),permit:true};
 await act(code,exec,'submit',evidence);assert.equal((await get(code,p)).report,null);
 await act(code,admin,'approve',{note:'یک یادداشت کنترل کیفیت'},409);await act(code,review,'return',{note:'جزئیات زمان تحویل تکمیل شود.'});
 await act(code,exec,'submit',evidence);await act(code,review,'approve',{note:'تعداد و زمان و محل بررسی شد.'});
 assert.equal((await get(code,p)).status,'completed');assert.equal((await api('evidence?code='+code+'&media='+media+'&seq=0',null,p)).data,buf.toString('base64'));
 const pub={text:'خلاصه بدون اطلاعات شخصی از توزیع اقلام',media,people:true,anonymous:true};
 await act(code,review,'publish',pub,400);await act(code,p,'consent',{allow:true});await act(code,review,'publish',pub);
 const {samples}=await api('gallery');assert.equal(samples.length,1);assert.ok(!JSON.stringify(samples).includes(code));
 const pu='public-media?sample='+samples[0].id;assert.equal((await api(pu)).mime,'image/png');
 await act(code,p,'consent',{allow:false});assert.deepEqual((await api('gallery')).samples,[]);await api(pu,null,null,404);
 await act(code,p,'complain',{text:'لطفاً زمان توزیع را توضیح دهید.'});await act(code,admin,'resolve',{text:'زمان انجام در گزارش درج شد.'});await act(code,admin,'settle',{reference:'ref-test'});assert.equal((await get(code,admin)).settlement.amount,500000);
});
test('custom quote, unsupported states, optimistic concurrency and alternative proof',async()=>{
 const p=await person(),o=await api('orders',{...fields(),service:'occasion',item:'اطعام مناسبتی'},p,201),code=o.code;
 await api('order-pay',{code},p,409);const initial=await get(code,admin);
 const lines={goods:1500000,execution:500000,transport:300000,documentation:100000,support:0,platform:200000};
 await act(code,admin,'quote',{lines});await api('order-action',{code,action:'quote',lines,rev:initial.rev},admin,409);
 const pay=await payOrder(code,p);await act(code,admin,'quote',{lines},409);await api('local-result',{code:pay.id,action:'cancel'});
 const retry=await payOrder(code,p);assert.notEqual(retry.id,pay.id);await api('local-result',{code:retry.id,action:'confirm'});
 await act(code,admin,'assign',{executor:exec.id,schedule:'شنبه پس از ظهر'});await act(code,exec,'begin');
 const b={text:'مراسم در مکان هماهنگ شده انجام شد.',actual:'مشهد',media:[],performedAt:new Date().toISOString()};
 await act(code,exec,'submit',b,400);await act(code,exec,'submit',{...b,alternative:'گواه کتبی مسئول محل دریافت و بررسی شد.'});
});
test('sandbox verified service receipt is reconciled without inclusion in donation totals',async()=>{
 process.env.PAYMENT_MODE='sandbox';process.env.ZARINPAL_MERCHANT_ID='fixture';
 const previous=globalThis.fetch;
 try{
  const p=await person(),{code}=await api('orders',fields(),p,201);assert.equal((await get(code,p)).quote,null);
  await act(code,admin,'quote',{lines:{goods:100000,execution:100000,transport:0,documentation:0,support:0,platform:0}});
  globalThis.fetch=async (url,options)=>{const b=JSON.parse(options.body);assert.equal(b.amount,200000);return Response.json({data:url.endsWith('request.json')?{code:100,authority:'A-service-fixture-1234567'}:{code:100,ref_id:789123}});};
  const r=await payOrder(code,p);assert.match(r.url,/sandbox/);
  const cb='https://test.example/api/callback?Authority=A-service-fixture-1234567&Status=OK';
  for(let i=0;i<2;i++)assert.equal((await handler(new Request(cb))).status,303);
  const o=await get(code,p);assert.equal(o.payment.ref,'789123');assert.equal(o.events.filter(e=>e.action==='paid').length,1);assert.deepEqual((await api('summary')).rows,[]);
 }finally{process.env.PAYMENT_MODE='local';globalThis.fetch=previous;}
});

test('memorial requests stay with the owner and only the assigned executor can begin',async()=>{
 const owner=await person();
 const service={...fields(),service:'memorial',item:'شست‌وشو و نظافت مزار',quantity:1,place:'تهران، بهشت زهرا، قطعهٔ نمونه',executor:exec.id};
 const {code}=await api('orders',service,owner,201);
 assert.equal((await get(code,owner)).executor,null);
 const {id}=await payOrder(code,owner);
 await api('local-result',{code:id,action:'confirm'});
 const assignment={executor:exec.id,schedule:'صبح پنجشنبه'};
 await act(code,owner,'assign',assignment,409);
 await act(code,admin,'assign',assignment);
 await act(code,owner,'begin',{role:'executor',executor:exec.id},409);
 await api('order?code='+code,null,other,403);
 assert.equal((await get(code,owner)).status,'assigned');
 await act(code,exec,'begin');
 assert.equal((await get(code,owner)).status,'working');
 assert.equal((await api('account',null,owner)).orders[0].code,code);
});
