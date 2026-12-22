// Autocomplete and answer checking. Cards with the same main answer share a "group".
(function () {
  // lower case, no accents or punctuation
  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  const groupOf = (card) => norm(card.answers[0]);
  const shownLabels = (card) => [...card.answers, ...(card.accepted || [])];
  const hiddenLabels = (card) => card.hidden || [];
  const hasLabel = (card, nq) =>
    [...shownLabels(card), ...hiddenLabels(card)].some((l) => norm(l) === nq);

  // 0: starts with the query; 1: every typed word starts some word, in any order;
  // 2: mid-word match; 99: no match.
  function scorer(nq) {
    const tokens = nq.split(' ');
    return (label) => {
      const k = norm(label);
      const words = k.split(' ');
      if (k.startsWith(nq)) return 0;
      if (tokens.every((t) => words.some((w) => w.startsWith(t)))) return 1;
      return k.includes(nq) ? 2 : 99;
    };
  }

  // keeps `max` rows, taking turns between groups so that none takes them all
  function limit(rows, max) {
    const seen = new Map();
    const turn = rows.map((r, i) => {
      const n = (seen.get(r.group) || 0) + 1;
      seen.set(r.group, n);
      return { i, n };
    });
    const keep = new Set(turn.sort((a, b) => a.n - b.n || a.i - b.i).slice(0, max).map((t) => t.i));
    return rows.filter((r, i) => keep.has(i));
  }

  // matching rows of one group, one per label
  function groupRows(group, cards, score) {
    const rows = new Map();
    const add = (label, s) => {
      const k = norm(label);
      if (s < 99 && !rows.has(k)) rows.set(k, { label, group, s });
    };
    for (const card of cards) for (const label of shownLabels(card)) add(label, score(label));
    // if only hidden text matches, the main answer is offered
    if (!rows.size) add(cards[0].answers[0], Math.min(99, ...cards.flatMap(hiddenLabels).map(score)));
    return [...rows.values()].sort((a, b) => a.s - b.s);
  }

  function search(query, cards, max = 10) {
    const nq = norm(query);
    if (!nq) return [];
    const score = scorer(nq);
    const byGroup = new Map();
    for (const card of cards) {
      const group = groupOf(card);
      if (!byGroup.has(group)) byGroup.set(group, []);
      byGroup.get(group).push(card);
    }
    const groups = [];
    for (const [group, members] of byGroup) {
      const rows = groupRows(group, members, score);
      if (rows.length) groups.push({ name: members[0].answers[0], rows });
    }
    groups.sort((a, b) => a.rows[0].s - b.rows[0].s || a.name.localeCompare(b.name, 'es'));
    const all = groups.flatMap((g) => g.rows);
    // mid-word matches only count when there is nothing better
    const good = all.filter((r) => r.s < 2);
    const found = good.length ? good : (nq.length < 3 ? [] : all);
    return limit(found, max).map(({ label, group }) => ({ label, group }));
  }

  // the relation holds in both directions
  const confusable = (a, b) =>
    (a.confuse || []).includes(b.id) || (b.confuse || []).includes(a.id);

  // `deck` is the deck of `card`; `cards` are all the cards the autocomplete offers.
  function evaluate(input, card, deck, cards) {
    const nq = norm(input);
    if (!nq) return null;
    const group = groupOf(card);
    if (hasLabel(card, nq) || cards.some((c) => groupOf(c) === group && hasLabel(c, nq))) {
      return { result: 'ok' };
    }
    // groups the text stands for: exact labels first, otherwise the partial matches
    let groups = new Set(cards.filter((c) => hasLabel(c, nq)).map(groupOf));
    if (!groups.size) {
      groups = new Set(search(input, cards, Infinity).map((r) => r.group));
      if (groups.size === 1 && groups.has(group)) return { result: 'ok' };
    }
    if (groups.size === 1) {
      const other = deck.cards.find(
        (c) => c !== card && groups.has(groupOf(c)) && confusable(card, c));
      if (other) return { result: 'confused', other };
    }
    return { result: 'fail' };
  }

  const api = { norm, search, evaluate };
  globalThis.Repaso = globalThis.Repaso || {};
  globalThis.Repaso.answers = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
