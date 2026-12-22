// Registry of the static decks. A card is addressed as "deckId/cardId".
(function () {
  const byId = new Map();
  const byKey = new Map();

  function firstRepeated(items) {
    const seen = new Set();
    for (const { id } of items) {
      if (seen.has(id)) return id;
      seen.add(id);
    }
  }

  function validate(deck) {
    const fail = (msg) => { throw new Error(`Deck "${deck.id}": ${msg}`); };
    if (byId.has(deck.id)) fail('already registered');
    const repeated = firstRepeated(deck.cards);
    if (repeated !== undefined) fail(`repeated card id "${repeated}"`);
    for (const card of deck.cards) {
      if (!card.answers || !card.answers.length) fail(`card "${card.id}" has no answers`);
      if (!card.variants || !card.variants.length) fail(`card "${card.id}" has no variants`);
      const variant = firstRepeated(card.variants);
      if (variant !== undefined) fail(`card "${card.id}" repeats variant id "${variant}"`);
    }
  }

  // Validates the whole deck before storing anything.
  function registerDeck(deck) {
    validate(deck);
    byId.set(deck.id, deck);
    for (const card of deck.cards) byKey.set(deck.id + '/' + card.id, card);
  }

  const api = {
    registerDeck,
    decks: () => [...byId.values()],
    deck: (id) => byId.get(id),
    card: (key) => byKey.get(key),
  };
  globalThis.Repaso = globalThis.Repaso || {};
  globalThis.Repaso.catalog = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
