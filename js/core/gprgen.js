/*
 * core/gprgen — el generador de tablas con desfases de «Ejercicios» (spec f5h-ejercicios-desfases, AC2 y AC3; plan P1,
 * notas A3; prototipo spikes/f5h-ejercicios-desfases). Sin DOM; el azar, el de core/rng con la semilla.
 *
 * Niveles (decisiones del autor): fácil, 5–6 actividades con FC y CC; media, 7–8 con las cuatro relaciones; difícil,
 * 9–10 con las cuatro, adelantos (uno de cada cuatro desfases, de −1 a −3; al menos uno) y un par de actividades con dos
 * relaciones (CC y FF). Duraciones enteras de 1 a 9; desfases enteros de 0 a 5 (en FC, la mitad sin desfase). Estructura
 * por capas: las dos primeras actividades sin predecesoras; las demás, con 1–2 (1–3 en difícil) entre las cuatro
 * anteriores. Tipos con pesos: fácil FC 3 : CC 1; media y difícil FC 4 : CC 2 : FF 2 : CF 1.
 * Tercios del difícil por la semilla pedida (clarify): sd mod 3 = 0, la duración del proyecto la marca una actividad que
 * no es final; 1, al menos una crítica al revés, bicrítica o al revés decreciente; 2, lo que salga. Si la tabla de la
 * semilla no cumple, la de la siguiente (seedAt) que cumple, hasta TRIES; la usada queda en sdUsed (P-B: la página lo dice).
 * generate(level, sd) → { ok, level, sd, sdUsed, tries, force, rows, gv } (rows: id, duration y links canónicos, «B SS+2»).
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const R = isNode ? require('./rng.js') : root.PNL.rng;
  const G = isNode ? require('./gpr.js') : root.PNL.gpr;

  const VERSION = 1;
  const SEED_MAX = 999999;
  const TRIES = 400;
  const IDS = 'ABCDEFGHIJ'.split('');
  const LEVELS = {
    easy: { n: [5, 6], maxPreds: 2, types: { FS: 3, SS: 1 }, neg: 0, dup: false },
    medium: { n: [7, 8], maxPreds: 2, types: { FS: 4, SS: 2, FF: 2, SF: 1 }, neg: 0, dup: false },
    hard: { n: [9, 10], maxPreds: 3, types: { FS: 4, SS: 2, FF: 2, SF: 1 }, neg: 0.25, dup: true },
  };
  const DUR = [1, 9];
  const LAG = [0, 5];
  const LEAD = [1, 3];
  const RARE = ['reverse', 'bicritical', 'decReverse'];
  const seedAt = (sd, t) => ((sd - 1 + t) % SEED_MAX) + 1;
  const seedOk = (sd) => Number.isInteger(sd) && sd >= 1 && sd <= SEED_MAX;
  const forceOf = (level, sd) => (level !== 'hard' ? null : ['notFinal', 'rare', null][sd % 3]);
  const lagText = (lag) => (lag === 0 ? '' : lag > 0 ? `+${lag}` : `-${-lag}`);
  const relText = (r) => `${r.from} ${r.type}${lagText(r.lag)}`;

  /** La tabla de una semilla (sin mirar el tercio): filas y relaciones. */
  function table(level, s) {
    const L = LEVELS[level];
    const r = R.mulberry32(s);
    const int = (lo, hi) => R.int(r, lo, hi);
    const pick = () => {
      const w = Object.entries(L.types);
      let u = r() * w.reduce((t, [, x]) => t + x, 0);
      for (const [k, x] of w) { u -= x; if (u < 0) return k; }
      return w[0][0];
    };
    const n = int(L.n[0], L.n[1]);
    const ids = IDS.slice(0, n);
    const rels = [];
    const dur = {};
    ids.forEach((id, i) => {
      dur[id] = int(DUR[0], DUR[1]);
      if (i < 2) return;
      const k = int(1, Math.min(i, L.maxPreds));
      const ps = new Set();
      while (ps.size < k) ps.add(ids[int(Math.max(0, i - 4), i - 1)]);
      for (const p of [...ps].sort()) {
        const type = pick();
        let lag = type === 'FS' && r() < 0.5 ? 0 : int(LAG[0], LAG[1]);
        if (L.neg && r() < L.neg) lag = -int(LEAD[0], LEAD[1]);
        rels.push({ from: p, to: id, type, lag });
      }
    });
    if (L.dup) {
      // Un par con dos relaciones, CC y FF: la primera relación que llega a una actividad desde la cuarta.
      const k = rels.findIndex((x) => ids.indexOf(x.to) >= 3);
      const x = rels[k];
      rels.splice(k, 1, { from: x.from, to: x.to, type: 'SS', lag: int(0, 3) }, { from: x.from, to: x.to, type: 'FF', lag: int(0, 3) });
      // Al menos un adelanto: si no salió ninguno, el de la última relación FC o CC que no sea del par.
      if (!rels.some((y) => y.lag < 0)) {
        const j = rels.map((y, i) => i).reverse().find((i) => (rels[i].type === 'FS' || rels[i].type === 'SS') && !(rels[i].from === x.from && rels[i].to === x.to));
        if (j != null) rels[j] = Object.assign({}, rels[j], { lag: -int(LEAD[0], LEAD[1]) });
      }
    }
    const rows = ids.map((id) => ({ id, duration: String(dur[id]), links: rels.filter((y) => y.to === id).map(relText).join(', ') }));
    return { rows, rels };
  }

  /** ¿Cumple la tabla su tercio? (con la solución de core/gpr) */
  function meets(force, sol) {
    if (force === 'notFinal') return sol.notFinal.length > 0;
    if (force === 'rare') return Object.values(sol.classes).some((c) => RARE.includes(c.cls));
    return true;
  }

  function generate(level, sd) {
    if (!LEVELS[level]) return { ok: false, reason: 'level' };
    if (!seedOk(sd)) return { ok: false, reason: 'seed' };
    const force = forceOf(level, sd);
    for (let t = 0; t < TRIES; t++) {
      const s = seedAt(sd, t);
      const tb = table(level, s);
      const p = G.parse(tb.rows);
      if (!p.project) continue;
      const sol = G.solve(p.project);
      if (!meets(force, sol)) continue;
      return { ok: true, level, sd, sdUsed: s, tries: t + 1, force, rows: tb.rows, gv: VERSION };
    }
    return { ok: false, reason: 'notFound', level, sd, force };
  }

  const api = { VERSION, SEED_MAX, TRIES, LEVELS, DUR, LAG, LEAD, RARE, seedAt, forceOf, generate, _: { table, meets } };
  root.PNL = root.PNL || {};
  root.PNL.gprgen = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
