(function () {
  'use strict';

  const FAL = window.FALACIAS;
  const ENT = window.ENTRADAS;
  const byId = Object.fromEntries(FAL.map(f => [f.id, f]));

  const $ = id => document.getElementById(id);
  const el = {
    body: document.body,
    home: $('home-btn'),
    start: $('screen-start'), quiz: $('screen-quiz'), end: $('screen-end'),
    startBtn: $('start-btn'), startMeta: $('start-meta'),
    diffGroup: $('diff-group'), lenGroup: $('len-group'),
    barFill: $('bar-fill'), qCount: $('q-count'), scoreLive: $('score-live'),
    qText: $('q-text'), options: $('options'),
    form: $('type-form'), answer: $('answer'), suggest: $('suggest'),
    submit: $('submit-btn'), skip: $('skip-btn'), typeHint: $('type-hint'),
    feedback: $('feedback'), verdict: $('fb-verdict'), why: $('fb-why'),
    fbName: $('fb-name'), fbDef: $('fb-def'), fbTrivia: $('fb-trivia'),
    fbWiki: $('fb-wiki'), moreTrivia: $('more-trivia'),
    next: $('next-btn'),
    live: $('live'), endH: $('end-h'),
    endScore: $('end-score'), endMsg: $('end-msg'), review: $('end-review'),
    again: $('again-btn'), menu: $('menu-btn')
  };

  const settings = { diff: 'easy', len: '10' };
  try {
    const saved = JSON.parse(localStorage.getItem('falacias-settings') || '{}');
    if (saved.diff === 'easy' || saved.diff === 'medium') settings.diff = saved.diff;
    if (['10', '20', 'all'].includes(saved.len)) settings.len = saved.len;
  } catch (e) { /* sin almacenamiento: seguimos con los valores por defecto */ }

  let game = null; // { questions, i, score, misses, answered }
  let trivia = { list: [], i: 0 };

  // Rellena `target` con la situación; cada turno de diálogo (\n) va en su propia
  // línea, y los que empiezan por raya llevan sangría francesa.
  function fillSituation(target, text) {
    target.replaceChildren(...text.split('\n').map(line => {
      const p = document.createElement('p');
      p.textContent = line;
      if (line.startsWith('—')) p.className = 'dlg';
      return p;
    }));
  }

  // ---------- utilidades ----------
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // minúsculas, sin acentos ni signos: «Ángel» y "angel" son iguales
  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const keys = Object.fromEntries(FAL.map(f => [f.id, [f.nombre, ...(f.alias || [])].map(norm)]));

  function show(screen) {
    el.start.hidden = screen !== 'start';
    el.quiz.hidden = screen !== 'quiz';
    el.end.hidden = screen !== 'end';
    el.home.hidden = screen === 'start';
    el.body.dataset.screen = screen;
  }

  function syncSettingsUI() {
    for (const b of el.diffGroup.children) b.setAttribute('aria-pressed', String(b.dataset.diff === settings.diff));
    for (const b of el.lenGroup.children) b.setAttribute('aria-pressed', String(b.dataset.len === settings.len));
    el.startMeta.textContent = ENT.length + ' situaciones · ' + FAL.length + ' falacias';
  }

  function saveSettings() {
    try { localStorage.setItem('falacias-settings', JSON.stringify(settings)); } catch (e) { /* ignorar */ }
  }

  // ---------- partida ----------
  function buildQuestions() {
    let list = shuffle(ENT);
    // evita dos preguntas seguidas de la misma falacia cuando se puede
    for (let i = 1; i < list.length; i++) {
      if (list[i].f === list[i - 1].f) {
        const j = list.findIndex((e, k) => k > i && e.f !== list[i - 1].f);
        if (j > -1) [list[i], list[j]] = [list[j], list[i]];
      }
    }
    if (settings.len !== 'all') list = list.slice(0, Number(settings.len));
    return list;
  }

  function startGame() {
    game = { questions: buildQuestions(), i: 0, score: 0, misses: [], answered: false };
    show('quiz');
    renderQuestion();
  }

  function renderQuestion() {
    const q = game.questions[game.i];
    game.answered = false;
    const total = game.questions.length;
    el.qCount.textContent = (game.i + 1) + ' / ' + total;
    el.scoreLive.textContent = 'Aciertos: ' + game.score;
    el.barFill.style.width = (game.i / total * 100) + '%';
    fillSituation(el.qText, q.t);
    el.feedback.hidden = true;

    if (settings.diff === 'easy') {
      el.form.hidden = true;
      el.options.hidden = false;
      // los distractores nunca incluyen la correcta ni falacias fáciles de confundir con ella
      const bad = new Set([q.f, ...(byId[q.f].confunde || []),
        ...FAL.filter(g => (g.confunde || []).includes(q.f)).map(g => g.id)]);
      const others = shuffle(FAL.filter(f => !bad.has(f.id))).slice(0, 3);
      const opts = shuffle([byId[q.f], ...others]);
      el.options.replaceChildren(...opts.map((f, n) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'option';
        b.dataset.id = f.id;
        b.textContent = (n + 1) + '. ' + f.nombre;
        b.addEventListener('click', () => answer(f.id));
        return b;
      }));
    } else {
      el.options.hidden = true;
      el.options.replaceChildren();
      el.form.hidden = false;
      el.answer.value = '';
      el.answer.disabled = false;
      el.answer.className = '';
      el.submit.hidden = false;
      el.skip.hidden = false;
      el.typeHint.textContent = '';
      clearTimeout(blurTimer);
      closeSuggest();
      el.answer.focus({ preventScroll: true });
      return;
    }
    // el foco pasa a la situación para que teclado y lector de pantalla no se pierdan
    el.qText.focus({ preventScroll: true });
  }

  function answer(chosenId) {
    if (game.answered) return;
    game.answered = true;
    const q = game.questions[game.i];
    const ok = chosenId === q.f;
    if (ok) game.score++;
    else game.misses.push({ q, chosen: chosenId });
    el.scoreLive.textContent = 'Aciertos: ' + game.score;

    if (settings.diff === 'easy') {
      for (const b of el.options.children) {
        b.disabled = true;
        if (b.dataset.id === q.f) b.classList.add('correct');
        else if (b.dataset.id === chosenId) b.classList.add('wrong');
        else b.classList.add('dim');
      }
    } else {
      el.answer.disabled = true;
      el.answer.classList.add(ok ? 'correct' : 'wrong');
      el.submit.hidden = true;
      el.skip.hidden = true;
      closeSuggest();
    }

    const f = byId[q.f];
    el.verdict.className = 'verdict ' + (ok ? 'ok' : 'no');
    el.verdict.textContent = ok
      ? '¡Correcto!'
      : (chosenId ? 'Incorrecto. La respuesta era: ' + f.nombre : 'Sin respuesta. Era: ' + f.nombre);
    el.why.textContent = q.w;
    el.fbName.textContent = f.nombre;
    el.fbDef.textContent = f.def;
    // el primer dato se elige al azar; «Otro dato» recorre los demás en orden
    trivia = { list: f.trivia, i: Math.floor(Math.random() * f.trivia.length) };
    el.fbTrivia.textContent = trivia.list[trivia.i];
    el.moreTrivia.hidden = f.trivia.length < 2;
    el.fbWiki.href = f.wiki;
    el.fbWiki.setAttribute('aria-label', 'Saber más sobre «' + f.nombre + '» en Wikipedia (se abre en una pestaña nueva)');
    el.next.textContent = game.i + 1 < game.questions.length ? 'Siguiente' : 'Ver resultado';
    el.feedback.hidden = false;
    el.barFill.style.width = ((game.i + 1) / game.questions.length * 100) + '%';
    // anuncio para lectores de pantalla (la región vive siempre en el DOM)
    el.live.textContent = el.verdict.textContent + '. ' + q.w;
    el.next.focus({ preventScroll: true });
    // si el resultado no cabe en pantalla, alinea su inicio (el veredicto) arriba
    const r = el.feedback.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.verdict.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    }
  }

  function next() {
    if (!game.answered) return;
    if (game.i + 1 < game.questions.length) {
      game.i++;
      renderQuestion();
      window.scrollTo({ top: 0 });
    } else {
      renderEnd();
    }
  }

  function renderEnd() {
    show('end');
    const total = game.questions.length;
    const pct = Math.round(game.score / total * 100);
    el.endScore.textContent = game.score + ' / ' + total + ' (' + pct + ' %)';
    el.endMsg.textContent =
      pct === 100 ? '¡Perfecto! Nadie te la cuela.' :
      pct >= 80 ? 'Muy bien: tienes buen ojo para los malos argumentos.' :
      pct >= 50 ? 'Vas por buen camino. Repasa los fallos y vuelve a intentarlo.' :
      'Las falacias son traicioneras. Revisa las explicaciones y prueba de nuevo.';

    el.review.replaceChildren();
    if (game.misses.length) {
      const h = document.createElement('h3');
      h.textContent = 'Para repasar (' + game.misses.length + ')';
      el.review.append(h);
      for (const m of game.misses) {
        const d = document.createElement('details');
        const s = document.createElement('summary');
        const f = byId[m.q.f];
        s.textContent = f.nombre;
        const bq = document.createElement('blockquote');
        fillSituation(bq, m.q.t);
        const p = document.createElement('p');
        p.textContent = m.q.w;
        d.append(s, bq, p);
        el.review.append(d);
      }
    }
    window.scrollTo({ top: 0 });
    el.endH.focus({ preventScroll: true });
  }

  // ---------- autocompletado (modo medio) ----------
  let matches = [];   // [{ f, via }]; via = alias que ha coincidido, si no es el nombre
  let active = -1;
  let blurTimer = 0;

  // Cada palabra escrita debe ser el inicio de alguna palabra del nombre o alias,
  // sin importar el orden: «escoces verdadero» encuentra «Ningún verdadero escocés».
  function search(q) {
    const nq = norm(q);
    if (!nq) return [];
    const tokens = nq.split(' ');
    const res = [];
    for (const f of FAL) {
      const labels = [f.nombre, ...(f.alias || [])];
      let best = 99, via = null;
      keys[f.id].forEach((k, n) => {
        const words = k.split(' ');
        let score = 99;
        if (k.startsWith(nq)) score = 0;
        else if (tokens.every(t => words.some(w => w.startsWith(t)))) score = 1;
        else if (k.includes(nq)) score = 2;
        // en caso de empate gana el nombre canónico (n = 0 va primero)
        if (score < best) { best = score; via = n > 0 ? labels[n] : null; }
      });
      if (best < 99) res.push({ f, best, via });
    }
    res.sort((a, b) => a.best - b.best || a.f.nombre.localeCompare(b.f.nombre, 'es'));
    return res;
  }

  function highlight(name, q) {
    // marca el texto escrito dentro del nombre (sin acentos, igual longitud por carácter)
    const nq = norm(q);
    const plain = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    // NFD sin marcas conserva la longitud de cada carácter base de `name` salvo casos raros
    const idx = plain.length === name.length ? plain.indexOf(nq) : -1;
    const frag = document.createDocumentFragment();
    if (idx < 0 || !nq) { frag.append(name); return frag; }
    frag.append(name.slice(0, idx));
    const m = document.createElement('mark');
    m.textContent = name.slice(idx, idx + nq.length);
    frag.append(m, name.slice(idx + nq.length));
    return frag;
  }

  function renderSuggest() {
    clearTimeout(blurTimer);
    matches = search(el.answer.value);
    active = -1;
    el.suggest.replaceChildren();
    if (!matches.length) {
      closeSuggest();
      if (el.answer.value.trim()) el.typeHint.textContent = 'No hay coincidencias. Prueba con otra palabra.';
      return;
    }
    el.typeHint.textContent = '';
    matches.forEach(({ f, via }, n) => {
      const li = document.createElement('li');
      li.id = 'sg-' + n;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.append(highlight(f.nombre, el.answer.value));
      if (via) {
        const v = document.createElement('span');
        v.className = 'via';
        v.textContent = ' · ' + via;
        li.append(v);
      }
      // mousedown evita que el input pierda el foco antes del click
      li.addEventListener('mousedown', e => e.preventDefault());
      li.addEventListener('click', () => chooseSuggestion(n));
      el.suggest.append(li);
    });
    el.suggest.hidden = false;
    el.answer.setAttribute('aria-expanded', 'true');
  }

  function closeSuggest() {
    el.suggest.hidden = true;
    el.suggest.replaceChildren();
    el.answer.setAttribute('aria-expanded', 'false');
    el.answer.removeAttribute('aria-activedescendant');
    matches = [];
    active = -1;
  }

  function setActive(n) {
    const items = el.suggest.children;
    if (!items.length) return;
    active = (n + items.length) % items.length;
    for (let i = 0; i < items.length; i++) items[i].setAttribute('aria-selected', String(i === active));
    el.answer.setAttribute('aria-activedescendant', items[active].id);
    items[active].scrollIntoView({ block: 'nearest' });
  }

  function chooseSuggestion(n) {
    el.answer.value = matches[n].f.nombre;
    closeSuggest();
    el.typeHint.textContent = '';
    el.answer.focus();
  }

  // devuelve el id de la falacia que representa el texto, o null
  function resolveAnswer() {
    const nq = norm(el.answer.value);
    if (!nq) return null;
    for (const f of FAL) if (keys[f.id].includes(nq)) return f.id;
    const found = search(el.answer.value);
    return found.length === 1 ? found[0].f.id : null;
  }

  // ---------- eventos ----------
  el.diffGroup.addEventListener('click', e => {
    const b = e.target.closest('[data-diff]');
    if (!b) return;
    settings.diff = b.dataset.diff; syncSettingsUI(); saveSettings();
  });
  el.lenGroup.addEventListener('click', e => {
    const b = e.target.closest('[data-len]');
    if (!b) return;
    settings.len = b.dataset.len; syncSettingsUI(); saveSettings();
  });
  el.startBtn.addEventListener('click', startGame);
  el.again.addEventListener('click', startGame);
  const goHome = () => { show('start'); el.startBtn.focus({ preventScroll: true }); };
  el.menu.addEventListener('click', goHome);
  el.home.addEventListener('click', goHome);
  el.next.addEventListener('click', next);
  el.moreTrivia.addEventListener('click', () => {
    trivia.i = (trivia.i + 1) % trivia.list.length;
    el.fbTrivia.textContent = trivia.list[trivia.i];
  });

  el.answer.addEventListener('input', renderSuggest);
  el.answer.addEventListener('blur', () => { blurTimer = setTimeout(closeSuggest, 100); });
  el.answer.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (el.suggest.hidden) renderSuggest(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Escape') { closeSuggest(); }
    else if (e.key === 'Enter' && !el.suggest.hidden && active > -1) {
      e.preventDefault();
      chooseSuggestion(active);
    }
  });

  el.form.addEventListener('submit', e => {
    e.preventDefault();
    if (game.answered) return;
    const id = resolveAnswer();
    if (!id) {
      el.typeHint.textContent = el.answer.value.trim()
        ? 'Elige una falacia de la lista de sugerencias.'
        : 'Escribe el nombre de una falacia.';
      return;
    }
    answer(id);
  });
  el.skip.addEventListener('click', () => answer(null));

  // atajos 1-4 en modo fácil
  document.addEventListener('keydown', e => {
    if (el.quiz.hidden || settings.diff !== 'easy' || game.answered || e.ctrlKey || e.metaKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 4) {
      const b = el.options.children[n - 1];
      if (b) b.click();
    }
  });

  syncSettingsUI();
  show('start');
})();
