(()=>{
'use strict';
const $=q=>document.querySelector(q);
const all=q=>[...document.querySelectorAll(q)];
const preview=window.NazranehPreview;
const loc=preview?new URL(preview.path,'https://preview.local'):new URL(location.href);
const go=path=>preview?preview.go(path):location.assign(path);
const titles=JSON.parse(document.body.dataset.titles);
const states={paid:'تأییدشده',pending:'در انتظار تأیید',cancelled:'لغوشده',failed:'ناموفق',creating:'در حال آماده‌سازی',received:'ثبت‌شده',reviewing:'در حال بررسی',scheduled:'هماهنگ‌شده',completed:'انجام‌شده',closed:'بسته‌شده'};
const fa=v=>new Intl.NumberFormat('fa-IR').format(v);
const digits=s=>String(s).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632);
const safe=s=>String(s??'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,body){
 if(preview)return preview.api(path,body);
 let res;
 try{res=await fetch('/api/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});}catch{throw Error('ارتباط با سرور برقرار نشد. دوباره تلاش کنید.');}
 let data;try{data=await res.json();}catch{throw Error('سرویس پاسخ نداد. دوباره تلاش کنید.');}
 if(!res.ok)throw Object.assign(Error(data.error||'درخواست قبلی پایان یافته است. دوباره تلاش کنید.'),{restart:data.restart});return data;
}
const msg=(form,s)=>form.querySelector('.feedback').textContent=s;
const modeText={local:'حالت آزمایشی محلی فعال است. پولی جابه‌جا نمی‌شود.',sandbox:'محیط آزمایشی زرین‌پال فعال است. پولی جابه‌جا نمی‌شود.',live:'پرداخت از طریق درگاه زرین‌پال انجام می‌شود.',off:'پذیرش پرداخت تا تنظیم درگاه فعال نیست.'};
function bind(form,fn){form.addEventListener('submit',async e=>{e.preventDefault();if(form.dataset.busy)return;form.dataset.busy='1';const btn=e.submitter||form.querySelector('[type=submit]');if(btn)btn.disabled=true;msg(form,'');try{await fn(new FormData(form),btn);}catch(err){msg(form,err.message);}finally{delete form.dataset.busy;if(btn)btn.disabled=false;}});}
const menu=$('.hamb');menu.onclick=()=>{const v=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',v);$('#mobile-nav').hidden=!v;};
all('[data-filter]').forEach(btn=>btn.onclick=()=>{all('[data-filter]').forEach(e=>e.setAttribute('aria-pressed',String(e===btn)));all('[data-cat]').forEach(e=>e.hidden=btn.dataset.filter!=='همه'&&e.dataset.cat!==btn.dataset.filter);});
const donation=$('#donation');
if(donation){
 const input=donation.elements.amount,select=donation.elements.campaign;
 if(Object.hasOwn(titles,loc.searchParams.get('campaign')))select.value=loc.searchParams.get('campaign');
 let key='',previous='';
 function format(){const raw=digits(input.value).replace(/[,،٬\s]/g,'');const valid=/^\d{1,12}$/.test(raw);
 if(valid)input.value=fa(Number(raw));$('#toman').textContent=valid?'معادل '+fa(Number(raw)/10)+' تومان':'مبلغ را با رقم وارد کنید.';
 all('[data-amount]').forEach(b=>b.setAttribute('aria-pressed',String(valid&&Number(raw)===Number(b.dataset.amount))));}
 input.addEventListener('input',format);all('[data-amount]').forEach(b=>b.onclick=()=>{input.value=b.dataset.amount;format();});format();
 api('config').then(c=>{$('[data-mode]').textContent=modeText[c.mode]||modeText.off;donation.querySelector('[type=submit]').disabled=c.mode==='off';}).catch(e=>$('[data-mode]').textContent=e.message);
 bind(donation,async data=>{
  const amount=digits(data.get('amount')).replace(/[,،٬\s]/g,'');if(!/^\d+$/.test(amount)||Number(amount)<100000||Number(amount)>10000000000)throw Error('مبلغ مجاز از ۱۰۰٬۰۰۰ تا ۱۰٬۰۰۰٬۰۰۰٬۰۰۰ ریال است.');
  const sig=select.value+':'+amount;
  if(!key||previous!==sig){key=crypto.randomUUID();previous=sig;}
  let r;try{r=await api('donate',{amount,campaign:select.value,key});}catch(e){if(e.restart)key='';throw e;}
  try{sessionStorage.setItem('nz-last',r.receipt||r.id);}catch{}
  go(r.receipt?'/track/?code='+r.receipt:r.url);
 });
}
const service=$('#service');
let serviceKey='',serviceSignature='';
if(service)bind(service,async data=>{const b=Object.fromEntries(data);b.phone=digits(b.phone).trim();b.quantity=Number(digits(b.quantity));if(!/^09\d{9}$/.test(b.phone)||!Number.isInteger(b.quantity)||b.quantity<1||b.quantity>10000)throw Error('شمارهٔ همراه ۱۱ رقمی و تعداد بین ۱ تا ۱۰٬۰۰۰ را وارد کنید.');const signature=JSON.stringify(b);if(serviceSignature!==signature){serviceSignature=signature;serviceKey=crypto.randomUUID();}const r=await api('services',{...b,key:serviceKey});try{sessionStorage.setItem('nz-last',r.code);}catch{}go('/track/?code='+r.code);});
const report=$('#report'),progress=$('[data-progress]');
if(report||progress)api('summary').then(({rows,mode})=>{
 const totals=Object.fromEntries(rows.map(x=>[x.campaign,x]));
 if(report){$('[data-report-mode]').textContent=mode==='live'?'گزارش پرداخت‌های واقعی تأییدشده':mode==='off'?'هنوز پرداخت فعال نشده است.':'گزارش محیط آزمایشی؛ مبالغ این صفحه مشارکت واقعی نیستند.';
 report.innerHTML=Object.entries(titles).map(([id,title])=>'<article class="reportrow"><div><a href="/campaigns/'+id+'/">'+title+'</a><p>'+fa(totals[id]?.count||0)+' پرداخت تأییدشده</p></div><b>'+fa(totals[id]?.total||0)+' ریال</b></article>').join('');}
 if(progress){const total=totals[progress.dataset.progress]?.total||0;progress.textContent=(mode==='live'?'مبلغ تأییدشده':'مبلغ تأییدشده در محیط آزمایشی')+' · '+fa(total)+' ریال';$('progress').value=total;}
}).catch(e=>(report||progress).textContent=e.message);
const track=$('#track');
if(track){
 const receipt=$('#receipt'),field=track.elements.code;
 const line=(k,v)=>'<div class="receiptline"><span>'+k+'</span><b>'+safe(v)+'</b></div>';
 async function load(code){receipt.replaceChildren();if(/^NO-[0-9A-F]{20}$/.test(code)){go('/account/?order='+encodeURIComponent(code));return;}let r;try{r=await api('track?code='+encodeURIComponent(code));}catch(e){msg(track,e.message);return;}
 const servicePay=r.type==='order-payment';const pay=servicePay||r.type==='donation';receipt.innerHTML='<article class="receipt-card"><h2>'+(servicePay?'رسید سفارش نذر':pay?'نتیجهٔ مشارکت':'وضعیت درخواست خدمت')+'</h2>'+(pay&&r.mode!=='live'?'<p class="notice">رسید آزمایشی · بدون جابه‌جایی وجه</p>':'')+'<div class="receiptline"><span>کد پیگیری</span><b class="code">'+safe(r.code)+'</b></div>'+line('وضعیت',states[r.status]||r.status)+line(servicePay?'شمارهٔ سفارش':pay?'پویش':'خدمت',servicePay?r.campaign.slice(6):pay?titles[r.campaign]:r.kind)+(pay?line('مبلغ',fa(r.amount)+' ریال'):'')+(r.reference?line('مرجع پرداخت',r.reference):'')+line('تاریخ ثبت',new Date(r.created).toLocaleDateString('fa-IR'))+'<button id="print" class="btn outline">چاپ رسید</button>'+(pay&&r.mode!=='local'&&['pending','cancelled'].includes(r.status)?'<button id="retry" class="btn primary">استعلام از درگاه</button>':'')+'</article>';
 if(servicePay){const a=document.createElement('a');a.className='btn primary';a.href='/account/?order='+encodeURIComponent(r.campaign.slice(6));a.textContent='بازگشت به پروندهٔ سفارش';receipt.append(a);}
 $('#print').onclick=()=>window.print();if($('#retry'))$('#retry').onclick=async e=>{e.target.disabled=true;try{await api('recheck',{code:r.code});await load(r.code);msg(track,'');}catch(err){msg(track,err.message);e.target.disabled=false;}};
 }
 bind(track,async()=>load(field.value.trim().toUpperCase()));let remembered='';try{remembered=sessionStorage.getItem('nz-last')||'';}catch{}field.value=loc.searchParams.get('code')||remembered;if(field.value)load(field.value);
}
const mock=$('#mock');if(mock){const code=loc.searchParams.get('code');mock.hidden=true;api('track?code='+encodeURIComponent(code||'')).then(r=>{if(r.mode!=='local'||r.status!=='pending')return go('/track/?code='+encodeURIComponent(code));$('#mock-info').textContent=(r.type==='order-payment'?'پرداخت سفارش نذر':titles[r.campaign])+' · '+fa(r.amount)+' ریال';mock.hidden=false;}).catch(e=>$('#mock-info').textContent=e.message);
bind(mock,async(_,btn)=>{await api('local-result',{code,action:btn.value});go('/track/?code='+code);});}
})();
