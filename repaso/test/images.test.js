const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repaso = path.join(__dirname, '..');
const repo = path.join(repaso, '..');
const out = path.join(repaso, 'img', 'plates');
const manifest = JSON.parse(fs.readFileSync(path.join(repaso, 'tools', 'plates_manifest.json'), 'utf8'));

const names = (dir) => fs.readdirSync(path.join(out, dir))
  .map((f) => { assert.ok(f.endsWith('.webp'), f); return f.slice(0, -5); })
  .sort();
const all = manifest.map((p) => p.name).sort();
const size = (file) => fs.statSync(file).size;

test('orig and blur have one WebP per manifest entry', () => {
  assert.deepStrictEqual(names('orig'), all);
  assert.deepStrictEqual(names('blur'), all);
});

test('nl covers the unedited plates that have a name-free source', () => {
  const nl = new Set(names('nl'));
  for (const name of nl) assert.ok(all.includes(name), name);
  for (const p of manifest) {
    const file = path.basename(p.source);
    if (p.edit || !p.source.startsWith('plates/img/')) continue;
    if (fs.existsSync(path.join(repo, 'plates', 'img', 'nl', file))) assert.ok(nl.has(p.name), p.name);
  }
});

test('no Puerto Rico images', () => {
  for (const dir of ['orig', 'nl', 'blur']) {
    for (const name of names(dir)) assert.doesNotMatch(name, /puerto.?rico/);
  }
});

test('images are WebP without metadata', () => {
  for (const dir of ['orig', 'nl', 'blur']) {
    for (const name of names(dir)) {
      const data = fs.readFileSync(path.join(out, dir, name + '.webp'));
      assert.strictEqual(data.toString('ascii', 0, 4), 'RIFF', name);
      assert.strictEqual(data.toString('ascii', 8, 12), 'WEBP', name);
      for (let i = 12; i + 8 <= data.length;) {
        const chunk = data.toString('ascii', i, i + 4);
        assert.ok(!['EXIF', 'XMP ', 'ICCP'].includes(chunk), `${dir}/${name} has ${chunk}`);
        const length = data.readUInt32LE(i + 4);
        i += 8 + length + (length % 2);
      }
    }
  }
});

test('the WebP plates weigh less than the JPG sources', () => {
  const total = (files) => files.reduce((sum, f) => sum + size(f), 0);
  const webp = total(manifest.map((p) => path.join(out, 'orig', p.name + '.webp')));
  const jpg = total(manifest.map((p) => path.join(repo, p.source)));
  assert.ok(webp < jpg, `${webp} >= ${jpg}`);
});

const generated = () => JSON.parse(fs.readFileSync(path.join(repaso, 'tools', 'generated.json'), 'utf8'));

test('every generated image is recorded for a manifest entry and exists', () => {
  for (const [name, folders] of Object.entries(generated())) {
    assert.ok(all.includes(name), name);
    for (const folder of folders) assert.ok(fs.existsSync(path.join(out, folder, name + '.webp')), `${folder}/${name}`);
  }
});

test('convert_images.py --force does not overwrite generated images', () => {
  const script = 'import json, convert_images as c; '
    + 'print(json.dumps([f"{folder}/{name}" for folder, name, *_ in c.plan(force=True)]))';
  const run = spawnSync('python', ['-B', '-c', script], { cwd: path.join(repaso, 'tools'), encoding: 'utf8' });
  assert.strictEqual(run.status, 0, run.stderr);
  const planned = new Set(JSON.parse(run.stdout));
  assert.ok(planned.has('orig/alabama'));
  for (const [name, folders] of Object.entries(generated())) {
    for (const folder of folders) assert.ok(!planned.has(`${folder}/${name}`), `${folder}/${name}`);
  }
});
