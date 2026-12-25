(() => {
 'use strict';
 const one=s=>document.querySelector(s);
 const many=s=>[...document.querySelectorAll(s)];
 const root=document.documentElement;
 const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
 const compact=matchMedia('(max-height:610px)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=one('.scene-opening');
 if(!scene)return;
 const entry=one('#entry'),skip=one('#skip-entry'),meter=one('#load-meter');
 const grips=many('.grip'),poseButtons=many('[data-pose]');
 let entered=false;
 function enter() {
  if(entered)return;
  entered=true;
  const focused=entry.contains(document.activeElement);
  if(focused)document.activeElement.blur();
  root.classList.remove('film-loading');
  
  for(const node of document.querySelectorAll('body > header,body > footer,.cinema,body > .skip'))node.inert=false;
  entry.classList.add('leaving');
  entry.inert=true;
  setTimeout(()=>{entry.hidden=true;},reduced.matches?0:340);
  try{sessionStorage.setItem('nazraneh-film-seen','1');}catch{}
  if(focused)one('.opening-copy a').focus({preventScroll:true});
 }
 if(root.classList.contains('film-loading')){
  const start=performance.now();entry.hidden=false;
  for(const node of document.querySelectorAll('body > header,body > footer,.cinema,body > .skip'))node.inert=true;
  skip.onclick=enter;
  entry.onkeydown=e=>{if(e.key==='Escape'){enter();}if(e.key==='Tab'){e.preventDefault();skip.focus();}};
  const assets=[grips[1].decode?.(),Promise.allSettled([grips[0].decode?.(),grips[2].decode?.()]),document.fonts?.ready];
  Promise.allSettled(assets.map(pr=>Promise.resolve(pr).finally(()=>{meter.value++;}))).then(()=>{
   setTimeout(enter,Math.max(0,1000-(performance.now()-start)));
  });
  setTimeout(enter,2600);
 }else entry.hidden=true;

 const gripBox=one('#grip-area'),gripStack=one('.grips');
 let pose=1,pointerX=0,pointerY=0,pointerFrame=0;
 function setPose(index){
  pose=index;grips.forEach((g,i)=>g.classList.toggle('shown',i===index));
  poseButtons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.pose)===index)));
 }
 function orient(x,y){
  pointerX=x;pointerY=y;
  setPose(x<-.30?0:x>.30?2:1);
  if(pointerFrame||reduced.matches)return;
  pointerFrame=requestAnimationFrame(()=>{
   gripStack.style.setProperty('--mx',(-pointerX*8).toFixed(2)+'px');
   gripStack.style.setProperty('--my',(-pointerY*5).toFixed(2)+'px');
   gripStack.style.setProperty('--ry',(pointerX*1.65).toFixed(2)+'deg');
   pointerFrame=0;
  });
 }
 let touchX=null,touchY=0;
 function move(e){
  const r=gripBox.getBoundingClientRect();
  if(e.pointerType==='touch'){
   if(touchX===null||Math.abs(e.clientX-touchX)<8||Math.abs(e.clientY-touchY)>Math.abs(e.clientX-touchX))return;
   orient(clamp((e.clientX-touchX)/(r.width*.27),-1,1),0);
  }else if(!reduced.matches){
   orient(clamp((e.clientX-r.left)/r.width*2-1,-1,1),clamp((e.clientY-r.top)/r.height*2-1,-1,1));
  }
 }
 gripBox.onpointerdown=e=>{if(e.pointerType==='touch'){touchX=e.clientX;touchY=e.clientY;}};
 gripBox.onpointermove=move;
 gripBox.onpointercancel=gripBox.onpointerup=()=>{touchX=null;};
 gripBox.onpointerleave=e=>{if(e.pointerType!=='touch')orient(0,0);};
 let wheel=0;
 gripBox.addEventListener('wheel',e=>{
  if(reduced.matches)return;
  wheel=clamp(wheel+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/210,-1,1);
  orient(wheel,0);
 },{passive:true});
 poseButtons.forEach(b=>b.onclick=()=>orient(Number(b.dataset.pose)-1,0));

 const intents=many('.intent-choice'),actors=many('.cast'),stages=many('[data-act-frame]');
 const track=one('.handoff-track'),casting=one('.casting'),status=one('#worker-status');
 const photo=one('#intent-image'),book=one('#book-intent'),watch=one('#watch'),player=one('#film-player'),video=player.querySelector('video');
 let choice=intents[0],phase=-1,manualAt=null,renderJob=0;
 const arc=document.createElement('canvas');
 arc.className='handoff-arc';arc.setAttribute('aria-hidden','true');casting.append(arc);
 const ctx=arc.getContext('2d');
 function trace(p){
  if(!ctx)return;
  const rect=casting.getBoundingClientRect(),w=rect.width,h=rect.height;
  if(!w||!h)return;
  const dpr=Math.min(devicePixelRatio||1,2);
  if(arc.width!==Math.round(w*dpr)||arc.height!==Math.round(h*dpr)){
   arc.width=Math.round(w*dpr);arc.height=Math.round(h*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  if(reduced.matches||p<=.12||p>=.83)return;
  const actor=actors.find(a=>a.classList.contains('chosen')).getBoundingClientRect();
  const end={x:actor.left-rect.left+actor.width*.55,y:h*.61};
  const u=clamp((p-.12)/.71),start={x:end.x<w*.5?w*.96:w*.04,y:h*.89};
  const point=t=>{const a=1-t;return {x:a*a*start.x+2*t*a*w*.51+t*t*end.x,y:a*a*start.y+2*t*a*h*.05+t*t*end.y};};
  ctx.globalAlpha=Math.sin(Math.PI*u)*.85;ctx.strokeStyle='#edbf72';ctx.lineWidth=1.1;ctx.beginPath();
  for(let i=0;i<=36;i++){const v=point(u*i/36);if(i===0)ctx.moveTo(v.x,v.y);else ctx.lineTo(v.x,v.y);}
  ctx.stroke();const tip=point(u);
  ctx.shadowColor='#efab41';ctx.shadowBlur=16;ctx.fillStyle='#ffe2a5';ctx.beginPath();ctx.arc(tip.x,tip.y,3.8,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;ctx.globalAlpha=1;
 }
 function showPhase(n){
  const person=choice.dataset.person,actor=actors.find(a=>a.dataset.worker===person);
  actors.forEach(a=>{const active=a===actor;a.classList.toggle('chosen',active);a.querySelectorAll('img').forEach((img,i)=>img.classList.toggle('show',i===(active?n:0)));});
  casting.dataset.phase=String(n);
  stages.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
  const name=actor.dataset.name,title=choice.querySelector('span').textContent;
  status.textContent=[name+' در این روایت، همراهِ شما برای «'+title+'» است.',name+' دستش را برای پذیرفتن نیت شما دراز می‌کند.',name+' گوشی را در دست گرفته و جزئیات «'+title+'» را می‌خواند.'][n];
  phase=n;
 }
 function progress(){
  const r=track.getBoundingClientRect();
  if(compact.matches||!root.classList.contains('with-motion')||r.height<=innerHeight)return 0;
  return clamp(-r.top/(r.height-innerHeight));
 }
 function onScroll(){
  if(renderJob)return;
  renderJob=requestAnimationFrame(()=>{
   renderJob=0;
   const openRect=scene.getBoundingClientRect();
   if(openRect.bottom>=0){
    const travelled=reduced.matches?0:clamp(-openRect.top/openRect.height);
    scene.style.setProperty('--wide-cut',clamp((travelled-.13)/.48).toFixed(3));
   }
   const p=progress();
   if(!compact.matches&&manualAt!==null&&Math.abs(window.scrollY-manualAt)>36)manualAt=null;
   if(!compact.matches&&!reduced.matches&&manualAt===null){
    const target=p<.28?0:p<.65?1:2;
    if(target!==phase)showPhase(target);
   }
   if(track.getBoundingClientRect().bottom>=0&&track.getBoundingClientRect().top<=innerHeight)trace(manualAt===null?p:[0,.52,1][phase]);

  });
 }
 function setMode(){root.classList.toggle('with-motion',!reduced.matches);manualAt=null;showPhase(0);onScroll();}
 function selectIntent(el){
  choice=el;const d=el.dataset,title=el.querySelector('span').textContent;
  intents.forEach(a=>{a.classList.toggle('current',a===el);if(a===el)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  photo.src='/assets/'+d.image+'.webp';photo.alt=title;one('#intent-mood').textContent=d.mood;one('#intent-desc').textContent=d.desc;one('#intent-place').textContent=d.place;
  book.href=el.getAttribute('href');book.firstChild.textContent='ثبت سفارش '+title+' ';
  watch.hidden=!d.clip;
  document.dispatchEvent(new CustomEvent('nazraneh:intent',{detail:{kind:d.kind}}));
  showPhase(0);manualAt=null;onScroll();
 }
 intents.forEach(el=>el.addEventListener('click',e=>{if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;e.preventDefault();selectIntent(el);}));
 stages.forEach((b,i)=>b.onclick=()=>{manualAt=window.scrollY;showPhase(i);trace([0,.52,1][i]);});
 const sample=intents.find(el=>el.dataset.kind===new URLSearchParams(location.search).get('kind'));
 selectIntent(sample||intents[0]);setMode();
 reduced.addEventListener('change',setMode);compact.addEventListener('change',setMode);
 window.addEventListener('scroll',onScroll,{passive:true});
 window.addEventListener('resize',onScroll);
 watch.onclick=()=>{
  const d=choice.dataset;if(!d.clip)return;
  one('#clip-name').textContent='فیلم فضا · '+choice.querySelector('span').textContent;
  video.src='/assets/film/'+d.clip+'.mp4';player.showModal();video.play().catch(()=>{});
 };
 one('#close-player').onclick=()=>player.close();
 player.onclose=()=>{video.pause();video.removeAttribute('src');video.load();watch.focus({preventScroll:true});};
 player.addEventListener('click',evt=>{if(evt.target===player){const r=player.getBoundingClientRect();if(evt.clientX<r.left||evt.clientX>r.right||evt.clientY<r.top||evt.clientY>r.bottom)player.close();}});
})();
