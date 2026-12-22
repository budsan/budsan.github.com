// Screens: home, catalog, card browser and study session.
(function () {
  const { fsrs, answers, catalog, queue, card: cardView } = globalThis.Repaso;

  // Reading window.localStorage itself can throw when the browser blocks storage.
  function openStorage() {
    try {
      return window.localStorage;
    } catch (e) {
      const blocked = () => { throw e; };
      return { getItem: blocked, setItem: blocked };
    }
  }
  const store = globalThis.Repaso.store.create(openStorage());

  const $ = (id) => document.getElementById(id);
  const today = () => fsrs.dayKey(new Date());
  const groupOf = (card) => answers.norm(card.answers[0]);
  const coarse = () => window.matchMedia('(pointer: coarse)').matches;
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { MAX_NEW_PER_DAY, describe } = globalThis.Repaso.store;
  const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // far more than any backup needs
  const DOUBLE_PRESS_MS = 400; // presses this soon after a screen change are not meant for it

  let item = null;      // the question on screen
  let answered = false;
  let answeredAt = 0;
  let shownAt = 0;      // when the question could first be seen
  const skipped = new Set(); // cards left out of this session: their image did not load
  let undo = null;      // what takes the last failure back
  let snapshot = '';    // the stored state of the card on screen, to notice changes from other tabs
  let lastGroup;
  let stats = { ok: 0, fail: 0 };
  let pool = [];        // cards the autocomplete offers

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, text, onClick) {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  }

  // ---------- data ----------
  const myDecks = () => [...new Set(store.data.decks)].map(catalog.deck).filter(Boolean);
  const stateOf = (key) => JSON.stringify(store.data.cards[key] || null);

  // whether "10 more" would bring any new card today
  function hasUnseen() {
    const { data } = store;
    const introduced = data.day.key === today() ? data.day.introduced : [];
    const taken = new Set(introduced.map(catalog.card).filter(Boolean).map(groupOf));
    return myDecks().some((deck) => deck.cards.some(
      (c) => !data.cards[deck.id + '/' + c.id] && !taken.has(groupOf(c))));
  }

  function setDeck(id, added) {
    const others = store.data.decks.filter((d) => d !== id);
    store.data.decks = added ? [...others, id] : others;
    store.save();
    renderNotice();
  }

  // ---------- storage notice ----------
  const NOTICES = {
    corrupt: 'Los datos guardados en este navegador están dañados y no se han tocado. '
      + 'Nada de lo que hagas ahora se guardará. Exporta una copia para rescatarlos; '
      + 'después, bórralos o importa una copia anterior.',
    unwritable: 'No se pueden guardar los cambios: el almacenamiento está bloqueado o lleno, '
      + 'o los datos han cambiado en otra pestaña. Exporta una copia para no perder el progreso.',
  };

  function renderNotice() {
    const text = NOTICES[store.status];
    $('notice').hidden = !text;
    // only when it changes, so that it is not announced again and again
    if (text && $('notice-text').textContent !== text) $('notice-text').textContent = text;
  }

  function download() {
    const name = (store.status === 'corrupt' ? 'repaso-datos-danados-' : 'repaso-') + today();
    const url = URL.createObjectURL(new Blob([store.export()], { type: 'application/json' }));
    const a = el('a');
    a.href = url;
    a.download = name + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function reset() {
    const sure = window.confirm('Se borrarán tus mazos añadidos y todo tu progreso. '
      + 'Si quieres conservar una copia, expórtala antes. ¿Borrar?');
    if (!sure) return;
    store.reset();
    replaced(store.status === 'ok' ? 'Datos borrados.'
      : 'Datos borrados, pero el cambio no se ha podido guardar.');
  }

  // after a reset or an import nothing on screen still holds
  function replaced(message) {
    undo = null;
    goHome();
    renderNotice();
    say(message);
  }

  function say(message) {
    if (document.body.dataset.screen !== 'home') {
      window.alert(message);
      return;
    }
    $('data').open = true;
    $('data-msg').textContent = message;
  }

  async function importFile() {
    const file = $('import-file').files[0];
    $('import-file').value = ''; // so that the same file can be chosen again
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      say('El archivo es demasiado grande (más de 10 MB). No se ha cambiado nada.');
      return;
    }
    let text;
    try {
      text = await file.text();
    } catch (e) {
      say('No se ha podido leer el archivo. No se ha cambiado nada.');
      return;
    }
    // tried on a throwaway store first, so as to ask only about a file that will be accepted
    const nowhere = { getItem: () => null, setItem: () => {} };
    const copy = globalThis.Repaso.store.create(nowhere);
    const trial = copy.import(text);
    if (!trial.ok) {
      say(trial.error + ' No se ha cambiado nada.');
      return;
    }
    const current = store.status === 'corrupt' ? 'datos dañados' : describe(store.data);
    const sure = window.confirm('La copia contiene ' + describe(copy.data) + '.\n'
      + 'Sustituirá todos los datos de este navegador (ahora: ' + current + '): '
      + 'mazos añadidos, progreso y ajustes. ¿Importar?');
    if (!sure) return;
    store.import(text);
    // the import may be accepted and still not reach storage
    replaced(store.status === 'ok' ? 'Copia importada.'
      : 'La copia se ha cargado, pero no se ha podido guardar.');
  }

  function setLimit() {
    const input = $('new-per-day');
    const n = input.value === '' ? NaN : Number(input.value);
    if (!Number.isInteger(n) || n < 0 || n > MAX_NEW_PER_DAY) {
      input.value = store.data.settings.newPerDay;
      say('Escribe un número entero entre 0 y ' + MAX_NEW_PER_DAY + '.');
      return;
    }
    store.data.settings.newPerDay = n;
    store.save();
    renderNotice();
    renderHome();
    say(store.status === 'ok' ? 'Guardado.' : 'No se ha podido guardar.');
  }

  // ---------- screens ----------
  function show(screen) {
    closeSuggest();
    document.body.dataset.screen = screen;
    for (const name of ['home', 'catalog', 'browse', 'study']) $('screen-' + name).hidden = name !== screen;
    $('home-btn').hidden = screen === 'home';
    window.scrollTo({ top: 0 });
  }

  function goHome() {
    item = null;
    browsing = null;
    $('data-msg').textContent = '';
    show('home');
    renderHome();
    $('home-h').focus({ preventScroll: true });
  }

  function deckRow(deck, detail, action) {
    const li = el('li');
    const about = el('div', 'deck-about');
    about.lang = deck.lang;
    const title = el('strong', '', deck.title);
    title.id = 'deck-' + action.dataset.deck;
    const extra = el('span', 'sub', detail);
    extra.lang = 'es';
    about.append(title, el('span', 'sub', deck.description), extra);
    action.setAttribute('aria-describedby', title.id);
    li.append(about, action);
    return li;
  }

  function deckButton(deck, added, repaint, container) {
    const node = button('ghost small', added ? 'Quitar' : 'Añadir', () => {
      setDeck(deck.id, !added);
      repaint();
      // the list was rebuilt: put the focus back on the same deck, or nearby
      const next = container.querySelector('[data-deck="' + CSS.escape(deck.id) + '"]')
        || container.querySelector('button') || $('catalog-btn');
      next.focus({ preventScroll: true });
    });
    node.dataset.deck = deck.id;
    return node;
  }

  function renderHome() {
    const decks = myDecks();
    $('home-empty').hidden = decks.length > 0;
    $('home-today').hidden = !decks.length;
    $('catalog-btn').className = decks.length ? 'ghost wide' : 'primary wide';

    const { reviews, news, pending } = queue.counts(store, catalog, today());
    $('count-reviews').textContent = reviews;
    $('count-news').textContent = news;
    $('count-pending').textContent = pending;
    $('count-pending-box').hidden = !pending;
    const total = reviews + news + pending;
    $('start-btn').disabled = !total;
    $('home-done').hidden = total > 0;
    $('home-extra').hidden = news > 0 || !hasUnseen();
    $('new-per-day').value = store.data.settings.newPerDay;

    const list = $('my-decks');
    list.replaceChildren(...decks.map((deck) => {
      const seen = deck.cards.filter((c) => store.data.cards[deck.id + '/' + c.id]).length;
      return deckRow(deck, seen + ' de ' + deck.cards.length + ' tarjetas vistas',
        deckButton(deck, true, renderHome, list));
    }));
  }

  function renderCatalog() {
    const list = $('all-decks');
    list.replaceChildren(...catalog.decks().map((deck) => {
      const added = store.data.decks.includes(deck.id);
      const detail = deck.cards.length + ' tarjetas' + (added ? ' · en Mis mazos' : '');
      const row = deckRow(deck, detail, deckButton(deck, added, renderCatalog, list));
      const add = row.lastElementChild;
      const look = button('ghost small', 'Ojear', () => goBrowse(deck));
      look.dataset.browse = deck.id;
      look.disabled = !deck.cards.length;
      look.setAttribute('aria-describedby', add.getAttribute('aria-describedby'));
      const actions = el('div', 'deck-actions');
      actions.append(look, add);
      row.append(actions);
      return row;
    }));
  }

  function goCatalog() {
    item = null;
    browsing = null;
    show('catalog');
    renderCatalog();
    $('catalog-h').focus({ preventScroll: true });
  }

  // ---------- card content ----------
  function solution(name, aka, card, deck) {
    const others = card.answers.slice(1);
    name.lang = aka.lang = deck.lang;
    name.textContent = card.answers[0];
    aka.hidden = !others.length;
    aka.replaceChildren(...others.map((a) => el('li', '', a)));
  }

  function situation(text) {
    const node = el('div', 'situation');
    cardView.fillText(node, text);
    return node;
  }

  // ---------- browse ----------
  // Looking through a deck. Nothing here reads or writes the progress.
  let browsing = null; // { deck, index, variant }

  function goBrowse(deck) {
    item = null;
    browsing = { deck, index: 0, variant: 0 };
    $('b-pick').lang = deck.lang;
    $('b-pick').replaceChildren(...deck.cards.map((c, n) => {
      const option = el('option', '', (n + 1) + '. ' + c.answers[0]);
      option.value = n;
      return option;
    }));
    $('browse-h').lang = deck.lang;
    $('browse-h').textContent = deck.title;
    show('browse');
    renderBrowse();
    $('browse-h').focus({ preventScroll: true });
  }

  function renderBrowse() {
    const { deck, index } = browsing;
    const card = deck.cards[index];
    $('b-pick').value = index;
    $('b-pos').textContent = (index + 1) + ' de ' + deck.cards.length;
    $('prev-btn').disabled = index === 0;
    $('forward-btn').disabled = index === deck.cards.length - 1;

    const several = card.variants.length > 1;
    $('b-variants').hidden = !several;
    $('b-variants').replaceChildren(...(several ? card.variants : []).map((v, n) => {
      const node = button('ghost small', 'Variante ' + (n + 1), () => {
        browsing.variant = n;
        renderVariant();
      });
      return node;
    }));
    solution($('b-name'), $('b-aka'), card, deck);
    renderVariant();
  }

  function renderVariant() {
    const { deck, index, variant: n } = browsing;
    const card = deck.cards[index];
    const variant = card.variants[n];
    [...$('b-variants').children].forEach((node, i) => node.setAttribute('aria-pressed', String(i === n)));
    const body = $('b-body');
    body.lang = $('b-explain').lang = deck.lang;
    body.replaceChildren(variant.q.img
      ? cardView.image({ src: variant.q.img, alt: variant.q.alt })
      : situation(variant.q.text));
    cardView.render($('b-explain'), card, variant);
  }

  // to another card of the deck, if there is one at `index`
  function turnTo(index) {
    if (!browsing || index < 0 || index >= browsing.deck.cards.length) return;
    const focused = document.activeElement;
    browsing.index = index;
    browsing.variant = 0;
    renderBrowse();
    // a button that has just been disabled, or a variant of the card left, loses the focus
    if (focused === $('prev-btn') && focused.disabled) $('forward-btn').focus();
    else if (focused === $('forward-btn') && focused.disabled) $('prev-btn').focus();
    else if (focused && !focused.isConnected) $('browse-h').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    $('live').textContent = $('b-pos').textContent + ': ' + browsing.deck.cards[index].answers[0];
  }

  function onBrowseKey(e) {
    if (!browsing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    // the arrows already mean something there
    if (e.target.closest('select, input, textarea')) return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    turnTo(browsing.index + step);
  }

  function leaveBrowse() {
    const { id } = browsing.deck;
    goCatalog();
    const from = $('all-decks').querySelector('[data-browse="' + CSS.escape(id) + '"]');
    if (from) from.focus();
  }

  // ---------- session ----------
  function startSession() {
    stats = { ok: 0, fail: 0 };
    skipped.clear();
    show('study');
    nextCard();
  }

  function studyMore() {
    queue.addExtra(store, today());
    renderNotice();
  }

  function refreshPool() {
    pool = myDecks().flatMap((deck) => deck.cards);
  }

  function renderLeft() {
    const { reviews, news, pending } = queue.counts(store, catalog, today());
    const left = reviews + news + pending;
    $('q-left').textContent = left === 1 ? 'Queda 1' : 'Quedan ' + left;
  }

  function nextCard() {
    closeSuggest();
    const found = queue.next(store, catalog, today(), lastGroup, Math.random, skipped);
    if (!found) return renderSummary();
    item = found;
    answered = false;
    snapshot = stateOf(item.key);
    refreshPool();
    renderQuestion();
  }

  function skipImage() {
    skipped.add(item.key);
    lastGroup = groupOf(item.card);
    nextCard();
  }

  // whether the question can be answered
  function setReady(ready) {
    for (const id of ['answer', 'submit-btn', 'skip-btn']) $(id).disabled = !ready;
  }

  const tooSoon = (since) => performance.now() - since < DOUBLE_PRESS_MS;

  function renderQuestion() {
    const { deck, variant, isNew } = item;
    $('summary').hidden = true;
    $('question').hidden = false;
    $('feedback').hidden = true;
    $('q-deck').textContent = deck.title + (isNew ? ' · nueva' : '');
    renderLeft();

    const body = $('q-body');
    body.lang = deck.lang;
    $('answer-form').hidden = false;
    $('answer-actions').hidden = false;
    const input = $('answer');
    input.value = '';
    setReady(!variant.q.img);
    shownAt = performance.now();
    input.className = '';
    input.lang = deck.lang;

    if (variant.q.img) {
      const skip = button('ghost small', 'Saltar', skipImage);
      const shown = item;
      const current = () => item === shown;
      body.replaceChildren(cardView.image({ src: variant.q.img, alt: variant.q.alt }, {
        actions: [skip],
        // a question that cannot be seen cannot be answered
        onError: () => { if (current() && !answered) $('answer-form').hidden = true; },
        onLoad: () => {
          if (!current() || answered) return;
          $('answer-form').hidden = false;
          setReady(true);
          shownAt = performance.now();
          // unless the user has moved elsewhere meanwhile
          const at = document.activeElement;
          if (!coarse() && (at === document.body || body.contains(at))) input.focus({ preventScroll: true });
        },
      }));
    } else {
      body.replaceChildren(situation(variant.q.text));
    }

    window.scrollTo({ top: 0 });
    // on touch screens focusing the input would open the keyboard over the question
    (coarse() || input.disabled ? body : input).focus({ preventScroll: true });
  }

  function submit(event) {
    event.preventDefault();
    if (answered || !item || tooSoon(shownAt)) return;
    const verdict = answers.evaluate($('answer').value, item.card, item.deck, pool);
    if (verdict) score(verdict);
  }

  function setVerdict(kind, text) {
    $('verdict').className = 'verdict ' + kind;
    $('verdict').textContent = text;
    $('answer').className = { ok: 'correct', no: 'wrong', near: 'near' }[kind];
  }

  function score({ result, other }) {
    if (answered || !item) return;
    answered = true;
    answeredAt = performance.now();
    closeSuggest();
    const ok = result === 'ok';
    const { card, deck, variant } = item;
    // replaces any earlier undo: only the last answer can be taken back
    undo = queue.answer(store, item, ok, today(), new Date());
    if (ok) undo = null;
    snapshot = stateOf(item.key);
    lastGroup = groupOf(card);
    stats[ok ? 'ok' : 'fail']++;

    $('answer').disabled = true;
    $('answer-actions').hidden = true;
    $('answer-form').hidden = false;
    setVerdict(ok ? 'ok' : other ? 'near' : 'no', ok ? '¡Correcto!' : other ? 'Casi' : 'No');

    const contrast = $('contrast');
    contrast.hidden = !other;
    contrast.replaceChildren();
    if (other) {
      contrast.lang = deck.lang;
      const lead = el('span', '', 'Respondiste ');
      lead.lang = 'es';
      contrast.append(lead, el('strong', '', other.answers[0]),
        (other.info && other.info.def) ? ': ' + other.info.def : '');
    }

    solution($('fb-name'), $('fb-aka'), card, deck);
    $('explain').lang = deck.lang;
    cardView.render($('explain'), card, variant);
    $('override-btn').hidden = !undo;
    $('feedback').hidden = false;
    renderLeft();
    renderNotice();

    $('live').textContent = $('verdict').textContent + '. Respuesta: ' + card.answers[0];
    // after the current key press is over, so that it cannot also press the button
    setTimeout(() => {
      if (!answered || $('feedback').hidden) return;
      $('next-btn').focus({ preventScroll: true });
      const r = $('feedback').getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) {
        $('verdict').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
      }
    }, 0);
  }

  function override() {
    if (!undo || !item) return;
    queue.override(store, undo);
    undo = null;
    snapshot = stateOf(item.key);
    stats.fail--;
    stats.ok++;
    setVerdict('ok', '¡Correcto! (corregido)');
    $('contrast').hidden = true;
    $('override-btn').hidden = true;
    $('live').textContent = 'Contada como acierto.';
    renderLeft();
    renderNotice();
    $('next-btn').focus({ preventScroll: true });
  }

  function next() {
    // not the second half of a double Enter or double tap
    if (!answered || tooSoon(answeredAt)) return;
    nextCard();
  }

  function dontKnow() {
    if (!tooSoon(shownAt)) score({ result: 'fail' });
  }

  function renderSummary() {
    item = null;
    $('question').hidden = true;
    $('summary').hidden = false;
    const total = stats.ok + stats.fail;
    $('summary-score').hidden = !total;
    $('summary-score').textContent = stats.ok + ' / ' + total;
    // whether there would be something left if no card had been skipped
    const blocked = skipped.size > 0 && queue.next(store, catalog, today(), lastGroup) !== null;
    const tally = total
      ? (stats.ok === 1 ? '1 acierto' : stats.ok + ' aciertos') + ' y '
        + (stats.fail === 1 ? '1 fallo' : stats.fail + ' fallos') + ' en esta sesión.'
      : '';
    const unloaded = blocked
      ? 'Quedan tarjetas cuyas imágenes no se han podido cargar. Inténtalo más tarde.' : '';
    $('summary-text').textContent = [tally, unloaded].filter(Boolean).join(' ')
      || 'No hay nada que estudiar ahora.';
    $('extra-btn').hidden = !hasUnseen() || queue.counts(store, catalog, today()).news > 0;
    window.scrollTo({ top: 0 });
    $('summary-h').focus({ preventScroll: true });
  }

  // ---------- autocomplete ----------
  let matches = [];
  let active = -1;
  let blurTimer = 0;
  let announceTimer = 0;
  const MAX_ROWS = 10;

  // marks the typed text inside the label, ignoring accents
  function highlight(label, query) {
    const nq = answers.norm(query);
    const plain = label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const at = nq && plain.length === label.length ? plain.indexOf(nq) : -1;
    const frag = document.createDocumentFragment();
    if (at < 0) {
      frag.append(label);
    } else {
      frag.append(label.slice(0, at), el('mark', '', label.slice(at, at + nq.length)),
        label.slice(at + nq.length));
    }
    return frag;
  }

  // the main answer and the deck language of each group in the pool
  function groupNames() {
    const names = new Map();
    for (const deck of myDecks()) {
      for (const c of deck.cards) {
        const group = groupOf(c);
        if (!names.has(group)) names.set(group, { name: c.answers[0], lang: deck.lang });
      }
    }
    return names;
  }

  function renderSuggest() {
    if (answered) return;
    clearTimeout(blurTimer);
    clearTimeout(announceTimer);
    const input = $('answer');
    const list = $('suggest');
    const found = answers.search(input.value, pool, Infinity);
    matches = answers.search(input.value, pool, MAX_ROWS);
    active = -1;
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren();
    if (!matches.length) {
      closeSuggest();
      return;
    }
    const names = groupNames();
    matches.forEach(({ label, group }, n) => {
      const { name, lang } = names.get(group);
      const li = el('li');
      li.id = 'sg-' + n;
      li.lang = lang;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.append(highlight(label, input.value));
      if (label !== name) {
        const via = el('span', 'via');
        const arrow = el('span', '', ' → ');
        arrow.setAttribute('aria-hidden', 'true');
        const is = el('span', 'sr-only', ', es ');
        is.lang = 'es';
        via.append(arrow, is, name);
        li.append(via);
      }
      li.addEventListener('mousemove', () => { if (active !== n) setActive(n, false); });
      li.addEventListener('click', () => choose(n));
      list.append(li);
    });
    if (found.length > matches.length) {
      const more = el('li', 'more', 'Hay ' + (found.length - matches.length) + ' más: sigue escribiendo.');
      more.setAttribute('role', 'presentation');
      list.append(more);
    }
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    // announced once the typing pauses
    const count = matches.length === 1 ? '1 sugerencia' : matches.length + ' sugerencias';
    announceTimer = setTimeout(() => { $('live').textContent = count; }, 500);
  }

  function closeSuggest() {
    clearTimeout(announceTimer);
    $('suggest').hidden = true;
    $('suggest').replaceChildren();
    $('answer').setAttribute('aria-expanded', 'false');
    $('answer').removeAttribute('aria-activedescendant');
    matches = [];
    active = -1;
  }

  function setActive(n, scroll = true) {
    const items = $('suggest').querySelectorAll('[role="option"]');
    if (!items.length) return;
    active = (n + items.length) % items.length;
    items.forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    $('answer').setAttribute('aria-activedescendant', items[active].id);
    if (scroll) items[active].scrollIntoView({ block: 'nearest' });
  }

  function choose(n) {
    $('answer').value = matches[n].label;
    closeSuggest();
    $('answer').focus();
  }

  function onKey(e) {
    if (e.isComposing) return;
    const open = !$('suggest').hidden;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) renderSuggest();
      setActive(active + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(active < 0 ? -1 : active - 1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeSuggest();
    } else if (e.key === 'Enter' && open && active > -1) {
      e.preventDefault();
      choose(active);
    }
  }

  // ---------- changes from outside ----------
  function repaint() {
    renderNotice();
    const screen = document.body.dataset.screen;
    if (screen === 'home') renderHome();
    else if (screen === 'catalog') renderCatalog();
    else if (screen === 'browse') return; // shows nothing of the user's data
    else if (!item) renderSummary();
    else if (answered) {
      // the card changed elsewhere: this answer can no longer be taken back
      if (stateOf(item.key) !== snapshot) {
        undo = null;
        $('override-btn').hidden = true;
      }
      renderLeft();
    } else if (stateOf(item.key) !== snapshot || !store.data.decks.includes(item.deck.id)) {
      nextCard();
    } else {
      refreshPool();
      renderLeft();
    }
  }

  // ---------- events ----------
  $('home-btn').addEventListener('click', goHome);
  $('done-btn').addEventListener('click', goHome);
  $('catalog-btn').addEventListener('click', goCatalog);
  $('start-btn').addEventListener('click', startSession);
  $('home-extra').addEventListener('click', () => {
    studyMore();
    startSession();
  });
  $('extra-btn').addEventListener('click', () => {
    studyMore();
    nextCard();
  });
  $('notice-export').addEventListener('click', download);
  $('notice-reset').addEventListener('click', reset);
  $('export-btn').addEventListener('click', download);
  $('reset-btn').addEventListener('click', reset);
  for (const id of ['import-btn', 'notice-import']) {
    $(id).addEventListener('click', () => $('import-file').click());
  }
  $('import-file').addEventListener('change', importFile);
  $('new-per-day').addEventListener('change', setLimit);

  $('prev-btn').addEventListener('click', () => turnTo(browsing.index - 1));
  $('forward-btn').addEventListener('click', () => turnTo(browsing.index + 1));
  $('b-pick').addEventListener('change', () => turnTo(Number($('b-pick').value)));
  $('browse-back').addEventListener('click', leaveBrowse);
  document.addEventListener('keydown', onBrowseKey);

  $('answer-form').addEventListener('submit', submit);
  $('skip-btn').addEventListener('click', dontKnow);
  $('override-btn').addEventListener('click', override);
  $('next-btn').addEventListener('click', next);
  // a held Enter must not go through the following buttons and questions
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
  }, true);

  // the whole list, scrollbar included: the input must not lose the focus
  $('suggest').addEventListener('mousedown', (e) => e.preventDefault());
  $('answer').addEventListener('input', renderSuggest);
  $('answer').addEventListener('blur', () => { blurTimer = setTimeout(closeSuggest, 100); });
  $('answer').addEventListener('keydown', onKey);
  // losing the focus would close the list and move these buttons under the pointer
  for (const id of ['submit-btn', 'skip-btn']) {
    $(id).addEventListener('mousedown', (e) => e.preventDefault());
  }

  window.addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== 'repaso-data') return;
    store.reload();
    repaint();
  });
  // a page restored from the back/forward cache has missed any change made meanwhile
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    store.reload();
    repaint();
  });
  // while in the background another tab may have saved, or a new day may have started
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const before = store.status + store.export();
    store.reload();
    // unchanged screens are left alone, so as not to move the focus; home depends on the date
    if (document.body.dataset.screen === 'home' || store.status + store.export() !== before) repaint();
    else renderNotice();
  });

  renderNotice();
  renderHome();
})();
