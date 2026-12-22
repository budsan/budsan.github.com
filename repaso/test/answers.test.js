const test = require('node:test');
const assert = require('node:assert');
const catalog = require('../js/catalog.js');
const { norm, search, evaluate } = require('../js/answers.js');

const card = (id, answers, extra = {}) =>
  ({ id, answers, info: {}, variants: [{ id: 'e1', q: { text: 'q' }, explain: [] }], ...extra });
const deckOf = (id, cards) => ({ id, title: id, lang: 'es', description: '', cards });

const adHominem = card('ad-hominem', ['Ad hominem', 'Contra la persona'],
  { confuse: ['tu-quoque'], accepted: ['Descalificación'], hidden: ['matar al mensajero'] });
const tuQuoque = card('tu-quoque', ['Tu quoque', 'Y tú más']);
const escoces = card('escoces', ['Ningún verdadero escocés']);
const falacias = deckOf('falacias', [adHominem, tuQuoque, escoces]);
const texasA = card('tx', ['Texas']);
const texasB = card('texas', ['Texas'], { accepted: ['Lone Star State'] });
const decks = [falacias, deckOf('a', [texasA]), deckOf('b', [texasB])];
const cards = decks.flatMap(d => d.cards);
const ev = (input, c) => evaluate(input, c, falacias, cards);

test('modules attach to Repaso', () => {
  assert.strictEqual(globalThis.Repaso.catalog, catalog);
  assert.strictEqual(globalThis.Repaso.answers.search, search);
});

test('norm drops case, accents and punctuation', () => {
  assert.strictEqual(norm('  ¿Ángel,  Ñandú?! '), 'angel nandu');
});

test('exact labels are ok', () => {
  for (const input of ['AD HOMÍNEM', 'contra la persona', 'descalificacion', 'Matar al mensajero']) {
    assert.deepStrictEqual(ev(input, adHominem), { result: 'ok' }, input);
  }
});

test('partial text with a single answer is ok', () => {
  assert.deepStrictEqual(ev('escoces verdad', escoces), { result: 'ok' });
});

test('a label from another deck with the same main answer is ok', () => {
  assert.deepStrictEqual(evaluate('lone star state', texasA, decks[1], cards), { result: 'ok' });
});

test('confusable card', () => {
  const r = ev('tu quoque', adHominem);
  assert.strictEqual(r.result, 'confused');
  assert.strictEqual(r.other.id, 'tu-quoque');
});

test('confusion works in both directions and with partial text', () => {
  assert.strictEqual(ev('hominem', tuQuoque).other, adHominem);
});

test('other wrong answers fail', () => {
  assert.deepStrictEqual(ev('tu quoque', escoces), { result: 'fail' });
  assert.deepStrictEqual(ev('zzz', escoces), { result: 'fail' });
});

test('empty input is null', () => {
  assert.strictEqual(ev('', adHominem), null);
  assert.strictEqual(ev(' ¿?! ', adHominem), null);
});

test('partial text matching two answers fails', () => {
  // "t" starts both "Tu quoque" and "Texas"
  assert.ok(new Set(search('t', cards).map(r => r.group)).size > 1);
  assert.deepStrictEqual(ev('t', tuQuoque), { result: 'fail' });
});

test('same answer in two decks gives one row', () => {
  assert.deepStrictEqual(search('tex', cards), [{ label: 'Texas', group: 'texas' }]);
});

test('hidden label finds the card and shows its main answer', () => {
  assert.deepStrictEqual(search('mensajero', cards), [{ label: 'Ad hominem', group: 'ad hominem' }]);
});

test('word order does not matter; mid-word matches only as a last resort', () => {
  assert.strictEqual(search('escoces verdadero', cards)[0].group, 'ningun verdadero escoces');
  assert.strictEqual(search('uoque', cards)[0].label, 'Tu quoque');
  assert.deepStrictEqual(search('uo', cards), []);
  assert.deepStrictEqual(search('', cards), []);
});

test('rows are ordered by score and the limit is shared between groups', () => {
  const many = [
    card('a', ['Sol uno', 'Sol dos', 'Sol tres']),
    card('b', ['Gran sol']),
    card('c', ['Sol zeta']),
  ];
  assert.deepStrictEqual(search('sol', many).map(r => r.label),
    ['Sol uno', 'Sol dos', 'Sol tres', 'Sol zeta', 'Gran sol']);
  assert.deepStrictEqual(search('sol', many, 3).map(r => r.label), ['Sol uno', 'Sol zeta', 'Gran sol']);
});

test('registerDeck and lookups', () => {
  catalog.registerDeck(falacias);
  assert.deepStrictEqual(catalog.decks(), [falacias]);
  assert.strictEqual(catalog.deck('falacias'), falacias);
  assert.strictEqual(catalog.card('falacias/escoces'), escoces);
  assert.strictEqual(catalog.card('falacias/nope'), undefined);
  assert.strictEqual(catalog.card('nope/escoces'), undefined);
});

test('registerDeck rejects invalid decks', () => {
  const bad = (cards, id = 'bad') => () => catalog.registerDeck(deckOf(id, cards));
  assert.throws(bad([escoces, escoces]), /escoces/);
  assert.throws(bad([card('x', [])]), /x/);
  assert.throws(bad([card('y', ['Y'], { variants: [] })]), /y/);
  const v = { id: 'e1', q: { text: 'q' }, explain: [] };
  assert.throws(bad([card('z', ['Z'], { variants: [v, v] })]), /e1/);
  assert.throws(bad([escoces], 'falacias'), /falacias/);
  assert.strictEqual(catalog.deck('bad'), undefined);
});
