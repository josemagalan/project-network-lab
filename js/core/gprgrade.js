/*
 * core/gprgrade — solución y corrección con error consecuente de «Desfases» en «Ejercicios» (spec f5h-ejercicios-desfases,
 * AC4, AC6 y AC7; plan P2, nota A1). Las fórmulas son las de core/gpr (pesos de las relaciones sobre los comienzos):
 *   FS: ES(i) + dᵢ + lag     SS: ES(i) + lag     FF: ES(i) + dᵢ + lag − dⱼ     SF: ES(i) + lag − dⱼ
 *   ES(j) = máx(0, términos que llegan); EF = ES + d; T = máx EF; LS(i) = mín(T − dᵢ, LS(j) − peso de las que salen);
 *   LF = LS + d; TF = LS − ES; FF = mín(T − ES − d, ES(j) − ES(i) − peso de las que salen).
 * grade(sol, answers): cada casilla se compara con la solución (ok) y con la fórmula aplicada a los datos del alumno
 * (carried); un dato del alumno es su número, o el correcto si la casilla está vacía o no es un número (como core/grade).
 * Una actividad marcada como crítica vale si la TF del alumno es 0, y una relación, si sus dos actividades lo son y manda
 * con los ES del alumno (error consecuente); la clase, solo con la solución y solo en las críticas de verdad (A1).
 * Cada casilla lleva sus términos ({ rel, value }, rel = null para el inicio o el fin) para la explicación. Sin DOM ni azar.
 * answers = { act: { A: { ES, EF, LS, LF, TF, FF } }, dur, crit: [ids], rels: [índices de relación], cls: { A: clase } }.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const G = isNode ? require('./gpr.js') : root.PNL.gpr;

  const FIELDS = ['ES', 'EF', 'LS', 'LF', 'TF', 'FF'];
  const CLASSES = ['normal', 'reverse', 'neutral', 'bicritical', 'incNormal', 'decReverse'];
  const r2 = (x) => Math.round(x * 100) / 100;
  const same = (a, b) => Math.abs(r2(a) - r2(b)) < 1e-9;
  const isNum = (v) => typeof v === 'number' && !Number.isNaN(v);
  /** Vacía → null; número con coma o punto (también negativo); lo demás → NaN. */
  function parse(v) {
    const s = String(v == null ? '' : v).trim().replace(',', '.').replace('−', '-');
    if (!s) return null;
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }

  /** La solución de una tabla (filas de la tabla propia de «Desfases»): { gp, sol } o null si no vale. */
  function solve(rows) {
    const p = G.parse(rows);
    if (!p.project) return null;
    return { gp: p.project, sol: G.solve(p.project) };
  }

  /** El peso de una relación sobre los comienzos (como core/gpr). */
  function weight(r, d) {
    const di = d[r.from]; const dj = d[r.to];
    return r.type === 'FS' ? di + r.lag : r.type === 'SS' ? r.lag : r.type === 'FF' ? di + r.lag - dj : r.lag - dj;
  }

  function grade(S, answers) {
    const { gp, sol } = S;
    const ids = gp.activities.map((a) => a.id);
    const d = Object.fromEntries(gp.activities.map((a) => [a.id, a.d]));
    const w = (r) => weight(r, d);
    const into = (id) => gp.rels.map((r, k) => [r, k]).filter(([r]) => r.to === id);
    const out = (id) => gp.rels.map((r, k) => [r, k]).filter(([r]) => r.from === id);
    const ans = answers || {};
    const act = ans.act || {};
    const right = (a, f) => (f in sol.times[a] ? sol.times[a][f] : sol.floats[a][f]);
    const val = (a, f) => { const v = parse((act[a] || {})[f]); return isNum(v) ? v : right(a, f); };
    const T = (() => { const v = parse(ans.dur); return isNum(v) ? v : sol.duration; })();
    const cells = {};
    const judge = (key, input, ok, expect, terms) => {
      const v = parse(input);
      const state = v === null ? 'blank' : Number.isNaN(v) ? 'invalid' : same(v, ok) ? 'ok' : same(v, expect) ? 'carried' : 'wrong';
      cells[key] = { state, value: isNum(v) ? v : null, right: r2(ok), expect: r2(expect), terms };
    };
    for (const a of ids) {
      const fwd = [{ rel: null, value: 0 }].concat(into(a).map(([r, k]) => ({ rel: k, value: val(r.from, 'ES') + w(r) })));
      judge(`${a}.ES`, (act[a] || {}).ES, right(a, 'ES'), Math.max(...fwd.map((x) => x.value)), fwd);
      judge(`${a}.EF`, (act[a] || {}).EF, right(a, 'EF'), val(a, 'ES') + d[a], null);
    }
    judge('dur', ans.dur, sol.duration, Math.max(...ids.map((a) => val(a, 'EF'))), null);
    for (const a of ids) {
      const bwd = [{ rel: null, value: T - d[a] }].concat(out(a).map(([r, k]) => ({ rel: k, value: val(r.to, 'LS') - w(r) })));
      judge(`${a}.LS`, (act[a] || {}).LS, right(a, 'LS'), Math.min(...bwd.map((x) => x.value)), bwd);
      judge(`${a}.LF`, (act[a] || {}).LF, right(a, 'LF'), val(a, 'LS') + d[a], null);
      judge(`${a}.TF`, (act[a] || {}).TF, right(a, 'TF'), val(a, 'LS') - val(a, 'ES'), null);
      const free = [{ rel: null, value: T - val(a, 'ES') - d[a] }].concat(out(a).map(([r, k]) => ({ rel: k, value: val(r.to, 'ES') - val(a, 'ES') - w(r) })));
      judge(`${a}.FF`, (act[a] || {}).FF, right(a, 'FF'), Math.min(...free.map((x) => x.value)), free);
    }
    // Críticas: con la TF del alumno (error consecuente).
    const marked = new Set((ans.crit || []).filter((a) => ids.includes(a)));
    const truth = new Set(sol.critical);
    const critS = (a) => same(val(a, 'TF'), 0);
    const yesNo = (key, mark, ok, expect) => {
      cells[key] = { state: mark === ok ? 'ok' : mark === expect ? 'carried' : 'wrong', value: mark, right: ok, expect };
    };
    for (const a of ids) yesNo(`${a}.crit`, marked.has(a), truth.has(a), critS(a));
    const relMarked = new Set((ans.rels || []).filter((k) => Number.isInteger(k) && k >= 0 && k < gp.rels.length));
    const relTruth = new Set(sol.critRels);
    gp.rels.forEach((r, k) => {
      const exp = critS(r.from) && critS(r.to) && same(val(r.from, 'ES') + w(r), val(r.to, 'ES'));
      yesNo(`r${k}.crit`, relMarked.has(k), relTruth.has(k), exp);
    });
    // Clases: solo con la solución y solo en las críticas de verdad (A1).
    const cls = ans.cls || {};
    for (const a of sol.critical) {
      const want = sol.classes[a] && sol.classes[a].cls;
      if (!want) continue;
      const got = marked.has(a) && CLASSES.includes(cls[a]) ? cls[a] : null;
      cells[`${a}.cls`] = { state: got == null ? 'blank' : got === want ? 'ok' : 'wrong', value: got, right: want, expect: want };
    }
    const list = Object.values(cells);
    const got = list.filter((c) => c.state === 'ok' || c.state === 'carried').length;
    return { cells, score: { got, total: list.length, pct: list.length ? Math.round((1000 * got) / list.length) / 10 : 0 } };
  }

  const api = { FIELDS, CLASSES, parse, solve, weight, grade };
  root.PNL = root.PNL || {};
  root.PNL.gprgrade = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
