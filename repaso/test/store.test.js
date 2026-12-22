const test = require('node:test');
const assert = require('node:assert');
const { create, describe } = require('../js/store.js');

const KEY = 'repaso-data';

function fakeStorage(initial) {
  const items = new Map(initial === undefined ? [] : [[KEY, initial]]);
  return {
    failRead: false,
    failWrite: false,
    getItem(k) {
      if (this.failRead) throw new Error('SecurityError');
      return items.has(k) ? items.get(k) : null;
    },
    setItem(k, v) {
      if (this.failWrite) throw new Error('QuotaExceededError');
      items.set(k, String(v));
    },
    raw: () => items.get(KEY),
  };
}

const empty = () => ({
  version: 1,
  decks: [],
  settings: { newPerDay: 10 },
  cards: {},
  day: { key: null, introduced: [], extra: 0, pending: [] },
});

const state = () => ({
  s: 3.173, d: 5.28, due: '2026-12-25', last: '2026-12-22', reps: 1, lapses: 0, seen: { e1: 1766400000000 },
});

function filled() {
  const data = empty();
  data.decks = ['falacias'];
  data.settings.newPerDay = 5;
  data.cards = { 'falacias/ad-hominem': state() };
  data.day = { key: '2026-12-22', introduced: ['falacias/ad-hominem'], extra: 10, pending: ['falacias/ad-hominem'] };
  return data;
}

test('module attaches to Repaso', () => {
  assert.strictEqual(globalThis.Repaso.store.create, create);
});

test('empty storage gives defaults', () => {
  const store = create(fakeStorage());
  assert.strictEqual(store.status, 'ok');
  assert.deepStrictEqual(store.data, empty());
});

test('saved data is there for a new store', () => {
  const storage = fakeStorage();
  const store = create(storage);
  Object.assign(store.data, filled());
  assert.strictEqual(store.save(), true);
  assert.deepStrictEqual(create(storage).data, filled());
});

test('export then import into another store gives identical data, and saves it', () => {
  const a = create(fakeStorage());
  Object.assign(a.data, filled());
  const storage = fakeStorage();
  const b = create(storage);
  assert.deepStrictEqual(b.import(a.export()), { ok: true });
  assert.deepStrictEqual(b.data, a.data);
  assert.deepStrictEqual(JSON.parse(storage.raw()), a.data);
});

const withChange = (change) => {
  const data = filled();
  change(data);
  return JSON.stringify(data);
};

const invalid = {
  'not JSON': 'hola',
  'empty object': '{}',
  'null': 'null',
  'unknown version': '{"version":99}',
  'full data with unknown version': withChange((d) => { d.version = 99; }),
  'cards not an object': withChange((d) => { d.cards = 'x'; }),
  'cards an array': withChange((d) => { d.cards = []; }),
  'card is null': withChange((d) => { d.cards.x = null; }),
  'card without s': withChange((d) => { delete d.cards['falacias/ad-hominem'].s; }),
  'card with zero s': withChange((d) => { d.cards['falacias/ad-hominem'].s = 0; }),
  'card with bad date': withChange((d) => { d.cards['falacias/ad-hominem'].due = 'soon'; }),
  'card without seen': withChange((d) => { delete d.cards['falacias/ad-hominem'].seen; }),
  'negative newPerDay': withChange((d) => { d.settings.newPerDay = -1; }),
  'decks not strings': withChange((d) => { d.decks = [1]; }),
  'no day': withChange((d) => { delete d.day; }),
  'pending not an array': withChange((d) => { d.day.pending = {}; }),
  'bad day key': withChange((d) => { d.day.key = 5; }),
};

for (const [name, text] of Object.entries(invalid)) {
  test(`import rejects ${name} and changes nothing`, () => {
    const saved = JSON.stringify(filled());
    const storage = fakeStorage(saved);
    const store = create(storage);
    const result = store.import(text);
    assert.strictEqual(result.ok, false);
    assert.ok(result.error);
    assert.deepStrictEqual(store.data, filled());
    assert.strictEqual(storage.raw(), saved);
    assert.strictEqual(store.status, 'ok');
  });
}

for (const [name, text] of [['broken JSON', '{"version":1,'], ['a foreign shape', '{"version":99}'], ['an empty string', '']]) {
  test(`stored ${name} is corrupt and never overwritten by save`, () => {
    const storage = fakeStorage(text);
    const store = create(storage);
    assert.strictEqual(store.status, 'corrupt');
    assert.deepStrictEqual(store.data, empty());
    assert.strictEqual(store.save(), false);
    assert.strictEqual(store.status, 'corrupt');
    assert.strictEqual(storage.raw(), text);
    assert.strictEqual(store.export(), text);
  });
}

test('a failed import keeps the corrupt text', () => {
  const storage = fakeStorage('{oops');
  const store = create(storage);
  store.import('hola');
  store.save();
  assert.strictEqual(store.status, 'corrupt');
  assert.strictEqual(storage.raw(), '{oops');
});

test('import and reset recover from corrupt data', () => {
  for (const recover of [(s) => s.import(JSON.stringify(filled())), (s) => s.reset()]) {
    const storage = fakeStorage('{oops');
    const store = create(storage);
    recover(store);
    assert.strictEqual(store.status, 'ok');
    assert.deepStrictEqual(JSON.parse(storage.raw()), store.data);
    assert.strictEqual(store.save(), true);
  }
});

test('reset writes the defaults', () => {
  const storage = fakeStorage(JSON.stringify(filled()));
  const store = create(storage);
  store.reset();
  assert.deepStrictEqual(store.data, empty());
  assert.deepStrictEqual(JSON.parse(storage.raw()), empty());
});

test('full storage: save reports it, data stays usable, and a later save recovers', () => {
  const storage = fakeStorage();
  const store = create(storage);
  storage.failWrite = true;
  store.data.decks.push('falacias');
  assert.strictEqual(store.save(), false);
  assert.strictEqual(store.status, 'unwritable');
  store.reload();
  assert.deepStrictEqual(store.data.decks, ['falacias']);
  storage.failWrite = false;
  assert.strictEqual(store.save(), true);
  assert.strictEqual(store.status, 'ok');
});

test('import on full storage keeps the data in memory and says unwritable', () => {
  const storage = fakeStorage();
  const store = create(storage);
  storage.failWrite = true;
  assert.deepStrictEqual(store.import(JSON.stringify(filled())), { ok: true });
  assert.deepStrictEqual(store.data, filled());
  assert.strictEqual(store.status, 'unwritable');
});

test('blocked read: usable, and never overwrites what it could not read', () => {
  const saved = JSON.stringify(filled());
  const storage = fakeStorage(saved);
  storage.failRead = true;
  const store = create(storage);
  assert.strictEqual(store.status, 'unwritable');
  assert.deepStrictEqual(store.data, empty());
  storage.failRead = false;
  assert.strictEqual(store.save(), false);
  assert.strictEqual(storage.raw(), saved);
  store.reload();
  assert.strictEqual(store.status, 'ok');
  assert.deepStrictEqual(store.data, filled());
});

test('a failing reload keeps the data in memory', () => {
  const storage = fakeStorage(JSON.stringify(filled()));
  const store = create(storage);
  storage.failRead = true;
  store.reload();
  assert.strictEqual(store.status, 'unwritable');
  assert.deepStrictEqual(store.data, filled());
});

test('reload picks up what another tab saved', () => {
  const storage = fakeStorage();
  const a = create(storage);
  const b = create(storage);
  Object.assign(b.data, filled());
  b.save();
  a.reload();
  assert.deepStrictEqual(a.data, filled());
});

test('no storage at all does not throw', () => {
  const store = create(null);
  assert.strictEqual(store.status, 'unwritable');
  assert.strictEqual(store.save(), false);
  assert.deepStrictEqual(store.data, empty());
});

// A store that has read `filled()`, then lost access to storage.
function blockedAfterReading() {
  const saved = JSON.stringify(filled());
  const storage = fakeStorage(saved);
  const store = create(storage);
  storage.failRead = true;
  store.reload();
  return { saved, storage, store };
}

for (const retry of ['save', 'reload']) {
  test(`changes made while blocked are written by the next ${retry}() when storage is unchanged`, () => {
    const { storage, store } = blockedAfterReading();
    store.data.decks.push('placas');
    assert.strictEqual(store.save(), false);
    storage.failRead = false;
    store[retry]();
    assert.strictEqual(store.status, 'ok');
    assert.deepStrictEqual(store.data.decks, ['falacias', 'placas']);
    assert.deepStrictEqual(JSON.parse(storage.raw()), store.data);
  });

  test(`changes made while blocked: ${retry}() overwrites nothing if storage changed meanwhile`, () => {
    const { storage, store } = blockedAfterReading();
    store.data.decks.push('placas');
    store.save();
    storage.failRead = false;
    const other = JSON.stringify(empty());
    storage.setItem(KEY, other);
    for (const call of [retry, 'save', 'reload', 'save']) {
      store[call]();
      assert.notStrictEqual(store.status, 'ok');
      assert.deepStrictEqual(store.data.decks, ['falacias', 'placas']);
      assert.strictEqual(storage.raw(), other);
    }
    assert.deepStrictEqual(JSON.parse(store.export()), store.data);
    store.reset();
    assert.strictEqual(store.status, 'ok');
    assert.deepStrictEqual(JSON.parse(storage.raw()), empty());
  });
}

test('reload keeps blocked changes even if save() was never called', () => {
  const { storage, store } = blockedAfterReading();
  store.data.decks.push('placas');
  storage.failRead = false;
  store.reload();
  assert.deepStrictEqual(store.data.decks, ['falacias', 'placas']);
  assert.deepStrictEqual(JSON.parse(storage.raw()), store.data);
});

test('blocked with no changes: reload picks up what another tab saved', () => {
  const { storage, store } = blockedAfterReading();
  storage.failRead = false;
  storage.setItem(KEY, JSON.stringify(empty()));
  store.reload();
  assert.strictEqual(store.status, 'ok');
  assert.deepStrictEqual(store.data, empty());
});

for (const retry of ['save', 'reload']) {
  test(`never read, then changed: ${retry}() keeps both the memory and the stored data`, () => {
    const saved = JSON.stringify(filled());
    const storage = fakeStorage(saved);
    storage.failRead = true;
    const store = create(storage);
    store.data.decks.push('placas');
    store.save();
    storage.failRead = false;
    for (const call of [retry, 'reload', 'save']) {
      store[call]();
      assert.notStrictEqual(store.status, 'ok');
      assert.deepStrictEqual(store.data.decks, ['placas']);
      assert.strictEqual(storage.raw(), saved);
    }
    assert.deepStrictEqual(store.import(saved), { ok: true });
    assert.strictEqual(store.status, 'ok');
  });

  test(`never read, then changed, nothing stored: ${retry}() writes the changes`, () => {
    const storage = fakeStorage();
    storage.failRead = true;
    const store = create(storage);
    store.data.decks.push('placas');
    store.save();
    storage.failRead = false;
    store[retry]();
    assert.strictEqual(store.status, 'ok');
    assert.deepStrictEqual(JSON.parse(storage.raw()).decks, ['placas']);
  });
}

test('after a failed write, data saved elsewhere is not overwritten', () => {
  const storage = fakeStorage(JSON.stringify(filled()));
  const store = create(storage);
  storage.failWrite = true;
  store.data.decks.push('placas');
  store.save();
  storage.failWrite = false;
  const other = JSON.stringify(empty());
  storage.setItem(KEY, other);
  assert.strictEqual(store.save(), false);
  assert.strictEqual(store.status, 'unwritable');
  assert.strictEqual(storage.raw(), other);
});

test('an import that could not be written is written by a later save', () => {
  const storage = fakeStorage('{oops');
  const store = create(storage);
  storage.failWrite = true;
  store.import(JSON.stringify(filled()));
  storage.failWrite = false;
  assert.strictEqual(store.save(), true);
  assert.deepStrictEqual(JSON.parse(storage.raw()), filled());
});

const withS = (s) => withChange((d) => { d.cards['falacias/ad-hominem'].s = s; });

for (const s of [0.001, 36500]) {
  test(`import accepts s = ${s}`, () => {
    assert.deepStrictEqual(create(fakeStorage()).import(withS(s)), { ok: true });
  });
}

for (const s of [1e-17, 0.000999, 36500.1, 5e6, 1e9]) {
  test(`import rejects s = ${s}`, () => {
    assert.strictEqual(create(fakeStorage()).import(withS(s)).ok, false);
  });
}

test('a store that has not reloaded does not overwrite what another one saved', () => {
  const storage = fakeStorage();
  const a = create(storage);
  const b = create(storage);
  b.data.cards = { 'falacias/ad-hominem': state() };
  assert.strictEqual(b.save(), true);
  a.data.settings.newPerDay = 3;
  assert.strictEqual(a.save(), false);
  assert.strictEqual(a.status, 'unwritable');
  assert.strictEqual(a.data.settings.newPerDay, 3);
  assert.deepStrictEqual(create(storage).data.cards, b.data.cards);
});

test('a single store keeps saving, also after import and reset', () => {
  const storage = fakeStorage();
  const store = create(storage);
  for (const replace of [() => store.import(JSON.stringify(filled())), () => store.reset()]) {
    for (const n of [1, 2]) {
      store.data.settings.newPerDay = n;
      assert.strictEqual(store.save(), true);
    }
    replace();
    assert.strictEqual(store.save(), true);
  }
});

test('import and storage clamp newPerDay to the maximum', () => {
  const text = withChange((d) => { d.settings.newPerDay = 5000; });
  const store = create(fakeStorage());
  assert.deepStrictEqual(store.import(text), { ok: true });
  assert.strictEqual(store.data.settings.newPerDay, 200);
  assert.strictEqual(create(fakeStorage(text)).data.settings.newPerDay, 200);
});

for (const date of ['2026-02-31', '2026-04-31', '2027-02-29', '2026-13-01']) {
  test(`import rejects the impossible date ${date}`, () => {
    const text = withChange((d) => { d.cards['falacias/ad-hominem'].due = date; });
    assert.strictEqual(create(fakeStorage()).import(text).ok, false);
  });
}

test('import accepts a leap day', () => {
  const text = withChange((d) => { d.cards['falacias/ad-hominem'].due = '2028-02-29'; });
  assert.deepStrictEqual(create(fakeStorage()).import(text), { ok: true });
});

test('describe says how many decks and cards the data holds', () => {
  assert.strictEqual(describe(empty()), '0 mazos y 0 tarjetas con progreso');
  assert.strictEqual(describe(filled()), '1 mazo y 1 tarjeta con progreso');
});
