const test = require('node:test');
const assert = require('node:assert');
const queue = require('../js/queue.js');
const storeApi = require('../js/store.js');
const fsrs = require('../js/fsrs.js');
const answers = require('../js/answers.js');

const TODAY = '2026-03-01';
const TOMORROW = '2026-03-02';
const rng = () => 0;

function memory() {
  const map = new Map();
  return {
    writes: 0,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem(k, v) { this.writes++; map.set(k, v); },
  };
}

// names are the main answers, so also the groups
function deckOf(id, names, variants = ['v1']) {
  return {
    id,
    cards: names.map((name, i) => ({
      id: 'c' + i, answers: [name], variants: variants.map((v) => ({ id: v })),
    })),
  };
}
const names = (n, prefix = 'name') => Array.from({ length: n }, (_, i) => prefix + ' ' + i);

function catalogOf(...decks) {
  return {
    deck: (id) => decks.find((d) => d.id === id),
    card(key) {
      const [deckId, cardId] = key.split('/');
      const deck = this.deck(deckId);
      return deck && deck.cards.find((c) => c.id === cardId);
    },
  };
}

function setup(...decks) {
  const storage = memory();
  const store = storeApi.create(storage);
  store.data.decks = decks.map((d) => d.id);
  store.save();
  let clock = 1000;
  const catalog = catalogOf(...decks);
  const s = {
    storage, store, catalog,
    tick: () => ++clock,
    counts: (day = TODAY) => queue.counts(store, catalog, day),
    next: (day = TODAY, lastGroup = null, random = rng) =>
      queue.next(store, catalog, day, lastGroup, random),
    answer: (item, ok, day = TODAY) => queue.answer(store, item, ok, day, s.tick()),
  };
  return s;
}

const group = (item) => answers.norm(item.card.answers[0]);
const state = (s, key) => {
  const { seen, ...rest } = s.store.data.cards[key];
  return rest;
};

// answers everything as correct and returns the items in order
function drain(s, day = TODAY, random = rng) {
  const items = [];
  let last = null;
  for (let item; (item = s.next(day, last, random)); last = group(item)) {
    items.push(item);
    s.answer(item, true, day);
    assert.ok(items.length < 500, 'the session does not end');
  }
  return items;
}

test('ten new cards a day, more on request', () => {
  const s = setup(deckOf('a', names(25)));
  assert.deepStrictEqual(s.counts(), { reviews: 0, news: 10, pending: 0 });
  queue.addExtra(s.store, TODAY);
  assert.strictEqual(s.counts().news, 20);
  assert.strictEqual(drain(s).length, 20);
  assert.strictEqual(s.counts().news, 0);
  assert.strictEqual(s.counts(TOMORROW).news, 5);
});

test('extra asked on a new day is not lost with the previous day', () => {
  const s = setup(deckOf('a', names(40)));
  drain(s);
  queue.addExtra(s.store, TOMORROW, 5);
  assert.strictEqual(s.store.data.day.key, TOMORROW);
  assert.strictEqual(s.counts(TOMORROW).news, 15);
  assert.strictEqual(storeApi.create(s.storage).data.day.extra, 5);
});

test('extra gives new cards even after the daily number was lowered', () => {
  const s = setup(deckOf('a', names(40)));
  drain(s);
  s.store.data.settings.newPerDay = 3;
  assert.strictEqual(s.counts().news, 0);
  queue.addExtra(s.store, TODAY);
  assert.strictEqual(s.counts().news, 10);
  queue.addExtra(s.store, TODAY);
  assert.strictEqual(s.counts().news, 20);
});

test('reading the queue writes nothing', () => {
  const s = setup(deckOf('a', names(3)));
  s.answer(s.next(), true);
  const before = s.storage.writes;
  s.counts(TOMORROW);
  s.next(TOMORROW);
  assert.strictEqual(s.storage.writes, before);
});

test('new cards take turns between decks', () => {
  const s = setup(deckOf('a', names(20, 'a')), deckOf('b', names(20, 'b')));
  const items = drain(s);
  assert.deepStrictEqual(items.map((i) => i.deck.id), 'ab'.repeat(5).split(''));
  assert.ok(items.every((i) => i.isNew && !i.isPending));
});

test('a group is not introduced twice on the same day', () => {
  const s = setup(deckOf('a', names(8)), deckOf('b', names(8)));
  assert.strictEqual(s.counts().news, 8);
  const groups = drain(s).map(group);
  assert.strictEqual(groups.length, 8);
  assert.strictEqual(new Set(groups).size, 8);
  assert.strictEqual(s.counts(TOMORROW).news, 8);
});

test('the same group does not come twice in a row when there is an alternative', () => {
  const s = setup(deckOf('a', names(3)));
  for (const r of [0, 0.5, 0.999]) {
    for (let i = 0; i < 3; i++) {
      const item = s.next(TODAY, 'name ' + i, () => r);
      assert.notStrictEqual(group(item), 'name ' + i);
    }
  }
  const only = setup(deckOf('a', names(1)));
  assert.strictEqual(group(only.next(TODAY, 'name 0')), 'name 0');
});

test('reviews and new cards are mixed', () => {
  const s = setup(deckOf('a', names(20)));
  drain(s);
  const items = [];
  const values = [0.9, 0.1, 0.7, 0.3, 0.5];
  let i = 0;
  const random = () => values[i++ % values.length];
  items.push(...drain(s, '2026-04-01', random));
  const kinds = items.map((item) => (item.isNew ? 'n' : 'r')).join('');
  assert.strictEqual(items.length, 20);
  assert.match(kinds, /nr+n/);
});

test('a failed card returns today, counts once, and leaves when answered', () => {
  const s = setup(deckOf('a', names(1)));
  s.answer(s.next(), false);
  assert.strictEqual(s.store.data.cards['a/c0'].lapses, 1);
  assert.deepStrictEqual(s.counts(), { reviews: 0, news: 0, pending: 1 });
  const failed = state(s, 'a/c0');

  const again = s.next(TODAY, 'name 0');
  assert.strictEqual(again.key, 'a/c0');
  assert.strictEqual(again.isPending, true);
  assert.strictEqual(again.isNew, false);
  s.answer(again, false);
  assert.deepStrictEqual(state(s, 'a/c0'), failed);
  assert.strictEqual(s.counts().pending, 1);

  s.answer(s.next(), true);
  assert.deepStrictEqual(state(s, 'a/c0'), failed);
  assert.strictEqual(failed.due, TOMORROW);
  assert.strictEqual(s.counts().pending, 0);
  assert.strictEqual(s.next(), null);
});

test('a pending card waits for three other cards', () => {
  const s = setup(deckOf('a', names(8)));
  const first = s.next();
  s.answer(first, false);
  const keys = [];
  for (let i = 0; i < 4; i++) {
    const item = s.next();
    keys.push(item.key);
    s.answer(item, true);
  }
  assert.strictEqual(keys.indexOf(first.key), 3);
});

test('override turns a new failure into a success', () => {
  const s = setup(deckOf('a', names(2)));
  const item = s.next();
  queue.override(s.store, s.answer(item, false));
  const { seen, ...saved } = s.store.data.cards[item.key];
  assert.deepStrictEqual(saved, fsrs.review(null, true, TODAY));
  assert.deepStrictEqual(Object.keys(seen), ['v1']);
  assert.strictEqual(s.counts().pending, 0);
  assert.strictEqual(s.counts().news, 1);
  const again = storeApi.create(s.storage);
  assert.deepStrictEqual(again.data, s.store.data);
});

test('override of a failed review keeps the earlier history', () => {
  const s = setup(deckOf('a', names(1)));
  s.answer(s.next(), true);
  const before = state(s, 'a/c0');
  const day = before.due;
  queue.override(s.store, s.answer(s.next(day), false, day));
  assert.deepStrictEqual(state(s, 'a/c0'), fsrs.review(before, true, day));
  assert.strictEqual(s.counts(day).pending, 0);
});

test('override of a failed retry only clears the pending card', () => {
  const s = setup(deckOf('a', names(1)));
  s.answer(s.next(), false);
  const failed = state(s, 'a/c0');
  queue.override(s.store, s.answer(s.next(), false));
  assert.deepStrictEqual(state(s, 'a/c0'), failed);
  assert.strictEqual(s.counts().pending, 0);
});

test('override of a retry on a later day schedules the card again too', () => {
  const s = setup(deckOf('a', names(1)));
  s.answer(s.next(), false);
  const failed = state(s, 'a/c0');
  const later = '2026-03-31';
  queue.override(s.store, s.answer(s.next(later), false, later));
  assert.deepStrictEqual(state(s, 'a/c0'), { ...failed, due: '2026-04-01', last: later });
  assert.deepStrictEqual(s.counts(later), { reviews: 0, news: 0, pending: 0 });
});

test('after 30 days every due card counts', () => {
  const s = setup(deckOf('a', names(10)));
  drain(s);
  assert.deepStrictEqual(s.counts('2026-03-31'), { reviews: 10, news: 0, pending: 0 });
});

test('a failed card stays pending on later days until it is answered', () => {
  const s = setup(deckOf('a', names(1)));
  s.answer(s.next(), false);
  const failed = state(s, 'a/c0');
  const later = '2026-03-31';
  assert.deepStrictEqual(s.counts(later), { reviews: 0, news: 0, pending: 1 });
  const item = s.next(later);
  assert.strictEqual(item.isPending, true);
  s.answer(item, false, later);
  assert.deepStrictEqual(state(s, 'a/c0'), failed);
  assert.deepStrictEqual(s.store.data.day, { key: later, introduced: [], extra: 0, pending: ['a/c0'] });
  queue.addExtra(s.store, '2026-04-01');
  assert.deepStrictEqual(s.store.data.day.pending, ['a/c0']);
  s.answer(s.next('2026-04-01'), true, '2026-04-01');
  // same stability and difficulty, scheduled again from the day it was answered
  assert.deepStrictEqual(state(s, 'a/c0'), { ...failed, due: '2026-04-02', last: '2026-04-01' });
  assert.deepStrictEqual(s.counts('2026-04-01'), { reviews: 0, news: 0, pending: 0 });
});

test('progress of missing cards and removed decks is ignored, and comes back', () => {
  const s = setup(deckOf('a', names(3)), deckOf('b', names(3, 'b')));
  drain(s);
  s.answer({ key: 'b/c0', variant: { id: 'v1' } }, false);
  s.store.data.cards['a/gone'] = { ...s.store.data.cards['a/c0'] };
  s.store.data.cards['gone/c0'] = { ...s.store.data.cards['a/c0'] };
  s.store.data.day.pending.push('gone/c0', 'a/gone');
  s.store.data.day.introduced.push('gone/c1');
  s.store.data.decks = ['a', 'gone'];
  assert.deepStrictEqual(s.counts(), { reviews: 0, news: 0, pending: 0 });
  assert.strictEqual(s.next(), null);
  assert.strictEqual(s.counts('2026-04-01').reviews, 3);
  assert.strictEqual(s.counts('2026-04-01').pending, 0);
  s.store.data.decks = ['a', 'b'];
  assert.strictEqual(s.counts().pending, 1);
  assert.deepStrictEqual(s.counts('2026-04-01'), { reviews: 5, news: 0, pending: 1 });
});

test('variants rotate', () => {
  const s = setup(deckOf('a', names(1), ['x', 'y']));
  let day = TODAY;
  const used = [];
  for (let i = 0; i < 4; i++) {
    const item = s.next(day);
    used.push(item.variant.id);
    s.answer(item, true, day);
    day = s.store.data.cards['a/c0'].due;
  }
  assert.deepStrictEqual(used, ['x', 'y', 'x', 'y']);
});

test('pending cards survive a new Store over the same storage', () => {
  const s = setup(deckOf('a', names(2)));
  const item = s.next();
  s.answer(item, false);
  const reopened = storeApi.create(s.storage);
  assert.strictEqual(queue.counts(reopened, s.catalog, TODAY).pending, 1);
  assert.deepStrictEqual(reopened.data.day.pending, [item.key]);
});

test('next leaves out skipped cards, also pending ones, until none is left', () => {
  const s = setup(deckOf('a', names(3)));
  const skip = new Set();
  const nextKey = () => {
    const item = queue.next(s.store, s.catalog, TODAY, null, rng, skip);
    return item && item.key;
  };
  s.answer(s.next(), false); // a/c0 is now pending
  const seen = [];
  for (let key = nextKey(); key && seen.length < 10; key = nextKey()) {
    seen.push(key);
    skip.add(key);
  }
  assert.deepStrictEqual([...seen].sort(), ['a/c0', 'a/c1', 'a/c2']);
  assert.ok(s.next(), 'without skip the cards are still there');
});

test('a skipped new card does not use up the daily ration', () => {
  const s = setup(deckOf('a', names(3)));
  s.store.data.settings.newPerDay = 1;
  const first = s.next();
  const other = queue.next(s.store, s.catalog, TODAY, null, rng, new Set([first.key]));
  assert.ok(other);
  assert.notStrictEqual(other.key, first.key);
});
