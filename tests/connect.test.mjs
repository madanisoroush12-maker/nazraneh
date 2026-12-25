import test from 'node:test';
import assert from 'node:assert/strict';
import {channelLink,connect,prompts} from '../scripts/connect.mjs';
import {readFileSync} from 'node:fs';

test('community links are optional and limited to the named service',()=>{
 for(const [key,host] of Object.entries({rubika:'rubika.ir',bale:'ble.ir',eitaa:'eitaa.com',telegram:'t.me',whatsapp:'whatsapp.com/channel',youtube:'youtube.com'})){
  assert.equal(channelLink(key,''),'');
  const url='https://'+host+'/Example';
  assert.equal(channelLink(key,url),url);
  for(const unsafe of ['javascript:alert(1)','http://'+host+'/Example','https://t.me.example.com/test','https://user@t.me/test'])assert.throws(()=>channelLink(key,unsafe));
 }
 assert.throws(()=>channelLink('whatsapp','https://whatsapp.com/other'));
 assert.throws(()=>channelLink('gmail','someone@gmail.com?bcc=other'));
 assert.equal(channelLink('gmail','example@gmail.com'),'mailto:example@gmail.com');
});
test('web install and notification prompts include dismissal, future stores stay disabled',()=>{
 assert.match(prompts,/فعلاً نه/);
 assert.doesNotMatch(prompts,/\/services\/|ورود به وب‌اپلیکیشن/);
 assert.match(prompts,/id="nz-home"[^>]+hidden href="\/"/);
 assert.match(prompts,/role="status"/);
 assert.match(connect,/data-guide/);
 assert.match(connect,/data-notify/);
 for(const markup of [connect,prompts])assert.equal([...markup.matchAll(/<button type="button" disabled>/g)].length,3);
 const sw=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');
 assert.match(sw,/connect\.js/);
 assert.doesNotMatch(sw,/\.mp4/);
 const manifest=JSON.parse(readFileSync(new URL('../public/manifest.webmanifest',import.meta.url)));
 assert.equal(manifest.name,'نذرانه');
 assert.equal(manifest.short_name,'نذرانه');
 assert.equal(manifest.display,'standalone');
 assert.equal(manifest.start_url,'/');
});

test('only the hero and standalone banner invite users to the community picker',async()=>{
 const {cinema}=await import('../scripts/cinema.mjs');
 assert.equal([...cinema.matchAll(/data-community aria-haspopup="dialog"/g)].length,2);
 assert.equal([...cinema.matchAll(/nz-chapter-invite/g)].length,0);
 assert.match(cinema,/nz-hero-invite/);
 assert.match(cinema,/nz-banner-invite/);
 assert.match(connect,/id="nz-networks"/);
 assert.equal([...connect.matchAll(/id="nz-community"/g)].length,1);
 const groups=[...connect.matchAll(/<div class="nz-channels">(.*?)<\/div>/g)];
 assert.equal(groups.length,2);
 assert.equal(groups[0][1],groups[1][1]);
});
