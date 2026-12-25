(() => {
 'use strict';
 const catalog=document.getElementById('catalog'),field=document.getElementById('field');
 if(!catalog||!field)return;
 const handoff=document.getElementById('how'),bird=document.querySelector('.dove-flight');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const short=matchMedia('(max-height:610px),(min-width:421px) and (max-width:710px) and (max-height:740px)');
 const clamp=n=>Math.min(1,Math.max(0,n));
 const asset=id=>'/assets/film/journey/'+id+'.webp';
 const scripts={
  memorial:{name:'مینا',intro:'سارا در خانه، مینا بر سر مزار',start:'سارا شست‌وشوی مزار را به مینا سپرده است. مینا بند گوشی را به گردن می‌اندازد.',trip:'مینا با گلاب، پارچه و یک شاخه گل به مزار می‌رسد.',act:'مینا سنگ را می‌شوید.',detail:'مینا به‌آرامی روی سنگ آب می‌ریزد و آن را پاک می‌کند. سارا در خانه پیگیر کار است.',done:'یک گل روی سنگِ شسته.',last:'مینا گل را روی مزار می‌گذارد. سارا بعد از تأیید ناظر، گزارش را در پرونده‌اش می‌بیند.'},
  pilgrimage:{name:'رضا',trip:'رضا از زیر طاق‌های کاشی‌کاری‌شده می‌گذرد و به صحن می‌رسد.',act:'زیارتی به نیابت از شما.',detail:'رضا رو به گنبد می‌ایستد و به نیابت از صاحب نیت دعا می‌کند. در خانه، او هم مکث می‌کند.',done:'پس از دعا.',last:'رضا زیارت را به پایان می‌رساند. سارا در خانه تا پایان روایت همراه اوست.'},
  distribution:{name:'امیر',trip:'امیر کیسهٔ تسبیح‌ها را برمی‌دارد و به محل هماهنگ‌شده می‌رسد.',act:'دانه‌ها به دست دیگری می‌رسند.',detail:'امیر یک رشته تسبیح از کیسه بیرون می‌آورد و به دست منتظر می‌سپارد. صاحب نیت از خانه همراه اوست.',done:'آخرین رشتهٔ تسبیح.',last:'امیر آخرین تسبیح را تحویل می‌دهد. آن سوی گوشی، سارا پایان توزیع را دنبال می‌کند.'},
  occasion:{name:'امیر',trip:'امیر از حیاط می‌گذرد و کنار دیگ‌های غذای نذری می‌ایستد.',act:'از دیگ تا سفره.',detail:'امیر ظرف‌ها را از غذای گرم پر می‌کند. همان لحظه، سارا از خانه همراه سفره است.',done:'آخرین وعده تحویل می‌شود.',last:'امیر بستهٔ غذا را به دست گیرنده می‌سپارد. سارا در خانه پایان کار را دنبال می‌کند.'}
 };
 const photos=[...catalog.querySelectorAll('.catalog-layers img')];
 const shotKeys=[...catalog.querySelectorAll('[data-shot]')],beatKeys=[...field.querySelectorAll('[data-beat]')];
 const onsite=document.getElementById('worker-shots'),home=document.getElementById('home-shots');
 const title=document.getElementById('beat-title'),caption=document.getElementById('beat-copy');
 let kind='memorial',beat=-1,shot=-1,frame=0,lastY=window.scrollY,stopWings;
 const memorialViews=[...home.children].map(img=>({src:img.getAttribute('src'),alt:img.alt}));
 const sequence=(prefix,labels)=>labels.map((alt,i)=>({src:asset(prefix+'-'+i),alt}));
 function frames(box,views){
  const pool=[...box.children];
  for(let i=0;i<4;i++){
   const img=pool[i]||new Image();
   img.loading='lazy';img.decoding='async';img.alt=views[i].alt;
   if(img.getAttribute('src')!==views[i].src)img.src=views[i].src;
   img.classList.toggle('selected',i===0);
   if(!pool[i])box.append(img);
  }
 }
 const homeLabels=['سارا در خانه گوشی را باز می‌کند','سارا منتظر رسیدن مجری است','سارا پیگیر اجرای نیت است','سارا در خانه از پایان کار باخبر می‌شود'];
 const homeViews=sequence('home',homeLabels);
 function setBeat(n){
  if(n===beat)return;
  beat=n;
  const s=scripts[kind],head=[s.intro||'دست‌ها آزاد می‌شوند.','قدم به قدم تا محل.',s.act,s.done];
  const body=[s.start||s.name+' گوشی را با بند به گردن می‌اندازد. سارا در خانه گوشی‌اش را باز می‌کند.',s.trip+' سارا در خانه منتظر است.',s.detail,s.last];
  title.textContent=head[n];caption.textContent=body[n];
  [onsite,home].forEach(box=>[...box.children].forEach((img,i)=>{img.classList.toggle('selected',i===n);img.setAttribute('aria-hidden',String(i!==n));}));
  beatKeys.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
 }
 const stage=catalog.querySelector('.catalog-stage'),screen=catalog.querySelector('.catalog-frame');
 const movie=catalog.querySelector('.catalog-movie'),video=movie.querySelector('video');
 const channels=document.getElementById('nz-community');
 const toggle=movie.querySelector('button'),status=movie.querySelector('[role=status]');
 let clip='',active=false,manual=false,request=0,pin=0;
 function pause(){
  ++request;
  video.pause();
  toggle.textContent='پخش فیلم';
  status.textContent='';
 }
 function play(){
  const token=++request;
  if(!video.hasAttribute('src')||video.error){
   video.src='/assets/film/'+clip+'.mp4';
   video.muted=true;
  }
  status.textContent='در حال بارگیری…';
  toggle.textContent='مکث';
  video.play().then(()=>{
   if(token===request)status.textContent='';
  }).catch(()=>{
   if(token!==request)return;
   pause();
   if(video.error)status.textContent='فیلم بارگیری نشد. دوباره تلاش کنید.';
  });
 }
 toggle.onclick=()=>{
  if(!active)return;
  if(video.paused){manual=false;play();}
  else{manual=true;pause();}
 };
 function showMovie(visible){
  const wanted=visible&&!document.hidden&&!channels?.open;
  if(active===wanted)return;
  active=wanted;
  if(!active)pause();
  else if(!manual&&!reduced.matches)play();
 }
 function measure(){
  // On short screens pin the image, allowing the service menu to scroll up first.
  pin=Math.min(0,innerHeight-stage.offsetHeight);
  stage.style.setProperty('--pin',pin+'px');
 }
 function applyChoice(id,reset=false){
  if(!Object.hasOwn(scripts,id))return;
  kind=id;const s=scripts[id],el=catalog.querySelector('[data-kind="'+id+'"]');
  field.dataset.branch=id;document.getElementById('field-worker').textContent=s.name;
  document.getElementById('field-place').textContent=el.querySelector('span').textContent+' · '+el.dataset.place;
  photos[1].src=asset(id+'-1');photos[2].src=asset(id+'-3');
  showMovie(false);
  if(video.hasAttribute('src')){video.removeAttribute('src');video.load();}
  clip=el.dataset.clip;
  manual=false;
  video.setAttribute('aria-label','فیلم محل اجرای '+el.querySelector('span').textContent);
  shotKeys[3].hidden=!clip;
  catalog.classList.toggle('has-clip',!!clip);
  displayShot(0);
  measure();
  if(reset&&catalog.getBoundingClientRect().top < -1)catalog.scrollIntoView({block:'start',behavior:'instant'});
  frames(home,id==='memorial'?memorialViews:homeViews);
  frames(onsite,sequence(id,[s.name+' و بند گوشی',s.trip,s.act,s.done]));
  beat=-1;setBeat(0);schedule();
 }
 function displayShot(progress){
  const count=clip?4:3;
  const phase=progress*count;
  const index=Math.min(count-1,Math.floor(phase));
  if(index!==shot){
   shot=index;
   movie.hidden=index!==3;
   if(movie.hidden){showMovie(false);manual=false;}
   shotKeys.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  for(let i=1;i<photos.length;i++){
   const cut=1-clamp((phase-i+.28)/.56);
   photos[i].style.clipPath='inset(0 0 0 '+(cut*100).toFixed(2)+'%)';
  }
 }
 function travel(track,rect){
  if(reduced.matches)return null;
  const isMovie=track===catalog&&clip;
  if(short.matches&&!isMovie)return null;
  const distance=rect.height-(isMovie?stage.offsetHeight:track.firstElementChild.offsetHeight);
  if(distance<=1)return null;
  return {distance,offset:isMovie?pin:0};
 }
 function position(track,r){
  const path=travel(track,r);
  return path?clamp((path.offset-r.top)/path.distance):null;
 }
 function moveTo(track,n,stops,select){
  const r=track.getBoundingClientRect(),path=travel(track,r);
  const target=(n+.5)/stops;
  if(path)window.scrollTo({top:window.scrollY+r.top-path.offset+path.distance*target,behavior:'instant'});
  select(target);schedule();
 }
 function fly(c,f,h){
  if(reduced.matches||short.matches||active){bird.hidden=true;return;}
  // Waypoints are scroll distances measured from the top of the choice chapter.
  const path=[
   [-.84*h,.72,.07,.29],[-.40*h,.52,.25,.54],[0,.24,.46,.91],
   [c.height*.29,.09,.63,1.08],[c.height*.60,.29,.77,.73],[c.height-.42*h,.62,.48,.42],
   [c.height+.08*h,.83,.21,.38],[(f.top-c.top)-.62*h,.66,.32,.49],
   [f.top-c.top,.25,.59,.65],[f.top-c.top+.50*h,.04,.81,.74]
  ];
  const d=-c.top,seg=path.findIndex((p,i)=>i<path.length-1&&d>=p[0]&&d<path[i+1][0]);
  if(seg<0){bird.hidden=true;return;}
  bird.hidden=false;
  const a=path[seg],b=path[seg+1],raw=clamp((d-a[0])/(b[0]-a[0])),t=raw*raw*(3-2*raw);
  const x=a[1]+(b[1]-a[1])*t,y=a[2]+(b[2]-a[2])*t-Math.sin(Math.PI*raw)*.033;
  const scale=a[3]+(b[3]-a[3])*t,dir=b[1]>=a[1]?1:-1;
  bird.style.opacity=String(Math.min(clamp((d-path[0][0])/(h*.18)),clamp((path.at(-1)[0]-d)/(h*.18))));
  const angle=(b[2]-a[2])*dir*34;
  const radians=angle*Math.PI/180;
  const halfExtent=bird.offsetWidth*scale*(Math.abs(Math.cos(radians))+Math.abs(Math.sin(radians)))/2+4;
  const viewportWidth=document.documentElement.clientWidth;
  const cx=Math.max(halfExtent,Math.min(viewportWidth-halfExtent,x*viewportWidth));
  const cy=Math.max(halfExtent,Math.min(h-halfExtent,y*h));
  bird.style.transform='translate3d('+Math.round(cx)+'px,'+Math.round(cy)+'px,0) translate(-50%,-50%) scale('+dir*scale+','+scale+') rotate('+angle.toFixed(1)+'deg)';
  if(Math.abs(window.scrollY-lastY)>1){
   bird.classList.add('flying');clearTimeout(stopWings);stopWings=setTimeout(()=>bird.classList.remove('flying'),720);
  }
 }
 function paint(){
  frame=0;const c=catalog.getBoundingClientRect(),f=field.getBoundingClientRect(),h=innerHeight;
  const cp=position(catalog,c),fp=position(field,f);
  if(cp!==null&&c.top<=h&&c.bottom>=0)displayShot(cp);
  const rect=screen.getBoundingClientRect();
  showMovie(shot===3&&rect.bottom>0&&rect.top<h);
  if(fp!==null&&f.top<=h&&f.bottom>=0){
   setBeat(Math.min(3,Math.floor(fp*4)));
  }
  fly(c,f,h);lastY=window.scrollY;
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
 shotKeys.forEach((b,i)=>b.onclick=()=>moveTo(catalog,i,clip?4:3,displayShot));
 beatKeys.forEach((b,i)=>b.onclick=()=>moveTo(field,i,4,()=>setBeat(i)));
 function modeChanged(){displayShot(0);setBeat(0);schedule();}
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',()=>{measure();schedule();});
 if('ResizeObserver' in window)new ResizeObserver(()=>{measure();schedule();}).observe(stage);
 document.addEventListener('visibilitychange',()=>document.hidden?showMovie(false):schedule());
 if(channels)new MutationObserver(schedule).observe(channels,{attributes:true,attributeFilter:['open']});
 window.addEventListener('pagehide',()=>showMovie(false));
 window.addEventListener('pageshow',schedule);
 reduced.addEventListener('change',modeChanged);short.addEventListener('change',modeChanged);
 document.addEventListener('nazraneh:intent',e=>applyChoice(e.detail.kind,true));
 applyChoice(catalog.querySelector('.current')?.dataset.kind||'memorial');
})();
