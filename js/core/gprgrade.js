/*
 * core/gprgrade — solución y corrección con error consecuente de «Desfases» en «Ejercicios» (spec f5h-ejercicios-desfases,
 * AC4, AC6 y AC7; plan P2, nota A1). Las fórmulas son las de core/gpr y las del paso a paso de la pestaña «Desfases»
 * (decisión del autor en T004, opción A): cada término usa el comienzo o el fin del alumno, según de dónde sale la relación
 * y sobre qué actúa, como «Cálculo» usa sus fines tempranos.
 *   Hacia delante (llega a j):  FS: EF(i) + lag     SS: ES(i) + lag     FF: EF(i) + lag − dⱼ     SF: ES(i) + lag − dⱼ
 *   Hacia atrás (sale de i):    FS: LS(j) − lag − dᵢ   SS: LS(j) − lag   FF: LF(j) − lag − dᵢ   SF: LF(j) − lag
 *   Lo que le sobra (HL de i):  FS: ES(j) − EF(i) − lag   SS: ES(j) − ES(i) − lag   FF: EF(j) − EF(i) − lag   SF: EF(j) − ES(i) − lag
 *   ES(j) = máx(0, términos); EF = ES + d; T = máx EF (de todas); LS(i) = mín(T − dᵢ, términos); LF = LS + d;
 *   TF = LS − ES (o LF − EF, como en «Cálculo»); FF = mín(T − EF, lo que le sobra a cada relación que sale).
 * grade(sol, answers): cada casilla se compara con la solución (ok) y con la fórmula aplicada a los datos del alumno
 * (carried); un dato del alumno es su número, o el correcto si la casilla está vacía o no es un número (como core/grade).
 * Una actividad marcada como crítica vale si la TF del alumno es 0, y una relación, si sus dos actividades lo son y manda
 * con los datos del alumno (error consecuente); la clase, solo con la solución y solo en las críticas de verdad (A1).
 * Cada casilla lleva uses (las casillas de las que sale, para decir dónde empieza el error) y, las de varios términos,
 * terms ({ rel, value, uses }, rel = null para el inicio o el fin) para la explicación. Sin DOM ni azar.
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

  /** De qué casilla sale cada extremo de una relación: hacia delante, el de la predecesora; hacia atrás, el de la sucesora. */
  const fromEnd = (r) => (r.type === 'FS' || r.type === 'FF' ? 'EF' : 'ES');
  const toEnd = (r) => (r.type === 'FF' || r.type === 'SF' ? 'F' : 'S');

  function grade(S, answers) {
    const { gp, sol } = S;
    const ids = gp.activities.map((a) => a.id);
    const d = Object.fromEntries(gp.activities.map((a) => [a.id, a.d]));
    const into = (id) => gp.rels.map((r, k) => [r, k]).filter(([r]) => r.to === id);
    const out = (id) => gp.rels.map((r, k) => [r, k]).filter(([r]) => r.from === id);
    const ans = answers || {};
    const act = ans.act || {};
    const right = (a, f) => (f in sol.times[a] ? sol.times[a][f] : sol.floats[a][f]);
    const val = (a, f) => { const v = parse((act[a] || {})[f]); return isNum(v) ? v : right(a, f); };
    const T = (() => { const v = parse(ans.dur); return isNum(v) ? v : sol.duration; })();
    const uniq = (xs) => [...new Set(xs)];
    // Los términos de una relación con los datos del alumno.
    const fwd = (r, k) => {
      const f = fromEnd(r); const onF = toEnd(r) === 'F';
      return { rel: k, value: val(r.from, f) + r.lag - (onF ? d[r.to] : 0), uses: [`${r.from}.${f}`] };
    };
    const bwd = (r, k) => {
      const f = toEnd(r) === 'F' ? 'LF' : 'LS'; const fromF = fromEnd(r) === 'EF';
      return { rel: k, value: val(r.to, f) - r.lag - (fromF ? d[r.from] : 0), uses: [`${r.to}.${f}`] };
    };
    const spare = (r, k) => {
      const fi = fromEnd(r); const fj = toEnd(r) === 'F' ? 'EF' : 'ES';
      return { rel: k, value: val(r.to, fj) - val(r.from, fi) - r.lag, uses: [`${r.to}.${fj}`, `${r.from}.${fi}`] };
    };
    const cells = {};
    const judge = (key, input, ok, expects, uses, terms) => {
      const v = parse(input);
      const state = v === null ? 'blank' : Number.isNaN(v) ? 'invalid' : same(v, ok) ? 'ok' : expects.some((e) => same(v, e)) ? 'carried' : 'wrong';
      cells[key] = { state, value: isNum(v) ? v : null, right: r2(ok), expect: r2(expects[0]), uses, terms: terms || null };
    };
    const allUses = (terms) => uniq([].concat(...terms.map((x) => x.uses)));
    for (const a of ids) {
      const ts = [{ rel: null, value: 0, uses: [] }].concat(into(a).map(([r, k]) => fwd(r, k)));
      judge(`${a}.ES`, (act[a] || {}).ES, right(a, 'ES'), [Math.max(...ts.map((x) => x.value))], allUses(ts), ts);
      judge(`${a}.EF`, (act[a] || {}).EF, right(a, 'EF'), [val(a, 'ES') + d[a]], [`${a}.ES`]);
    }
    judge('dur', ans.dur, sol.duration, [Math.max(...ids.map((a) => val(a, 'EF')))], ids.map((a) => `${a}.EF`));
    for (const a of ids) {
      const ts = [{ rel: null, value: T - d[a], uses: ['dur'] }].concat(out(a).map(([r, k]) => bwd(r, k)));
      judge(`${a}.LS`, (act[a] || {}).LS, right(a, 'LS'), [Math.min(...ts.map((x) => x.value))], allUses(ts), ts);
      judge(`${a}.LF`, (act[a] || {}).LF, right(a, 'LF'), [val(a, 'LS') + d[a]], [`${a}.LS`]);
      judge(`${a}.TF`, (act[a] || {}).TF, right(a, 'TF'), [val(a, 'LS') - val(a, 'ES'), val(a, 'LF') - val(a, 'EF')], [`${a}.LS`, `${a}.ES`]);
      // Si el valor del alumno sale solo por LF − EF, la casilla dice esa vía (como core/grade).
      const tf = cells[`${a}.TF`];
      if (tf.state === 'carried' && !same(tf.value, val(a, 'LS') - val(a, 'ES'))) Object.assign(tf, { expect: r2(val(a, 'LF') - val(a, 'EF')), uses: [`${a}.LF`, `${a}.EF`] });
      const fs = [{ rel: null, value: T - val(a, 'EF'), uses: ['dur', `${a}.EF`] }].concat(out(a).map(([r, k]) => spare(r, k)));
      judge(`${a}.FF`, (act[a] || {}).FF, right(a, 'FF'), [Math.min(...fs.map((x) => x.value))], allUses(fs), fs);
    }
    // Críticas: con la TF del alumno (error consecuente).
    const marked = new Set((ans.crit || []).filter((a) => ids.includes(a)));
    const truth = new Set(sol.critical);
    const critS = (a) => same(val(a, 'TF'), 0);
    const yesNo = (key, mark, ok, expect, uses) => {
      cells[key] = { state: mark === ok ? 'ok' : mark === expect ? 'carried' : 'wrong', value: mark, right: ok, expect, uses };
    };
    for (const a of ids) yesNo(`${a}.crit`, marked.has(a), truth.has(a), critS(a), [`${a}.TF`]);
    const relMarked = new Set((ans.rels || []).filter((k) => Number.isInteger(k) && k >= 0 && k < gp.rels.length));
    const relTruth = new Set(sol.critRels);
    gp.rels.forEach((r, k) => {
      const t = fwd(r, k);
      const exp = critS(r.from) && critS(r.to) && same(t.value, val(r.to, 'ES'));
      yesNo(`r${k}.crit`, relMarked.has(k), relTruth.has(k), exp, [`${r.from}.TF`, `${r.to}.TF`].concat(t.uses, [`${r.to}.ES`]));
    });
    // Clases: solo con la solución y solo en las críticas de verdad (A1).
    const cls = ans.cls || {};
    for (const a of sol.critical) {
      const want = sol.classes[a] && sol.classes[a].cls;
      if (!want) continue;
      const got = marked.has(a) && CLASSES.includes(cls[a]) ? cls[a] : null;
      cells[`${a}.cls`] = { state: got == null ? 'blank' : got === want ? 'ok' : 'wrong', value: got, right: want, expect: want, uses: [] };
    }
    const list = Object.values(cells);
    const got = list.filter((c) => c.state === 'ok' || c.state === 'carried').length;
    return { cells, score: { got, total: list.length, pct: list.length ? Math.round((1000 * got) / list.length) / 10 : 0 } };
  }

  const api = { FIELDS, CLASSES, parse, solve, weight, fromEnd, toEnd, grade };
  root.PNL = root.PNL || {};
  root.PNL.gprgrade = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
