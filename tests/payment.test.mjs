import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {handler} from '../server/api.mjs';
import {closeStore} from '../server/store.mjs';
const testDirectory=await mkdtemp(join(tmpdir(),'nazraneh-'));
process.env.DATA_DIR=testDirectory;
delete process.env.DATABASE_URL;delete process.env.NETLIFY;
process.env.PAYMENT_MODE='local';process.env.SITE_ORIGIN='https://test.example';
after(async()=>{
  await closeStore();
  await rm(testDirectory,{recursive:true,force:true});
});
function call(path,body){return handler(new Request('https://test.example/api/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined}));}
async function data(p,b){const r=await call(p,b);assert.ok(r.ok,await r.clone().text());return r.json();}
const payload=()=>({campaign:'warm-meals',amount:'١۵۰٬۰۰۰',key:randomUUID()});
test('anonymous donations normalize currency and resolve retries to one receipt',async()=>{
 const b=payload(),a=await data('donate',b);const again=await data('donate',b);assert.equal(a.id,again.id);
 assert.equal((await call('donate',{...b,amount:300000})).status,409);
 await Promise.all([data('local-result',{code:a.id,action:'confirm'}),data('local-result',{code:a.id,action:'confirm'})]);
 assert.equal((await data('donate',b)).receipt,a.id);
 const r=await data('track?code='+a.id);assert.equal(r.status,'paid');assert.equal(r.amount,150000);
 assert.deepEqual((await data('summary')).rows,[{campaign:'warm-meals',count:1,total:150000}]);
});
test('invalid input, cancellation and nonexistent codes',async()=>{
 assert.equal((await call('donate',{...payload(),amount:'hello'})).status,400);
 assert.equal((await call('donate',{...payload(),campaign:'bad'})).status,400);
 const d=await data('donate',payload());await data('local-result',{code:d.id,action:'cancel'});
 assert.equal((await data('track?code='+d.id)).status,'cancelled');assert.equal((await call('track?code=NZ-123')).status,404);
});
test('service orders are traceable without returning donor contact or intention',async()=>{
 const fields={key:randomUUID(),kind:'اطعام و توزیع اقلام',quantity:'۱۰۰',phone:'۰۹۱۲۱۲۳۴۵۶۷',place:'مشهد',note:'خصوصی'};const s=await data('services',fields);assert.equal((await data('services',fields)).code,s.code);
 const r=await data('track?code='+s.code);assert.equal(r.status,'received');assert.ok(!('phone' in r)&&!('note' in r));
});
test('gateway contract, ambiguous verification, duplicate verification and isolated totals',async()=>{
 process.env.PAYMENT_MODE='sandbox';process.env.ZARINPAL_MERCHANT_ID='merchant-for-fixture';
 const before=globalThis.fetch;let count=0,broken=true;
 try{
  globalThis.fetch=async(url,o)=>{const b=JSON.parse(o.body);assert.ok(url.startsWith('https://sandbox.zarinpal.com/'));assert.equal(b.merchant_id,'merchant-for-fixture');assert.equal(b.amount,150000);
   if(url.includes('request.json')){assert.equal(b.callback_url,'https://test.example/api/callback');assert.equal(b.currency,'IRR');return Response.json({data:{code:100,authority:'A00000000000000000000000000000000001'}});}
   count++;if(broken)throw Error('timeout');return Response.json({data:{code:101,ref_id:123456}});
  };
  const b=payload(),r=await data('donate',b);assert.match(r.url,/sandbox\.zarinpal\.com\/pg\/StartPay\//);
  const cb='callback?Authority='+r.url.split('/').pop()+'&Status=OK';
  assert.equal((await call(cb)).status,303);assert.equal((await data('track?code='+r.id)).status,'pending');
  assert.equal((await call('local-result',{code:r.id,action:'confirm'})).status,404);
  broken=false;await data('recheck',{code:r.id});await call(cb);
  assert.equal(count,2);assert.equal((await data('track?code='+r.id)).reference,'123456');
  assert.deepEqual((await data('summary')).rows,[{campaign:'warm-meals',count:1,total:150000}]);
 }finally{globalThis.fetch=before;process.env.PAYMENT_MODE='local';}
});
test('live mode and local confirmation are disabled in inappropriate hosting contexts',async()=>{
 process.env.NETLIFY='true';process.env.CONTEXT='deploy-preview';process.env.PAYMENT_MODE='live';
 assert.equal((await data('config')).mode,'off');assert.equal((await call('donate',payload())).status,503);
 process.env.PAYMENT_MODE='local';assert.equal((await data('config')).mode,'off');assert.equal((await call('local-result',{code:'x',action:'confirm'})).status,404);
 delete process.env.NETLIFY;delete process.env.CONTEXT;
});
