(()=>{
 'use strict';
 const q=s=>document.querySelector(s);
 const guide=q('#nz-guide'),prompt=q('.nz-prompt'),action=q('#nz-action'),message=q('#nz-message');
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(navigator.userAgent);
 const mode=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
 const installed=()=>mode.matches||navigator.standalone===true;
 const key='nazraneh.web.';
 const memory={};
 function get(k){try{return localStorage.getItem(key+k)||memory[k];}catch{return memory[k];}}
 function set(k,v){memory[k]=String(v);try{localStorage.setItem(key+k,String(v));}catch{}}
 const later=what=>set(what+'After',Date.now()+7*86400000);
 const permission=()=>window.Notification?.permission;
 const supported=()=>isSecureContext&&typeof window.Notification?.requestPermission==='function'&&'serviceWorker' in navigator&&typeof window.ServiceWorkerRegistration?.prototype.showNotification==='function'&&(!ios||installed());
 const hasApp=()=>installed()||get('installed')==='1';
 let nativeInstall,shown='',panel='',busy=false,timer,awaitingInstall=false;
 const home=!!q('.nz-connect');
 const account=location.pathname==='/account/';
 const eligible=what=>{
  if(Number(get(what+'After'))>Date.now())return false;
  return what==='install'?home&&!hasApp():supported()&&permission()==='default'&&!get('granted');
 };
 function refresh(){
  if(installed())set('installed',1);
  if(permission()==='granted')set('granted',1);
  if(shown&&!eligible(shown))hide();
  if(guide.open&&panel==='install'&&hasApp())render();
  if(home){
   q('[data-guide] span').textContent=hasApp()?'نسخهٔ وب نصب شده':'نصب نسخهٔ وب';
   q('.nz-bell span').textContent=permission()==='granted'?'اعلان‌ها فعال است':'اعلان‌های پرونده';
  }
 }
 function hide(){prompt.hidden=true;shown='';}
 function sessionSeen(){
  try{return sessionStorage.getItem(key+'guideShown')==='1';}catch{return false;}
 }
 function suggest(){
  clearTimeout(timer);
  if((!home&&!account)||document.hidden||guide.open||busy||shown)return;
  if(document.documentElement.classList.contains('film-loading')){timer=setTimeout(suggest,700);return;}
  if(home&&window.scrollY>innerHeight*.32)return;
  if(q('dialog[open]')||q('#mobile-nav:not([hidden])')||document.activeElement?.matches('input,textarea,select'))return;
  shown=['install','notify'].find(eligible)||'';
  if(!shown)return;
  const app=shown==='install';
  q('.nz-prompt-head i').replaceChildren(q(app?'[data-guide] svg':'.nz-bell svg')?.cloneNode(true)||q('#nz-guide img').cloneNode());
  q('.nz-prompt-head strong').textContent=app?'نذرانه را در دسترس داشته باشید':'از تغییر وضعیت نذرتان باخبر شوید';
  q('.nz-prompt-head p').textContent=app?'نسخهٔ وب را به '+(ios||android?'صفحهٔ اصلی گوشی':'دستگاهتان')+' اضافه کنید.':'وقتی صفحهٔ سفارش باز است، تغییر وضعیت را به شما اطلاع می‌دهیم.';
  q('#nz-yes').textContent=app?(nativeInstall?'نصب نسخهٔ وب':'راهنمای نصب'):'فعال‌سازی';
  prompt.hidden=false;
  // Expand an unanswered invitation once, only while still on the opening scene.
  if(app && !hasApp() && !get('granted') && !sessionSeen()){
   timer=setTimeout(()=>{
    if(shown!=='install'||!eligible('install')||busy||document.hidden||get('granted')||permission()==='granted')return;
    if(window.scrollY>innerHeight*.32||q('dialog[open],#mobile-nav:not([hidden])')||document.documentElement.classList.contains('film-loading'))return;
    if(document.activeElement!==document.body||prompt.matches(':hover')||typeof guide.showModal!=='function')return;
    try{sessionStorage.setItem(key+'guideShown','1');}catch{}
    later('install');
    open('install');
   },8500);
  }
 }
 function fill(title,copy,button='',steps=[]){
  q('#nz-guide-title').textContent=title;
  message.textContent=copy;
  action.textContent=button;action.hidden=!button;
  const list=guide.querySelector('ol');
  list.hidden=!steps.length;
  list.replaceChildren(...steps.map(step=>{const li=document.createElement('li');li.textContent=step;return li;}));
  q('#nz-already').hidden=panel!=='install'||hasApp()||!!nativeInstall||awaitingInstall;
  guide.querySelector('.nz-stores').hidden=panel!=='install'||hasApp();
  q('#nz-home').hidden=panel!=='install'||!hasApp();
  q('#nz-back').textContent=panel==='install'&&!hasApp()?'فعلاً نه':'بستن';
 }
 function render(){
  if(panel==='install'){
   if(hasApp())return fill('نذرانه نصب شده است','نذرانه را از آیکون آن باز کنید. برنامه از صفحهٔ اصلی شروع می‌شود.');
   if(awaitingInstall)return fill('درخواست نصب تأیید شد','مرورگر در حال نصب نذرانه است. پس از پایان نصب، برنامه را از آیکون نذرانه باز کنید.');
   if(nativeInstall)return fill('نصب نذرانه','برای افزودن نذرانه به دستگاهتان، نصب را در پنجرهٔ مرورگر تأیید کنید.','نصب نذرانه');
   const steps=ios?['این صفحه را در Safari باز کنید و «اشتراک‌گذاری» (Share) را بزنید.','«افزودن به صفحهٔ اصلی» (Add to Home Screen) را انتخاب کنید.','اگر «Open as Web App» را می‌بینید، آن را روشن کنید. نام را «نذرانه» بگذارید و «افزودن» (Add) را بزنید.']:
    android?['در یک زبانهٔ عادی Chrome منوی سه‌نقطه را باز کنید.','«افزودن به صفحهٔ اصلی» یا «نصب برنامه» را بزنید و تأیید کنید.']:
    /Mac/.test(navigator.platform)&&/Safari/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent)?
    ['در Safari منوی File را باز کنید.','گزینهٔ Add to Dock را انتخاب کنید و Add را بزنید.']:
    ['اگر در حالت InPrivate یا Incognito هستید، این نشانی را در پنجرهٔ عادی Edge یا Chrome باز کنید.','روی آیکون نصب در نوار آدرس بزنید یا از منوی مرورگر، گزینهٔ نصب این سایت را انتخاب کنید.','نام «نذرانه» را بررسی کنید و «نصب» (Install) را بزنید.'];
   return fill('راهنمای نصب نذرانه','برای نصب از منوی مرورگر، این مراحل را انجام دهید. پس از نصب، آیکون نذرانه را باز کنید.','',steps);
  }
  if(ios&&!installed())return fill('اعلان در آیفون و آیپد','ابتدا نذرانه را با Safari به صفحهٔ اصلی اضافه کنید. سپس آن را از آیکون خودش باز کنید و «اعلان‌ها» را بزنید.',hasApp()?'':'راهنمای نصب');
  if(permission()==='denied')return fill('اعلان‌ها مسدودند','برای تغییر دسترسی، در تنظیمات مرورگر یا دستگاه، اعلان‌های نذرانه را مجاز کنید.');
  if(!supported())return fill('اعلان در دسترس نیست','در یک مرورگر سازگار، نسخهٔ امن سایت را باز کنید.');
  if(permission()==='granted')return fill('اعلان‌ها فعال است','تا وقتی صفحهٔ سفارش باز و قابل مشاهده است، تغییر وضعیت آن را به شما اطلاع می‌دهیم. برای قطع اعلان‌ها از تنظیمات مرورگر استفاده کنید.');
  fill('اعلان‌های پرونده','تا وقتی صفحهٔ سفارش باز و قابل مشاهده است، تغییر وضعیت را به شما اطلاع می‌دهیم. جزئیات خصوصی در اعلان نمی‌آید.','فعال‌سازی');
  q('#nz-back').textContent='فعلاً نه';
 }
 function open(what){
  clearTimeout(timer);hide();panel=what;render();
  if(!guide.open)guide.showModal();
 }
 async function install(){
  if(busy)return;
  if(!nativeInstall||hasApp()||awaitingInstall)return open('install');
  const ev=nativeInstall;
  nativeInstall=null;hide();busy=true;action.disabled=true;
  try{
   // A prompt is single use and must be requested inside the user's click.
   const response=await ev.prompt();
   const result=response?.outcome?response:await ev.userChoice;
   if(hasApp())return; // appinstalled may arrive before the promise resolves.
   later('install');
   awaitingInstall=result?.outcome==='accepted';
   if(guide.open){
    render();
    if(!awaitingInstall)message.textContent='نصب انجام نشد. هر زمان خواستید از منوی مرورگر دوباره اقدام کنید.';
   }
  }catch{
   if(!hasApp()){
    open('install');
    message.textContent='پنجرهٔ نصب باز نشد. از راهنمای زیر استفاده کنید.';
   }
  }finally{busy=false;action.disabled=false;refresh();}
 }
 async function notify(){
  if(!supported()||permission()!=='default')return open('notify');
  hide();busy=true;action.disabled=true;
  try{
   const result=await Notification.requestPermission();
   if(result==='granted'){
    set('granted',1);
    navigator.serviceWorker.ready.then(reg=>reg.showNotification('نذرانه',{body:'اعلان‌های پرونده فعال شد.',icon:'/assets/icon-192.png',tag:'nz-enabled'})).catch(()=>{});
   }else if(result==='default')later('notify');
   if(guide.open)guide.close();
  }catch{later('notify');open('notify');message.textContent='اجازهٔ اعلان دریافت نشد. تنظیمات مرورگر را بررسی کنید.';}
  finally{busy=false;action.disabled=false;refresh();}
 }
 window.addEventListener('beforeinstallprompt',event=>{
  if(!home||installed())return;
  event.preventDefault();nativeInstall=event;awaitingInstall=false;
  // A new native offer supersedes a stale marker from an earlier installation.
  if(hasApp())set('installed',0);
  refresh();
  if(guide.open&&panel==='install')render();
  if(shown==='install')q('#nz-yes').textContent='نصب نسخهٔ وب';
 });
 window.addEventListener('appinstalled',()=>{
  set('installed',1);nativeInstall=null;awaitingInstall=false;refresh();
  clearTimeout(timer);timer=setTimeout(suggest,5500);
 });
 mode.addEventListener('change',refresh);
 window.addEventListener('storage',refresh);
 window.addEventListener('pageshow',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 window.addEventListener('scroll',()=>{if(shown&&scrollY>innerHeight*.32)hide();},{passive:true});
 q('#nz-later').onclick=()=>{
  const was=shown;clearTimeout(timer);later(was);hide();
  if(was==='install')timer=setTimeout(suggest,12000);
 };
 q('#nz-yes').onclick=()=>{if(shown==='install'){later('install');install();}else notify();};
 q('[data-guide]')?.addEventListener('click',()=>open('install'));
 document.querySelectorAll('[data-notify]').forEach(btn=>btn.onclick=()=>open('notify'));
 action.onclick=()=>panel==='install'?install():ios&&!installed()?open('install'):notify();
 q('#nz-already').onclick=()=>{set('installed',1);refresh();guide.close();};
 q('#nz-home').onclick=()=>guide.close();
 q('#nz-back').onclick=()=>{later(panel);guide.close();};
 guide.addEventListener('close',()=>{if(panel)later(panel);panel='';});
 // The hero and standalone banner share the same channel list.
 const community=q('#nz-community');
 if(community&&typeof community.showModal==='function'){
  for(const entry of document.querySelectorAll('[data-community]')){
   entry.addEventListener('click',e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return;
    e.preventDefault();
    hide();clearTimeout(timer);
    community.querySelector('output').textContent='';
    community.showModal();
    community.scrollTop=0;
   });
  }
  community.addEventListener('click',e=>{
   if(e.target!==community)return;
   const box=community.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)community.close();
  });
 }
 // Unconfigured destinations are local previews. No account data or message leaves the page.
 const trial=q('#nz-trial');
 if(trial){
  let selected;
  const joined=btn=>get('trial.'+btn.dataset.trial)==='1';
  const label=btn=>{btn.querySelector('small').textContent=joined(btn)?'عضو آزمایشی ✓':'عضویت آزمایشی';};
  function renderTrial(){
   const mail=selected.dataset.trial==='gmail';
   const current=joined(selected);
   q('#nz-trial-title').textContent=mail?'ایمیل نذرانه':'نذرانه در '+selected.dataset.label;
   trial.querySelector('.nz-trial-head span').replaceChildren(selected.querySelector('i').cloneNode(true));
   trial.querySelector('article strong').textContent=mail?'موضوع پیشنهادی':'روایت امروز · پیام نمونه';
   trial.querySelector('article p').textContent=mail?'سلام، برای ثبت نذر و پیگیری گزارش آن راهنمایی می‌خواهم.':'از حیاط خانه تا صحن حرم، هر نیتی روایتی دارد. اینجا می‌توانید روایت‌های تازهٔ نذرانه را دنبال کنید.';
   trial.querySelector('[role=status]').textContent=mail?'این ایمیل نمونه است و برای کسی ارسال نمی‌شود.':
    (current?'عضویت آزمایشی در این مرورگر ثبت شد. شما عضو کانال واقعی نشده‌اید.':'با این دکمه فقط عضویت را در همین مرورگر امتحان می‌کنید.');
   q('#nz-join').textContent=mail?'آزمون ارسال':current?'لغو عضویت آزمایشی':'عضویت آزمایشی';
  }
  const trials=document.querySelectorAll('[data-trial]');
  const syncTrials=()=>trials.forEach(btn=>{if(btn.dataset.trial!=='gmail')label(btn);});
  syncTrials();
  window.addEventListener('storage',syncTrials);
  for(const btn of trials){
   btn.onclick=()=>{hide();selected=btn;renderTrial();trial.showModal();};
  }
  q('#nz-join').onclick=()=>{
   if(selected.dataset.trial==='gmail'){
    trial.querySelector('[role=status]').textContent='آزمون انجام شد. ایمیلی ارسال نشد.';
    return;
   }
   set('trial.'+selected.dataset.trial,joined(selected)?0:1);
   syncTrials();renderTrial();
  };
  q('#nz-cancel').onclick=()=>trial.close();
 }
 for(const share of document.querySelectorAll('[data-share]'))share.addEventListener('click',async()=>{
  const url='https://nazraneh.ir/',result=share.closest('.nz-social').querySelector('output');
  try{
   if(navigator.share)await navigator.share({title:'نذرانه',text:'نیت از شما، انجام از ما.',url});
   else{await navigator.clipboard.writeText(url);result.textContent='نشانی نذرانه کپی شد.';}
  }catch(e){if(e.name!=='AbortError')result.textContent=url;}
 });
 refresh();timer=setTimeout(suggest,3600);
})();
