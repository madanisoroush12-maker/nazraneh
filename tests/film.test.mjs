import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cinema } from '../scripts/cinema.mjs';

const root = new URL('../public/assets/film/', import.meta.url);

function size(name) {
  const b = readFileSync(new URL(name + '.webp', root));
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', name);
  assert.equal(b.toString('ascii', 8, 12), 'WEBP', name);
  assert.equal(b.readUInt32LE(4) + 8, b.length, name);
  switch (b.toString('ascii', 12, 16)) {
    case 'VP8 ': return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
    case 'VP8X': return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    case 'VP8L': return [1 + (b.readUInt32LE(21) & 16383), 1 + ((b.readUInt32LE(21) >>> 14) & 16383)];
    default: assert.fail('Unexpected WebP format in ' + name);
  }
}

test('phone angles follow the controls and use one canvas size', () => {
  const photos = Array.from(cinema.matchAll(/class="grip [^"]*" src="\/assets\/film\/(\w+)\.webp"/g), m => m[1]);
  assert.deepEqual(photos, ['left', 'center', 'right']);
  const dimensions = size('center');
  for (const pose of [...photos, 'window']) assert.deepEqual(size(pose), dimensions);
  assert.equal(dimensions[0] * 2, dimensions[1] * 3);
});

test('each performer keeps a square frame across handoff states', () => {
  for (const actor of ['mina', 'reza', 'amir']) {
    const [w, h] = size(actor + '-wait');
    assert.equal(w, h);
    for (const action of ['reach', 'hold']) assert.deepEqual(size(actor + '-' + action), [w, h]);
  }
});

test('every journey has four complete landscape frames', () => {
  for (const kind of ['home', 'memorial', 'distribution', 'occasion', 'pilgrimage']) {
    for (let i=0; i<4; i++) {
      const [w, h] = size('journey/' + kind + '-' + i);
      // The original pilgrimage detail is slightly narrower than the 3:2 frame.
      assert.ok(Math.abs(w/h - 1.5) < 0.04, kind + '-' + i);
    }
  }
});

test('pilgrimage locale and detail retain high-resolution 3:2 compositions',()=>{
 for(const id of [1,3]){
  const [width,height]=size('journey/pilgrimage-'+id);
  assert.ok(width>=1536 && height>=1024);
  assert.equal(2*width,3*height);
 }
});

test('only the two filmed services have a fourth inline step and seekable HD sources',()=>{
 assert.doesNotMatch(cinema,/film-player|id="watch"|دیدن فیلم فضا/);
 assert.match(cinema,/<video muted playsinline loop preload="none"/);
 assert.match(cinema,/data-shot="3" hidden/);
 assert.deepEqual([...cinema.matchAll(/data-clip="([^"]+)"/g)].map(m=>m[1]),['shrine','distribution']);
 for(const [name,w,h] of [['shrine',720,1280],['distribution',1080,1920]]){
  const mp4=readFileSync(new URL(name+'.mp4',root));
  assert.ok(mp4.indexOf('moov')>0&&mp4.indexOf('moov')<mp4.indexOf('mdat'));
  const box=mp4.indexOf('avc1',mp4.indexOf('stsd'));
  assert.ok(box>0);
  assert.equal(mp4.readUInt16BE(box+28),w);
  assert.equal(mp4.readUInt16BE(box+30),h);
  assert.equal(mp4.subarray(0,mp4.indexOf('mdat')).includes('soun'),false);
 }
});

test('the at-home requester and onsite memorial executor have different roles and images',()=>{
  assert.match(cinema,/class="home-film"[^]*?<b>سارا<\/b> · درخواست‌دهنده/);
  assert.match(cinema,/id="field-worker">مینا<\/b> · مجری/);
  assert.match(cinema,/data-kind="memorial" [^>]+data-person="mina"/);
  const views=cinema.match(/id="home-shots">([^]*?)<\/div>/)[1];
  const frames=[...views.matchAll(/src="\/assets\/film\/(\w+)\.webp"/g)].map(m=>m[1]);
  assert.deepEqual(frames,['center','window','left','right']);
  for(const [n,frame] of frames.entries()){
    const request=readFileSync(new URL(frame+'.webp',root));
    for(const group of ['home','memorial']){
      assert.ok(!request.equals(readFileSync(new URL('journey/'+group+'-'+n+'.webp',root))));
    }
  }
});

test('each service has a distinct illustrated report and three selectable scenes',()=>{
  const reports=[...cinema.matchAll(/<article class="report-panel" data-report="(\w+)"([^>]*)>([^]*?)<\/article>/g)];
  const services=[...cinema.matchAll(/class="intent-choice[^"]*" data-kind="(\w+)"/g)].map(m=>m[1]);
  assert.equal(services.length,4);
  assert.deepEqual(reports.map(m=>m[1]),services);
  const titles=new Set();
  for(const [,kind,attr,content] of reports){
    assert.equal(attr.includes('hidden'),kind!=='memorial');
    titles.add(content.match(/<h2>(.*?)<\/h2>/)[1]);
    assert.match(content,/روایت نمایشی/);
    const images=[...content.matchAll(/src="\/assets\/film\/journey\/([\w-]+)\.webp"/g)].map(m=>m[1]);
    assert.deepEqual(images,[1,2,3].map(i=>kind+'-'+i));
    assert.equal([...content.matchAll(/aria-hidden="false"/g)].length,1);
    assert.deepEqual([...content.matchAll(/aria-pressed="(\w+)"/g)].map(m=>m[1]),['false','false','true']);
  }
  assert.equal(titles.size,4);
});
