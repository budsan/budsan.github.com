const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const catalog = require('../js/catalog.js');
const answers = require('../js/answers.js');
require('../decks/falacias.js');
require('../decks/placas-data.js');
require('../decks/placas.js');

const { norm } = answers;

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

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'plates_manifest.json'), 'utf8'));
const PLATE_DECKS = ['placas-sin-nombre', 'placas-borrosas'];
const plateDeck = (id) => {
  const deck = catalog.deck(id);
  assert.ok(deck, id + ' is registered');
  return deck;
};
const hasFile = (dir, name) => fs.existsSync(path.join(root, 'img', 'plates', dir, name + '.webp'));
const idOf = (state) => state.toLowerCase().replace(/ /g, '-');
const inState = (state) => manifest.filter((p) => p.state === state)
  .sort((a, b) => b.primary - a.primary);

test('both plate decks have the same 50 cards', () => {
  const ids = PLATE_DECKS.map((id) => plateDeck(id).cards.map((c) => c.id));
  assert.strictEqual(ids[0].length, 50);
  assert.deepStrictEqual(ids[0], ids[1]);
  assert.deepStrictEqual([...ids[0]].sort(), [...new Set(manifest.map((p) => idOf(p.state)))].sort());
  for (const id of PLATE_DECKS) {
    const deck = plateDeck(id);
    assert.strictEqual(deck.lang, 'en');
    assert.ok(deck.title && deck.description);
    for (const card of deck.cards) assert.strictEqual(idOf(card.answers[0]), card.id);
  }
});

test('the blurred deck has one variant per manifest entry, primary first', () => {
  for (const card of plateDeck('placas-borrosas').cards) {
    const entries = inState(card.answers[0]);
    assert.deepStrictEqual(card.variants.map((v) => v.id), entries.map((p) => p.name));
    for (const v of card.variants) assert.strictEqual(v.q.img, `img/plates/blur/${v.id}.webp`);
  }
});

// a state with no name-free image yet shows its primary plate blurred
test('the name-free deck has a variant for each name-free file present', () => {
  for (const card of plateDeck('placas-sin-nombre').cards) {
    const entries = inState(card.answers[0]);
    const free = entries.filter((p) => hasFile('nl', p.name));
    const expected = free.length
      ? free.map((p) => [p.name, `img/plates/nl/${p.name}.webp`])
      : [[entries[0].name, `img/plates/blur/${entries[0].name}.webp`]];
    assert.deepStrictEqual(card.variants.map((v) => [v.id, v.q.img]), expected, card.id);
  }
});

test('every plate image exists and every original is credited', () => {
  for (const id of PLATE_DECKS) {
    for (const card of plateDeck(id).cards) {
      for (const v of card.variants) {
        const entry = manifest.find((p) => p.name === v.id);
        const images = v.explain.filter((b) => b.type === 'img');
        assert.deepStrictEqual(images.map((b) => b.src), [`img/plates/orig/${v.id}.webp`]);
        assert.strictEqual(images[0].credit, entry.credit);
        assert.deepStrictEqual(v.explain.filter((b) => b.type === 'text').map((b) => b.text),
          entry.label ? [entry.label] : []);
        for (const src of [v.q.img, images[0].src]) {
          assert.ok(fs.existsSync(path.join(root, src)), src);
        }
      }
    }
  }
});

test('no plate question gives the state away in its alt text', () => {
  for (const id of PLATE_DECKS) {
    for (const card of plateDeck(id).cards) {
      for (const v of card.variants) assert.strictEqual(v.q.alt, 'License plate');
    }
  }
});

test('plate cards explain the front plate and keep the trivia', () => {
  for (const card of plateDeck('placas-borrosas').cards) {
    assert.ok(card.info.lines.some((l) => /plates?\b/i.test(l)), card.id);
    assert.ok(card.info.trivia.length, card.id);
  }
  assert.ok(catalog.card('placas-borrosas/alabama').info.lines.includes('Nickname: Heart of Dixie'));
  assert.ok(!catalog.card('placas-borrosas/delaware').info.def);
});

test('no label is shared by two cards of a plate deck', () => {
  for (const id of PLATE_DECKS) {
    const labels = plateDeck(id).cards
      .flatMap((c) => [...c.answers, ...(c.accepted || []), ...(c.hidden || [])].map(norm));
    assert.strictEqual(new Set(labels).size, labels.length, id);
  }
});

test('an exact state name beats a partial match', () => {
  const deck = plateDeck('placas-sin-nombre');
  const judge = (input, id) => answers.evaluate(
    input, catalog.card('placas-sin-nombre/' + id), deck, deck.cards).result;
  for (const [typed, own, other] of [
    ['Virginia', 'virginia', 'west-virginia'],
    ['Kansas', 'kansas', 'arkansas'],
  ]) {
    assert.strictEqual(judge(typed, own), 'ok');
    assert.strictEqual(judge(typed, other), 'fail');
    assert.strictEqual(answers.search(typed, deck.cards)[0].label, typed);
  }
});
