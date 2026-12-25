import features from '../content/features.json' with {type:'json'};
import {connect,prompts} from './connect.mjs';
import fs from 'node:fs/promises';
import {cinema as home} from "./cinema.mjs";
import {service,account,team,gallery,about} from './service-pages.mjs';
import campaigns from '../content/campaigns.json' with {type:'json'};
const root=new URL('../public/',import.meta.url);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=n=>Number(n).toLocaleString('fa-IR');
const icons={arrow:'M19 12H5m7-7-7 7 7 7',heart:'M20 5c-2-2-5-2-8 1-3-3-6-3-8-1-3 3-2 6 1 9l7 6 7-6c3-3 4-6 1-9Z',menu:'M3 6h18M3 12h18M3 18h18',track:'M5 4h14v16l-3-2-4 2-4-2-3 2V4Zm3 5h8m-8 4h5',bowl:'M3 11h18a9 9 0 0 1-18 0Zm6 9h6M8 8c-2-2 2-3 0-5m5 5c-2-2 2-3 0-5',leaf:'M20 3C10 2 3 6 4 14c1 7 11 8 15-1 1-2 1-6 1-10ZM4 21l11-12',hand:'M2 14h4l3-3h4c3 0 3 3 0 3h-2m-5 0 3 5h7l6-6c-1-2-3-1-5 0l-2 1M9 5c1-3 4-2 4 0 1-2 4-3 5 0 0 2-3 4-5 5-2-1-4-3-4-5Z',book:'M3 4c4 0 7 0 9 3 3-3 6-3 9-3v14c-4 0-7 0-9 3-2-3-5-3-9-3V4Zm9 3v14',report:'M4 20h17M6 17v-5m5 5V7m5 10V4',shield:'m12 2 8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5Zm-4 9 3 3 5-6',chevron:'m9 5 7 7-7 7',sun:'M12 3v2m0 14v2M3 12h2m14 0h2M6 6l1 1m10 10 1 1M6 18l1-1M17 7l1-1'};
const icon=(n)=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+(icons[n]||icons.heart)+'"/></svg>';
const flower='<svg viewBox="0 0 64 64" aria-hidden="true" class="flower"><g fill="currentColor">'+Array.from({length:8},(_,i)=>'<ellipse cx="32" cy="16" rx="8" ry="15" transform="rotate('+45*i+' 32 32)"/>').join('')+'</g><circle cx="32" cy="32" r="7" fill="#faf6ea"/></svg>';
const brand='<a class="brand" href="/" aria-label="خانهٔ نذرانه">'+flower+'<span>نذرانه</span></a>';
const nav='<a href="/#catalog">خدمات نذرانه</a><a href="/#how">مراحل اجرا</a><a href="/gallery/">نمونه‌های اجرا</a><a href="/about/">دربارهٔ ما</a>';
const header='<a class="skip" href="#main">رفتن به محتوا</a><header><div class="shell head">'+brand+'<nav aria-label="منوی اصلی">'+nav+'</nav><div class="actions"><a class="tracking" href="/account/">'+icon('track')+'<span>پروندهٔ من</span></a><a class="btn primary head-donate" href="/services/">'+icon('heart')+' ثبت نذر</a><button type="button" class="hamb" aria-label="منوی اصلی" aria-expanded="false" aria-controls="mobile-nav">'+icon('menu')+'</button></div></div><nav id="mobile-nav" aria-label="منوی موبایل" hidden>'+nav+'<a href="/#connect">نصب و کانال‌ها</a><a href="/account/">پروندهٔ من</a></nav></header>';
const footer='<footer><div class="shell foot">'+brand+'<span>نیت از شما، انجام از ما.</span><div><a href="/#connect">نصب و کانال‌ها</a><button type="button" data-notify>اعلان‌ها</button>' + (features.giving ? '<a href="/giving/">کمک بلاعوض</a>' : '') + '<a href="/team/">میز عملیات</a><a href="/about/#faq">پرسش‌های متداول</a><a href="/track/">پیگیری</a></div></div></footer>';
const link=(url,txt,cls='primary')=>'<a class="btn '+cls+'" href="'+url+'">'+txt+' '+icon('arrow')+'</a>';
const sectionTag=s=>'<div class="eyebrow"><i></i>'+s+'</div>';
const bread=s=>'<div class="bread"><a href="/">خانه</a><span> / </span>'+esc(s)+'</div>';
function card(c){return '<article class="card" data-cat="'+esc(c.category)+'"><a href="/campaigns/'+c.id+'/"><div class="cardpic"><img loading="lazy" src="/assets/'+c.image+'.webp" alt="'+esc(c.alt)+'"><span>'+esc(c.category)+'</span></div><div class="cardbody"><h3>'+esc(c.title)+'</h3><p>'+esc(c.summary)+'</p><div class="cardfoot"><span>مشاهدهٔ پویش</span>'+icon('arrow')+'</div></div></a></article>';}
function donation(c){return '<section class="shell subpage">'+bread('کمک آنلاین')+'<div class="split"><div class="panel">'+sectionTag('مشارکت در پویش')+'<h1>کمک آنلاین</h1><form id="donation"><label>انتخاب پویش<select name="campaign">'+campaigns.map(x=>'<option value="'+x.id+'" '+(x.id===c?'selected':'')+'>'+x.title+'</option>').join('')+'</select></label><label>مبلغ کمک <small>(ریال)</small><input type="text" inputmode="numeric" name="amount" required value="۱٬۵۰۰٬۰۰۰" autocomplete="off"></label><div class="presets">'+[500000,1500000,3000000,5000000].map(n=>'<button type="button" data-amount="'+n+'" aria-pressed="'+(n===1500000)+'">'+fa(n)+'</button>').join('')+'</div><p id="toman" class="hint" aria-live="polite"></p><p data-mode class="notice">در حال بررسی وضعیت درگاه…</p><button class="btn primary full" type="submit" disabled>'+icon('heart')+' ادامهٔ پرداخت</button><p class="feedback" role="status"></p></form></div><aside class="side"><img src="/assets/hero.webp" alt="آماده‌سازی غذای گرم"><div><h2>رسید مشارکت شما</h2><p>پس از بازگشت از درگاه، مبلغ و نتیجهٔ پرداخت در صفحهٔ پیگیری نمایش داده می‌شود. کد پیگیری را برای مراجعهٔ بعدی نگه دارید.</p><a class="textlink" href="/track/">پیگیری کمک قبلی '+icon('arrow')+'</a></div></aside></div></section>';}
function detail(c){return '<section class="shell subpage">'+bread(c.title)+'<div class="split"><div class="panel">'+sectionTag(c.category)+'<h1>'+esc(c.title)+'</h1><p class="lead">'+esc(c.summary)+'</p><p>'+esc(c.story)+'</p><div class="goal"><span>هدف پویش</span><b>'+fa(c.goal)+' ریال</b></div><p data-progress="'+c.id+'">در حال دریافت مجموع کمک‌ها…</p><progress max="'+c.goal+'" value="0" aria-label="پیشرفت پویش"></progress>'+link('/donate/?campaign='+c.id,'مشارکت در این پویش')+'</div><aside class="feature"><img src="/assets/'+c.image+'.webp" alt="'+esc(c.alt)+'"></aside></div></section>';}
const reports='<section class="shell subpage">'+bread('شفافیت')+sectionTag('گزارش مالی')+'<h1>گزارش مشارکت‌ها</h1><p class="lead">مجموع کمک‌هایی که نتیجهٔ پرداخت آن‌ها تأیید شده است.</p><p class="notice" data-report-mode></p><div id="report" aria-live="polite">در حال دریافت گزارش…</div></section>';
const track='<section class="shell subpage narrow">'+bread('پیگیری')+'<div class="panel">'+sectionTag('رسید و وضعیت درخواست')+'<h1>پیگیری درخواست</h1><form id="track"><label>کد پیگیری<input dir="ltr" name="code" required autocomplete="off" placeholder="NO-… / NZ-… / SR-…"></label><button class="btn primary" type="submit">نمایش وضعیت '+icon('arrow')+'</button><p class="feedback" role="status"></p></form><div id="receipt" aria-live="polite"></div></div></section>';
const demo='<section class="shell subpage narrow">'+bread('پرداخت محلی')+'<div class="panel"><h1>آزمون پرداخت محلی</h1><p>اینجا می‌توانید نتیجهٔ پرداخت را شبیه‌سازی کنید. پولی جابه‌جا نمی‌شود.</p><div id="mock-info"></div><form id="mock"><div class="pair"><button class="btn primary" name="result" value="confirm">تأیید آزمایشی</button><button class="btn outline" name="result" value="cancel">انصراف</button></div><p class="feedback" role="status"></p></form></div></section>';
const pages=[
 ['','خانه',home],['account','پروندهٔ من',account],['team','میز عملیات',team],
 ['gallery','نمونه‌های اجرا',gallery],['track','پیگیری',track],['about','دربارهٔ نذرانه',about],
 ['services','ثبت نذر',service],['test-payment','آزمون محلی',demo]
];
const givingPages=[
 ['giving','کمک بلاعوض','<section class="shell subpage">'+bread('کمک بلاعوض')+'<h1>پویش‌های کمک بلاعوض</h1><p class="lead">با مبلغ دلخواه در یک هدف جمعی سهیم شوید.</p><div class="cards">'+campaigns.map(card).join('')+'</div><a class="btn outline" href="/reports/">گزارش مبالغ تأییدشده</a></section>'],['donate','کمک آنلاین',donation()],
 ['reports','شفافیت',reports],...campaigns.map(c=>['campaigns/'+c.id,c.title,detail(c)])
];
if(typeof features.giving!=='boolean')throw Error('Expected boolean giving flag');
if(features.giving)pages.push(...givingPages);
else {
 // Clean only previously generated campaign HTML, including on an in-place rebuild.
 for(const [route] of givingPages){
  if(!/^(giving|donate|reports|campaigns\/[a-z0-9-]+)$/.test(route))throw Error('Invalid giving route');
  await fs.rm(new URL(route+'/index.html',root),{force:true});
 }
}
for(const [route,title,main] of pages){
 const c=campaigns.find(x=>route==='campaigns/'+x.id);
 const description=esc(c?.summary||'انتخاب نذر، زیارت نیابتی یا یادبود با پیش‌فاکتور شفاف و گزارش خصوصی اجرا.');
 const sceneHead=route===''?'<link rel="preload" as="image" href="/assets/film/center.webp"><script src="/assets/film/entry.js"></script><script defer src="/assets/film/story.js"></script><link rel="stylesheet" href="/assets/film/journey.css"><script defer src="/assets/film/journey.js"></script>':'';
 const pageTitle=route ? esc(title)+' | نذرانه' : 'نذرانه';
 const titles=features.giving||route==='track'||route==='test-payment'?Object.fromEntries(campaigns.map(c=>[c.id,c.title])):{};
 const html='<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="application-name" content="نذرانه"><meta name="apple-mobile-web-app-title" content="نذرانه"><meta name="theme-color" content="#164e40"><meta name="referrer" content="no-referrer"><meta name="description" content="'+description+'"><meta property="og:title" content="'+pageTitle+'"><meta property="og:description" content="'+description+'"><meta property="og:image" content="/assets/'+(c?.image||'beads')+'.webp"><title>'+pageTitle+'</title><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/assets/icon-192.png"><link rel="icon" href="/assets/mark.svg"><link rel="preload" href="/assets/vazirmatn.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/assets/workflow.css"><link rel="stylesheet" href="/assets/film/cinema.css">'+sceneHead+'<link rel="stylesheet" href="/assets/connect.css"><script defer src="/assets/connect.js"></script><script defer src="/assets/site.js"></script><script type="module" src="/assets/desk.js"></script></head><body class="'+(route===''?'film-home':'film-site')+'" data-titles="'+esc(JSON.stringify(titles))+'">'+header+'<main id="main">'+main+(route===''?connect:'')+'</main>'+footer+prompts+'</body></html>';
 const dir=new URL(route?route+'/':'./',root);await fs.mkdir(dir,{recursive:true});await fs.writeFile(new URL('index.html',dir),html);
}
await fs.writeFile(new URL('assets/mark.svg',root),flower.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" color="#165747" '));
console.log('Built '+pages.length+' Persian pages.');
const services=JSON.parse(await fs.readFile(new URL('../content/services.json',import.meta.url)));
await fs.writeFile(new URL('assets/services.json',root),JSON.stringify(services.map(({unitPrices,...s})=>s)));
