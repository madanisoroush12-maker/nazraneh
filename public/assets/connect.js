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
 let nativeInstall,shown='',panel='',busy=false,timer;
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
  if(home){
   q('[data-guide] span').textContent=hasApp()?'نسخهٔ وب نصب شده':'نصب نسخهٔ وب';
   q('.nz-bell span').textContent=permission()==='granted'?'اعلان‌ها فعال است':'اعلان‌های پرونده';
  }
 }
 function hide(){prompt.hidden=true;shown='';}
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
 }
 function fill(title,copy,button='',steps=[]){
  q('#nz-guide-title').textContent=title;
  message.textContent=copy;
  action.textContent=button;action.hidden=!button;
  const list=guide.querySelector('ol');
  list.hidden=!steps.length;
  list.replaceChildren(...steps.map(step=>{const li=document.createElement('li');li.textContent=step;return li;}));
  q('#nz-already').hidden=panel!=='install'||hasApp()||!!nativeInstall;
  guide.querySelector('.nz-stores').hidden=panel!=='install'||hasApp();
  q('#nz-back').textContent=panel==='install'&&!hasApp()?'ادامه در مرورگر':'بستن';
 }
 function render(){
  if(panel==='install'){
   if(hasApp())return fill('نذرانه نصب شده است','برای دسترسی سریع، آیکون نذرانه را روی دستگاه باز کنید.');
   const steps=ios?['این صفحه را در Safari باز کنید.','از منوی اشتراک‌گذاری (Share)، «افزودن به صفحهٔ اصلی» (Add to Home Screen) را انتخاب کنید.','«افزودن» (Add) را بزنید و نذرانه را از آیکون آن باز کنید.']:
    android?['در Chrome منوی سه‌نقطه را باز کنید.','«افزودن به صفحهٔ اصلی» یا «نصب برنامه» را بزنید و تأیید کنید.']:
    /Mac/.test(navigator.platform)&&/Safari/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent)?
    ['در Safari منوی File را باز کنید.','گزینهٔ Add to Dock را انتخاب کنید و Add را بزنید.']:
    ['در Chrome یا Edge روی آیکون نصب کنار نوار آدرس بزنید.','اگر آیکون را نمی‌بینید، از منوی مرورگر در بخش برنامه‌ها گزینهٔ نصب این سایت را انتخاب کنید.'];
   return fill('نصب نسخهٔ وب نذرانه','برای ثبت نذر و پیگیری آن، همین نسخهٔ وب را به دستگاهتان اضافه کنید.',nativeInstall?'نصب نسخهٔ وب':'',nativeInstall?[]:steps);
  }
  if(ios&&!installed())return fill('اعلان در آیفون و آیپد','ابتدا نذرانه را با Safari به صفحهٔ اصلی اضافه کنید. سپس آن را از آیکون خودش باز کنید و «اعلان‌ها» را بزنید.',hasApp()?'':'راهنمای نصب');
  if(permission()==='denied')return fill('اعلان‌ها مسدودند','برای تغییر دسترسی، در تنظیمات مرورگر یا دستگاه، اعلان‌های نذرانه را مجاز کنید.');
  if(!supported())return fill('اعلان در دسترس نیست','در یک مرورگر سازگار، نسخهٔ امن سایت را باز کنید.');
  if(permission()==='granted')return fill('اعلان‌ها فعال است','تا وقتی صفحهٔ سفارش باز و قابل مشاهده است، تغییر وضعیت آن را به شما اطلاع می‌دهیم. برای قطع اعلان‌ها از تنظیمات مرورگر استفاده کنید.');
  fill('اعلان‌های پرونده','تا وقتی صفحهٔ سفارش باز و قابل مشاهده است، تغییر وضعیت را به شما اطلاع می‌دهیم. جزئیات خصوصی در اعلان نمی‌آید.','فعال‌سازی');
  q('#nz-back').textContent='فعلاً نه';
 }
 function open(what){
  hide();panel=what;render();
  if(!guide.open)guide.showModal();
 }
 async function install(){
  if(!nativeInstall||hasApp())return open('install');
  const ev=nativeInstall;
  nativeInstall=null;hide();busy=true;
  try{
   await ev.prompt();
   const result=await ev.userChoice;
   if(result?.outcome==='accepted'){later('install');if(guide.open)guide.close();}
   else {later('install');if(guide.open)render();}
  }catch{open('install');}
  finally{busy=false;refresh();}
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
  if(!home)return;
  event.preventDefault();nativeInstall=event;
  if(guide.open&&panel==='install')render();
  if(shown==='install')q('#nz-yes').textContent='نصب نسخهٔ وب';
 });
 window.addEventListener('appinstalled',()=>{
  set('installed',1);nativeInstall=null;refresh();
  if(guide.open&&panel==='install')render();
  timer=setTimeout(suggest,5500);
 });
 mode.addEventListener('change',refresh);
 window.addEventListener('storage',refresh);
 window.addEventListener('pageshow',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 window.addEventListener('scroll',()=>{if(shown&&scrollY>innerHeight*.32)hide();},{passive:true});
 q('#nz-later').onclick=()=>{
  const was=shown;later(was);hide();
  if(was==='install')timer=setTimeout(suggest,12000);
 };
 q('#nz-yes').onclick=()=>{if(shown==='install'){later('install');install();}else notify();};
 q('[data-guide]')?.addEventListener('click',()=>open('install'));
 document.querySelectorAll('[data-notify]').forEach(btn=>btn.onclick=()=>open('notify'));
 action.onclick=()=>panel==='install'?install():ios&&!installed()?open('install'):notify();
 q('#nz-already').onclick=()=>{set('installed',1);refresh();guide.close();};
 q('#nz-back').onclick=()=>{later(panel);guide.close();};
 guide.addEventListener('close',()=>{if(panel)later(panel);panel='';});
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
  for(const btn of document.querySelectorAll('[data-trial]')){
   if(btn.dataset.trial!=='gmail')label(btn);
   btn.onclick=()=>{hide();selected=btn;renderTrial();trial.showModal();};
  }
  q('#nz-join').onclick=()=>{
   if(selected.dataset.trial==='gmail'){
    trial.querySelector('[role=status]').textContent='آزمون انجام شد. ایمیلی ارسال نشد.';
    return;
   }
   set('trial.'+selected.dataset.trial,joined(selected)?0:1);
   label(selected);renderTrial();
  };
  q('#nz-cancel').onclick=()=>trial.close();
 }
 q('#nz-share')?.addEventListener('click',async()=>{
  const url='https://nazraneh.ir/',result=q('#nz-share-result');
  try{
   if(navigator.share)await navigator.share({title:'نذرانه',text:'نیت از شما، انجام از ما.',url});
   else{await navigator.clipboard.writeText(url);result.textContent='نشانی نذرانه کپی شد.';}
  }catch(e){if(e.name!=='AbortError')result.textContent=url;}
 });
 refresh();timer=setTimeout(suggest,3600);
})();
