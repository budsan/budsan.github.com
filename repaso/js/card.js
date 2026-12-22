// Draws the content of a card. Deck text only ever goes in through textContent.
(function () {
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // an element with interface text, which is in Spanish whatever the deck language
  function ui(tag, className, text) {
    const node = el(tag, className, text);
    node.lang = 'es';
    return node;
  }

  // One paragraph per line; dialogue turns (opened by a dash) get a hanging indent.
  function fillText(container, text) {
    container.replaceChildren(...String(text).split('\n')
      .filter((line) => line.trim())
      .map((line) => el('p', line.startsWith('—') ? 'dlg' : '', line)));
  }

  // An image that offers to try again when it does not load.
  // onLoad and onError let the caller react as well.
  function image({ src, alt }, { onLoad, onError, actions = [] } = {}) {
    const box = el('div', 'pic');
    box.tabIndex = -1; // holds the focus while a retry is loading
    function load() {
      const img = el('img');
      img.alt = alt || '';
      img.addEventListener('load', () => { if (onLoad) onLoad(); });
      img.addEventListener('error', () => {
        const fail = ui('div', 'pic-error');
        fail.setAttribute('role', 'alert');
        const retry = el('button', 'ghost small', 'Reintentar');
        retry.type = 'button';
        retry.addEventListener('click', () => {
          load();
          box.focus({ preventScroll: true });
        });
        const row = el('div', 'row');
        row.append(retry, ...actions);
        fail.append(el('p', '', 'No se ha podido cargar la imagen.'), row);
        const retried = document.activeElement === box;
        box.replaceChildren(fail);
        if (retried) retry.focus({ preventScroll: true });
        if (onError) onError();
      });
      img.src = src;
      box.replaceChildren(img);
    }
    load();
    return box;
  }

  function block(b) {
    if (b.type === 'img') {
      const figure = el('figure');
      figure.append(image(b));
      if (b.caption || b.credit) {
        const caption = el('figcaption');
        if (b.caption) caption.append(el('span', 'caption', b.caption));
        if (b.credit) caption.append(el('span', 'credit', b.credit));
        figure.append(caption);
      }
      return figure;
    }
    const text = el('div', 'text-block');
    fillText(text, b.text);
    return text;
  }

  function link({ label, url }) {
    const a = el('a', 'ext', label);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.append(ui('span', 'sr-only', ' (se abre en una pestaña nueva)'));
    return a;
  }

  // The whole explanation: that of the variant asked, then what is common to the card.
  function render(container, card, variant) {
    const info = card.info || {};
    const parts = (variant.explain || []).map(block);
    if (info.def) parts.push(el('p', 'def', info.def));
    for (const line of info.lines || []) parts.push(el('p', 'line', line));
    if (info.trivia && info.trivia.length) {
      const trivia = el('div', 'trivia');
      const list = el('ul');
      list.append(...info.trivia.map((t) => el('li', '', t)));
      trivia.append(ui('h3', 'kicker', 'Curiosidades'), list);
      parts.push(trivia);
    }
    const links = (info.links || []).filter((l) => /^https?:\/\//i.test(l.url));
    if (links.length) {
      const row = el('p', 'links');
      row.append(...links.map(link));
      parts.push(row);
    }
    container.replaceChildren(...parts);
  }

  globalThis.Repaso = globalThis.Repaso || {};
  globalThis.Repaso.card = { render, fillText, image };
})();
