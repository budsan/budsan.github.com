const test = require('node:test');
const assert = require('node:assert');
const { dayKey, daysBetween, review } = require('../js/fsrs.js');

const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-4, `${actual} != ${expected}`);

test('module attaches to Repaso.fsrs', () => {
  assert.strictEqual(globalThis.Repaso.fsrs.review, review);
});

test('first review, good', () => {
  const g = review(null, true, '2026-01-10');
  near(g.s, 3.173);
  near(g.d, 5.28243);
  assert.strictEqual(g.due, '2026-01-13');
  assert.strictEqual(g.last, '2026-01-10');
  assert.strictEqual(g.reps, 1);
  assert.strictEqual(g.lapses, 0);
});

test('first review, again', () => {
  const a = review(null, false, '2026-01-10');
  near(a.s, 0.40255);
  near(a.d, 7.1949);
  assert.strictEqual(a.due, '2026-01-11');
  assert.strictEqual(a.reps, 1);
  assert.strictEqual(a.lapses, 1);
});

test('second review on time, good', () => {
  const n = review(review(null, true, '2026-01-10'), true, '2026-01-13');
  near(n.s, 10.73893);
  near(n.d, 5.27297);
  assert.strictEqual(n.due, '2026-01-24');
  assert.strictEqual(n.last, '2026-01-13');
  assert.strictEqual(n.reps, 2);
  assert.strictEqual(n.lapses, 0);
});

test('second review on time, again', () => {
  const n = review(review(null, true, '2026-01-10'), false, '2026-01-13');
  near(n.s, 1.05556);
  near(n.d, 6.79693);
  assert.strictEqual(n.due, '2026-01-14');
  assert.strictEqual(n.reps, 2);
  assert.strictEqual(n.lapses, 1);
});

test('review does not mutate the input state', () => {
  const g = review(null, true, '2026-01-10');
  const copy = { ...g };
  review(g, false, '2026-01-13');
  assert.deepStrictEqual(g, copy);
});

test('clock moved backwards does not shrink stability', () => {
  const g = review(null, true, '2026-01-10');
  const n = review(g, true, '2026-01-05');
  assert.ok(Number.isFinite(n.s));
  assert.ok(n.s >= g.s);
});

test('dayKey rolls over at 04:00 local', () => {
  assert.strictEqual(dayKey(new Date(2026, 0, 2, 3, 59)), '2026-01-01');
  assert.strictEqual(dayKey(new Date(2026, 0, 2, 4, 0)), '2026-01-02');
});

test('daysBetween counts calendar days across a DST change', () => {
  assert.strictEqual(daysBetween('2026-03-28', '2026-03-30'), 2);
});

const stateWith = (s) => ({ s, d: 5, due: '2026-01-10', last: '2026-01-10', reps: 1, lapses: 0 });

test('stability never exceeds 36500 days', () => {
  for (const s of [36500, 36499, 1e9]) {
    const n = review(stateWith(s), true, '2027-01-10');
    assert.strictEqual(n.s, 36500);
    assert.match(n.due, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('stability never goes below 0.001', () => {
  for (const s of [0.001, 1e-17]) {
    const n = review(stateWith(s), false, '2026-01-10');
    assert.strictEqual(n.s, 0.001);
    assert.strictEqual(n.due, '2026-01-11');
  }
});
