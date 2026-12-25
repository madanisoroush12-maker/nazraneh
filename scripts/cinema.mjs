import features from '../content/features.json' with {type:'json'};
import {invite,channelBanner} from './connect.mjs';
import {flightMark,nextChapter} from './journey.mjs';
const film='/assets/film/';
const choices=[
 {kind:'memorial',item:'شست‌وشو و نظافت مزار',title:'شست‌وشوی مزار',place:'تهران، بهشت زهرا',person:'mina',image:'roses',mood:'برای یادِ عزیزان',desc:'رسیدگی به مزار در روزی که دلتان می‌خواهد آنجا باشید.'},
 {kind:'pilgrimage',item:'زیارت نیابتی',title:'زیارت نیابتی',place:'مشهد',person:'reza',image:'shrine',clip:'shrine',mood:'برای یک زیارت',desc:'کسی در مشهد، به نیابت از شما و به نیت دلخواهتان زیارت می‌کند.'},
 {kind:'distribution',item:'تسبیح',title:'توزیع تسبیح',place:'مشهد',person:'amir',image:'beads',clip:'distribution',mood:'برای نذرِ شما',desc:'تعداد تسبیح و محل مجاز توزیع را در سفارش مشخص می‌کنید.'},
 {kind:'occasion',item:'اطعام مناسبتی',title:'اطعام مناسبتی',place:'با هماهنگی',person:'amir',image:'parcels',mood:'برای یک سفره',desc:'یک وعده غذا، یک مناسبت و جمعی که می‌خواهید در کنارش باشید.'}
];
const people=[['mina','مینا'],['reza','رضا'],['amir','امیر']];
const link=c=>'/services/?kind='+c.kind+'&amp;item='+encodeURIComponent(c.item);
const first=choices[0];
function sun(cls=''){
 return '<span class="sunseal '+cls+'" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></span>';
}
const endings={
 memorial:{
  title:'یک گل روی',accent:'سنگِ شسته',
  note:'پس از بررسی ناظر، زمان رسیدگی، مشخصات مزار و تصویر شست‌وشو را در پروندهٔ خصوصی‌تان می‌بینید.',
  frames:[['رسیدن به مزار','مینا با وسایل شست‌وشو به مزار می‌رسد'],['شست‌وشو','مینا روی سنگ مزار آب می‌ریزد'],['گل یادبود','مینا یک شاخه گل روی سنگ تمیز می‌گذارد']]
 },
 pilgrimage:{
  title:'سلامی از',accent:'صحن حرم',
  note:'پس از بررسی ناظر، زمان زیارت نیابتی و محل حضور مجری در حرم را در گزارش خصوصی‌تان می‌خوانید.',
  frames:[['ورود به صحن','زائران از کنار ایوان کاشی‌کاری‌شده می‌گذرند'],['وقت نماز','صف‌های نماز در شبستان حرم'],['پایان زیارت','نمای گنبد طلایی حرم امام رضا در مشهد']]
 },
 distribution:{
  title:'از دست شما',accent:'تا دست زائر',
  note:'تعداد تسبیح‌های توزیع‌شده، محل و زمان تحویل را پس از بررسی ناظر در پروندهٔ خصوصی‌تان می‌بینید.',
  frames:[['آماده‌سازی','امیر کیسهٔ تسبیح‌ها را به محل توزیع می‌برد'],['پخش تسبیح','امیر یک تسبیح به زائر تعارف می‌کند'],['تحویل','یک رشته تسبیح فیروزه‌ای در دست زائر قرار می‌گیرد']]
 },
 occasion:{
  title:'غذای گرم،',accent:'سفرهٔ نذری',
  note:'پس از بررسی ناظر، گزارش آماده‌سازی غذا، تعداد وعده‌ها و زمان توزیع را در پروندهٔ خصوصی‌تان می‌بینید.',
  frames:[['آشپزخانه','امیر به جمع آشپزهای نذری در حیاط می‌پیوندد'],['بسته‌بندی','امیر ظرف غذا را پر می‌کند'],['تحویل غذا','امیر بستهٔ غذای گرم را تحویل می‌دهد']]
 }
};
function report(c){
 const {title,accent,note,frames}=endings[c.kind];
 return `<article class="report-panel" data-report="${c.kind}" ${c===first?'':'hidden'}>
  <div class="report-text">
   <div class="report-kicker">${sun('delivery-seal')}<span>${c.title} · ${c.place}</span></div>
   <h2>${title} <em>${accent}</em></h2>
   <p>${note}</p>
  </div>
  <div class="report-album" role="group" aria-label="قاب‌های نمونهٔ ${c.title}">
   <div class="report-images">
    ${frames.map(([,alt],i)=>`<img loading="lazy" decoding="async" src="${film}journey/${c.kind}-${i+1}.webp" alt="${alt}" aria-hidden="${i!==2}">`).join('')}
    <span>روایت نمایشی</span>
   </div>
   <div class="report-steps">${frames.map(([stage],i)=>`<button type="button" aria-pressed="${i===2}"><small>۰${'۱۲۳'[i]}</small>${stage}</button>`).join('')}</div>
  </div>
 </article>`;
}
export const cinema= `
<div class="film-entry" id="entry" hidden role="dialog" aria-modal="true" aria-label="ورود به روایت"><div class="entry-center">${sun('large')}<strong>نذرانه</strong><span>نیت از شما، انجام از ما</span><progress id="load-meter" max="3" value="0" aria-label="آماده‌سازی روایت"></progress></div><button id="skip-entry" type="button">ورود به روایت ←</button></div>
<div class="cinema">${flightMark}
<section class="scene-opening" aria-labelledby="film-title">
 <div class="stage-photo" id="grip-area" role="group" aria-label="تغییر زاویهٔ دست و گوشی">
  <div class="grips">
   ${['left','center','right'].map((pose,i)=>`<img class="grip ${i===1?'shown':''}" src="${film+pose}.webp" ${i===1?'fetchpriority="high"':''} alt="${i===1?'نمایی از دست و گوشی مقابل پنجره‌ای رو به مشهد':''}">`).join('')}
  </div>
  <img class="window-cut" src="/assets/film/window.webp" alt="" aria-hidden="true">
  <div class="light-dust" aria-hidden="true"></div>
 </div>
 <div class="opening-copy">
  <div class="scene-label"><i></i> روایت یک نیت</div>
  <h1 id="film-title">از این دست،<br><em>به آن دست.</em></h1>
  <p>گاهی بین شما و کاری که در دل دارید، یک شهر فاصله است. نیتتان را به دست کسی بسپارید که آنجاست.</p>
  <div class="nz-opening-actions"><a class="film-cta" href="#catalog">انتخاب نیت <span>↓</span></a>${invite('همراهان نذرانه','hero')}</div>
 </div>
 <div class="opening-floor"><a href="#catalog"><span class="scroll-mark" aria-hidden="true"></span> با اسکرول، روایت را دنبال کنید</a><div class="grip-control" dir="ltr"><button type="button" data-pose="0" aria-label="چرخش دست به چپ" aria-pressed="false">‹</button><span dir="rtl">چرخش دست</span><button type="button" data-pose="2" aria-label="چرخش دست به راست" aria-pressed="false">›</button></div></div>
</section>
<section class="intent-edit" id="catalog" aria-labelledby="choose-title">
 <div class="catalog-stage"><div class="catalog-interior"><div class="folio"><span>انتخاب خدمت</span><span class="chapter">۰۱ <i></i> ۰۴</span></div>
 <div class="edit-grid"><div class="intent-menu"><h2 id="choose-title">چه نیتی<br><em>در دل دارید؟</em></h2>
  <div class="intent-links" aria-label="انتخاب مسیر روایت">${choices.map((c,i)=>`<a href="${link(c)}" class="intent-choice${i===0?' current':''}" data-kind="${c.kind}" data-item="${c.item}" data-place="${c.place}" data-person="${c.person}" data-image="${c.image}" data-clip="${c.clip||''}" data-mood="${c.mood}" data-desc="${c.desc}" ${i===0?'aria-current="true"':''}><span>${c.title}</span><b aria-hidden="true">↙</b></a>`).join('')}</div>
 </div><div class="intent-projection">
  <figure class="catalog-frame"><div class="catalog-layers"><img id="intent-image" src="/assets/roses.webp" loading="lazy" alt="گل و گلاب بر مزار"><img id="catalog-locale" alt="" loading="lazy" src="/assets/film/journey/memorial-1.webp"><img id="catalog-detail" alt="" loading="lazy" src="/assets/film/journey/memorial-3.webp"></div><figcaption><span class="locator" aria-hidden="true">⌖</span> <span id="intent-place">${first.place}</span></figcaption><div class="catalog-movie" hidden>
    <video muted playsinline loop preload="none" aria-label="فیلم محل اجرا"></video>
    <button type="button" class="movie-toggle">پخش فیلم</button>
    <span class="movie-status" role="status"></span>
  </div></figure>
  <div class="filmstrip-controls" aria-label="قاب‌های نیت انتخابی"><button type="button" data-shot="0" aria-pressed="true">نیت</button><button type="button" data-shot="1" aria-pressed="false">محل اجرا</button><button type="button" data-shot="2" aria-pressed="false">جزئیات</button><button type="button" data-shot="3" hidden aria-pressed="false">فیلم</button></div><div class="shot-caption"><div><strong id="intent-mood">${first.mood}</strong><p id="intent-desc">${first.desc}</p></div><a href="#how" aria-label="دیدن مجری روایت" class="round-link">↓</a></div>
 </div></div></div></div>
</section>
${channelBanner}
<section id="how" class="handoff-track" aria-labelledby="handoff-title"><div class="handoff-stage">
 <div class="folio"><span>روایتِ پذیرش نیت</span><span class="chapter">۰۲ <i></i> ۰۴</span></div>
 <div class="handoff-head"><h2 id="handoff-title">آن سوی <em>گوشی.</em></h2><p id="worker-status" aria-live="polite">سارا از خانه درخواست می‌دهد. مینا مجری شست‌وشوی مزار است.</p></div>
 <div class="casting">${people.map(([slug,name])=>`<figure class="cast ${slug===first.person?'chosen':''}" data-worker="${slug}" data-name="${name}"><div>${['wait','reach','hold'].map((s,i)=>`<img loading="lazy" class="actor-frame ${i===0?'show':''}" src="${film+slug+'-'+s}.webp" alt="${i===0?'شخصیت نمایشی '+name:''}">`).join('')}</div><figcaption><span class="worker-label">مجری · </span>${name}</figcaption></figure>`).join('')}</div>
 <div class="handoff-floor"><div class="film-steps" aria-label="لحظهٔ روایت"><button type="button" data-act-frame="0" aria-pressed="true">انتظار</button><button type="button" data-act-frame="1" aria-pressed="false">پذیرش نیت</button><button type="button" data-act-frame="2" aria-pressed="false">گوشی در دست</button></div><a href="#field">همراه مجری بروید ↓</a></div>
 </div></section>
${nextChapter}
<section class="delivery" id="delivery" data-report-kind="memorial" aria-label="انجامش را ببینید"><div class="delivery-inner">
 <div class="folio"><span>انجامش را ببینید</span><span class="chapter">۰۴ <i></i> ۰۴</span></div>
 <div class="report-layout">
  ${choices.map(report).join('')}
  <div class="report-actions"><a href="${link(first)}" class="film-cta" id="book-intent">ثبت سفارش شست‌وشوی مزار <span>←</span></a><a class="delivery-link" href="/gallery/">نمونه‌های مجاز اجرا ←</a></div>
 </div>
 </div></section>
${features.giving?'<div class="giving-quiet"><span>قصد کمک بلاعوض دارید؟</span><a href="/giving/">پویش‌های نذرانه ←</a></div>':''}
</div>`;
