import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import features from '../content/features.json' with {type:'json'};
import campaigns from '../content/campaigns.json' with {type:'json'};
import endpoint from '../netlify/functions/api.mjs';
import {publicHandler} from '../server/api.mjs';

test('build toggles campaign pages, menu, FAQ and report links without affecting orders',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'nazraneh-pages-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 for(const dir of ['scripts','content'])cpSync(new URL('../'+dir+'/',import.meta.url),join(cwd,dir),{recursive:true});
 mkdirSync(join(cwd,'public','assets'),{recursive:true});
 const file=route=>join(cwd,'public',route,'index.html');
 const html=route=>readFileSync(file(route),'utf8');
 const optional=['giving','donate','reports',...campaigns.map(c=>'campaigns/'+c.id)];
 for(const giving of [true,false]){
  writeFileSync(join(cwd,'content/features.json'),JSON.stringify({giving}));
  execFileSync(process.execPath,['scripts/build.mjs'],{cwd});
  for(const route of optional)assert.equal(existsSync(file(route)),giving,route);
  for(const route of ['','about','account','services','team','gallery','track','test-payment']){
   const page=html(route);
   assert.equal(page.includes('href="/giving/"'),giving,route);
   if(!giving)assert.doesNotMatch(page,/href="\/(?:giving|donate|reports|campaigns)\/|بلاعوض|پویش/);
   assert.match(page,/name="apple-mobile-web-app-title" content="نذرانه"/);
   assert.match(page,/name="application-name" content="نذرانه"/);
  }
  assert.equal(html('').includes('giving-quiet'),giving);
  assert.equal(html('about').includes('کمک بلاعوض'),giving);
  assert.match(html(''),/<title>نذرانه<\/title>/);
  assert.match(html('services'),/id="intent-form"/);
 }
});

test('public donation creation and totals follow the same flag in local and Netlify handlers',async()=>{
 assert.equal(endpoint,publicHandler);
 if(features.giving)return;
 for(const [path,method] of [['donate','POST'],['summary','GET']]){
  const r=await endpoint(new Request('https://example.test/api/'+path,{method}));
  assert.equal(r.status,404);
 }
 assert.equal((await endpoint(new Request('https://example.test/api/config'))).status,200);
});
