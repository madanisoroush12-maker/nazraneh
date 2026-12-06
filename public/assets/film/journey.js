(() => {
 'use strict';
 const catalog=document.getElementById('catalog'),field=document.getElementById('field');
 if(!catalog||!field)return;
 const handoff=document.getElementById('how'),bird=document.querySelector('.dove-flight');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const short=matchMedia('(max-height:610px)');
 const clamp=n=>Math.min(1,Math.max(0,n));
 const asset=id=>'/assets/film/journey/'+id+'.webp';
 const scripts={
  memorial:{name:'مینا',trip:'مینا با گلاب، پارچه و یک شاخه گل به مزار می‌رسد.',act:'آب روی سنگ جاری می‌شود.',detail:'مینا آرام روی سنگ آب می‌ریزد و آن را پاک می‌کند. در خانه، درخواست‌دهنده همان لحظه همراه اوست.',done:'یک گل روی سنگِ شسته.',last:'مینا گل را روی مزار می‌گذارد. آن سوی گوشی، درخواست‌دهنده پایان نیتش را دنبال می‌کند.'},
  pilgrimage:{name:'رضا',trip:'رضا از زیر طاق‌های کاشی‌کاری‌شده می‌گذرد و به صحن می‌رسد.',act:'زیارتی به نیابت از شما.',detail:'رضا رو به گنبد می‌ایستد و به نیابت از صاحب نیت دعا می‌کند. در خانه، او هم مکث می‌کند.',done:'پس از دعا.',last:'رضا زیارت را به پایان می‌رساند. درخواست‌دهنده در خانه تا پایان روایت همراه اوست.'},
  distribution:{name:'امیر',trip:'امیر کیسهٔ تسبیح‌ها را برمی‌دارد و به محل هماهنگ‌شده می‌رسد.',act:'دانه‌ها به دست دیگری می‌رسند.',detail:'امیر یک رشته تسبیح از کیسه بیرون می‌آورد و به دست منتظر می‌سپارد. صاحب نیت از خانه همراه اوست.',done:'آخرین رشتهٔ تسبیح.',last:'امیر آخرین تسبیح را تحویل می‌دهد. آن سوی گوشی، درخواست‌دهنده پایان توزیع را دنبال می‌کند.'},
  occasion:{name:'امیر',trip:'امیر از حیاط می‌گذرد و کنار دیگ‌های غذای نذری می‌ایستد.',act:'از دیگ تا سفره.',detail:'امیر ظرف‌ها را از غذای گرم پر می‌کند. همان لحظه، درخواست‌دهنده از خانه همراه سفره است.',done:'آخرین وعده تحویل می‌شود.',last:'امیر بستهٔ غذا را به دست گیرنده می‌سپارد. درخواست‌دهنده در خانه پایان کار را دنبال می‌کند.'}
 };
 const photos=[...catalog.querySelectorAll('.catalog-layers img')];
 const shotKeys=[...catalog.querySelectorAll('[data-shot]')],beatKeys=[...field.querySelectorAll('[data-beat]')];
 const onsite=document.getElementById('worker-shots'),home=document.getElementById('home-shots');
 const title=document.getElementById('beat-title'),caption=document.getElementById('beat-copy');
 let kind='memorial',beat=-1,shot=-1,frame=0,lastY=window.scrollY,stopWings;
 function frames(box,prefix,labels){
  const pool=[...box.children];
  for(let i=0;i<4;i++){
   const img=pool[i]||new Image();
   img.loading='lazy';img.decoding='async';img.alt=labels[i];img.src=asset(prefix+'-'+i);
   img.classList.toggle('selected',i===0);
   if(!pool[i])box.append(img);
  }
 }
 const homeLabels=['باز کردن گوشی در خانه','منتظر رسیدن مجری','همراهی با اجرای نیت از خانه','دیدن پایان کار'];
 frames(home,'home',homeLabels);
 function setBeat(n){
  if(n===beat)return;
  beat=n;
  const s=scripts[kind],head=['دست‌ها آزاد می‌شوند.','قدم به قدم تا محل.',s.act,s.done];
  const body=[s.name+' گوشی را با بند به گردن می‌اندازد. در خانه، درخواست‌دهنده گوشی‌اش را باز می‌کند.',s.trip+' درخواست‌دهنده هنوز همراه اوست.',s.detail,s.last];
  title.textContent=head[n];caption.textContent=body[n];
  [onsite,home].forEach(box=>[...box.children].forEach((img,i)=>{img.classList.toggle('selected',i===n);img.setAttribute('aria-hidden',String(i!==n));}));
  beatKeys.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
 }
 function applyChoice(id){
  if(!Object.hasOwn(scripts,id))return;
  kind=id;const s=scripts[id],el=catalog.querySelector('[data-kind="'+id+'"]');
  field.dataset.branch=id;document.getElementById('field-worker').textContent='همراه نیت · '+s.name;
  document.getElementById('field-place').textContent=el.querySelector('span').textContent+' · '+el.dataset.place;
  photos[1].src=asset(id+'-1');photos[2].src=asset(id+'-3');
  frames(onsite,id,[s.name+' و بند گوشی',s.trip,s.act,s.done]);
  beat=-1;setBeat(0);schedule();
 }
 function displayShot(progress){
  const index=Math.min(2,Math.floor(progress*3));
  if(index!==shot){shot=index;shotKeys.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));}
  const cuts=[0,1-clamp((progress-.20)/.28),1-clamp((progress-.57)/.28)];
  photos.forEach((img,i)=>{
   if(i)img.style.clipPath='inset(0 0 0 '+(cuts[i]*100).toFixed(2)+'%)';
   img.style.transform='scale('+(1.12+.05*Math.sin(progress*3+i)).toFixed(3)+') translate('+((progress-.5)*(i===1?-6:6)).toFixed(2)+'%,'+((.5-progress)*5).toFixed(2)+'%)';
  });
 }
 // Return native progress only for pinned chapters. Compact and reduced-motion layouts use the same manual controls.
 function position(rect,h){
  if(reduced.matches||short.matches||rect.height<=h+1)return null;
  return clamp(-rect.top/(rect.height-h));
 }
 function moveTo(track,n,stops,select){
  const r=track.getBoundingClientRect(),h=innerHeight;
  const target=stops===3?[.08,.54,.97][n]:(n+.5)/4;
  if(position(r,h)!==null)window.scrollTo({top:window.scrollY+r.top+(r.height-h)*target,behavior:'instant'});
  select(target);schedule();
 }
 function fly(c,f,h){
  if(reduced.matches||short.matches){bird.hidden=true;return;}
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
  const cp=position(c,h),fp=position(f,h);
  if(cp!==null&&c.top<=h&&c.bottom>=0)displayShot(cp);
  if(fp!==null&&f.top<=h&&f.bottom>=0){
   setBeat(Math.min(3,Math.floor(fp*4)));
   field.style.setProperty('--shot-zoom',(1.025+.045*fp).toFixed(3));
   field.style.setProperty('--shot-pan',((.5-fp)*2).toFixed(2)+'%');
  }
  fly(c,f,h);lastY=window.scrollY;
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
 shotKeys.forEach((b,i)=>b.onclick=()=>moveTo(catalog,i,3,displayShot));
 beatKeys.forEach((b,i)=>b.onclick=()=>moveTo(field,i,4,()=>setBeat(i)));
 function modeChanged(){displayShot(0);setBeat(0);schedule();}
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
 reduced.addEventListener('change',modeChanged);short.addEventListener('change',modeChanged);
 document.addEventListener('nazraneh:intent',e=>applyChoice(e.detail.kind));
 applyChoice(catalog.querySelector('.current')?.dataset.kind||'memorial');
})();
