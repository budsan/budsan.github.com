const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const manifest = require('../tools/plates_manifest.json');

const quiz = path.join(__dirname, '..', '..', 'plates');
const plates = JSON.parse(JSON.stringify(vm.runInNewContext(fs.readFileSync(path.join(quiz, 'data.js'), 'utf8') + '\n;PLATES', {})));
const states = plates.filter((p) => p.state !== 'Puerto Rico');

test('the plates quiz shows the same WebP images as Repaso', () => {
  assert.deepStrictEqual(
    states.map((p) => p.img).sort(),
    manifest.map((m) => `../repaso/img/plates/orig/${m.name}.webp`).sort());
  assert.strictEqual(states.filter((p) => p.primary).length, 50);
});

test('every image the plates quiz points at exists', () => {
  for (const p of plates) {
    for (const url of [p.img, p.nameless, p.blurImg].filter(Boolean)) {
      assert.ok(fs.existsSync(path.join(quiz, url)), url);
    }
  }
});
