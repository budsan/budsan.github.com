// The user's data, kept in a Web Storage object. Progress is never lost silently:
// stored data that cannot be read or understood is not overwritten by save().
(function () {
  const KEY = 'repaso-data';
  const MAX_NEW_PER_DAY = 200;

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
  // Date.parse rolls 2026-02-31 over into March, so the date must survive the round trip.
  const isDayKey = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
    && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

  const isCard = (c) => isObject(c)
    && Number.isFinite(c.s) && c.s >= 0.001 && c.s <= 36500 // the range fsrs.review keeps to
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
    if (!valid) return { error: 'La copia está dañada o incompleta.' };
    data.settings.newPerDay = Math.min(data.settings.newPerDay, MAX_NEW_PER_DAY);
    return { data };
  }

  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  // what a set of data holds, to tell the user before it is replaced
  const describe = (data) => plural(new Set(data.decks).size, 'mazo') + ' y '
    + plural(Object.keys(data.cards).length, 'tarjeta') + ' con progreso';

  function create(storage) {
    let unread = false; // the last read failed, so storage may hold data we have not seen
    let unsaved = false; // memory has changes that a save() or a write could not put in storage
    let corruptText = null;
    let lastText; // the stored text last read or written; undefined until then
    let cleanJson = JSON.stringify(fresh()); // memory as of the last read or write

    // Whether memory holds progress that storage does not. While storage is unread, changes
    // count even if save() was never called.
    const hasChanges = () => corruptText === null
      && (unsaved || (unread && JSON.stringify(store.data) !== cleanJson));

    // Returns {text}, or null when storage cannot be read.
    function readStored() {
      try {
        return { text: storage.getItem(KEY) };
      } catch (e) {
        unread = true;
        store.status = 'unwritable';
        return null;
      }
    }

    function write() {
      const json = JSON.stringify(store.data);
      try {
        storage.setItem(KEY, json);
      } catch (e) {
        unsaved = true;
        store.status = 'unwritable';
        return false;
      }
      lastText = cleanJson = json;
      unsaved = false;
      store.status = 'ok';
      return true;
    }

    // Writes pending changes, but only over the text this store last saw, or over nothing.
    // Otherwise neither side is dropped, until an import or a reset.
    function flush(text) {
      unsaved = true;
      if (text === lastText || (lastText === undefined && text === null)) {
        unread = false;
        return write();
      }
      store.status = 'unwritable';
      return false;
    }

    // An explicit replacement of everything, which also overrides corrupt or unread storage.
    function replace(data) {
      store.data = data;
      corruptText = null;
      const stored = readStored(); // what is being overridden, in case the write has to be retried
      if (stored) lastText = stored.text;
      unread = false;
      write();
    }

    const store = {
      data: fresh(),
      status: 'ok',

      save() {
        if (corruptText !== null) return false;
        // always compared: another tab may have saved since this one last looked
        const stored = readStored();
        if (!stored) {
          if (lastText !== undefined) unsaved = true;
          return false;
        }
        // Never read and nothing changed: there is nothing to save, and reload() can recover.
        if (lastText === undefined && stored.text !== null && !hasChanges()) return false;
        return flush(stored.text);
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
        const stored = readStored();
        if (!stored) return;
        if (hasChanges()) {
          flush(stored.text);
          return;
        }
        const { text } = stored;
        const { data, error } = text === null ? { data: fresh() } : parse(text);
        unread = false;
        unsaved = false;
        if (error) {
          corruptText = text;
          store.status = 'corrupt';
          return;
        }
        corruptText = null;
        store.data = data;
        lastText = text;
        cleanJson = JSON.stringify(data);
        store.status = 'ok';
      },

      reset() {
        replace(fresh());
      },
    };

    store.reload();
    return store;
  }

  const api = { create, describe, MAX_NEW_PER_DAY };
  globalThis.Repaso = globalThis.Repaso || {};
  globalThis.Repaso.store = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
