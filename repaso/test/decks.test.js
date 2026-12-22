const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const catalog = require('../js/catalog.js');
const { norm } = require('../js/answers.js');
require('../decks/falacias.js');

const root = path.join(__dirname, '..');
const falacias = () => {
  const deck = catalog.deck('falacias');
  assert.ok(deck, 'falacias is registered');
  return deck;
};
const source = () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, '..', 'falacias', 'data.js'), 'utf8'), { window });
  return window;
};

test('falacias is registered with 22 Spanish cards', () => {
  const deck = falacias();
  assert.strictEqual(deck.lang, 'es');
  assert.ok(deck.title && deck.description);
  assert.strictEqual(deck.cards.length, 22);
});

test('falacias has one variant per entry of the quiz', () => {
  const variants = falacias().cards.flatMap((c) => c.variants);
  assert.strictEqual(variants.length, 66);
  assert.strictEqual(variants.length, source().ENTRADAS.length);
  for (const v of variants) {
    assert.ok(v.q.text);
    assert.deepStrictEqual(v.explain.map((b) => b.type), ['text']);
    assert.ok(v.explain[0].text);
  }
});

test('no label is shared by two falacias', () => {
  const owner = new Map();
  const shared = [];
  for (const card of falacias().cards) {
    for (const label of [...card.answers, ...(card.accepted || []), ...(card.hidden || [])]) {
      const k = norm(label);
      if (owner.has(k) && owner.get(k) !== card.id) shared.push([label, owner.get(k), card.id]);
      owner.set(k, card.id);
    }
  }
  assert.deepStrictEqual(shared, []);
});

test('every confuse id exists in its deck', () => {
  const ids = new Set(falacias().cards.map((c) => c.id));
  for (const card of falacias().cards) {
    for (const id of card.confuse || []) assert.ok(ids.has(id), `${card.id} -> ${id}`);
  }
});

test('estereotipo is accepted but is not an answer', () => {
  const card = catalog.card('falacias/generalizacion');
  assert.ok(card.accepted.includes('estereotipo'));
  assert.ok(!card.answers.includes('estereotipo'));
});

test('each card keeps its original name, definition, trivia and Wikipedia link', () => {
  for (const card of falacias().cards) {
    assert.ok(card.info.def, card.id);
    assert.match(card.info.lines[0], /^Nombre original \([^)]+\): ./);
    assert.ok(card.info.trivia.length, card.id);
    assert.strictEqual(card.info.links[0].label, 'Wikipedia');
    assert.match(card.info.links[0].url, /^https:\/\/es\.wikipedia\.org\/wiki\//);
  }
});

test('deck files do not point outside repaso', () => {
  const dir = path.join(root, 'decks');
  for (const file of fs.readdirSync(dir)) {
    assert.ok(!fs.readFileSync(path.join(dir, file), 'utf8').includes('../'), file);
  }
});
