// FSRS-5 scheduling, using only the Good and Again grades.
(function () {
  const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192,
    1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
  const GOOD = 3;
  const AGAIN = 1;
  const MS_PER_DAY = 86400000;
  const DAY_START_HOUR = 4;
  // Range of a stability, in days. store.js rejects data outside it.
  const MIN_S = 0.001;
  const MAX_S = 36500;

  const toKey = (utcMs) => new Date(utcMs).toISOString().slice(0, 10);
  const toUtc = (key) => Date.parse(key + 'T00:00:00Z');

  // Local calendar date of the study day, which starts at 04:00 wall-clock time.
  function dayKey(date) {
    const shift = date.getHours() < DAY_START_HOUR ? 1 : 0;
    return toKey(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() - shift));
  }

  function daysBetween(a, b) {
    return Math.round((toUtc(b) - toUtc(a)) / MS_PER_DAY);
  }

  const addDays = (key, days) => toKey(toUtc(key) + days * MS_PER_DAY);
  const clampD = (d) => Math.min(10, Math.max(1, d));
  const initialD = (g) => clampD(W[4] - Math.exp(W[5] * (g - 1)) + 1);

  function nextD(d, g) {
    const moved = d - W[6] * (g - GOOD) * (10 - d) / 9;
    return clampD(W[7] * initialD(4) + (1 - W[7]) * moved);
  }

  function nextS(s, d, r, ok) {
    if (ok) {
      return s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1));
    }
    const forgot = W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r));
    return Math.min(s, forgot);
  }

  function review(state, ok, today) {
    const g = ok ? GOOD : AGAIN;
    let s;
    let d;
    if (state) {
      const t = Math.max(0, daysBetween(state.last, today));
      const r = Math.pow(1 + (19 / 81) * t / state.s, -0.5);
      s = nextS(state.s, state.d, r, ok);
      d = nextD(state.d, g);
    } else {
      s = W[g - 1];
      d = initialD(g);
    }
    s = Math.min(MAX_S, Math.max(MIN_S, s));
    return {
      s,
      d,
      due: addDays(today, Math.max(1, Math.round(s))),
      last: today,
      reps: (state ? state.reps : 0) + 1,
      lapses: (state ? state.lapses : 0) + (ok ? 0 : 1),
    };
  }

  const api = { dayKey, daysBetween, addDays, review };
  globalThis.Repaso = globalThis.Repaso || {};
  globalThis.Repaso.fsrs = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
