import channels from '../content/channels.json' with {type:'json'};

const networks={
 rubika:['روبیکا',['rubika.ir'],'#147dad','M12 2 3 7v10l9 5 9-5V7L12 2Zm0 10 9-5m-9 5L3 7m9 5v10'],
 bale:['بله',['ble.ir','bale.ai'],'#008c7d','M20 6a9 9 0 0 0-16 8l-1 7 6-1A9 9 0 0 0 20 6ZM7 12l3 3 7-7'],
 eitaa:['ایتا',['eitaa.com'],'#ca570b','M19 18c-6 7-18 2-15-8C6 3 16 1 19 6s-6 12-9 9-2-7 2-7c2 0 2 3-1 4M4 20l5-1'],
 whatsapp:['واتساپ',['whatsapp.com'],'#1a8851','M4 16a9 9 0 1 1 4 4l-5 1 1-5ZM9 8l-1 1c-1 3 5 9 8 7l1-1-3-2-1 1-3-3 1-1-2-2Z'],
 telegram:['تلگرام',['t.me','telegram.me'],'#1878ac','m3 11 18-8-4 18-6-5-3 2 1-5 8-6-9 6-5-2Z'],
 gmail:['جیمیل',[],'#b64437','M3 19V5l9 7 9-7v14H3Zm0-10 9 7 9-7'],
 youtube:['یوتیوب',['youtube.com','youtu.be'],'#c72f28','M5 5Q2 5 2 9v6q0 4 3 4h14q3 0 3-4V9q0-4-3-4ZM10 9l5 3-5 3Z']
};
const svg=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
export function channelLink(key,value){
 if(!Object.hasOwn(networks,key)||typeof value!=='string')throw Error('Unknown or invalid channel '+key);
 const address=value.trim();
 if(!address)return '';
 if(key==='gmail'&&/^[a-z0-9._+-]+@gmail\.com$/i.test(address))return 'mailto:'+address;
 const u=new URL(address);
 if(u.protocol!=='https:'||u.port||u.username||u.password||!networks[key][1].includes(u.hostname.replace(/^www\./,''))||u.pathname==='/'
   ||(key==='whatsapp'&&!/^\/channel\/[^/]+/.test(u.pathname)))throw Error('Invalid public link for '+key);
 return u.href.replaceAll('&','&amp;').replaceAll('"','&quot;');
}
const cfg={...channels,...JSON.parse(process.env.NAZRANEH_CHANNELS||'{}')};
for(const [k,v] of Object.entries(cfg))channelLink(k,v);
const links=Object.entries(networks).map(([k,[name,,color,path]])=>{
 const href=channelLink(k,cfg[k]||'');
 if(!href&&k==='youtube')return '';
 const body=`<i style="background:${color}">${svg(path)}</i><span>${name}<small>${href?(k==='gmail'?'ارسال ایمیل':'عضویت در کانال'):(k==='gmail'?'ایمیل آزمایشی':'عضویت آزمایشی')}</small></span>`;
 return href?`<a href="${href}" target="_blank" rel="noopener noreferrer">${body}<b aria-hidden="true">↖</b></a>`:`<button type="button" data-trial="${k}" data-label="${name}" aria-haspopup="dialog">${body}<b aria-hidden="true">‹</b></button>`;
}).join('');
const bell=svg('M6 10a6 6 0 1 1 12 0c0 4 2 5 2 7H4c0-2 2-3 2-7ZM10 20q2 3 4 0M12 2v2');
const download=svg('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5');
const share=svg('M9 10l6-4m-6 8 6 4M3 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0');
const stores=[
 ['App Store','M9 3l9 17M15 3 5 20M3 15h18'],
 ['بازار','M4 9l-1 8q0 4 4 4h10q4 0 4-4l-1-8H4Zm4 0V6a4 4 0 1 1 8 0v3'],
 ['مایکت','M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0Zm5 4v-5a2.5 2.5 0 0 1 5 0v5-5a2.5 2.5 0 0 1 5 0v5']
].map(([name,path])=>`<button type="button" disabled>${svg(path)}<span>${name}<small>به‌زودی</small></span></button>`).join('');
const networkMarks='<span class="nz-marks" aria-hidden="true">'+['telegram','whatsapp','bale'].map(key=>{
 const [,,color,path]=networks[key];
 return `<i style="background:${color}">${svg(path)}</i>`;
}).join('')+'</span>';
export function invite(label,style='chapter'){
 return `<a href="#nz-networks" class="nz-invite nz-${style}-invite" data-community aria-haspopup="dialog" aria-controls="nz-community">${networkMarks}<span>${label}</span><b aria-hidden="true">←</b></a>`;
}
export const channelBanner=`<aside class="nz-ribbon" aria-label="دعوت به همراهان نذرانه">
 <div class="nz-ribbon-inner">
  <div class="nz-postcards" aria-hidden="true"><img src="/assets/film/journey/memorial-3.webp" alt="" loading="lazy"><img src="/assets/film/journey/pilgrimage-3.webp" alt="" loading="lazy"><img src="/assets/film/journey/occasion-2.webp" alt="" loading="lazy"></div>
  <div><small>همراهان نذرانه</small><h2>از روایت‌های تازه باخبر شوید</h2><p>خبر پویش‌ها و قصهٔ نذرها را در پیام‌رسان دلخواهتان بخوانید.</p></div>
  ${invite('انتخاب پیام‌رسان','banner')}
 </div>
</aside>`;
export const connect=`<section class="nz-connect" id="connect" aria-labelledby="nz-title">
 <div class="nz-inner">
  <div class="nz-app">
   <div><span class="nz-kicker">نسخهٔ وب نذرانه</span>
   <h2 id="nz-title">نذرانه، همیشه همراه شما</h2>
   <p>با یک لمس به پرونده‌تان برگردید و گزارش اجرای نذرتان را ببینید.</p>
   <div class="nz-buttons"><button class="nz-primary" data-guide>${download}<span>نصب نسخهٔ وب</span></button><a href="/account/">ورود به پرونده ←</a></div>
   <div class="nz-stores">${stores}</div>
   </div>
   <div class="nz-phones" aria-hidden="true"><div></div><div><span>✿ نذرانه</span><strong>از این دست،<br>به آن دست.</strong></div></div>
  </div>
  <div class="nz-social" id="nz-networks"><div><h2>همراهان نذرانه</h2><button id="nz-share" data-share>${share} معرفی به دوستان</button></div>
   <p>خبرها و روایت‌های نذرانه را در پیام‌رسان دلخواهتان دنبال کنید.</p>
   <div class="nz-channels">${links}</div>
   <output id="nz-share-result"></output>
   <button data-notify class="nz-bell">${bell}<span>اعلان‌های پرونده</span></button>
  </div>
 </div>
 <dialog id="nz-community" class="nz-social" aria-labelledby="nz-community-title">
   <form method="dialog"><button class="nz-close" aria-label="بستن فهرست کانال‌ها">×</button></form>
   <div class="nz-community-art" aria-hidden="true"><span>✿</span></div>
   <h2 id="nz-community-title">همراهان نذرانه</h2>
   <p>برای دنبال کردن خبرها و روایت‌های نذرانه، یک پیام‌رسان انتخاب کنید.</p>
   <div class="nz-channels">${links}</div>
   <button type="button" class="nz-share-link" data-share>${share} معرفی نذرانه به دوستان</button>
   <output role="status"></output>
 </dialog>
 <dialog id="nz-trial" aria-labelledby="nz-trial-title">
   <form method="dialog"><button class="nz-close" aria-label="بستن">×</button></form>
   <div class="nz-trial-head"><span></span><strong>پیش‌نمایش آزمایشی</strong></div>
   <h2 id="nz-trial-title"></h2>
   <article><strong></strong><p></p></article>
   <p role="status"></p>
   <div class="nz-buttons"><button id="nz-join" class="nz-primary"></button><button id="nz-cancel">بستن</button></div>
 </dialog>
</section>`;
export const prompts=`<aside class="nz-prompt" aria-label="پیشنهاد نذرانه" hidden>
 <div class="nz-prompt-head"><i></i><div><strong></strong><p></p></div></div>
 <div class="nz-buttons"><button class="nz-primary" id="nz-yes"></button><button id="nz-later">فعلاً نه</button></div>
</aside>
<dialog id="nz-guide" aria-labelledby="nz-guide-title">
 <form method="dialog"><button aria-label="بستن" class="nz-close">×</button></form>
 <img src="/assets/icon-192.png" width="56" height="56" alt=""><h2 id="nz-guide-title"></h2>
 <p id="nz-message" role="status"></p><ol></ol>
 <div class="nz-buttons"><button class="nz-primary" id="nz-action"></button><a hidden id="nz-web" href="/services/">ورود به وب‌اپلیکیشن <span aria-hidden="true">←</span></a><button id="nz-back">فعلاً نه</button></div>
 <button id="nz-already" hidden>قبلاً نصب کرده‌ام</button>
 <div class="nz-stores">${stores}</div>
</dialog>`;
