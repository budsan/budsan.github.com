const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const repo = path.join(__dirname, '..', '..');
const manifest = () => JSON.parse(fs.readFileSync(path.join(repo, 'repaso', 'tools', 'plates_manifest.json'), 'utf8'));

test('manifest has 50 states with exactly one primary each', () => {
  const primaries = new Map();
  for (const p of manifest()) primaries.set(p.state, (primaries.get(p.state) || 0) + (p.primary ? 1 : 0));
  assert.strictEqual(primaries.size, 50);
  for (const [state, n] of primaries) assert.strictEqual(n, 1, state);
});

test('manifest names are unique', () => {
  const names = manifest().map((p) => p.name);
  assert.strictEqual(new Set(names).size, names.length);
});

test('manifest sources exist and every entry is credited', () => {
  for (const p of manifest()) {
    assert.match(p.source, /^(plates\/img|repaso\/tools\/sources)\/[a-z0-9-]+\.jpg$/, p.name);
    assert.ok(fs.statSync(path.join(repo, p.source)).size > 0, p.source);
    assert.ok(typeof p.credit === 'string' && p.credit.trim(), p.name);
    assert.ok(!p.credit.includes('Blurred image'), p.name);
    assert.strictEqual(typeof p.primary, 'boolean', p.name);
    assert.strictEqual(typeof p.restore, 'boolean', p.name);
    assert.ok(p.edit === null || (typeof p.edit === 'string' && p.edit), p.name);
  }
});

test('manifest excludes Puerto Rico', () => {
  for (const p of manifest()) assert.doesNotMatch(p.name + p.state + p.source, /puerto.?rico/i);
});
