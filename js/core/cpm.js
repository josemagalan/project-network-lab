/*
 * core/cpm — método del camino crítico sobre una red ROY (actividad en nodo).
 * solve(project) devuelve los tiempos (ES, EF, LS, LF), las cuatro holguras de Klastorin (2010),
 * las actividades y caminos críticos y la TRAZA de pasos: la única fuente de verdad que leen la red,
 * la matriz, la tabla, el Gantt, la predicción y la URL (plan f1-cpm-roy, §2).
 *   TF = LF − ES − d          FF = mín(ES sucesoras) − ES − d
 *   IF = máx(0, mín(ES sucesoras) − máx(LF predecesoras) − d)      SF = LF − máx(LF predecesoras) − d
 * Inicio (@S) y fin (@E) son actividades implícitas de duración 0. El tiempo empieza en 0.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const T = isNode ? require('./topo.js') : root.PNL.topo;
  const { START, END } = T;
  const rnd = (x) => { const v = Math.round(x * 1e9) / 1e9; return v === 0 ? 0 : v; };   // nunca −0
  // Igualdad de tiempos con TOL: con duraciones decimales (medias de la beta-PERT en sextos), los redondeos a 10⁻⁹
  // de los tiempos se suman y dejan restos de 10⁻⁹; comparando a 10⁻⁹, un empate de caminos no salía crítico
  // (F3e, hallazgo de T005). Las holguras por debajo de TOL son 0.
  const TOL = 1e-6;
  const snap = (x) => { const v = rnd(x); return Math.abs(v) < TOL ? 0 : v; };
  const FLOATS = ['TF', 'FF', 'IF', 'SF'];

  function solve(project, opts) {
    const pathLimit = (opts && opts.pathLimit) || 50;
    if (!project.activities.length) throw new Error('cpm.solve: el proyecto está sin actividades');
    const topo = T.order(project);
    if (topo.cycle) throw new Error('cpm.solve: el proyecto tiene un ciclo');
    const order = topo.order;
    const d = Object.fromEntries(project.activities.map((a) => [a.id, a.d]));
    d[START] = 0; d[END] = 0;
    const preds = (id) => (id === END ? order.filter((x) => !project.succs[x].length)
      : (project.preds[id].length ? project.preds[id] : [START]));
    const succs = (id) => (id === START ? order.filter((x) => !project.preds[x].length)
      : (project.succs[id].length ? project.succs[id] : [END]));

    const times = { [START]: { ES: 0, EF: 0 } };
    // F6c (E2): entre la tabla y la red completa, un paso por nivel (las columnas del dibujo, topo.levels): el nivel k son
    // las actividades cuya predecesora de nivel más alto está en el k − 1. La red completa (con el fin) cierra M1.
    const trace = [{ kind: 'table', reveals: [] }];
    const maxLevel = Math.max(0, ...order.map((id) => topo.levels.get(id)));
    for (let k = 1; k <= maxLevel; k++) trace.push({ kind: 'level', level: k, acts: order.filter((id) => topo.levels.get(id) === k), reveals: [] });
    trace.push({ kind: 'build', reveals: [] });

    for (const id of [...order, END]) {
      const terms = preds(id).map((p) => ({ from: p, value: times[p].EF }));
      const ES = rnd(Math.max(...terms.map((t) => t.value)));
      const EF = rnd(ES + d[id]);
      times[id] = { ES, EF };
      trace.push({ kind: 'forward', act: id,
        reveals: [{ act: id, field: 'ES', value: ES }, { act: id, field: 'EF', value: EF }],
        formula: { op: 'max', terms, chosen: terms.filter((t) => Math.abs(t.value - ES) < TOL).map((t) => t.from) } });
    }
    const duration = times[END].EF;

    times[END].LF = duration; times[END].LS = duration;
    trace.push({ kind: 'backward', act: END,
      reveals: [{ act: END, field: 'LF', value: duration }, { act: END, field: 'LS', value: duration }],
      formula: { op: 'min', terms: [], chosen: [] } });
    for (const id of [...order].reverse()) {
      const terms = succs(id).map((s) => ({ from: s, value: times[s].LS }));
      const LF = rnd(Math.min(...terms.map((t) => t.value)));
      const LS = rnd(LF - d[id]);
      Object.assign(times[id], { LF, LS });
      trace.push({ kind: 'backward', act: id,
        reveals: [{ act: id, field: 'LF', value: LF }, { act: id, field: 'LS', value: LS }],
        formula: { op: 'min', terms, chosen: terms.filter((t) => Math.abs(t.value - LF) < TOL).map((t) => t.from) } });
    }
    const startLF = Math.min(...succs(START).map((s) => times[s].LS));
    Object.assign(times[START], { LF: startLF, LS: startLF });

    const floats = {};
    // F6f (B3): los números que dan los errores típicos de cada holgura (diagnóstico de la predicción) y la resta de la
    // independiente antes del máximo con 0 (ejemplos de B1).
    const traps = {};
    const rawIF = {};
    for (const id of order) {
      const t = times[id];
      const esMin = Math.min(...succs(id).map((s) => times[s].ES));
      const lfMax = Math.max(...preds(id).map((p) => times[p].LF));
      floats[id] = {
        TF: snap(t.LF - t.ES - d[id]),
        FF: snap(esMin - t.ES - d[id]),
        IF: snap(Math.max(0, esMin - lfMax - d[id])),
        SF: snap(t.LF - lfMax - d[id]),
      };
      rawIF[id] = snap(esMin - lfMax - d[id]);
      const F = floats[id];
      traps[id] = {
        TF: { noDur: snap(F.TF + d[id]) },
        FF: { asTF: F.TF, noDur: snap(F.FF + d[id]) },
        IF: { asTF: F.TF, asFF: F.FF, negIF: rawIF[id] < 0 ? rawIF[id] : null, noDur: snap(F.IF + d[id]) },
        SF: { asTF: F.TF, noDur: snap(F.SF + d[id]) },
      };
    }
    const critical = order.filter((id) => Math.abs(floats[id].TF) < TOL);
    const realPreds = (id) => project.preds[id].length > 0;
    const examples = floatExamples(floats, rawIF, realPreds);
    for (const f of FLOATS) {
      const ex = examples[f];
      trace.push({ kind: 'float', float: f, reveals: order.map((id) => ({ act: id, field: f, value: floats[id][f] })),
        examples: ex, ask: ex.map((e) => `${e.act}.${f}`), traps: Object.fromEntries(ex.map((e) => [`${e.act}.${f}`, traps[e.act][f]])) });
    }
    // F6f (B4): el paso del camino crítico pregunta qué actividades lo son (acts, en orden alfabético).
    trace.push({ kind: 'critical', reveals: [], acts: [...critical].sort(byId) }, { kind: 'gantt', reveals: [] });

    // Caminos de inicio a fin. Se cuentan siempre; se listan si hay como mucho pathLimit.
    const count = new Map([[END, 1]]);
    for (const id of [...order].reverse()) count.set(id, succs(id).reduce((a, s) => a + count.get(s), 0));
    const total = succs(START).reduce((a, s) => a + count.get(s), 0);
    const walk = (filterArc, limit) => {
      const out = [];
      const go = (id, acc, len) => {
        if (out.length >= limit) return;
        if (id === END) { out.push({ acts: acc, length: rnd(len), critical: Math.abs(len - duration) < TOL }); return; }
        for (const s of succs(id).filter((x) => filterArc(id, x))) go(s, s === END ? acc : [...acc, s], len + d[s]);
      };
      for (const s of succs(START).filter((x) => filterArc(START, x))) go(s, [s], d[s]);
      return out;
    };
    const tight = (a, b) => Math.abs(times[a].EF - times[b].ES) < TOL
      && (a === START || critical.includes(a)) && (b === END || critical.includes(b));
    const criticalPaths = walk(tight, pathLimit);
    // Recuento de caminos críticos sin tope: la lista se corta en pathLimit, el número no (revisión F4).
    const critCount = new Map([[END, 1]]);
    for (const id of [START, ...order].reverse()) critCount.set(id, succs(id).filter((s) => tight(id, s)).reduce((a, s) => a + critCount.get(s), 0));
    const criticalCount = critCount.get(START);
    let list = null;
    if (total <= pathLimit) {
      list = walk(() => true, pathLimit).sort((x, y) => y.length - x.length || x.acts.join(' ').localeCompare(y.acts.join(' ')));
    }

    return { duration, order, levels: topo.levels, times, floats, rawIF, traps, critical, criticalPaths, criticalCount, paths: { count: total, list }, trace };
  }

  const byId = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true });
  const same = (x, y) => Math.abs(x - y) < TOL;

  // F6f (B1): dos actividades de ejemplo por holgura, en orden alfabético cuando empatan. Cada una con su caso:
  //   TF: una crítica (zero) y la de mayor TF (max);  FF: una con FF < TF (less) y una con FF = TF > 0 (same);
  //   IF: una con IF < FF (less; mejor si la resta sale negativa) y una con IF = FF > 0 (same; mejor con predecesoras);
  //   SF: una con SF < TF (less) y una con SF = TF > 0 (same; mejor con predecesoras).
  // Sin candidata para un caso, ese ejemplo falta (y si faltan los dos, todas valen lo mismo que la holgura de antes).
  function floatExamples(floats, rawIF, hasPreds) {
    const ids = Object.keys(floats).sort(byId);
    const first = (ok, prefer) => (prefer && ids.find((id) => ok(id) && prefer(id))) || ids.find(ok) || null;
    const pick = (cases) => {
      const out = [];
      for (const [kind, ok, prefer] of cases) {
        const id = first((x) => ok(x) && !out.some((e) => e.act === x), prefer);
        if (id) out.push({ act: id, kind });
      }
      return out;
    };
    const F = (id) => floats[id];
    const maxTF = Math.max(...ids.map((id) => F(id).TF));
    return {
      TF: pick([['zero', (id) => same(F(id).TF, 0)], ['max', (id) => maxTF > 0 && same(F(id).TF, maxTF)]]),
      FF: pick([['less', (id) => F(id).FF < F(id).TF - TOL], ['same', (id) => same(F(id).FF, F(id).TF) && F(id).FF > TOL]]),
      IF: pick([['less', (id) => F(id).IF < F(id).FF - TOL, (id) => rawIF[id] < -TOL], ['same', (id) => same(F(id).IF, F(id).FF) && F(id).IF > TOL, hasPreds]]),
      SF: pick([['less', (id) => F(id).SF < F(id).TF - TOL], ['same', (id) => same(F(id).SF, F(id).TF) && F(id).SF > TOL, hasPreds]]),
    };
  }

  // F6f (C1): el ejemplo de la red PERT: la actividad que cumple más de FF < TF, IF < FF y SF < TF (alfabético si empatan);
  // si ninguna cumple ninguna, la primera no crítica, o la primera.
  function floatShowcase(floats) {
    const ids = Object.keys(floats).sort(byId);
    const score = (id) => { const f = floats[id]; return (f.FF < f.TF - TOL) + (f.IF < f.FF - TOL) + (f.SF < f.TF - TOL); };
    const best = Math.max(...ids.map(score));
    return best > 0 ? ids.find((id) => score(id) === best) : (ids.find((id) => floats[id].TF > TOL) || ids[0]);
  }

  function whatIf(project, act, newDuration) {
    const copy = { activities: project.activities.map((a) => (a.id === act ? Object.assign({}, a, { d: newDuration }) : a)),
      preds: project.preds, succs: project.succs };
    return solve(copy);
  }

  const api = { START, END, FLOATS, solve, whatIf, floatExamples, floatShowcase };
  root.PNL = root.PNL || {};
  root.PNL.cpm = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
