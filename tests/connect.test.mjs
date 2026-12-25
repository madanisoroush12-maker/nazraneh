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
 assert.match(prompts,/role="status"/);
 assert.match(connect,/data-guide/);
 assert.match(connect,/data-notify/);
 for(const markup of [connect,prompts])assert.equal([...markup.matchAll(/<button type="button" disabled>/g)].length,3);
 const sw=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');
 assert.match(sw,/connect\.js/);
 assert.doesNotMatch(sw,/\.mp4/);
 const manifest=JSON.parse(readFileSync(new URL('../public/manifest.webmanifest',import.meta.url)));
 assert.equal(manifest.display,'standalone');
 assert.equal(manifest.start_url,'/');
});
