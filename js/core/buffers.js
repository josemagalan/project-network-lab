/*
 * core/buffers — colchones de la cadena crítica (spec f5e-colchones; plan P1). Funciones puras sobre el proyecto de
 * core/resource (activities en orden topológico, preds, succs, byId, table, res), un calendario S (comienzos) y una cadena
 * (lista de actividades, de la primera a la última). No calcula el calendario ni la cadena: los da core/resource.
 *
 * - Recorte de una actividad = duración con protección − ajustada (la de la tabla). Con protección, por defecto, el doble.
 * - Tamaño de un colchón (size): 50 % de la suma de los recortes (Goldratt) o raíz de la suma de sus cuadrados (Newbold,
 *   1998, p. 94), hacia arriba a un entero.
 * - Colchón del proyecto: sobre las actividades de la cadena; va al final del calendario y da la fecha comprometida.
 * - Colchones de alimentación (feeding): uno por cada actividad fuera de la cadena que precede a una de la cadena; se
 *   dimensiona sobre el camino más largo (por duración ajustada) de actividades fuera de la cadena que acaba en ella.
 * - Colocación (place; Newbold, pp. 97–98), en el orden de la cadena: el colchón acaba donde empieza la actividad de la
 *   cadena. Primero se adelanta la alimentación (en cascada, sin pasar del instante 0 ni de sus predecesoras de la cadena);
 *   si no llega, se retrasa en bloque todo lo que empieza con esa actividad o después. Si adelantar la alimentación pasa
 *   de lo disponible de un recurso, se avisa y no se arregla (Herroelen, Leus y Demeulemeester, 2002, p. 52).
 */
(function (root) {
  'use strict';

  const RULES = ['half', 'rss'];
  const EPS = 1e-9;

  /** Duración con protección de cada actividad: la dada (a.p) o el doble de la ajustada. */
  function protectedOf(p) {
    return Object.fromEntries(p.activities.map((a) => [a.id, a.p != null ? a.p : 2 * a.d]));
  }

  /** Tamaño de un colchón con la regla dada: { exact, size }, size hacia arriba a un entero (sin falsos decimales). */
  function size(rule, cuts) {
    if (!RULES.includes(rule)) throw new Error(`buffers.size: regla desconocida «${rule}»`);
    const exact = rule === 'half' ? cuts.reduce((s, c) => s + c, 0) / 2 : Math.sqrt(cuts.reduce((s, c) => s + c * c, 0));
    return { exact, size: Math.max(0, Math.ceil(exact - EPS)) };
  }

  /**
   * Los puntos de alimentación de una cadena: [{ from, to: [actividades de la cadena a las que precede, por su orden en la
   * cadena], path: [camino más largo fuera de la cadena que acaba en from] }], por el orden en la cadena de su primera
   * sucesora y, a igualdad, por el de la tabla.
   */
  function feeding(p, chain) {
    const C = new Set(chain);
    const at = new Map(chain.map((id, i) => [id, i]));
    const pos = new Map(p.table.map((id, i) => [id, i]));
    const byTable = (a, b) => pos.get(a) - pos.get(b);
    const len = new Map(); const prev = new Map();
    for (const a of p.activities) {          // orden topológico
      if (C.has(a.id)) continue;
      let best = null;
      for (const x of p.preds[a.id].filter((y) => !C.has(y)).sort(byTable)) if (best === null || len.get(x) > len.get(best)) best = x;
      len.set(a.id, a.d + (best === null ? 0 : len.get(best)));
      prev.set(a.id, best);
    }
    const out = [];
    for (const a of p.activities) {
      if (C.has(a.id)) continue;
      const to = p.succs[a.id].filter((y) => C.has(y)).sort((x, y) => at.get(x) - at.get(y));
      if (!to.length) continue;
      const path = [];
      for (let x = a.id; x !== null; x = prev.get(x)) path.unshift(x);
      out.push({ from: a.id, to, path });
    }
    return out.sort((x, y) => at.get(x.to[0]) - at.get(y.to[0]) || byTable(x.from, y.from));
  }

  // Periodos (desde 1) en que algún recurso con límite pasa de lo disponible, por recurso: Map k → Set.
  function overloads(p, S) {
    const out = new Map();
    p.res.forEach((r, k) => {
      if (r.cap == null) return;
      const u = [];
      for (const a of p.activities) for (let t = S[a.id]; t < S[a.id] + a.d; t++) u[t] = (u[t] || 0) + a.r[k];
      const over = new Set();
      u.forEach((v, t) => { if (v > r.cap) over.add(t + 1); });
      out.set(k, over);
    });
    return out;
  }

  /**
   * Coloca los colchones. opts: { rule: 'half' | 'rss', w: duraciones con protección (por defecto, protectedOf) }.
   * Da { rule, chain, project: { cuts, exact, size, start, commit }, feeding: [{ from, to, path, cuts, exact, size, start,
   * end, moved: { id: periodos adelantados }, delay }], S (el calendario con los colchones), T, commit, warnings }.
   * warnings: { kind: 'delay', from, to, by } (se retrasa la cadena) y { kind: 'resource', from, to, res, periods }.
   */
  function place(p, S0, chain, opts) {
    const rule = (opts && opts.rule) || 'half';
    const w = (opts && opts.w) || protectedOf(p);
    const d = (id) => p.byId[id].d;
    const cut = (id) => w[id] - d(id);
    const C = new Set(chain);
    const S = Object.assign({}, S0);
    const warnings = [];
    const feeds = [];
    const snaps = [];   // el calendario tras colocar cada colchón de alimentación (para el paso a paso)
    const base = overloads(p, S0);
    // Las predecesoras (en cadena) de una actividad: no se retrasan con ella (revisión F2: un hito de la cadena en el
    // instante del retraso que precede a la alimentación).
    const ancestors = (id) => {
      const out = new Set();
      const stack = [...p.preds[id]];
      while (stack.length) { const x = stack.pop(); if (!out.has(x)) { out.add(x); stack.push(...p.preds[x]); } }
      return out;
    };
    for (const f of feeding(p, chain)) {
      const j = f.to[0];
      const cuts = f.path.map(cut);
      const sz = size(rule, cuts);
      const target = S[j] - sz.size;
      // Las actividades fuera de la cadena de las que depende f.from (y ella), en orden topológico.
      const anc = new Set([f.from]);
      for (let grew = true; grew;) {
        grew = false;
        for (const x of [...anc]) for (const y of p.preds[x]) if (!C.has(y) && !anc.has(y)) { anc.add(y); grew = true; }
      }
      const order = p.activities.map((a) => a.id).filter((id) => anc.has(id));
      // Lo antes que puede acabar f.from: el instante 0 y las predecesoras de la cadena.
      const ef = new Map();
      for (const x of order) ef.set(x, Math.max(0, ...p.preds[x].map((y) => (anc.has(y) ? ef.get(y) : S[y] + d(y)))) + d(x));
      // Si ya acaba antes de target, ls (con el mínimo con S) no mueve nada y delay sale 0.
      const want = Math.max(target, ef.get(f.from));
      // Hacia atrás desde want, sin retrasar nada.
      const ls = new Map();
      for (const x of [...order].reverse()) {
        const lim = x === f.from ? want : Math.min(...p.succs[x].filter((y) => anc.has(y)).map((y) => ls.get(y)));
        ls.set(x, Math.min(S[x], lim - d(x)));
      }
      const moved = {};
      for (const x of order) { if (ls.get(x) < S[x]) moved[x] = S[x] - ls.get(x); S[x] = ls.get(x); }
      const delay = want - target;   // want ≥ target
      if (delay) {
        const pivot = S[j]; const keep = ancestors(j);
        for (const a of p.activities) if (S[a.id] >= pivot && !anc.has(a.id) && !keep.has(a.id)) S[a.id] += delay;
        warnings.push({ kind: 'delay', from: f.from, to: j, by: delay });
      }
      feeds.push({ from: f.from, to: j, path: f.path, cuts, exact: sz.exact, size: sz.size, start: S[j] - sz.size, end: S[j], moved, delay });
      snaps.push(Object.assign({}, S));
    }
    // Revisión F3: un colchón acaba donde empieza su actividad de la cadena en el calendario final (un retraso posterior
    // puede haberla movido).
    for (const f of feeds) { f.start = S[f.to] - f.size; f.end = S[f.to]; }
    // Revisión F14: los conflictos de recursos, con el calendario final (uno que un colchón posterior arregla no se avisa),
    // para cada colchón cuyas actividades adelantadas están en ese periodo usando el recurso.
    // Revisión N1 (ronda 2): una actividad adelantada cuenta en el periodo t si lo ocupa al final y no lo ocupaba antes de
    // ese colchón (la que ya estaba en t no lo causa).
    const fin = overloads(p, S);
    const runsIn = (Sx, id, t) => Sx[id] < t && t <= Sx[id] + d(id);   // t: periodo desde 1
    feeds.forEach((f, i) => {
      const prev = i ? snaps[i - 1] : S0;
      for (const [k, set] of fin) {
        const acts = Object.keys(f.moved).filter((id) => p.byId[id].r[k] > 0);
        const runs = (t) => acts.some((id) => runsIn(S, id, t) && !runsIn(prev, id, t));
        const fresh = [...set].filter((t) => !base.get(k).has(t) && runs(t)).sort((a, b) => a - b);
        if (fresh.length) warnings.push({ kind: 'resource', from: f.from, to: f.to, res: k, periods: fresh });
      }
    });
    const T = Math.max(0, ...p.activities.map((a) => S[a.id] + a.d));
    const pc = chain.map(cut);
    const ps = size(rule, pc);
    return { rule, chain: chain.slice(), project: { cuts: pc, exact: ps.exact, size: ps.size, start: T, commit: T + ps.size },
      feeding: feeds, S, T, commit: T + ps.size, warnings, snapshots: snaps };
  }

  /**
   * Los pasos de los colchones para el reproductor (plan P7), tras el calendario S0 de la regla: la cadena (bf.chain, un
   * conjunto; vale cualquiera de chains), el colchón del proyecto (bf.project), cada colchón de alimentación (delante de qué
   * actividad de la cadena va, bf.at, y su tamaño, bf.size) y la fecha comprometida (bf.commit). Cada paso lleva el
   * calendario antes (before) y después (S) de lo que hace; la regla va en bfRule (step.rule es la de las ficticias de la PERT en
   * predict). opts: { n (la cadena), rule, w }.
   */
  function trace(p, S0, chains, opts) {
    const n = (opts && opts.n) || 0; const rule = (opts && opts.rule) || 'half';
    const chain = chains[n];
    const x = place(p, S0, chain, { rule, w: opts && opts.w });
    const T0 = Math.max(0, ...p.activities.map((a) => S0[a.id] + a.d));
    const out = [{ kind: 'bfChain', chain, chains, T: T0, before: S0, S: S0, reveals: [{ field: 'bf.chain', value: chain, ok: chains }] },
      { kind: 'bfProject', chain, bfRule: rule, cuts: x.project.cuts, exact: x.project.exact, size: x.project.size, before: S0, S: S0, reveals: [{ field: 'bf.project', value: x.project.size }] }];
    // «Delante de»: las actividades de la cadena en el orden de la tabla (revisión F20: en el de la cadena, la lista era la
    // respuesta del paso de la cadena).
    const pos = new Map(p.table.map((id, i) => [id, i]));
    const options = chain.slice().sort((a, b) => pos.get(a) - pos.get(b));
    x.feeding.forEach((f, i) => out.push(Object.assign({ kind: 'bfFeed', i, bfRule: rule, options, before: i ? x.snapshots[i - 1] : S0, S: x.snapshots[i] }, f,
      { reveals: [{ field: 'bf.at', value: f.to }, { field: 'bf.size', value: f.size }] })));
    out.push({ kind: 'bfEnd', bfRule: rule, T: x.T, size: x.project.size, commit: x.commit, T0, before: x.S, S: x.S, place: x, reveals: [{ field: 'bf.commit', value: x.commit }] });
    return out;
  }

  const api = { RULES, protectedOf, size, feeding, place, trace };
  root.PNL = root.PNL || {};
  root.PNL.buffers = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
