const fieldSteps=['بندِ گوشی','در راه','انجام نیت','پایان کار'];
export const flightMark='<div class="dove-flight" aria-hidden="true" hidden><div class="dove-sprite"></div></div>';
export const nextChapter=`<section class="field-track" id="field" aria-labelledby="field-title"><div class="field-stage">
 <div class="field-shell"><div class="folio"><span>روایتِ اجرای نیت</span><span class="chapter">۰۳ <i></i> ۰۴</span></div>
 <div class="field-heading"><h2 id="field-title">همین لحظه، <em>در دو جا.</em></h2><p id="field-place">شست‌وشوی مزار · تهران، بهشت زهرا</p></div>
 <div class="parallel-film">
  <figure class="onsite-film"><div class="field-shots" id="worker-shots"><img loading="lazy" src="/assets/film/journey/memorial-0.webp" class="selected" alt="مینا بند گوشی را به گردن می‌اندازد"></div>
  <figcaption class="frame-id"><span class="frame-dot"></span><span id="field-worker">همراه نیت · مینا</span></figcaption></figure>
  <figure class="home-film"><div class="field-shots" id="home-shots"><img loading="lazy" src="/assets/film/journey/home-0.webp" class="selected" alt="درخواست‌دهنده در خانه همراه روایت است"></div>
  <figcaption class="frame-id"><span class="online-dot"></span>درخواست‌دهنده · آنلاین در روایت</figcaption></figure>
 </div>
 <div class="sequence-footer"><div class="field-copy" aria-live="polite"><h3 id="beat-title">دست‌ها آزاد می‌شوند.</h3><p id="beat-copy">مینا بند گوشی را به گردن می‌اندازد. در خانه، درخواست‌دهنده گوشی‌اش را باز می‌کند.</p></div>
 <div class="sequence-controls"><nav aria-label="لحظه‌های اجرای نیت">${fieldSteps.map((label,i)=>`<button type="button" class="beat" data-beat="${i}" aria-pressed="${i===0}"><span></span>${label}</button>`).join('')}</nav><a href="#delivery">دیدن گزارش خصوصی ↓</a></div></div>
 </div></div></section>`;
