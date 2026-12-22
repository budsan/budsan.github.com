// What to study today: due reviews, a ration of new cards, and the failed ones until they
// are answered. Reading the queue changes nothing; only answer, override and addExtra write.
(function () {
  const node = typeof module !== 'undefined';
  const fsrs = node ? require('./fsrs.js') : globalThis.Repaso.fsrs;
  const answers = node ? require('./answers.js') : globalThis.Repaso.answers;

  const PENDING_GAP = 3; // other cards to answer before a failed one returns

  // The day as it stands on `today`: what was introduced or asked for is for one day only,
  // while failed cards wait until they are answered.
  function dayFor({ day }, today) {
    if (day.key === today) return day;
    if (day.key === null) return { ...day, key: today };
    return { key: today, introduced: [], extra: 0, pending: day.pending };
  }

  const groupOf = (card) => answers.norm(card.answers[0]);
  const pick = (items, rng) => items[Math.floor(rng() * items.length)];
  const lastSeen = (state) => Math.max(0, ...Object.values(state.seen));

  // Cards of the added decks, sorted into what can be asked today.
  function view(store, catalog, today) {
    const { data } = store;
    const day = dayFor(data, today);
    const introducedGroups = new Set(
      day.introduced.map((key) => catalog.card(key)).filter(Boolean).map(groupOf));
    const pendingKeys = new Set(day.pending);
    const reviews = [];
    const pending = [];
    const fresh = []; // one list of new cards for each deck that has any

    for (const id of new Set(data.decks)) {
      const deck = catalog.deck(id);
      if (!deck) continue;
      const news = [];
      for (const card of deck.cards) {
        const key = id + '/' + card.id;
        const state = data.cards[key];
        const entry = { key, card, deck, state, group: groupOf(card) };
        if (!state) {
          if (!introducedGroups.has(entry.group)) news.push(entry);
        } else if (pendingKeys.has(key)) {
          pending.push(entry);
        } else if (state.due <= today) {
          reviews.push(entry);
        }
      }
      if (news.length) {
        const taken = day.introduced.filter((key) => key.startsWith(id + '/')).length;
        fresh.push({ news, taken });
      }
    }

    const budget = Math.max(0, data.settings.newPerDay + day.extra - day.introduced.length);
    // each introduction uses up one group, whichever deck it comes from
    const groups = new Set(fresh.flatMap((f) => f.news.map((e) => e.group)));
    return { reviews, pending, fresh, news: Math.min(budget, groups.size) };
  }

  function counts(store, catalog, today) {
    const { reviews, news, pending } = view(store, catalog, today);
    return { reviews: reviews.length, news, pending: pending.length };
  }

  // A random new card from the deck whose turn it is, among those `allowed`.
  function newCard(fresh, allowed, rng) {
    const turns = [...fresh].sort((a, b) => a.taken - b.taken); // ties keep the deck order
    for (const { news } of turns) {
      const cards = news.filter(allowed);
      if (cards.length) return pick(cards, rng);
    }
    return null;
  }

  // A review or a new card, in proportion to how many of each are left.
  function mixed({ reviews, fresh, news }, allowed, rng) {
    const due = reviews.filter(allowed);
    const added = news ? newCard(fresh, allowed, rng) : null;
    if (added && rng() * (news + due.length) < news) return added;
    return due.length ? pick(due, rng) : added;
  }

  // the variant never seen, in deck order, or the one seen longest ago
  function variantOf({ card, state }) {
    const seen = (state && state.seen) || {};
    const at = (v) => (Object.prototype.hasOwnProperty.call(seen, v.id) ? seen[v.id] : -Infinity);
    return card.variants.reduce((best, v) => (at(v) < at(best) ? v : best));
  }

  // `skip` holds keys that must not be offered, such as cards whose image does not load.
  function next(store, catalog, today, lastGroup, rng = Math.random, skip = new Set()) {
    const v = view(store, catalog, today);
    const seenTimes = Object.values(store.data.cards).map(lastSeen);
    const gap = (e) => seenTimes.filter((t) => t > lastSeen(e.state)).length;
    const waiting = [...v.pending].sort((a, b) => lastSeen(a.state) - lastSeen(b.state));

    // in order of preference
    const sources = [
      (allowed) => waiting.find((e) => gap(e) >= PENDING_GAP && allowed(e)),
      (allowed) => mixed(v, allowed, rng),
      (allowed) => waiting.find(allowed),
    ];
    let entry = null;
    const wanted = (e) => !skip.has(e.key);
    for (const allowed of [(e) => wanted(e) && e.group !== lastGroup, wanted]) {
      for (const source of sources) {
        entry = source(allowed);
        if (entry) break;
      }
      if (entry) break;
    }
    if (!entry) return null;

    const { key, card, deck, state } = entry;
    return {
      key, card, deck,
      variant: variantOf(entry),
      isNew: !state,
      isPending: v.pending.includes(entry),
    };
  }

  const without = (keys, key) => keys.filter((k) => k !== key);

  // A failed card answered at last keeps its s and d. If that happens after it fell due,
  // it is scheduled again from today, or it would be asked once more straight away.
  function recovered(state, today) {
    if (state.due > today) return state;
    const days = Math.max(1, Math.round(state.s));
    return { ...state, due: fsrs.addDays(today, days), last: today };
  }

  // Records an answer and saves. The result is what override() needs to take a failure back.
  function answer(store, item, ok, today, now) {
    const { data } = store;
    data.day = dayFor(data, today);
    const { key } = item;
    const prev = data.cards[key] || null;
    const wasPending = prev !== null && data.day.pending.includes(key);
    const seen = { ...(prev && prev.seen), [item.variant.id]: Number(now) };

    if (wasPending) {
      // the failure was already counted: the schedule stays as it is
      data.cards[key] = { ...(ok ? recovered(prev, today) : prev), seen };
      if (ok) data.day.pending = without(data.day.pending, key);
    } else {
      data.cards[key] = { ...fsrs.review(prev, ok, today), seen };
      if (!prev) data.day.introduced.push(key);
      data.day.pending = without(data.day.pending, key);
      if (!ok) data.day.pending.push(key);
    }
    store.save();
    return { key, ok, today, prev, wasPending, seen };
  }

  // "I mistyped": the failure behind `undo` becomes a success.
  function override(store, undo) {
    const { data } = store;
    const { key, today, prev, wasPending, seen } = undo;
    if (undo.ok || !data.cards[key] || !data.day.pending.includes(key)) return;
    data.cards[key] = wasPending
      ? recovered(data.cards[key], today)
      : { ...fsrs.review(prev, true, today), seen };
    data.day.pending = without(data.day.pending, key);
    store.save();
  }

  // Room for n more new cards today.
  function addExtra(store, today, n = 10) {
    const { data } = store;
    data.day = dayFor(data, today);
    // newPerDay may have been lowered below what is already introduced: count from there
    const used = Math.max(0, data.day.introduced.length - data.settings.newPerDay);
    data.day.extra = Math.max(data.day.extra, used) + n;
    store.save();
  }

  const api = { counts, next, answer, override, addExtra };
  globalThis.Repaso = globalThis.Repaso || {};
  globalThis.Repaso.queue = api;
  if (node) module.exports = api;
})();
