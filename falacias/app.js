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
    feedback: $('feedback'), verdict: $('fb-verdict'), why: $('fb-why'), contrast: $('fb-contrast'),
    fbName: $('fb-name'), fbDef: $('fb-def'), fbTrivia: $('fb-trivia'),
    fbAka: $('fb-aka'), fbAkaList: $('fb-aka-list'),
    fbOrigLang: $('fb-orig-lang'), fbOrigList: $('fb-orig-list'),
    fbWiki: $('fb-wiki'), moreTrivia: $('more-trivia'),
    next: $('next-btn'),
    live: $('live'), endH: $('end-h'),
    endScore: $('end-score'), endMsg: $('end-msg'), review: $('end-review'),
    study: $('screen-study'), studyBtn: $('study-btn'), studySelect: $('study-select'),
    studyName: $('study-name'), studyDef: $('study-def'),
    studyOrigLang: $('study-orig-lang'), studyOrigList: $('study-orig-list'),
    studyAka: $('study-aka'), studyAkaList: $('study-aka-list'),
    studyExamples: $('study-examples'), studyTrivia: $('study-trivia'), studyWiki: $('study-wiki'),
    studyPrev: $('study-prev'), studyNext: $('study-next'), studyCount: $('study-count'),
    again: $('again-btn'), retry: $('retry-btn'), menu: $('menu-btn')
  };

  const settings = { diff: 'easy', len: '10' };
  try {
    const saved = JSON.parse(localStorage.getItem('falacias-settings') || '{}');
    if (['easy', 'medium', 'hard'].includes(saved.diff)) settings.diff = saved.diff;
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

  // falacias fáciles de confundir entre sí (la relación vale en los dos sentidos)
  function isNear(a, b) {
    return !!(byId[a] && byId[b]) &&
      ((byId[a].confunde || []).includes(b) || (byId[b].confunde || []).includes(a));
  }

  function chip(text) {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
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
  // nombres que pueden salir como sugerencia: el principal primero.
  // En difícil solo valen los del idioma original.
  function labelsOf(f) {
    if (settings.diff === 'hard') return f.original;
    const all = [f.nombre, ...f.original, ...(f.alias || []), ...(f.relacionados || [])];
    return all.filter((l, i) => all.findIndex(o => norm(o) === norm(l)) === i);
  }
  // variantes que solo sirven para buscar
  function hiddenOf(f) {
    return settings.diff === 'hard' ? [] : f.variantes || [];
  }

  function show(screen) {
    el.start.hidden = screen !== 'start';
    el.quiz.hidden = screen !== 'quiz';
    el.end.hidden = screen !== 'end';
    el.study.hidden = screen !== 'study';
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

  // ---------- estudiar ----------
  let studyAt = 0; // se recuerda la ficha al volver del menú

  function renderStudy(i) {
    studyAt = (i + FAL.length) % FAL.length;
    const f = FAL[studyAt];
    el.studySelect.value = String(studyAt);
    el.studyCount.textContent = (studyAt + 1) + ' / ' + FAL.length;
    el.studyName.textContent = f.nombre;
    el.studyDef.textContent = f.def;
    el.studyOrigLang.textContent = f.idioma;
    el.studyOrigList.replaceChildren(...f.original.map(chip));
    el.studyAka.hidden = !(f.alias || []).length;
    el.studyAkaList.replaceChildren(...(f.alias || []).map(chip));
    el.studyExamples.replaceChildren(...ENT.filter(e => e.f === f.id).map(e => {
      const box = document.createElement('div');
      const quote = document.createElement('blockquote');
      quote.className = 'situation';
      fillSituation(quote, e.t);
      const why = document.createElement('p');
      why.className = 'study-why';
      why.textContent = e.w;
      box.append(quote, why);
      return box;
    }));
    el.studyTrivia.replaceChildren(...f.trivia.map(chip));
    el.studyWiki.href = f.wiki;
  }

  // al cambiar de ficha se vuelve arriba y el foco va a su título
  function goStudy(i) {
    show('study');
    renderStudy(i);
    window.scrollTo({ top: 0 });
    el.studyName.focus({ preventScroll: true });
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

  function startGame(questions) {
    game = { questions: questions || buildQuestions(), i: 0, score: 0, misses: [], answered: false };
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
      const others = shuffle(FAL.filter(f => f.id !== q.f && !isNear(f.id, q.f))).slice(0, 3);
      const opts = shuffle([byId[q.f], ...others]);
      el.options.replaceChildren(...opts.map((f, n) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'option';
        b.dataset.id = f.id;
        b.textContent = (n + 1) + '. ' + f.nombre;
        // una sola línea de otros nombres: los que no caben enteros no se ven
        const others = [...f.original, ...(f.alias || [])].filter(a => norm(a) !== norm(f.nombre));
        if (others.length) {
          const line = document.createElement('span');
          line.className = 'option-aka';
          line.append(...others.map(a => {
            const item = document.createElement('span');
            item.textContent = a;
            return item;
          }));
          b.append(line);
        }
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
      el.answer.placeholder = settings.diff === 'hard'
        ? 'Nombre original (latín o inglés)…' : 'Escribe para buscar…';
      clearTimeout(blurTimer);
      closeSuggest();
      if (!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) {
        el.answer.focus({ preventScroll: true });
        return;
      }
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
    // en fácil nunca se ofrecen falacias parecidas, así que «casi» solo sale al escribir
    const near = !ok && isNear(chosenId, q.f);
    if (near && settings.diff !== 'easy') el.answer.className = 'near';
    el.verdict.className = 'verdict ' + (ok ? 'ok' : near ? 'near' : 'no');
    el.verdict.textContent = ok ? '¡Correcto!'
      : near ? 'Casi. Aquí encaja mejor: ' + f.nombre
      : chosenId ? 'Incorrecto. La respuesta era: ' + f.nombre
      : 'Sin respuesta. Era: ' + f.nombre;
    el.why.textContent = q.w;
    el.contrast.hidden = !near;
    el.contrast.textContent = near
      ? 'Elegiste ' + byId[chosenId].nombre + ', que está muy cerca: ' + byId[chosenId].def : '';
    el.fbName.textContent = f.nombre;
    el.fbDef.textContent = f.def;
    el.fbOrigLang.textContent = f.idioma;
    el.fbOrigList.replaceChildren(...f.original.map(chip));
    el.fbAka.hidden = !(f.alias || []).length;
    el.fbAkaList.replaceChildren(...(f.alias || []).map(chip));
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
    el.live.textContent = el.verdict.textContent + '. ' + q.w + ' ' + el.contrast.textContent;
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
    el.retry.hidden = !game.misses.length;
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
        // qué respondiste frente a lo que era, con las dos definiciones
        const line = (title, text) => {
          const row = document.createElement('p');
          const b = document.createElement('strong');
          b.textContent = title;
          row.append(b, text);
          d.append(row);
        };
        const mine = byId[m.chosen];
        if (mine) line('Respondiste: ' + mine.nombre + '. ', mine.def);
        else line('No respondiste.', '');
        line('Era: ' + f.nombre + '. ', f.def);
        el.review.append(d);
      }
    }
    window.scrollTo({ top: 0 });
    el.endH.focus({ preventScroll: true });
  }

  // ---------- autocompletado (modo medio) ----------
  let matches = [];   // [{ f, label }]; label = nombre o alias que ha coincidido
  let active = -1;
  let blurTimer = 0;
  let announceTimer = 0;
  const MAX_ROWS = 10;

  // Cada palabra escrita debe ser el inicio de alguna palabra del nombre o alias,
  // sin importar el orden: «escoces verdadero» encuentra «Ningún verdadero escocés».
  function search(q) {
    const nq = norm(q);
    if (!nq) return [];
    const tokens = nq.split(' ');
    const score = label => {
      const k = norm(label);
      const words = k.split(' ');
      if (k.startsWith(nq)) return 0;
      if (tokens.every(t => words.some(w => w.startsWith(t)))) return 1;
      return k.includes(nq) ? 2 : 99;
    };
    const groups = [];
    for (const f of FAL) {
      const hits = labelsOf(f).map(label => ({ f, label, s: score(label) })).filter(h => h.s < 99);
      // si solo coincide una variante oculta, se ofrece el nombre principal
      if (!hits.length) {
        const s = Math.min(99, ...hiddenOf(f).map(score));
        if (s < 99) hits.push({ f, label: f.nombre, s });
      }
      if (hits.length) groups.push({ f, hits, best: Math.min(...hits.map(h => h.s)) });
    }
    // las filas de una misma falacia van juntas, la mejor coincidencia primero
    groups.sort((a, b) => a.best - b.best || a.f.nombre.localeCompare(b.f.nombre, 'es'));
    const all = groups.flatMap(g => g.hits.sort((a, b) => a.s - b.s));
    // las coincidencias a mitad de palabra solo sirven si no hay nada mejor
    const good = all.filter(h => h.s < 2);
    return good.length ? good : (nq.length < 3 ? [] : all);
  }

  // recorta a `max` filas repartiéndolas por turnos, para que no acapare una falacia
  function limit(rows, max) {
    const seen = {};
    const turn = rows.map((r, i) => ({ i, n: seen[r.f.id] = (seen[r.f.id] || 0) + 1 }));
    const keep = new Set(turn.sort((a, b) => a.n - b.n || a.i - b.i).slice(0, max).map(t => t.i));
    return rows.filter((r, i) => keep.has(i));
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
    clearTimeout(announceTimer);
    const found = search(el.answer.value);
    matches = limit(found, MAX_ROWS);
    active = -1;
    el.suggest.replaceChildren();
    if (!matches.length) {
      closeSuggest();
      if (el.answer.value.trim()) el.typeHint.textContent = settings.diff === 'hard'
        ? 'No hay coincidencias. Usa el nombre original, en latín o inglés.'
        : 'No hay coincidencias. Prueba con otra palabra.';
      return;
    }
    el.typeHint.textContent = '';
    matches.forEach(({ f, label }, n) => {
      const li = document.createElement('li');
      li.id = 'sg-' + n;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.append(highlight(label, el.answer.value));
      // en difícil no se enseña la traducción: sería una pista
      if (settings.diff !== 'hard' && label !== f.nombre) {
        const v = document.createElement('span');
        v.className = 'via';
        const arrow = document.createElement('span');
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = ' → ';
        const es = document.createElement('span');
        es.className = 'sr-only';
        es.textContent = ', es ';
        v.append(arrow, es, f.nombre);
        li.append(v);
      }
      li.addEventListener('mousemove', () => { if (active !== n) setActive(n, false); });
      li.addEventListener('click', () => chooseSuggestion(n));
      el.suggest.append(li);
    });
    if (found.length > matches.length) {
      const more = document.createElement('li');
      more.className = 'more';
      more.setAttribute('role', 'presentation');
      more.textContent = 'Hay ' + (found.length - matches.length) + ' más: sigue escribiendo.';
      el.suggest.append(more);
    }
    el.suggest.hidden = false;
    el.answer.setAttribute('aria-expanded', 'true');
    // se anuncia cuántas hay cuando se deja de escribir un momento
    const count = matches.length === 1 ? '1 sugerencia' : matches.length + ' sugerencias';
    announceTimer = setTimeout(() => { el.live.textContent = count; }, 500);
  }

  function closeSuggest() {
    clearTimeout(announceTimer);
    el.suggest.hidden = true;
    el.suggest.replaceChildren();
    el.answer.setAttribute('aria-expanded', 'false');
    el.answer.removeAttribute('aria-activedescendant');
    matches = [];
    active = -1;
  }

  function setActive(n, scroll = true) {
    const items = el.suggest.querySelectorAll('[role="option"]');
    if (!items.length) return;
    active = (n + items.length) % items.length;
    for (let i = 0; i < items.length; i++) items[i].setAttribute('aria-selected', String(i === active));
    el.answer.setAttribute('aria-activedescendant', items[active].id);
    if (scroll) items[active].scrollIntoView({ block: 'nearest' });
  }

  function chooseSuggestion(n) {
    el.answer.value = matches[n].label;
    closeSuggest();
    el.typeHint.textContent = '';
    el.answer.focus();
  }

  // devuelve el id de la falacia que representa el texto, o null
  function resolveAnswer() {
    const nq = norm(el.answer.value);
    if (!nq) return null;
    for (const f of FAL) if ([...labelsOf(f), ...hiddenOf(f)].some(l => norm(l) === nq)) return f.id;
    const found = new Set(search(el.answer.value).map(h => h.f.id));
    return found.size === 1 ? [...found][0] : null;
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
  el.startBtn.addEventListener('click', () => startGame());
  el.again.addEventListener('click', () => startGame());
  el.studySelect.append(...FAL.map((f, i) => new Option((i + 1) + '. ' + f.nombre, i)));
  el.studyBtn.addEventListener('click', () => goStudy(studyAt));
  el.studySelect.addEventListener('change', () => renderStudy(Number(el.studySelect.value)));
  el.studyPrev.addEventListener('click', () => goStudy(studyAt - 1));
  el.studyNext.addEventListener('click', () => goStudy(studyAt + 1));
  // flechas izquierda y derecha para pasar de ficha (el desplegable usa las suyas)
  document.addEventListener('keydown', e => {
    if (el.study.hidden || e.target === el.studySelect || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') goStudy(studyAt - 1);
    else if (e.key === 'ArrowRight') goStudy(studyAt + 1);
  });
  el.retry.addEventListener('click', () => startGame(shuffle(game.misses.map(m => m.q))));
  const goHome = () => { show('start'); el.startBtn.focus({ preventScroll: true }); };
  el.menu.addEventListener('click', goHome);
  el.home.addEventListener('click', goHome);
  el.next.addEventListener('click', next);
  el.moreTrivia.addEventListener('click', () => {
    trivia.i = (trivia.i + 1) % trivia.list.length;
    el.fbTrivia.textContent = trivia.list[trivia.i];
  });

  // en toda la lista (también su barra): así el campo no pierde el foco
  el.suggest.addEventListener('mousedown', e => e.preventDefault());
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
    const typed = norm(el.answer.value);
    const names = [...labelsOf(byId[id]), ...hiddenOf(byId[id])];
    if (!names.some(l => norm(l) === typed)) el.answer.value = labelsOf(byId[id])[0];
    answer(id);
  });
  el.skip.addEventListener('click', () => answer(null));
  // si el campo perdiera el foco, la lista se cerraría y los botones se moverían
  for (const b of [el.submit, el.skip]) b.addEventListener('mousedown', e => e.preventDefault());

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
