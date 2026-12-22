const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const tools = path.join(__dirname, '..', 'tools');

// Runs apply() with the record, the manifest and the output folder all in a temporary folder.
function apply(t, verdicts) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'repaso-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const record = JSON.stringify({ a: ['nl'], b: ['orig'] });
  fs.writeFileSync(path.join(dir, 'generated.json'), record);
  fs.writeFileSync(path.join(dir, 'plates_manifest.json'),
    JSON.stringify([{ name: 'a', source: 'unused' }, { name: 'b', source: 'unused' }]));
  if (verdicts) fs.writeFileSync(path.join(dir, 'verdicts.json'), JSON.stringify(verdicts));
  const script = [
    'import sys, pathlib, restore_images as r',
    'from PIL import Image',
    'd = pathlib.Path(sys.argv[1])',
    'r.TOOLS, r.OUT = d, d / "out"',
    '[(r.OUT / f).mkdir(parents=True) for f in ("orig", "blur", "nl")]',
    '(d / "restore").mkdir()',
    'Image.new("RGB", (60, 30)).save(d / "restore" / "a.v1.png")',
    'r.apply(d)',
  ].join('\n');
  const run = spawnSync('python', ['-B', '-c', script, dir], { cwd: tools, encoding: 'utf8' });
  return { run, record, after: fs.readFileSync(path.join(dir, 'generated.json'), 'utf8') };
}

test('restore_images.py --apply refuses to run without verdicts.json', (t) => {
  const { run, record, after } = apply(t, null);
  assert.notStrictEqual(run.status, 0);
  assert.match(run.stderr, /verdicts\.json/);
  assert.strictEqual(after, record);
});

test('restore_images.py --apply merges with the existing record', (t) => {
  const { run, after } = apply(t, { restore: { a: 1 } });
  assert.strictEqual(run.status, 0, run.stderr);
  assert.deepStrictEqual(JSON.parse(after), { a: ['blur', 'nl', 'orig'], b: ['orig'] });
});
