const cache='nazraneh-static-v1.3.3-2';
const journeyFiles=['/assets/film/journey.js','/assets/film/journey.css','/assets/film/journey/dove.webp',...['memorial','pilgrimage','occasion','distribution','home'].flatMap(n=>[0,1,2,3].map(i=>'/assets/film/journey/'+n+'-'+i+'.webp'))];
const files=['/assets/connect.css','/assets/connect.js','/assets/film/entry.js','/assets/film/story.js','/assets/film/cinema.css','/assets/film/center.webp','/assets/film/left.webp','/assets/film/right.webp','/assets/film/window.webp',...['mina','reza','amir'].flatMap(n=>['wait','reach','hold'].map(a=>'/assets/film/'+n+'-'+a+'.webp')),'/','/about/','/assets/site.css','/assets/workflow.css','/assets/site.js','/assets/desk.js','/assets/vazirmatn.woff2','/assets/beads.webp','/assets/roses.webp','/assets/shrine.webp','/assets/parcels.webp','/assets/mark.svg','/assets/icon-192.png','/assets/icon-512.png','/manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cache).then(c=>c.addAll([...files,...journeyFiles.filter(f=>!f.endsWith('.webp')||f.endsWith('/dove.webp')||f.includes('/memorial-')||f.includes('/home-'))])).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nazraneh-static-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||u.search||(!files.includes(u.pathname)&&!journeyFiles.includes(u.pathname)))return;
 event.respondWith(fetch(req).then(async r=>{if(r.ok){const c=await caches.open(cache);await c.put(req,r.clone());}return r;}).catch(()=>caches.match(req)));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const account=windows.find(client=>new URL(client.url).pathname==='/account/');
  return account?account.focus():self.clients.openWindow('/account/');
 })());
});
