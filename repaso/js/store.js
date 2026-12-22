// The user's data, kept in a Web Storage object. Progress is never lost silently:
// stored data that cannot be read or understood is not overwritten by save().
(function () {
  const KEY = 'repaso-data';

  const fresh = () => ({
    version: 1,
    decks: [],
    settings: { newPerDay: 10 },
    cards: {},
    day: { key: null, introduced: [], extra: 0, pending: [] },
  });

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isStrings = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
  const isCount = (v) => Number.isInteger(v) && v >= 0;
  const isDayKey = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));

  const isCard = (c) => isObject(c)
    && Number.isFinite(c.s) && c.s > 0
    && Number.isFinite(c.d) && c.d >= 1 && c.d <= 10
    && isDayKey(c.due) && isDayKey(c.last)
    && isCount(c.reps) && isCount(c.lapses)
    && isObject(c.seen) && Object.values(c.seen).every(Number.isFinite);

  const isDay = (day) => isObject(day)
    && (day.key === null || isDayKey(day.key))
    && isStrings(day.introduced) && isCount(day.extra) && isStrings(day.pending);

  // Returns the data, or a message (in Spanish, for the user) saying what is wrong.
  function parse(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return { error: 'El archivo no es JSON válido.' };
    }
    if (!isObject(data) || data.version === undefined) return { error: 'No es una copia de Repaso.' };
    if (data.version !== 1) return { error: 'La versión de la copia no es compatible.' };
    const valid = isStrings(data.decks)
      && isObject(data.settings) && isCount(data.settings.newPerDay)
      && isObject(data.cards) && Object.values(data.cards).every(isCard)
      && isDay(data.day);
    return valid ? { data } : { error: 'La copia está dañada o incompleta.' };
  }

  function create(storage) {
    let unread = false; // storage could not be read, so it may hold data we must not overwrite
    let unsaved = false; // the last write failed, so memory is newer than storage
    let corruptText = null;

    function write() {
      try {
        storage.setItem(KEY, JSON.stringify(store.data));
      } catch (e) {
        unsaved = true;
        store.status = 'unwritable';
        return false;
      }
      unsaved = false;
      store.status = 'ok';
      return true;
    }

    // An explicit replacement of everything, which also overrides corrupt or unread storage.
    function replace(data) {
      store.data = data;
      unread = false;
      corruptText = null;
      write();
    }

    const store = {
      data: fresh(),
      status: 'ok',

      save() {
        if (corruptText !== null || unread) return false;
        return write();
      },

      // When the stored data is corrupt, this is that text, so that it can be rescued.
      export() {
        return corruptText !== null ? corruptText : JSON.stringify(store.data);
      },

      import(text) {
        const { data, error } = parse(text);
        if (error) return { ok: false, error };
        replace(data);
        return { ok: true };
      },

      reload() {
        if (unsaved) return;
        let text;
        try {
          text = storage.getItem(KEY);
        } catch (e) {
          unread = true;
          store.status = 'unwritable';
          return;
        }
        unread = false;
        corruptText = null;
        store.status = 'ok';
        if (text === null) {
          store.data = fresh();
          return;
        }
        const { data, error } = parse(text);
        if (error) {
          corruptText = text;
          store.status = 'corrupt';
        } else {
          store.data = data;
        }
      },

      reset() {
        replace(fresh());
      },
    };

    store.reload();
    return store;
  }

  const api = { create };
  globalThis.Repaso = globalThis.Repaso || {};
  globalThis.Repaso.store = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
