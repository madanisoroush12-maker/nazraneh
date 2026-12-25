const $=q=>document.querySelector(q);
const all=q=>[...document.querySelectorAll(q)];
const url=new URL(location.href);
const teamPage=!!$('#team-view');
const desk=$('#account-view')||$('#team-view');
const html=s=>String(s??'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=n=>Number(n).toLocaleString('fa-IR');
const dt=t=>new Date(t).toLocaleString('fa-IR',{dateStyle:'short',timeStyle:'short'});
const st={registered:'ثبت‌شده',quoted:'پیش‌فاکتور آماده',paid:'پرداخت‌شده',assigned:'تخصیص‌یافته',working:'در حال اجرا',review:'در انتظار تأیید',completed:'تکمیل‌شده'};
const actions={...st,assign:'تخصیص به مجری',begin:'شروع اجرا',submit:'ارسال مدارک به نظارت',approve:'تأیید نهایی',return:'برگشت برای اصلاح',consent:'به‌روزرسانی رضایت انتشار',publish:'انتشار نمونه',unpublish:'برداشتن نمونه',complain:'درخواست پشتیبانی',resolve:'پاسخ پشتیبانی',settle:'ثبت مرجع تسویه',quote:'صدور پیش‌فاکتور'};
const fees={goods:'اقلام و مواد مصرفی',execution:'دستمزد مجری',transport:'حمل‌ونقل',documentation:'مستندسازی',support:'پشتیبانی',platform:'کارمزد نذرانه'};
const roleName={admin:'مدیریت مرکزی',reviewer:'نظارت و کنترل کیفیت',executor:'مجری محلی',customer:'مشتری',gateway:'درگاه',local:'برآورد محلی'};
const row=(k,v)=>'<div class="row"><span>'+html(k)+'</span><b>'+html(v)+'</b></div>';
const box=(title,body)=>'<section class="deskbox"><h2>'+html(title)+'</h2>'+body+'</section>';
const notice=t=>'<p class="notice">'+html(t)+'</p>';
const btn=(a,t,cl='outline')=>'<button type="button" class="btn '+cl+'" data-action="'+a+'">'+html(t)+'</button>';
const field=(name,title,attrs='')=>'<label>'+html(title)+'<input name="'+name+'" '+attrs+'></label>';
const area=(name,title,attrs='')=>'<label>'+html(title)+'<textarea name="'+name+'" rows="3" '+attrs+'></textarea></label>';
const check=(n,t,checked=false)=>'<label class="check"><input type="checkbox" name="'+n+'" '+(checked?'checked':'')+'>'+html(t)+'</label>';
const form=(a,fields,title)=>'<form data-act="'+a+'">'+fields+'<button class="btn primary" type="submit">'+html(title)+'</button></form>';
const quoteTable=q=>Object.entries(fees).map(([k,v])=>'<div class="quote-line"><span>'+v+'</span><span>'+fa(q[k])+' ریال</span></div>').join('')+'<div class="quote-line"><b>جمع پیش‌فاکتور</b><b>'+fa(q.total)+' ریال</b></div>';
const message=s=>{const el=$('#desk-message')||$('#intent-form .feedback');if(el)el.textContent=s;};
let staffKey='',actor={role:'customer'},executors=[],order=null,uploads=[],busy=false;
try{if(teamPage)staffKey=sessionStorage.getItem('nz-team')||'';}catch{}
async function api(path,body){
 const headers={};if(body)headers['Content-Type']='application/json';if(staffKey&&teamPage)headers.Authorization='Bearer '+staffKey;
 let result;
 try{result=await fetch('/api/'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,cache:'no-store'});}catch{throw Error('ارتباط برقرار نشد. دوباره تلاش کنید.');}
 const data=await result.json().catch(()=>({}));if(!result.ok)throw Object.assign(Error(data.error||'درخواست انجام نشد.'),{status:result.status});return data;
}
function keyPanel(key){return box('کلید بازیابی شخصی',notice('این کلید دسترسی به تمام پرونده‌های شماست. آن را در جای امن یادداشت کنید و فقط نزد خود نگه دارید.')+'<code class="keybox">'+html(key)+'</code>');}
function loadRecovery(){try{return sessionStorage.getItem('nz-new-key')||'';}catch{return '';}}
function setRecovery(value){try{if(value)sessionStorage.setItem('nz-new-key',value);else sessionStorage.removeItem('nz-new-key');}catch{}}
function pathTo(code){return (teamPage?'/team/':'/account/')+'?order='+encodeURIComponent(code);}
const serviceForm=$('#intent-form');
if(serviceForm){
 const f=serviceForm.elements,preview=$('#quote-preview');
 const services=await fetch('/assets/services.json').then(r=>r.json());
 f.service.value=services.some(s=>s.id===url.searchParams.get('kind'))?url.searchParams.get('kind'):services[0].id;
 f.date.min=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
 function select(){const s=services.find(x=>x.id===f.service.value);f.namedItem('item').innerHTML=s.items.map(t=>'<option>'+html(t)+'</option>').join('');
 $('#kind-img').src='/assets/'+s.image+'.webp';$('#kind-title').textContent=s.title;$('#kind-area').textContent='محدودهٔ پیشنهادی · '+s.area;$('#kind-hint').textContent=s.hint;f.place.placeholder=s.area;}
 select();
 const selectedItem=url.searchParams.get('item');
 if(services.find(s=>s.id===f.service.value)?.items.includes(selectedItem))f.namedItem('item').value=selectedItem;
 f.service.onchange=select;
 let requestKey='',signature='';
 serviceForm.addEventListener('input',()=>{preview.replaceChildren();message('');});
 serviceForm.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;message('');
 try{const fields=Object.fromEntries(new FormData(serviceForm)),data=await api('estimate',fields);
 if(signature!==JSON.stringify(fields)){signature=JSON.stringify(fields);requestKey=crypto.randomUUID();}
 preview.innerHTML=box(data.quote?'پیش‌فاکتور آزمایشی':'بررسی و قیمت‌گذاری',data.quote?notice('قیمت‌های نمونهٔ محیط محلی؛ واحد تمام ردیف‌ها ریال است.')+quoteTable(data.quote):'<p>پس از بررسی زمان، تعداد و امکان اجرای محلی، مدیر پیش‌فاکتور تفکیکی را در پرونده قرار می‌دهد. ثبت درخواست هزینه‌ای ندارد.</p>')+btn('place','ثبت سفارش و دریافت شمارهٔ پیگیری','primary');
 preview.scrollIntoView({block:'nearest'});
 preview.querySelector('button').onclick=async ev=>{ev.currentTarget.disabled=true;try{const pass=await api('passport',{action:'open'});if(pass.key)setRecovery(pass.key);const {code}=await api('orders',{...fields,key:requestKey});location.assign('/account/?order='+code);}catch(err){message(err.message);preview.querySelector('button').disabled=false;}};
 }catch(err){message(err.message);}finally{busy=false;}};
}
function summaryList(data){
 if(!data.orders.length)return notice(teamPage?'در این میز هنوز سفارشی وجود ندارد.':'هنوز سفارشی در این پرونده ثبت نشده است.')+(teamPage?'':'<a class="btn primary" href="/services/">انتخاب و ثبت نذر</a>');
 return data.orders.map(o=>'<article class="deskbox"><div class="row"><a class="portfolio-link" href="'+pathTo(o.code)+'">'+html(o.item)+'</a><span class="tag">'+html(st[o.status])+'</span></div><p class="muted"><bdi>'+html(o.code)+'</bdi> · تاریخ پیشنهادی '+html(o.date)+(o.open?' · پیام پشتیبانی باز':'')+'</p></article>').join('');
}
function ownerTools(){return '<details><summary>بازیابی پرونده در این دستگاه</summary>'+form('restore',field('key','کلید بازیابی شخصی','type="password" dir="ltr" required autocomplete="off"'),'باز کردن پرونده')+'</details>';}
async function list(){
 const data=await api(teamPage?'team':'account');
 if(teamPage){actor=data.actor;executors=data.executors;$('#team-login').hidden=true;}
 const code=url.searchParams.get('order');
 const recent=teamPage?'':loadRecovery();
 desk.innerHTML=(recent?keyPanel(recent)+btn('saved','کلید را ذخیره کردم'):'')+
 (teamPage?'<div class="desk-actions"><b>'+html(roleName[actor.role])+' · '+html(actor.id)+'</b>'+btn('signout','خروج')+'</div>':'');
 if(code&&(teamPage||data.open)){
  desk.insertAdjacentHTML('beforeend','<a class="textlink" href="'+(teamPage?'/team/':'/account/')+'">بازگشت به فهرست پرونده‌ها ←</a><div id="order-detail"></div>');
  order=await api('order?code='+encodeURIComponent(code));renderOrder();return;
 }
 if(!teamPage)desk.insertAdjacentHTML('beforeend',box('دسترسی شخصی',(data.open?'<p>پروندهٔ شما در این مرورگر باز است.</p>':'<p>با ثبت اولین نذر، پروندهٔ شخصی و کلید بازیابی دریافت می‌کنید.</p>')+ownerTools()+(data.open?btn('logout','خروج از پرونده'):'')));
 desk.insertAdjacentHTML('beforeend',summaryList(data));
}
function mediaBlock(id,publicId=''){
 const query=publicId?'public-media?sample='+encodeURIComponent(publicId):'evidence?code='+order.code+'&media='+encodeURIComponent(id);
 return '<div class="ev-item"><button type="button" class="btn outline" data-media="'+html(query)+'">گشودن مدرک تصویری</button><div class="media-view"></div></div>';
}
async function showMedia(button){
 const path=button.dataset.media,detail=await api(path),bytes=new Uint8Array(detail.bytes);
 for(let i=0,offset=0;offset<detail.bytes;i++){
  const part=await api(path+'&seq='+i),bin=atob(part.data);for(let n=0;n<bin.length;n++)bytes[offset+n]=bin.charCodeAt(n);offset+=bin.length;
 }
 const digest=await sha(bytes);if(digest!==detail.digest)throw Error('کنترل یکپارچگی فایل ناموفق بود.');
 const object=URL.createObjectURL(new Blob([bytes],{type:detail.mime})),el=document.createElement(detail.mime==='video/mp4'?'video':'img');el.src=object;if(el.tagName==='VIDEO')el.controls=true;else el.alt='مدرک اجرای خدمت';
 button.parentElement.querySelector('.media-view').replaceChildren(el);button.remove();addEventListener('pagehide',()=>URL.revokeObjectURL(object),{once:true});
}
async function sha(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');}
function reportView(r){
 if(!r)return '';
 return box('گزارش اجرا','<p>'+html(r.text)+'</p>'+row('محل واقعی',r.actual)+row('زمان اجرا',dt(r.performedAt))+(r.approvedAt?row('تأیید ناظر',dt(r.approvedAt)):'')+(r.alternative?row('شاهد یا روش جایگزین',r.alternative):'')+r.media.map(id=>mediaBlock(id)).join(''));
}
function customerControls(o){
 let s=o.status==='completed'?'':'<p id="order-sync" class="notice" role="status">هنگام باز بودن پرونده، وضعیت سفارش خودکار به‌روز می‌شود.</p>';
 if(o.status==='quoted')s+=box('تأیید پیش‌فاکتور',notice(o.mode==='live'?'با پرداخت، این پیش‌فاکتور را می‌پذیرید.':'این پرداخت آزمایشی است.')+btn('pay','پذیرش پیش‌فاکتور و پرداخت','primary'));
 if(o.payment)s+=box('رسید پرداخت','<a class="portfolio-link" href="/track/?code='+html(o.payment.id)+'">نمایش رسید '+html(o.payment.id)+'</a>');
 if(o.status==='completed')s+=box('انتشار نمونهٔ عمومی',o.customerConsent?'<p>رضایت برای انتخاب نمونه توسط ناظر ثبت شده است.</p>'+btn('withdraw','پس گرفتن رضایت'):notice('گزارش خصوصی است. در صورت رضایت می‌توانید اجازه دهید ناظر یک نمونهٔ بدون اطلاعات هویتی انتخاب کند.')+btn('allow','اجازهٔ انتخاب نمونه'));
 if(!o.complaints.some(x=>!x.answer))s+=box('پیگیری یا اعتراض',form('complain',area('text','پیام به تیم پشتیبانی','minlength="6" maxlength="600" required'),'ارسال پیام'));
 return s;
}
function staffControls(o){
 let s='';const isAdmin=actor.role==='admin',review=actor.role==='reviewer',executor=actor.role==='executor';
 if(isAdmin&&['registered','quoted'].includes(o.status)&&!o.paymentLocked)s+=box('قیمت‌گذاری به ریال',form('quote','<div class="desk-grid money-grid">'+Object.entries(fees).map(([k,t])=>field(k,t,'inputmode="numeric" required value="'+(o.quote?.[k]||0)+'"')).join('')+'</div>','صدور پیش‌فاکتور'));
 if(isAdmin&&['paid','assigned'].includes(o.status))s+=box('تخصیص مجری',form('assign','<label>مجری تأییدشده<select name="executor" required>'+executors.map(x=>'<option>'+html(x)+'</option>').join('')+'</select></label>'+field('schedule','زمان هماهنگ‌شده با مجری و مشتری','required minlength="5" maxlength="120" value="'+html(o.schedule||o.date+' '+o.window)+'"'),'تخصیص سفارش'));
 if(executor&&o.status==='assigned')s+=box('مأموریت محلی',btn('begin','شروع اجرا','primary'));
 if(executor&&o.status==='working'){
  uploads=(o.uploads||[]).map(u=>u.id);
  s+=box('ثبت نتیجه و شواهد',notice('تصویر فقط با مجوز محل و رعایت حریم خصوصی. برای نمونه، ویدئوی MP4 دو تا سه دقیقه‌ای حداکثر ۴۸ مگابایت؛ هر تصویر تا ۶ مگابایت. در نبود مجوز، شاهد یا روش جایگزین ثبت کنید.')+'<label>بارگذاری مدرک<input id="file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4"></label><p id="upload-info" role="status"></p><div id="attached">'+(o.uploads||[]).map((u,i)=>check('evidence-'+u.id,'مدرک '+fa(i+1)+' · '+u.mime,true)).join('')+'</div>'+form('submit',area('text','شرح واقعی انجام خدمت','required minlength="15" maxlength="3500"')+field('actual','محل واقعی اجرا','required minlength="2"')+field('performedAt','زمان واقعی انجام','type="datetime-local" required')+area('alternative','روش اثبات جایگزین در صورت نبود تصویر','maxlength="500"')+check('permit','مجوز تصویربرداری و رعایت حریم خصوصی بررسی شد.'),'ارسال به کنترل کیفیت'));
 }
 if(review&&o.status==='review')s+=box('کنترل کیفیت مستقل',form('decision',area('note','نتیجهٔ تطبیق زمان، محل، تعداد و شواهد','minlength="8" required')+'<label>تصمیم<select name="decision"><option value="approve">تأیید و تحویل گزارش خصوصی</option><option value="return">برگشت به مجری برای اصلاح</option></select></label>','ثبت تصمیم'));
 if(o.reviewLog?.length)s+=box('تاریخچهٔ تصمیم‌های نظارت',o.reviewLog.map(v=>'<p>'+html(actions[v.decision])+' · '+dt(v.at)+'</p><p>'+html(v.text)+'</p>').join(''));
 if(o.reviewNote&&actor.role!=='customer')s+=box('یادداشت ناظر','<p>'+html(o.reviewNote)+'</p>');
 if(review&&o.status==='completed'&&o.customerConsent&&!o.publication)s+=box('انتخاب نمونهٔ عمومی',form('publish',area('text','خلاصهٔ عمومی بدون نام، نشانی و نیت شخصی','minlength="12" maxlength="800" required')+'<label>پیوست منتخب<select name="media"><option value="">فقط خلاصهٔ عمومی</option>'+o.report.media.map((id,i)=>'<option value="'+id+'">مدرک '+fa(i+1)+'</option>').join('')+'</select></label>'+check('people','رضایت افراد حاضر اخذ شده یا فرد قابل‌شناسایی در نمونه وجود ندارد.')+check('anonymous','متن، تصویر و فراداده از نظر افشای هویت بازبینی شده‌اند.'),'انتشار نمونه'));
 if((review||isAdmin)&&o.publication)s+=box('نمونهٔ منتشرشده',btn('unpublish','برداشتن از نمایش عمومی'));
 if((review||isAdmin)&&o.complaints?.some(c=>!c.answer))s+=box('پاسخ پشتیبانی',form('resolve',area('text','پاسخ به پیام باز','minlength="4" required'),'ثبت پاسخ'));
 if(isAdmin&&o.status==='completed')s+=box('تسویه با مجری',o.settlement?row('مرجع ثبت‌شده',o.settlement.ref)+row('دستمزد ثبت‌شده',fa(o.settlement.amount)+' ریال'):form('settle',field('reference','شمارهٔ مرجع پرداخت انجام‌شده به مجری','minlength="3" required'),'ثبت مرجع تسویه'));
 return s;
}
function renderOrder(){
 const o=order;const info=box(o.item,'<span class="tag">'+html(st[o.status])+'</span>'+row('شمارهٔ سفارش',o.code)+row('زمان درخواستی',o.date+' '+o.window)+(o.schedule?row('برنامهٔ قطعی اجرا',o.schedule):'')+row('محل اجرا',o.place)+row('تعداد',fa(o.quantity))+(o.intention?row('به نیت',o.intention):'')+(o.note?row('توضیحات',o.note):'')+row('تماس',o.phone));
 $('#order-detail').innerHTML=info+(o.quote?box('پیش‌فاکتور تفکیکی · ریال',quoteTable(o.quote)):'')+reportView(o.report)+(teamPage?staffControls(o):customerControls(o))+
 ((o.complaints||[]).length?box('پیام‌های پرونده',o.complaints.map(c=>'<p>'+html(c.text)+'</p><p class="muted">'+(c.answer?'پاسخ: '+html(c.answer):'در انتظار پاسخ')+'</p>').join('')):'')+box('سابقهٔ عملیات','<ol class="timeline">'+o.events.map(e=>'<li>'+html(actions[e.action]||e.action)+'<em>'+dt(e.at)+'</em></li>').join('')+'</ol>');
 if($('#file'))$('#file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;const input=e.target;input.disabled=true;
  const submit=desk.querySelector('form[data-act="submit"] button');submit.disabled=true;
  try{
   
   const init=await api('evidence',{action:'init',code:o.code,mime:file.type,bytes:file.size});const fileBytes=new Uint8Array(await file.arrayBuffer());
   for(let start=0,seq=0;start<fileBytes.length;start+=init.chunkSize,seq++){
    const chunk=fileBytes.subarray(start,start+init.chunkSize);let binary='';for(let i=0;i<chunk.length;i+=8192)binary+=String.fromCharCode(...chunk.subarray(i,i+8192));
    await api('evidence',{action:'chunk',code:o.code,media:init.id,seq,data:btoa(binary)});$('#upload-info').textContent='بارگذاری '+fa(Math.min(100,Math.round((start+chunk.length)/file.size*100)))+'٪';
   }
   await api('evidence',{action:'seal',code:o.code,media:init.id,digest:await sha(fileBytes)});uploads.push(init.id);$('#attached').insertAdjacentHTML('beforeend',check('evidence-'+init.id,file.name,true));$('#upload-info').textContent='فایل دریافت و یکپارچگی آن بررسی شد.';
  }catch(err){$('#upload-info').textContent=err.message;}finally{input.disabled=false;submit.disabled=false;input.value='';}
 };
}
async function action(a,data={}){
 if(a==='saved'){setRecovery('');return list();}
 if(a==='signout'){sessionStorage.removeItem('nz-team');return location.assign('/team/');}
 if(a==='logout'){await api('passport',{action:'logout'});setRecovery('');return location.assign('/account/');}
 if(a==='restore'){await api('passport',{action:'restore',key:data.key});setRecovery('');return location.reload();}
 if(a==='pay'){const r=await api('order-pay',{code:order.code,rev:order.rev});return location.assign(r.url||'/track/?code='+r.receipt);}
 if(a==='allow'||a==='withdraw'){data.allow=a==='allow';a='consent';}
 if(a==='decision'){a=data.decision;}
 if(a==='quote')data={lines:data};
 if(a==='submit'){
  data.media=uploads.filter(id=>document.getElementsByName('evidence-'+id)[0]?.checked);data.permit=data.permit==='on';data.performedAt=new Date(data.performedAt).toISOString();
 }
 if(a==='publish'){data.people=data.people==='on';data.anonymous=data.anonymous==='on';}
 await api('order-action',{...data,action:a,code:order.code,rev:order.rev});await list();
}
async function run(fn){
 if(busy)return;busy=true;message('');
 try{await fn();}catch(e){message(e.message);if(e.status===409&&desk&&order)await list().catch(()=>{});$('#desk-message')?.scrollIntoView({block:'nearest'});}finally{busy=false;}
}
if(desk){
 desk.addEventListener('submit',e=>{const form=e.target.closest('form[data-act]');if(!form)return;e.preventDefault();run(()=>action(form.dataset.act,Object.fromEntries(new FormData(form))));});
 desk.addEventListener('click',e=>{const b=e.target.closest('[data-action],[data-media]');if(b)run(()=>b.dataset.media?showMedia(b):action(b.dataset.action));});
 if(teamPage){
  $('#team-login').onsubmit=e=>{e.preventDefault();staffKey=e.target.elements.key.value.trim();run(async()=>{await list();sessionStorage.setItem('nz-team',staffKey);e.target.reset();});};
 }
 if(!teamPage||staffKey)try{await list();}catch(e){message(e.message);if(teamPage){$('#team-login').hidden=false;sessionStorage.removeItem('nz-team');}}
}
if(desk && !teamPage && url.searchParams.has('order')){
 let syncing=false;
 async function syncOrder(){
  const note=$('#order-sync'),current=order;
  if(!note || !current || syncing || busy || document.hidden)return;
  syncing=true;
  try{
   const fresh=await api('order?code='+encodeURIComponent(current.code));
   if(order!==current || !note.isConnected || busy)return;
   if(fresh.rev===current.rev){
    note.textContent='آخرین بررسی وضعیت · '+new Date().toLocaleTimeString('fa-IR');
    return;
   }
   const editing=desk.querySelector('form[data-act="complain"] textarea');
   const draft=editing?.value||'', focused=document.activeElement===editing;
   const cursor=focused?[editing.selectionStart,editing.selectionEnd]:null;
   if(draft && fresh.complaints.some(c=>!c.answer)){
    note.textContent='آخرین وضعیت سفارش: '+st[fresh.status]+' · یک پیام پشتیبانی باز دارید. متن فعلی را می‌توانید کپی کنید.';
    return;
   }
   if(fresh.status!==current.status && window.Notification?.permission==='granted' && 'serviceWorker' in navigator){
    navigator.serviceWorker.ready.then(reg=>reg.showNotification('نذرانه',{
     body:'وضعیت سفارش شما تغییر کرد. پرونده را بررسی کنید.',icon:'/assets/icon-192.png',tag:'nz-status'
    })).catch(()=>{});
   }
   order=fresh;renderOrder();
   const updated=desk.querySelector('form[data-act="complain"] textarea');
   if(updated){
    updated.value=draft;
    if(focused){updated.focus({preventScroll:true});updated.setSelectionRange(...cursor);}
   }
  }catch{
   if(note.isConnected)note.textContent='ارتباط با پرونده برقرار نشد. بررسی خودکار دوباره انجام می‌شود.';
  }finally{syncing=false;}
 }
 setInterval(syncOrder,20000);
 document.addEventListener('visibilitychange',syncOrder);
 window.addEventListener('online',syncOrder);
}
const gallery=$('#gallery-view');if(gallery){
 try{const {samples,mode}=await api('gallery');gallery.innerHTML=(mode!=='live'?notice('نمونه‌های این محیط آزمایشی هستند.'):'')+(samples.length?samples.map(s=>box('گزارش اجرا','<p>'+html(s.text)+'</p><small>'+dt(s.at)+'</small>'+(s.hasMedia?mediaBlock('',s.id):''))).join(''):box('هنوز نمونه‌ای منتشر نشده است','<p>پس از تأیید یک اجرا و دریافت رضایت‌های لازم، نمونهٔ منتخب در این بخش قرار می‌گیرد.</p>'));gallery.onclick=e=>{const b=e.target.closest('[data-media]');if(b)run(()=>showMedia(b));};}catch(e){message(e.message);}
}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('/sw.js').catch(()=>{});
