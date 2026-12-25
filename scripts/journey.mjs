import {invite} from './connect.mjs';
const fieldSteps=['بندِ گوشی','در راه','انجام نیت','پایان کار'];
const memorialViews=[
 ['center','سارا در خانه صفحهٔ گوشی را لمس می‌کند'],
 ['window','سارا کنار پنجره، گوشی به دست، منتظر است'],
 ['left','از روی شانهٔ سارا، گوشی در نور غروب دیده می‌شود'],
 ['right','سارا در خانه گوشی را نگاه می‌کند']
].map(([view,alt],i)=>`<img loading="lazy" src="/assets/film/${view}.webp" class="${i?'':'selected'}" aria-hidden="${i!==0}" alt="${alt}">`).join('');
export const flightMark='<div class="dove-flight" aria-hidden="true" hidden><div class="dove-sprite"></div></div>';
export const nextChapter=`<section class="field-track" id="field" aria-labelledby="field-title"><div class="field-stage">
 <div class="field-shell"><div class="folio"><span>روایتِ اجرای نیت</span>${invite('کانال‌های نذرانه')}<span class="chapter">۰۳ <i></i> ۰۴</span></div>
 <div class="field-heading"><h2 id="field-title">همین لحظه، <em>در دو جا.</em></h2><p id="field-place">شست‌وشوی مزار · تهران، بهشت زهرا</p></div>
 <div class="parallel-film">
  <figure class="onsite-film"><div class="field-shots" id="worker-shots"><img loading="lazy" src="/assets/film/journey/memorial-0.webp" class="selected" alt="مینا، مجری شست‌وشوی مزار، بند گوشی را به گردن می‌اندازد"></div>
  <figcaption class="frame-id"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span><b id="field-worker">مینا</b> · مجری</span></figcaption></figure>
  <figure class="home-film"><div class="field-shots" id="home-shots">${memorialViews}</div>
  <figcaption class="frame-id"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m2 11 10-9 10 9M5 9v12h14V9M10 21v-7h4v7"/></svg><span><b>سارا</b> · درخواست‌دهنده</span></figcaption></figure>
 </div>
 <div class="sequence-footer"><div class="field-copy" aria-live="polite"><h3 id="beat-title">سارا در خانه، مینا بر سر مزار</h3><p id="beat-copy">مینا، مجری شست‌وشوی مزار، بند گوشی را به گردن می‌اندازد. در خانه، درخواست‌دهنده گوشی‌اش را باز می‌کند.</p></div>
 <div class="sequence-controls"><nav aria-label="لحظه‌های اجرای نیت">${fieldSteps.map((label,i)=>`<button type="button" class="beat" data-beat="${i}" aria-pressed="${i===0}"><span></span>${label}</button>`).join('')}</nav><a href="#delivery">دیدن نمونهٔ گزارش ↓</a></div></div>
 </div></div></section>`;
