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
