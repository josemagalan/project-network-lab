'use strict';
// core/moodle: el banco de preguntas de Moodle XML por etapas (spec f3b-moodle, AC2–AC5, AC7 y AC8; plan §3,
// P1, P6 y T002). Ejemplo de referencia citado: Ej. 6 de los apuntes (Mecánicas del Sureste, Tema 6a, 13 días),
// con los valores de la tabla de holguras y del grafo PERT del Tema 6a escritos aquí.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const G = require('../js/core/generator.js');
const GR = require('../js/core/grade.js');
const U = require('../js/core/urlstate.js');
const M = require('../js/core/moodle.js');

// Textos de prueba: la clave y sus parámetros (los de verdad llegan con i18n-moodle, T006).
const tr = (k, p) => (p ? `${k}${JSON.stringify(p)}` : k);
const LABELS = { ES: 'ES', EF: 'EF', LS: 'LS', LF: 'LF', TF: 'TF', FF: 'FF', IF: 'IF', SF: 'SF', TE: 'TE', TL: 'TL' };
const LABELS_ES = { ES: 'tᵢ', EF: 'fᵢ', LS: 'tᵢ*', LF: 'fᵢ*', TF: 'HT', FF: 'HL', IF: 'HI', SF: 'HS', TE: 'tᵢ', TL: 'tᵢ*' };
const ctx = (extra) => Object.assign({ tr, labels: LABELS, lang: 'es', nota: 'en', sf: false }, extra || {});
const FRACTIONS = ['100', '50', '33.33333', '25', '-100', '-50', '-33.33333', '-25'];

// Huecos de una pregunta, recorriendo sus bloques: { key: valor }.
function holes(q) {
  const out = {};
  const cell = (c) => {
    if (c && typeof c === 'object' && 'num' in c) out[c.key] = c.num;
    if (c && typeof c === 'object' && 'yesNo' in c) out[c.key] = c.yesNo ? 'yes' : 'no';
    if (c && typeof c === 'object' && 'mr' in c) out[c.key] = c.answer;   // F6g (G8): una fila de casillas
  };
  for (const b of q.text) {
    if (b.hole) cell(b.hole);
    if (b.table) b.table.rows.forEach((r) => r.forEach(cell));
  }
  return out;
}
// Columna de datos de la tabla con encabezado h: { id de la fila: valor }.
function column(q, h) {
  const t = q.text.filter((b) => b.table).find((b) => b.table.head.includes(h));
  if (!t) return null;
  const i = t.table.head.indexOf(h);
  return Object.fromEntries(t.table.rows.map((r) => [String(r[0]), r[i]]));
}
const ids = (sol) => sol.project.activities.map((a) => a.id);

test('etapas en el orden del método', () => {
  assert.deepEqual(M.STAGES, ['early', 'late', 'floats', 'critAct', 'critPath', 'evEarly', 'evLate']);
  assert.deepEqual(M.LEVELS, ['easy', 'medium', 'hard']);
  assert.equal(M.APP, 'https://josemagalan.github.io/project-network-lab/cpm.html');
});

test('exercise: la tabla del generador de la F3a con su solución', () => {
  const ex = M.exercise('medium', 4321);
  const g = G.generate(4321, G.LEVELS.medium);
  assert.deepEqual(ex.rows, g.rows);
  assert.equal(ex.gv, G.VERSION);
  assert.deepEqual(ex.sol.cpm, GR.solve(P.parse(g.rows, 'pred').project).cpm);
  assert.deepEqual(M.exercise('medium', 4321), ex);
});

test('fraction: solo fracciones de la lista de Moodle', () => {
  assert.deepEqual([1, 2, 3, 4].map(M.fraction), ['100', '50', '33.33333', '25']);
  assert.throws(() => M.fraction(5));
  assert.throws(() => M.fraction(0));
});

// AC2–AC5: en 30 tablas por nivel, cada etapa pide lo suyo con los valores de grade.solve y da los de la anterior.
for (const lv of M.LEVELS) {
  test(`AC2–AC5: siete etapas con la solución del núcleo · ${lv}`, () => {
    let critPaths = 0;
    for (let sd = 1; sd <= 30; sd++) {
      const ex = M.exercise(lv, sd);
      const { cpm, events, net } = ex.sol;
      const T = cpm.times; const F = cpm.floats; const A = ids(ex.sol); const n = A.length;
      const N = net.events.map((e) => e.n);
      const q = Object.fromEntries(M.STAGES.map((st) => [st, M.question(st, ex, ctx(), tr)]));
      // 1 · tiempos tempranos: 2n + 1
      const h1 = holes(q.early);
      assert.equal(Object.keys(h1).length, 2 * n + 1);
      for (const id of A) { assert.equal(h1[`${id}.ES`], T[id].ES); assert.equal(h1[`${id}.EF`], T[id].EF); }
      assert.equal(h1.dur, cpm.duration);
      assert.deepEqual(q.early.answers, h1);
      // 2 · tardíos: 2n, con ES y EF dados
      const h2 = holes(q.late);
      assert.equal(Object.keys(h2).length, 2 * n);
      for (const id of A) { assert.equal(h2[`${id}.LS`], T[id].LS); assert.equal(h2[`${id}.LF`], T[id].LF); }
      assert.deepEqual(column(q.late, 'ES'), Object.fromEntries(A.map((id) => [id, T[id].ES])));
      assert.deepEqual(column(q.late, 'EF'), Object.fromEntries(A.map((id) => [id, T[id].EF])));
      // 3 · holguras: 3n, con los cuatro tiempos dados
      const h3 = holes(q.floats);
      assert.equal(Object.keys(h3).length, 3 * n);
      for (const id of A) for (const f of ['TF', 'FF', 'IF']) assert.equal(h3[`${id}.${f}`], F[id][f]);
      for (const f of ['ES', 'EF', 'LS', 'LF']) assert.deepEqual(column(q.floats, f), Object.fromEntries(A.map((id) => [id, T[id][f]])));
      // 4a · críticas (F6g, G8): una fila de casillas con todas las actividades (+100/c las críticas, −100/c las demás),
      // con los cuatro tiempos y sin holguras; con más de 10 críticas, sin pregunta.
      if (cpm.critical.length > 10) assert.equal(q.critAct, null);
      else {
        const h4 = holes(q.critAct);
        assert.deepEqual(Object.keys(h4), ['critActs']);
        assert.deepEqual(h4.critActs, cpm.critical);
        const mr = q.critAct.text.find((b) => b.hole).hole.mr;
        assert.deepEqual(mr.map((o) => o.label), A);
        assert.deepEqual(mr.map((o) => o.fraction), A.map((id) => (cpm.critical.includes(id) ? M.MR_FRACTIONS[cpm.critical.length] : `-${M.critWrong(A.length, cpm.critical.length)}`)));   // F6i
        for (const f of ['ES', 'EF', 'LS', 'LF']) assert.deepEqual(column(q.critAct, f), Object.fromEntries(A.map((id) => [id, T[id][f]])));
        for (const f of ['TF', 'FF', 'IF', 'SF']) assert.equal(column(q.critAct, f), null);
      }
      // 4b · caminos: los críticos (100/c) y de 2 a 4 no críticos (−100/k), o null
      if (q.critPath) {
        critPaths++;
        assert.equal(q.critPath.qtype, 'multichoice');
        const good = q.critPath.options.filter((o) => !o.fraction.startsWith('-'));
        const bad = q.critPath.options.filter((o) => o.fraction.startsWith('-'));
        assert.deepEqual(good.map((o) => o.path).sort(), cpm.criticalPaths.map((p) => p.acts.join(' – ')).sort());
        assert.ok(bad.length >= 2 && bad.length <= 4);
        for (const o of good) assert.equal(o.fraction, M.fraction(good.length));
        for (const o of bad) assert.equal(o.fraction, `-${M.fraction(bad.length)}`);
        q.critPath.options.forEach((o) => assert.ok(FRACTIONS.includes(o.fraction)));
        assert.equal(Object.keys(holes(q.critPath)).length, 0);
        for (const f of ['TF', 'FF', 'IF', 'SF']) assert.equal(column(q.critPath, f), null);
      }
      // 5 · sucesos, tempranos: N, sobre la tabla de arcos de la red de las reglas
      const h5 = holes(q.evEarly);
      assert.equal(Object.keys(h5).length, N.length);
      for (const e of N) assert.equal(h5[`e${e}.TE`], events.TE[e]);
      const arcs = q.evEarly.text.find((b) => b.table && b.table.arcs).table;
      assert.equal(arcs.rows.length, net.arcs.length + net.dummies.length);
      // 6 · sucesos, tardíos y holguras: 2N, con los TE dados
      const h6 = holes(q.evLate);
      assert.equal(Object.keys(h6).length, 2 * N.length);
      for (const e of N) { assert.equal(h6[`e${e}.TL`], events.TL[e]); assert.equal(h6[`e${e}.slack`], events.slack[e]); }
      assert.deepEqual(column(q.evLate, 'TE'), Object.fromEntries(N.map((e) => [String(e), events.TE[e]])));
    }
    if (lv !== 'easy') assert.equal(critPaths, 30, 'en media y difícil siempre hay dos distractores (prototipo)');
    else assert.ok(critPaths >= 20);
  });
}

test('AC3: la holgura de seguridad solo si se marca (4n huecos)', () => {
  const ex = M.exercise('medium', 7);
  const n = ex.rows.length;
  const q = M.question('floats', ex, ctx({ sf: true }), tr);
  const h = holes(q);
  assert.equal(Object.keys(h).length, 4 * n);
  for (const id of ids(ex.sol)) assert.equal(h[`${id}.SF`], ex.sol.cpm.floats[id].SF);
  assert.equal(Object.keys(holes(M.question('floats', ex, ctx(), tr))).length, 3 * n);
});

test('AC4: 4b sin dos caminos no críticos → null (se descarta)', () => {
  let nulls = 0;
  for (let sd = 1; sd <= 60; sd++) {
    const ex = M.exercise('easy', sd);
    const non = ex.paths.filter((p) => !p.critical).length;
    const q = M.question('critPath', ex, ctx(), tr);
    assert.equal(q === null, non < 2, `semilla ${sd}`);
    if (!q) nulls++;
  }
  assert.ok(nulls > 0, 'el prototipo da un 12,7 % en el fácil');
});

test('AC5: la tabla de arcos es la red de las reglas (arcos y ficticias, con sus sucesos)', () => {
  const ex = M.exercise('hard', 11);
  const t = M.question('evEarly', ex, ctx(), tr).text.find((b) => b.table && b.table.arcs).table;
  const want = [...ex.sol.net.arcs.map((a) => [a.act, a.from, a.to]), ...ex.sol.net.dummies.map((d) => [d.name, d.from, d.to])]
    .map((x) => x.join()).sort();
  assert.deepEqual(t.arcs.map((a) => [a.label, a.from, a.to].join()).sort(), want);
  for (const a of t.arcs) assert.equal(a.d, a.dummy ? 0 : Number(ex.rows.find((r) => r.id === a.label).duration));
});

// Ej. 6 de los apuntes (Mecánicas del Sureste, Tema 6a): tabla de holguras y grafo PERT del tema (constitución, 8).
test('Ej. 6 de los apuntes por las siete etapas', () => {
  const ej = E.get('ej6');
  const ex = M.fromRows(ej.rows, ej.mode);
  const L = 'A B C D E F G H I J K'.split(' ');
  const map = (vals) => Object.fromEntries(L.map((id, i) => [id, vals[i]]));
  const ES = map([0, 0, 0, 0, 3, 3, 3, 7, 7, 9, 12]);
  const LF = map([3, 3, 5, 12, 7, 7, 7, 12, 9, 12, 13]);
  const D = map([2, 3, 2, 8, 4, 3, 2, 1, 2, 3, 1]);
  const h1 = holes(M.question('early', ex, ctx(), tr));
  assert.equal(h1.dur, 13);
  for (const id of L) { assert.equal(h1[`${id}.ES`], ES[id]); assert.equal(h1[`${id}.EF`], ES[id] + D[id]); }
  const h2 = holes(M.question('late', ex, ctx(), tr));
  for (const id of L) { assert.equal(h2[`${id}.LF`], LF[id]); assert.equal(h2[`${id}.LS`], LF[id] - D[id]); }
  const h3 = holes(M.question('floats', ex, ctx(), tr));
  const TF = map([1, 0, 3, 4, 0, 1, 2, 4, 0, 0, 0]); const IF = map([1, 0, 1, 4, 0, 1, 0, 4, 0, 0, 0]);
  const FF = map([1, 0, 1, 4, 0, 1, 2, 4, 0, 0, 0]);
  for (const id of L) { assert.equal(h3[`${id}.TF`], TF[id]); assert.equal(h3[`${id}.IF`], IF[id]); assert.equal(h3[`${id}.FF`], FF[id]); }
  const h4 = holes(M.question('critAct', ex, ctx(), tr));
  assert.deepEqual(h4.critActs, ['B', 'E', 'I', 'J', 'K']);   // F6g (G8): una fila de casillas
  const q4b = M.question('critPath', ex, ctx(), tr);
  assert.deepEqual(q4b.options.filter((o) => o.fraction === '100').map((o) => o.path), ['B – E – I – J – K']);
  // Grafo PERT del Tema 6a: 9 sucesos, 3 ficticias y estos tiempos (temprano, tardío) por suceso.
  const times = [[0, 0], [3, 3], [3, 3], [3, 5], [7, 7], [7, 7], [9, 9], [12, 12], [13, 13]];
  const q5 = M.question('evEarly', ex, ctx(), tr);
  assert.equal(q5.text.find((b) => b.table && b.table.arcs).table.arcs.filter((a) => a.dummy).length, 3);
  const h5 = holes(q5); const h6 = holes(M.question('evLate', ex, ctx(), tr));
  assert.equal(Object.keys(h5).length, 9);
  times.forEach(([te, tl], i) => { assert.equal(h5[`e${i + 1}.TE`], te); assert.equal(h6[`e${i + 1}.TL`], tl); assert.equal(h6[`e${i + 1}.slack`], tl - te); });
  // Sin semilla: sin enlace al ejercicio, con el de la solución paso a paso.
  const q = M.question('early', ex, ctx(), tr);
  assert.equal(q.links.ex, null);
  assert.equal(U.decode(q.links.step.slice(q.links.step.indexOf('#'))).state.v, 'route');
});

test('AC6 (modelo): nombre, categoría, etiquetas y valor', () => {
  const ex = M.exercise('hard', 99);
  const q = M.question('late', ex, ctx(), tr);
  assert.deepEqual(q.category, ['root', 'stage.late', 'level.hard']);
  assert.ok(q.name.includes('stage.late') && q.name.includes(`n=${ex.rows.length}`) && q.name.includes('s=99') && q.name.includes(`gv=${G.VERSION}`));
  assert.deepEqual(q.tags, ['pnl-late', 'level-hard', 'lang-es', `gv-${G.VERSION}`]);
  assert.deepEqual(M.question('late', ex, ctx({ lang: 'en' }), tr).tags, ['pnl-late', 'level-hard', 'lang-en', `gv-${G.VERSION}`]);
  assert.equal(q.qtype, 'cloze');
  assert.equal(q.stage, 'late'); assert.equal(q.level, 'hard'); assert.equal(q.seed, 99); assert.equal(q.n, ex.rows.length);
});

// AC7: los enlaces abren la misma tabla en «Ejercicios» (con gv siempre) y en la ruta (con la tabla).
test('AC7: enlaces al ejercicio y a la solución paso a paso', () => {
  const ASK = { early: ['times'], late: ['times'], floats: ['floats'], critAct: ['critical'], critPath: ['critical'], evEarly: ['events'], evLate: ['events'] };
  for (const lv of M.LEVELS) {
    const ex = M.exercise(lv, 321);
    for (const st of M.STAGES) {
      const l = M.links(ex, st, ctx({ lang: 'en', nota: 'es' }));
      assert.ok(l.ex.startsWith(`${M.APP}#`) && l.step.startsWith(`${M.APP}#`));
      const a = U.decode(l.ex.slice(M.APP.length)); const b = U.decode(l.step.slice(M.APP.length));
      assert.equal(a.malformed, undefined); assert.equal(b.malformed, undefined);
      assert.equal(a.state.v, 'ex'); assert.equal(a.state.sd, 321); assert.equal(a.state.lv, lv); assert.equal(a.state.gv, G.VERSION);
      assert.deepEqual(a.state.ask, ASK[st]);
      assert.equal(a.state.lang, 'en'); assert.equal(a.state.nota, 'es');
      assert.deepEqual(G.generate(a.state.sd, G.LEVELS[a.state.lv]).rows, ex.rows);
      assert.equal(b.state.v, 'route');
      assert.equal(b.state.graph, st.startsWith('ev') ? 'aoa' : 'aon');
      assert.deepEqual(P.parse(b.state.t, 'pred').project, P.parse(ex.rows, 'pred').project);
    }
    // Con la holgura de seguridad marcada, solo la etapa 3 la pide en «Ejercicios».
    for (const st of M.STAGES) {
      const sf = U.decode(M.links(ex, st, ctx({ sf: true })).ex.slice(M.APP.length));
      assert.deepEqual(sf.state.ask, st === 'floats' ? ['floats', 'sf'] : ASK[st], st);
    }
  }
  // La pregunta lleva los mismos enlaces en su modelo y en la retroalimentación.
  const ex = M.exercise('easy', 5);
  const q = M.question('evLate', ex, ctx(), tr);
  assert.deepEqual(q.links, M.links(ex, 'evLate', ctx()));
  assert.ok(q.general.some((b) => b.links && b.links.ex === q.links.ex));
  assert.ok(!q.text.some((b) => b.links), 'el enunciado no lleva enlaces');
});

test('AC8: encabezados en la notación elegida', () => {
  const ex = M.exercise('medium', 3);
  const q = M.question('floats', ex, ctx({ labels: LABELS_ES, nota: 'es' }), tr);
  const head = q.text.find((b) => b.table && b.table.head.includes('HT')).table.head;
  for (const h of ['tᵢ', 'fᵢ', 'tᵢ*', 'fᵢ*', 'HT', 'HL', 'HI']) assert.ok(head.includes(h), h);
  const e = M.question('evLate', ex, ctx({ labels: LABELS_ES, nota: 'es' }), tr);
  assert.ok(e.text.some((b) => b.table && b.table.head.includes('tᵢ*')));
});

test('el núcleo de Moodle no usa Math.random ni el DOM', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/core/moodle.js'), 'utf8');
  assert.ok(!/Math\.random/.test(src));
  assert.ok(!/document\.|innerHTML/.test(src));
});

// ---------- T004: ejecutor por pasos y XML (AC1, AC6, AC8, AC10) ----------
const { spawnSync } = require('node:child_process');
const X = require('./xml-check.js');
const OPTS = (extra) => Object.assign({ lang: 'es', nota: 'en', sf: false, labels: LABELS, stages: M.STAGES.slice(), levels: M.LEVELS.slice(), count: 2, seed: 20261111 }, extra || {});
const CLOZE = /\{1:([A-Z_]+):([^}]*)\}/g;   // F6g (G8): también MULTIRESPONSE_H

test('comprobador de XML: acepta lo bien formado y rechaza lo que no lo está', () => {
  assert.ok(X.check('<?xml version="1.0"?>\n<!-- c --><a x="1"><b>t &amp; u</b><c/><![CDATA[<x> & ]]></a>').ok);
  assert.ok(X.check('<a y="&#233;">\t&#xE9; &#x10000; ]] > <!-- - --></a>').ok);
  for (const bad of ['<a><b></a></b>', '<a>&</a>', '<a x="1" x="2"/>', '<a><![CDATA[x</a>', '<a/><b/>', '<a>', '<a x=1/>', '<!-- a -- b --><a/>',
    '<a>x ]]> y</a>', '<a>\u0001</a>', '<a>&#0;</a>', '<a>&#xFFFE;</a>', '<a x="&#1;"/>', '<a><!-- x ---></a>', '<a><![CDATA[\u0002]]></a>']) {
    assert.equal(X.check(bad).ok, false, bad);
  }
});

// F3d (T013, importación en UBUVirtual): Moodle rechaza un hueco de opciones (MULTIRESPONSE, MULTICHOICE y sus
// variantes) con menos de dos; el «~» escapado (\~) no separa opciones.
test('comprobador de XML: un hueco cloze de opciones necesita al menos dos', () => {
  const q = (cloze) => `<quiz><question type="cloze"><questiontext format="html"><text><![CDATA[<p>${cloze}</p>]]></text></questiontext></question></quiz>`;
  assert.deepEqual(X.check(q('{1:MULTIRESPONSE_H:%100%A~%-100%B} {1:MULTICHOICE:=Sí~No} {1:NUMERICAL:=3:0}')), { ok: true });
  assert.deepEqual(X.check(q('{1:MULTICHOICE:=S\\\\~No}')), { ok: true }, 'una barra escapada antes del separador');
  for (const bad of ['{1:MULTIRESPONSE_H:%100%A}', '{1:MULTIRESPONSE:%100%A\\~B}', '{1:MULTICHOICE:=Sí}', '{1:MCH:=x}']) {
    const r = X.check(q(bad));
    assert.equal(r.ok, false, bad);
    assert.match(r.error, /menos de dos opciones/, bad);
  }
});

test('AC1: misma semilla y selección → el mismo banco, con cualquier reparto de pasos', () => {
  const a = M.toXml(M.generate(OPTS(), tr), tr);
  const r = M.runner(OPTS(), tr);
  let s; let steps = 0;
  do { s = r.step(1); steps++; } while (!s.done);
  assert.ok(steps > 20);
  assert.equal(M.toXml(r.result(), tr), a);
  const r2 = M.runner(OPTS(), tr);
  while (!r2.step(7).done);
  assert.equal(M.toXml(r2.result(), tr), a);
  assert.notEqual(M.toXml(M.generate(OPTS({ seed: 20261112 }), tr), tr), a);
});

test('AC1: el mismo banco en otro proceso de Node', () => {
  const code = `const M=require('./js/core/moodle.js');const tr=(k,p)=>(p?k+JSON.stringify(p):k);
    const o=${JSON.stringify(OPTS())};process.stdout.write(M.toXml(M.generate(o,tr),tr));`;
  const out = spawnSync(process.execPath, ['-e', code], { cwd: require('node:path').join(__dirname, '..'), encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.stdout, M.toXml(M.generate(OPTS(), tr), tr));
});

test('AC1 y P3: el progreso y el número de ejemplares (1–50, 10 por defecto)', () => {
  const r = M.runner(OPTS({ stages: ['early', 'late'], levels: ['easy'], count: 3 }), tr);
  const first = r.step(1);
  assert.deepEqual([first.total, first.done], [6, false]);
  assert.ok(first.made <= 1);
  while (!r.step(5).done);
  assert.equal(r.result().questions.length, 6);
  assert.equal(M.runner(OPTS({ count: 0, stages: ['early'], levels: ['easy'] }), tr).step(1).total, 1);
  assert.equal(M.runner(OPTS({ count: 999, stages: ['early'], levels: ['easy'] }), tr).step(1).total, M.MAX_COUNT);
  assert.equal(M.runner(OPTS({ count: undefined, stages: ['early'], levels: ['easy'] }), tr).step(1).total, M.DEFAULT_COUNT);
  assert.equal(M.DEFAULT_COUNT, 10); assert.equal(M.MAX_COUNT, 50);
});

test('P3 y AC10: semillas sin repetir dentro de un nivel; lo que falta se dice', () => {
  // Con solo 60 semillas posibles y 100 preguntas pedidas, faltan: ninguna semilla se repite en el nivel.
  const bank = M.generate(OPTS({ stages: ['early', 'late'], levels: ['medium'], count: 50, seedMax: 60 }), tr);
  const seeds = bank.questions.map((q) => q.seed);
  assert.equal(new Set(seeds).size, seeds.length);
  assert.ok(seeds.every((s) => s >= 1 && s <= 60));
  const made = bank.missing.reduce((n, m) => n + m.made, 0) + (2 - bank.missing.length) * 50;
  assert.equal(made, bank.questions.length);
  assert.ok(bank.missing.length >= 1);
  for (const m of bank.missing) assert.deepEqual(Object.keys(m).sort(), ['level', 'made', 'stage', 'wanted']);
  // Pocos intentos: la 4b del fácil se queda corta y el banco sale con lo que hay.
  const short = M.generate(OPTS({ stages: ['critPath'], levels: ['easy'], count: 50, triesPer: 1 }), tr);
  assert.equal(short.missing.length, 1);
  assert.equal(short.missing[0].made, short.questions.length);
  assert.ok(short.questions.length < 50);
  // Las semillas de un nivel no dependen de qué otros niveles se marcan.
  const one = M.generate(OPTS({ levels: ['hard'], stages: ['early'] }), tr).questions.map((q) => q.seed);
  const all = M.generate(OPTS({ stages: ['early'] }), tr).questions.filter((q) => q.level === 'hard').map((q) => q.seed);
  assert.deepEqual(one, all);
});

test('AC6: XML bien formado, una categoría por pregunta de etapa y nivel, valor 1, nombre y semilla', () => {
  const bank = M.generate(OPTS({ sf: true }), tr);
  assert.equal(bank.questions.length, 7 * 3 * 2);
  const xml = M.toXml(bank, tr);
  assert.deepEqual(X.check(xml), { ok: true });
  const py = spawnSync('python3', ['-c', 'import sys,xml.dom.minidom; xml.dom.minidom.parseString(sys.stdin.buffer.read())'], { input: xml });
  if (!py.error) assert.equal(py.status, 0, String(py.stderr));
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<!-- '));
  assert.ok(xml.split('\n')[1].includes(`s=${bank.seed}`) && xml.split('\n')[1].includes(M.APP));
  const cats = [...xml.matchAll(/<category><text>([^<]*)<\/text><\/category>/g)].map((m) => m[1]);
  const want = M.LEVELS.flatMap((lv) => M.STAGES.map((st) => `$course$/top/root/stage.${st}/level.${lv}`));
  assert.deepEqual(cats, want);
  assert.equal((xml.match(/<question type="(cloze|multichoice)">/g) || []).length, bank.questions.length);
  assert.equal((xml.match(/<defaultgrade>1<\/defaultgrade>/g) || []).length, bank.questions.length);
  assert.equal((xml.match(/<penalty>0<\/penalty>/g) || []).length, bank.questions.length);
  for (const q of bank.questions) {
    assert.ok(xml.includes(`<name><text>${q.name}</text></name>`));
    assert.match(q.name, new RegExp(`s=${q.seed} · gv=${G.VERSION}$`));
  }
  assert.equal((xml.match(/<question type="multichoice">/g) || []).length, 3 * 2);
  assert.ok(/<single>false<\/single>/.test(xml) && /<shuffleanswers>1<\/shuffleanswers>/.test(xml));
  for (const f of xml.matchAll(/<answer fraction="([^"]*)"/g)) assert.ok(FRACTIONS.includes(f[1]), f[1]);
  assert.ok(/<tag><text>pnl-early<\/text><\/tag>/.test(xml));
});

test('AC6: los huecos del XML son los del modelo, sin caracteres reservados del cloze', () => {
  const bank = M.generate(OPTS(), tr);
  const xml = M.toXml(bank, tr);
  const body = (q) => xml.slice(xml.indexOf(`<name><text>${q.name}</text></name>`)).split('</question>')[0];
  for (const q of bank.questions) {
    const text = body(q).split('<generalfeedback')[0];
    const got = [...text.matchAll(CLOZE)];
    const want = Object.values(q.answers);
    assert.equal(got.length, want.length, q.name);
    got.forEach((m, i) => {
      if (m[1] === 'NUMERICAL') assert.equal(m[2], `=${want[i]}:0`);
      else if (Array.isArray(want[i])) assert.equal(m[1], 'MULTIRESPONSE_H');   // F6g (G8): la 4a, una fila de casillas
      else {
        assert.equal(m[1], 'MULTICHOICE');
        assert.equal(m[2], want[i] === 'yes' ? '=yes~no' : 'yes~=no');
      }
    });
    assert.ok(!/\{1:[A-Z]+:[^}]*\}/.test(body(q).split('<generalfeedback')[1]), 'la retroalimentación no lleva huecos');
  }
  // Un texto con caracteres reservados del cloze o del XML queda escapado.
  const nasty = (k, p) => (k === 'yes' ? 'S}í#~/"\\' : k === 'stem.early' ? 'a ]]> b <c> & d' : tr(k, p));
  // (F6g, G8: la 4a ya no lleva Sí/No; el formato sigue en el XML, así que se prueba con un hueco Sí/No añadido a mano.)
  const nb = M.generate(OPTS({ stages: ['early'], levels: ['easy'], count: 1 }), nasty);
  nb.questions[0].text.push({ p: 'x', hole: { yesNo: true, key: 'k' } });
  const one = M.toXml(nb, nasty);
  assert.deepEqual(X.check(one), { ok: true });
  assert.ok(one.includes('S\\}í\\#\\~\\/\\"\\\\'), 'el cloze escapa } # ~ / " \\');
  assert.ok(one.includes('a ]]&gt; b &lt;c&gt; &amp; d'));
  assert.equal(M.cdata('x ]]> y'), '<![CDATA[x ]]]]><![CDATA[> y]]>');
});

test('AC6: tablas ligeras con th y scope (P4)', () => {
  const xml = M.toXml(M.generate(OPTS({ stages: ['late'], levels: ['easy'], count: 1 }), tr), tr);
  assert.ok(xml.includes('<table class="table table-sm table-bordered" style="width:auto">'));
  assert.ok(xml.includes('<th scope="col">') && xml.includes('<th scope="row">'));
  assert.ok(!/<td style=/.test(xml));
  assert.ok(/<a href="[^"]*" target="_blank" rel="noopener">link.step<\/a>/.test(xml));
});

// ---------- T006: textos de verdad (i18n-moodle) ----------
test('AC8: banco inglés sin español y banco español sin inglés, con los textos de i18n-moodle', () => {
  const IM = require('../js/i18n-moodle.js');
  const bank = (lang, nota) => {
    const t = IM.tr(lang);
    return M.toXml(M.generate(OPTS({ lang, nota, labels: IM.labels(nota), sf: true, count: 1 }), t), t);
  };
  const enXml = bank('en', 'es'); const esXml = bank('es', 'en');
  // Fuera de los enlaces (dirección y parámetros) y de las etiquetas (identificadores), iguales en los dos idiomas.
  const words = (xml) => xml.replace(/href="[^"]*"/g, '').replace(/<tags>.*?<\/tags>/g, '');
  for (const w of ['Actividad', 'Duración', 'Predecesoras', 'Suceso', 'Holgura', 'Solución', 'ficticia', 'crítica', 'Sí', 'tempranos', 'Fácil', 'Redes de proyectos']) {
    assert.ok(!words(enXml).includes(w), `EN: ${w}`);
  }
  for (const w of ['Activity', 'Duration', 'Predecessors', 'Event', 'Slack', 'Solution', 'dummy', 'critical', 'Yes', 'Early', 'Easy', 'Project networks']) {
    assert.ok(!words(esXml).includes(w), `ES: ${w}`);
  }
  assert.ok(enXml.includes('$course$/top/Project networks/4b · Critical paths/Hard'));
  assert.ok(esXml.includes('$course$/top/Redes de proyectos/6 · Sucesos: tiempos tardíos y holguras/Fácil'));
  assert.ok(enXml.includes('{1:MULTIRESPONSE_H:'), 'F6g (G8): la 4a, una fila de casillas');
  assert.ok(enXml.includes('<th scope="col">HT</th>'), 'notación española en el banco inglés');
  assert.deepEqual(X.check(enXml), { ok: true });
  // Ningún texto se queda en su clave (mq.…) ni con un parámetro sin sustituir.
  for (const xml of [enXml, esXml]) assert.ok(!/(^|[^\w])(stem|col|sol|fb|link|stage|level)\.[a-z]/i.test(words(xml).replace(/<name>.*?<\/name>/g, '')) && !/\{(dur|acts|paths|len|name)\}/.test(xml));
});

// ---------- T016: revisión de nivel 2 (lo que las pruebas aún no fijaban) ----------
// Tablas de un bloque de la retroalimentación general: la que tiene el encabezado h.
const solCol = (q, h) => {
  const t = q.general.filter((b) => b.table).find((b) => b.table.head.includes(h));
  if (!t) return null;
  const i = t.table.head.indexOf(h);
  return Object.fromEntries(t.table.rows.map((r) => [String(r[0]), r[i]]));
};
const paras = (blocks) => blocks.filter((b) => 'p' in b).map((b) => b.p);

for (const lv of M.LEVELS) {
  test(`T016: datos, enunciado y solución de cada etapa · ${lv}`, () => {
    for (let sd = 1; sd <= 12; sd++) {
      const ex = M.exercise(lv, sd);
      const { cpm, events, net, project } = ex.sol;
      const T = cpm.times; const F = cpm.floats; const D = cpm.duration; const A = ids(ex.sol);
      const N = net.events.map((e) => e.n);
      const byAct = (f) => Object.fromEntries(A.map((id) => [id, f(id)]));
      const byEv = (f) => Object.fromEntries(N.map((e) => [String(e), f(e)]));
      const dur = byAct((id) => project.activities.find((a) => a.id === id).d);
      const preds = byAct((id) => (project.preds[id].length ? project.preds[id].join(', ') : 'none'));
      const q = Object.fromEntries(M.STAGES.map((st) => [st, M.question(st, ex, ctx(), tr)]));
      const qsf = M.question('floats', ex, ctx({ sf: true }), tr);
      // Tabla de precedencias (duración y predecesoras) en las etapas 1–4.
      for (const st of ['early', 'late', 'floats', 'critAct', 'critPath']) {
        if (!q[st]) continue;
        assert.deepEqual(column(q[st], 'col.dur'), dur, `${st}: duración`);
        assert.deepEqual(column(q[st], 'col.preds'), preds, `${st}: predecesoras`);
      }
      // Enunciados, con la duración del proyecto donde la da (etapas 2, 4a y 4b).
      assert.equal(q.early.text[0].p, tr('stem.early'));
      assert.equal(q.late.text[0].p, tr('stem.late', { dur: D }));
      assert.equal(q.floats.text[0].p, tr('stem.floats'));
      assert.equal(qsf.text[0].p, tr('stem.floatsSf'));
      assert.equal(q.critAct.text[0].p, tr('stem.critAct', { dur: D }));
      if (q.critPath) assert.equal(q.critPath.text[0].p, tr('stem.critPath', { dur: D }));
      assert.equal(q.evEarly.text[0].p, tr('stem.evEarly'));
      assert.equal(q.evLate.text[0].p, tr('stem.evLate'));
      // Tabla de arcos: etiqueta, sucesos de origen y destino y duración, por orden de origen y destino.
      const want = [...net.arcs.map((a) => [a.act, a.from, a.to, dur[a.act]]), ...net.dummies.map((d) => [tr('dummy', { name: d.name }), d.from, d.to, 0])]
        .sort((x, y) => x[1] - y[1] || x[2] - y[2]);
      for (const st of ['evEarly', 'evLate']) {
        const rows = q[st].text.find((b) => b.table && b.table.arcs).table.rows;
        assert.deepEqual(rows.map((r) => r.join('|')).sort(), want.map((r) => r.join('|')).sort(), `${st}: arcos`);
        rows.forEach((r, i) => i && assert.ok(rows[i - 1][1] < r[1] || (rows[i - 1][1] === r[1] && rows[i - 1][2] <= r[2])));
        assert.deepEqual(q[st].text[1].table.head, ['col.arc', 'col.from', 'col.to', 'col.dur']);
      }
      // Solución de la retroalimentación general, etapa por etapa.
      for (const st of M.STAGES) if (q[st]) assert.equal(q[st].general[0].strong, 'sol.title');
      assert.deepEqual(solCol(q.early, 'ES'), byAct((id) => T[id].ES));
      assert.deepEqual(solCol(q.early, 'EF'), byAct((id) => T[id].EF));
      assert.deepEqual(paras(q.early.general), [`projectDur ${D}`]);
      assert.deepEqual(solCol(q.late, 'LS'), byAct((id) => T[id].LS));
      assert.deepEqual(solCol(q.late, 'LF'), byAct((id) => T[id].LF));
      for (const f of ['TF', 'FF', 'IF']) assert.deepEqual(solCol(q.floats, f), byAct((id) => F[id][f]), f);
      assert.equal(solCol(q.floats, 'SF'), null);
      for (const f of ['TF', 'FF', 'IF', 'SF']) assert.deepEqual(solCol(qsf, f), byAct((id) => F[id][f]), `sf ${f}`);
      const critTexts = [tr('sol.critical', { acts: cpm.critical.join(', ') }),
        tr('sol.paths', { paths: cpm.criticalPaths.map((p) => p.acts.join(' – ')).join('; '), dur: D })];
      assert.deepEqual(paras(q.critAct.general), critTexts);
      if (q.critPath) assert.deepEqual(paras(q.critPath.general), critTexts);
      assert.ok(cpm.critical.length > 0 && cpm.criticalPaths.length > 0);
      assert.deepEqual(solCol(q.evEarly, 'TE'), byEv((e) => events.TE[e]));
      assert.deepEqual(solCol(q.evLate, 'TL'), byEv((e) => events.TL[e]));
      assert.deepEqual(solCol(q.evLate, 'col.slack'), byEv((e) => events.slack[e]));
      assert.equal(solCol(q.evLate, 'TE'), null);
    }
  });
}

test('T016: los distractores de la 4b son los caminos no críticos más largos, hasta cuatro, con su retroalimentación', () => {
  let four = 0;
  for (const lv of M.LEVELS) {
    for (let sd = 1; sd <= 40; sd++) {
      const ex = M.exercise(lv, sd);
      const q = M.question('critPath', ex, ctx(), tr);
      if (!q) continue;
      const non = ex.paths.filter((p) => !p.critical)
        .sort((x, y) => y.length - x.length || x.acts.join(' ').localeCompare(y.acts.join(' ')));
      const k = Math.min(4, non.length);
      const bad = q.options.filter((o) => o.fraction.startsWith('-'));
      const good = q.options.filter((o) => !o.fraction.startsWith('-'));
      assert.deepEqual(bad.map((o) => o.path), non.slice(0, k).map((p) => p.acts.join(' – ')), `${lv} ${sd}`);
      bad.forEach((o, i) => assert.equal(o.feedback, tr('fb.pathNot', { len: non[i].length })));
      good.forEach((o) => assert.equal(o.feedback, tr('fb.pathCrit')));
      if (k === 4) four++;
    }
  }
  assert.ok(four > 30, `4 distractores en ${four} preguntas`);
});

test('T016: el XML lleva el texto y la retroalimentación de cada opción de la 4b', () => {
  const nasty = (k, p) => (k === 'fb.pathCrit' ? 'crit <b> & ]]>' : tr(k, p));
  const bank = M.generate(OPTS({ stages: ['critPath'], count: 3 }), nasty);
  const xml = M.toXml(bank, nasty);
  assert.deepEqual(X.check(xml), { ok: true });
  const un = (s) => s.replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/\]\]\]\]><!\[CDATA\[>/g, ']]>')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const blocks = xml.split('<question type="multichoice">').slice(1);
  assert.equal(blocks.length, bank.questions.length);
  blocks.forEach((b, i) => {
    const got = [...b.matchAll(/<answer fraction="([^"]*)" format="html">\s*<text>(.*?)<\/text>\s*<feedback format="html"><text>(.*?)<\/text><\/feedback>\s*<\/answer>/gs)]
      .map((m) => ({ fraction: m[1], path: un(m[2]), feedback: un(m[3]) }));
    assert.deepEqual(got, bank.questions[i].options);
  });
});

test('T016: el tope de intentos es triesPer × ejemplares por categoría (P3)', () => {
  // Con una sola semilla posible, la categoría hace 1 pregunta y se cierra tras triesPer × count intentos.
  const r = M.runner(OPTS({ stages: ['early'], levels: ['easy'], count: 5, triesPer: 3, seedMax: 1 }), tr);
  let steps = 0;
  while (!r.step(1).done) steps++;
  assert.equal(steps + 1, 15);
  assert.deepEqual(r.result().missing, [{ stage: 'early', level: 'easy', made: 1, wanted: 5 }]);
  // Con el tope por defecto (20 × 50), la 4b del fácil llega a los 50 ejemplares.
  const bank = M.generate(OPTS({ stages: ['critPath', 'early'], levels: ['easy'], count: 50, seed: 7 }), tr);
  assert.equal(M.TRIES_PER, 20);
  assert.equal(bank.questions.length, 100);
  assert.deepEqual(bank.missing, []);
});

test('T016: en una categoría no hay dos preguntas con la misma tabla', () => {
  const bank = M.generate(OPTS({ stages: ['early'], count: 50, seed: 4242 }), tr);
  for (const lv of M.LEVELS) {
    const rows = bank.questions.filter((q) => q.level === lv).map((q) => JSON.stringify(M.exercise(lv, q.seed).rows));
    assert.equal(rows.length, 50);
    assert.equal(new Set(rows).size, rows.length, lv);
  }
});

test('T016: textos del banco (i18n-moodle) aprobados en T006', () => {
  const IM = require('../js/i18n-moodle.js');
  const es = IM.tr('es'); const en = IM.tr('en');
  assert.deepEqual([es('yes'), es('no'), en('yes'), en('no')], ['Sí', 'No', 'Yes', 'No']);
  assert.deepEqual(M.LEVELS.map((l) => es(`level.${l}`)), ['Fácil', 'Media', 'Difícil']);
  assert.deepEqual(M.LEVELS.map((l) => en(`level.${l}`)), ['Easy', 'Medium', 'Hard']);
  assert.deepEqual(M.STAGES.map((s) => es(`stage.${s}`)), ['1 · Tiempos tempranos', '2 · Tiempos tardíos', '3 · Holguras',
    '4a · Actividades críticas', '4b · Caminos críticos', '5 · Sucesos: tiempos tempranos', '6 · Sucesos: tiempos tardíos y holguras']);
  assert.deepEqual(M.STAGES.map((s) => en(`stage.${s}`)), ['1 · Early times', '2 · Late times', '3 · Floats',
    '4a · Critical activities', '4b · Critical paths', '5 · Events: early times', '6 · Events: late times and slack']);
  assert.deepEqual([es('col.from'), es('col.to'), en('col.from'), en('col.to')], ['Suceso de origen', 'Suceso de destino', 'Start event', 'End event']);
  // Cada enunciado habla de lo que pide su etapa.
  const asks = { early: [/tempran/, /early/], late: [/tardío/, /late/], floats: [/holgura/, /float/], critAct: [/crítica/, /critical/],
    critPath: [/caminos críticos/, /critical paths/], evEarly: [/temprano de cada suceso/, /earliest time/], evLate: [/tardío y la holgura/, /latest time/] };
  for (const [st, [rEs, rEn]] of Object.entries(asks)) { assert.match(es(`stem.${st}`), rEs, st); assert.match(en(`stem.${st}`), rEn, st); }
  assert.doesNotMatch(es('stem.early'), /tardí/); assert.doesNotMatch(en('stem.early'), /late/);
  // Los parámetros de cada texto, los mismos en los dos idiomas y los que pasa core/moodle.
  const params = { 'stem.late': ['dur'], 'stem.critAct': ['dur'], 'stem.critPath': ['dur'], 'sol.critical': ['acts'],
    'sol.paths': ['dur', 'paths'], 'fb.pathNot': ['len'], dummy: ['name'],
    // F3d (T012): etapas 7 a 10.
    'sol.minDummy': ['n'], 'sol.added': ['list'], 'sol.det': ['text'], critMarked: ['acts'], 'alt.aon': ['m', 'n'], 'alt.aoa': ['k', 'm', 'n'],
    'opt.royMissing': ['a', 'b'], 'opt.royFalse': ['a', 'b'], 'opt.royInverted': ['a', 'b'], 'opt.royCycle': ['a', 'b'], 'opt.pertFalseDummy': ['a', 'b'],
    'opt.pertMissingDummy': ['a', 'b'], 'opt.pertInvertedDummy': ['a', 'b'], 'opt.pertParallel': ['a', 'b'], 'opt.calcES': ['a', 'f'], 'opt.calcLF': ['a', 'f'],
    'opt.calcFloat': ['a', 'f'], 'opt.calcCrit': ['a'], 'opt.calcTE': ['a', 'f'], 'opt.calcTL': ['a', 'f'], 'opt.calcSlack': ['a'],
    // F3e (T014): etapas 11 a 17.
    'stem.tclProb': ['mu', 'path', 'var'], 'stem.tclRoute': ['T', 'mu', 'p', 'path', 'route', 'var'], 'stem.mcDisc': ['T', 'list'], 'stem.mcRep': ['T'],
    'ask.z': ['T'], 'ask.p': ['T'], 'ask.zp': ['pct'], 'ask.rMu': ['route'], 'ask.rZ': ['T'], 'ask.rP': ['T'], 'ask.both': ['T'], 'ask.pct': ['p'], 'ask.crit': ['a'],
    'mcq.normal': ['T', 'pn'], 'chart.deadline': ['d'], and: ['a', 'b'],
    'sol.tclPath': ['mu', 'path', 'var'], 'sol.tclProb': ['T', 'mu', 'p', 'pe', 'sd', 'var', 'z'], 'sol.tclProbQ': ['Tp', 'pct', 'zp', 'zpe'],
    'sol.tclRoute': ['T', 'mu', 'p', 'pe', 'route', 'sd', 'var', 'z'], 'sol.tclBoth': ['both', 'pc', 'pr'], 'sol.mcRead': ['T', 'a', 'c', 'p', 'pT', 'v', 'w'],
    'sol.mcq.mostCrit': ['c', 'c2', 'n2', 'r'], 'sol.mcq.mostCruc': ['c', 'c2', 'n2', 'r'], 'sol.mcq.critLowCruc': ['c', 'r', 'u'],
    'sol.mcq.optimistic': ['T', 'o', 'pn', 'ps'], 'sol.mcq.pessimistic': ['T', 'o', 'pn', 'ps'], 'sol.mcq.promise': ['r'],
    'sol.mcDisc': ['T', 'mean', 'pT'], 'sol.crit': ['list'], 'sol.mcRepT': ['list'], 'sol.mcRep': ['T', 'k', 'n', 'p'],
    // F3e (T015): series.
    'series.part': ['name'], 'series.ask.tclRoute': ['route'],
    // F5i (T004): etapas 18 a 22.
    'stem.lagEarly': ['fs'], 'stem.lagLate': ['dur'], 'stem.lagFloats': ['dur'], 'stem.lagCrit': ['dur'], 'stem.lagClass': ['dur'],
    'lag.given': ['acts', 'rels'], 'alt.lagNet': ['m', 'n'] };
  const I = require('../js/i18n.js');
  const walk = (o, pre, out) => { for (const [k, v] of Object.entries(o)) { if (k === 'page') continue; if (typeof v === 'string') out[pre + k] = v; else walk(v, `${pre}${k}.`, out); } return out; };
  const keysOf = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
  for (const lang of ['es', 'en']) {
    const all = walk(I.dict[lang].mq, '', {});
    for (const [k, s] of Object.entries(all)) assert.deepEqual(keysOf(s), params[k] || [], `${lang} ${k}`);
  }
  assert.equal(es('stem.late', { dur: 13 }), 'Con esta tabla y sus tiempos tempranos (la duración del proyecto es 13), calcula el comienzo tardío y el fin tardío de cada actividad.');
  assert.equal(en('fb.pathNot', { len: 33 }), 'It is not critical: it lasts 33.');
});

// ---------- F3c, T007: etapa «Enunciado → tabla» (spec f3c-enunciados, AC10; plan §3, P6) ----------
const SG = require('../js/core/stmtgen.js');
const MR_OK = ['100', '50', '33.33333', '25', '20', '16.66667', '14.28571', '12.5'];

test('F3c: las siete etapas de la F3b dan el mismo XML que antes de la F3c (huella)', () => {
  const IM = require('../js/i18n-moodle.js');
  const crypto = require('crypto');
  const HUELLA = {   // calculadas sobre 8795bb2, antes de tocar core/moodle
    // F6g: renovadas; cambian la etapa 4a (una fila de casillas) y los nombres de las ficticias con una actividad F.
    // F6s: renovada; en inglés, solo cambian los textos de la terminología americana (comillas “ ”, replication, error carried forward, check, Form A; comprobado con eb8a332).
    '1|es|en': '86c841cd216ee6be05d1b50051630738c7467881a05b3c7b8230d4cde15df333',
    // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
    '123456789|en|es': 'f200493964faea341fecfa72b6fe0feee2ce43c91d304c3e692319286122e43d',
    '4242|es|es': 'ef861f2082d4d4d4f3e588ec782e7a29c6f1593735a4173713dfe3d1dfddc74e',
  };
  assert.deepEqual(M.STAGES, ['early', 'late', 'floats', 'critAct', 'critPath', 'evEarly', 'evLate']);
  for (const [k, h] of Object.entries(HUELLA)) {
    const [seed, lang, nota] = k.split('|');
    const bank = M.generate({ lang, nota, sf: true, labels: IM.labels(nota), stages: M.STAGES, levels: M.LEVELS, count: 2, seed: Number(seed) }, IM.tr(lang));
    assert.equal(crypto.createHash('sha256').update(M.toXml(bank, IM.tr(lang))).digest('hex'), h, k);
  }
});

test('F3c: la etapa stmt va al final y no mueve las semillas de las demás', () => {
  // F3d (T012): después de stmt van las cuatro etapas nuevas; aquí se comprueban las ocho de antes.
  assert.deepEqual(M.STAGES_ALL.slice(0, 8), [...M.STAGES, 'stmt']);
  const o = { lang: 'es', nota: 'en', sf: false, labels: LABELS, levels: M.LEVELS, count: 2, seed: 77 };
  const seven = M.generate(Object.assign({}, o, { stages: M.STAGES }), tr).questions;
  const eight = M.generate(Object.assign({}, o, { stages: [...M.STAGES, 'stmt'] }), tr).questions;
  assert.deepEqual(eight.filter((q) => q.stage !== 'stmt').map((q) => q.name), seven.map((q) => q.name));
  assert.equal(eight.filter((q) => q.stage === 'stmt').length, 6);
});

const mrCells = (q) => q.text.filter((b) => b.table).flatMap((b) => b.table.rows.map((r) => r.find((c) => c && typeof c === 'object' && 'mr' in c)).filter(Boolean));

test('F3c: la pregunta stmt da el enunciado de stmtgen, una fila de casillas por actividad y la tabla de referencia como solución', () => {
  for (const lv of M.LEVELS) for (const sd of [3, 11, 40]) {
    const ex = M.exercise(lv, sd);
    const q = M.question('stmt', ex, ctx(), tr);
    const made = SG.make(sd, lv);
    assert.ok(q && made.ok);
    assert.deepEqual(q.category, [tr('root'), tr('stage.stmt'), tr(`level.${lv}`)]);
    assert.equal(q.qtype, 'cloze');
    assert.match(q.name, new RegExp(`s=${sd} · gv=${G.VERSION} · sv=${SG.VERSION}$`));
    const quote = q.text.find((b) => b.quote);
    assert.deepEqual(quote.quote, SG.render(made.def, 'es').split('\n').filter(Boolean));
    const preds = ex.sol.project.preds;
    const acts = ex.sol.project.activities.map((a) => a.id);
    const anc = (id) => { const s = new Set(); const go = (x) => preds[x].forEach((p) => { if (!s.has(p)) { s.add(p); go(p); } }); go(id); return s; };
    const cells = mrCells(q);
    assert.equal(cells.length, acts.length);
    cells.forEach((c, i) => {
      const id = acts[i];
      const P = preds[id];
      assert.deepEqual(c.mr.map((o) => o.label), [...acts.filter((x) => x !== id), tr('noneOpt')]);
      for (const o of c.mr) {
        // «ninguna» con predecesoras es una casilla falsa más, −100/c (plan §3; revisión de la F3c, F1).
        const fr = o.label === tr('noneOpt') ? (P.length ? `-${MR_OK[P.length - 1]}` : '100')
          : P.includes(o.label) ? MR_OK[P.length - 1] : anc(id).has(o.label) ? '0' : P.length ? `-${MR_OK[P.length - 1]}` : '-100';
        assert.equal(o.fraction, fr, `${lv}/${sd}/${id}/${o.label}`);
        assert.ok(['0', ...MR_OK, ...MR_OK.map((f) => `-${f}`)].includes(o.fraction));
      }
      assert.deepEqual(q.answers[c.key], [...P].sort());
    });
    // La solución de la retroalimentación y la columna de nombres son las de la tabla de referencia (revisión, F3).
    const refRows = made.def.ref.rows;
    const linksOf = (r) => (r.links ? r.links.split(',').map((x) => x.trim()).join(', ') : tr('none'));
    assert.deepEqual(q.general.find((b) => b.table).table.rows, refRows.map((r) => [r.id, r.name.es, linksOf(r)]));
    assert.deepEqual(q.text.find((b) => b.table).table.rows.map((r) => r.slice(0, 2)), refRows.map((r) => [r.id, r.name.es]));
    // Enlaces: el mismo enunciado en M0 y su ruta paso a paso.
    for (const [href, mm] of [[q.links.ex, 'practice'], [q.links.step, 'route']]) {
      const s = U.decode(href.slice(href.indexOf('#'))).state;
      assert.deepEqual([s.v, s.st, s.sd, s.lv, s.cx, s.sv, s.mm], ['m0', 'gen', sd, lv, made.ctx, SG.VERSION, mm]);
    }
    assert.deepEqual([q.links.exKey, q.links.stepKey], ['link.stmt', 'link.stmtRoute']);
  }
});

test('F3c (revisión, F3): en inglés, la cita, la columna de nombres y la solución van con los nombres en inglés', () => {
  const IM = require('../js/i18n-moodle.js');
  const t = IM.tr('en');
  for (const lv of M.LEVELS) {
    const q = M.question('stmt', M.exercise(lv, 11), { lang: 'en', nota: 'en', sf: false, labels: IM.labels('en') }, t);
    const made = SG.make(11, lv);
    assert.deepEqual(q.text.find((b) => b.quote).quote, SG.render(made.def, 'en').split('\n').filter(Boolean));
    const names = made.def.ref.rows.map((r) => [r.id, r.name.en]);
    assert.deepEqual(q.text.find((b) => b.table).table.rows.map((r) => r.slice(0, 2)), names);
    assert.deepEqual(q.general.find((b) => b.table).table.rows.map((r) => r.slice(0, 2)), names);
    assert.ok(made.def.ref.rows.every((r) => r.name.en !== r.name.es));
  }
});

test('F3c: un ejemplar sin enunciado posible se descarta; el XML lleva MULTIRESPONSE_H y está bien formado', () => {
  const many = Array.from({ length: 25 }, (_, i) => ({ id: `T${i}`, duration: '1', links: i ? `T${i - 1}` : '' }));
  assert.equal(M.question('stmt', M.fromRows(many), ctx(), tr), null);
  const IM = require('../js/i18n-moodle.js');
  for (const [lang, nota] of [['es', 'en'], ['en', 'es']]) {
    const t = IM.tr(lang);
    const xml = M.toXml(M.generate({ lang, nota, sf: false, labels: IM.labels(nota), stages: ['stmt'], levels: M.LEVELS, count: 1, seed: 5 }, t), t);
    assert.deepEqual(X.check(xml), { ok: true });
    assert.ok(/\{1:MULTIRESPONSE_H:%[-\d.]+%[A-Z0-9]+(~%[-\d.]+%[^~}]+)+\}/.test(xml));
    assert.ok(xml.includes('<blockquote>'));
    if (lang === 'en') {
      assert.ok(xml.includes('$course$/top/Project networks/0 · Statement → table/Medium'));
      assert.ok(!xml.includes('ninguna') && xml.includes('%none}'));
      assert.ok(!/Hay que|Cuando terminen|Desde el primer día/.test(xml));
    } else {
      assert.ok(xml.includes('$course$/top/Redes de proyectos/0 · Enunciado → tabla/Media'));
      assert.ok(xml.includes('%ninguna}'));
    }
  }
});

// ---------- F3d, T012: etapas 7 a 10 (spec f3d-construir-detectar, AC14, AC16 y AC21; plan §0, P4, P8, P9, H5, H9 y H10) ----------
const NS = require('../js/views/net-svg.js');
const MD = require('../js/core/mindummy.js');
const AO = require('../js/core/aoa.js');
const DT = require('../js/core/detective.js');
const NEW = ['minDummy', 'succ', 'immPred', 'detective'];
const ej6 = () => M.fromRows(E.get('ej6').rows, E.get('ej6').mode);
const ctxSvg = (extra) => ctx(Object.assign({ svg: NS.render }, extra || {}));
const hashOf = (s) => require('crypto').createHash('sha256').update(s).digest('hex');
const decodeLink = (href) => U.decode(href.slice(href.indexOf('#'))).state;
const mrOf = (q) => q.text.filter((b) => b.table).flatMap((b) => b.table.rows.flatMap((r) => r.filter((c) => c && typeof c === 'object' && 'mr' in c)));

test('F3d T012: las cuatro etapas van al final de STAGES_ALL y las ocho de antes dan el mismo XML (instantánea sobre 698cdff)', () => {
  assert.deepEqual(M.STAGES_ALL.slice(0, 12), [...M.STAGES, 'stmt', ...NEW]);   // la F3e (T014) añade las suyas detrás
  const IM = require('../js/i18n-moodle.js');
  const OLD = [...M.STAGES, 'stmt'];
  const HUELLA = {   // M.generate con las ocho etapas de la F3b y la F3c, calculadas sobre 698cdff antes de tocar STAGES_ALL
    // F6g: renovadas; cambian la etapa 4a (una fila de casillas) y los nombres de las ficticias con una actividad F.
    // F6s: renovada; en inglés, solo cambian los textos de la terminología americana (comillas “ ”, replication, error carried forward, check, Form A; comprobado con eb8a332).
    '1|es|en': 'aa3c8a497889d36c6cbad096690342c7eadc8e88bf685ea805fdf8bac972c82e',
    // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
    // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
    '123456789|en|es': '7cc0ace15d7ce164c47e3ff9f4087fae23977b673b7b7f40f143b5cc0e4a645f',
    '4242|es|es': '960ae73c4458de6a086858bbdd18cfb24083df9486a8103b2105967620550e03',
  };
  for (const [k, h] of Object.entries(HUELLA)) {
    const [seed, lang, nota] = k.split('|');
    const o = { lang, nota, sf: true, labels: IM.labels(nota), levels: M.LEVELS, count: 2, seed: Number(seed) };
    const bank = M.generate(Object.assign({ stages: OLD }, o), IM.tr(lang));
    assert.equal(hashOf(M.toXml(bank, IM.tr(lang))), h, k);
    // Con las doce marcadas, las de antes salen iguales y en el mismo orden.
    const all = M.generate(Object.assign({ stages: M.STAGES_ALL.slice(0, 12), svg: NS.render }, o), IM.tr(lang));
    assert.deepEqual(all.questions.filter((q) => OLD.includes(q.stage)).map((q) => q.name), bank.questions.map((q) => q.name));
    assert.equal(all.questions.filter((q) => NEW.includes(q.stage)).length, NEW.length * 3 * 2);
  }
});

test('F3d T012 · minDummy, Ej. 6 de los apuntes: 3 ficticias (Tema 6a), numérica con tolerancia 0 y el enlace del enunciado a «Construir la PERT» en Examen', () => {
  const q = M.question('minDummy', ej6(), ctx(), tr);
  assert.equal(q.qtype, 'cloze');
  assert.deepEqual(q.answers, { dummies: 3 });
  assert.deepEqual(holes(q), { dummies: 3 });
  for (const lv of M.LEVELS) for (const sd of [2, 9, 31]) {
    const ex = M.exercise(lv, sd);
    const g = G.generate(sd, G.LEVELS[lv]);
    const m = M.question('minDummy', ex, ctx(), tr);
    assert.equal(m.answers.dummies, g.info.dummies, `${lv}/${sd}`);
    assert.equal(m.answers.dummies, MD.solve(ex.sol.project).value);
    // El enlace del enunciado (P8): «Construir la PERT» con la misma tabla, en modo Examen y en el idioma del banco.
    const link = m.text.find((b) => b.link);
    const s = decodeLink(link.link.href);
    assert.deepEqual([s.v, s.xk, s.sd, s.lv, s.xm, s.lang], ['ex', 'pert', sd, lv, 'exam', 'es']);
    assert.equal(link.link.key, 'link.buildExam');
    // En la retroalimentación: el ejercicio (en Practicar) y la red mínima en el comparador.
    const e = decodeLink(m.links.ex); const st = decodeLink(m.links.step);
    assert.deepEqual([e.v, e.xk, e.sd, e.lv, e.xm], ['ex', 'pert', sd, lv, 'practice']);
    assert.deepEqual([st.v, st.graph, st.view], ['route', 'aoa', 'cmp']);
    assert.deepEqual(st.t, ex.rows.map((r) => Object.assign({}, r)).map((r) => st.t.find((x) => x.id === r.id)));
  }
  const xml = M.toXml({ seed: 1, questions: [q] }, tr);
  assert.ok(xml.includes('{1:NUMERICAL:=3:0}'));
  assert.deepEqual(X.check(xml), { ok: true });
});

test('F3d T012 · succ, Ej. 6 de los apuntes: la red de las reglas (numeración de M2), lo que llega a cada suceso y una fila de casillas por suceso salvo el final', () => {
  const ex = ej6();
  const q = M.question('succ', ex, ctx(), tr);
  // Red PERT de las reglas del Ejercicio 6 (Tema 6a): f1 de 2 a 3, f2 de 2 a 4 y f3 de 5 a 6.
  const want = { 1: ['A', 'B', 'C', 'D'], 2: ['F', 'f1', 'f2'], 3: ['E'], 4: ['G'], 5: ['H', 'f3'], 6: ['I'], 7: ['J'], 8: ['K'] };
  assert.deepEqual(q.answers, Object.fromEntries(Object.entries(want).map(([n, v]) => [`e${n}.succ`, v])));
  // Primero las actividades y después las ficticias, como las casillas.
  const t = q.text.filter((b) => b.table)[1].table;
  assert.deepEqual(t.rows.map((r) => [r[0], r[1]]), [[1, tr('none')], [2, 'B'], [3, 'A, f1'], [4, 'C, f2'], [5, 'E, F'], [6, 'G, f3'], [7, 'I'], [8, 'D, H, J']]);
  const opts = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'f1', 'f2', 'f3'];
  for (const c of mrOf(q)) {
    const n = Number(c.key.slice(1, c.key.indexOf('.')));
    const k = want[n].length;
    assert.deepEqual(c.mr.map((o) => o.label), opts);
    for (const o of c.mr) assert.equal(o.fraction, want[n].includes(o.label) ? MR_OK[k - 1] : `-${MR_OK[k - 1]}`, `${n}/${o.label}`);
  }
  assert.deepEqual(q.general.find((b) => b.table).table.rows, Object.entries(want).map(([n, v]) => [Number(n), v.join(', ')]));
  // En tablas generadas: la red es la de grade.solve (la de M2) y cada suceso con salida tiene su fila.
  for (const lv of M.LEVELS) for (const sd of [4, 17]) {
    const e = M.exercise(lv, sd);
    const s = M.question('succ', e, ctx(), tr);
    const net = e.sol.net;
    assert.deepEqual(net, AO.build(e.sol.project, { method: 'rules' }), 'la red de las reglas (H9)');
    const withOut = net.events.map((x) => x.n).filter((n) => net.arcs.some((a) => a.from === n) || net.dummies.some((d) => d.from === n));
    assert.equal(mrOf(s).length, withOut.length);
    const st = decodeLink(s.links.step);
    assert.deepEqual([st.v, st.graph], ['route', 'aoa']);
    assert.equal(s.text.find((b) => b.link), undefined, 'P8: sin enlace en el enunciado');
  }
});

test('F3d T012 · immPred: 1, 2 o 3 precedencias redundantes según el nivel; inmediata +100/c, redundante −100/c (P9); casillas solo en las filas con dos o más predecesoras listadas', () => {
  const K = { easy: 1, medium: 2, hard: 3 };
  for (const lv of M.LEVELS) for (const sd of [1, 5, 12, 40]) {
    const q = M.question('immPred', M.exercise(lv, sd), ctx(), tr);
    const ex = M.exercise(lv, q.seed);
    assert.ok(q.seed >= sd && q.seed < sd + 50, 'la misma semilla o la siguiente que tiene bastantes');
    const p = ex.sol.project;
    const red = AO._reduce(p);
    const t = q.text.find((b) => b.table).table;
    let added = 0;
    t.rows.forEach((r, i) => {
      const id = p.activities[i].id;
      const listed = r[2] === tr('none') ? [] : r[2].split(', ');
      for (const x of p.preds[id]) assert.ok(listed.includes(x), `${id}: ${x} sigue en la tabla`);
      const extra = listed.filter((x) => !p.preds[id].includes(x));
      for (const x of extra) assert.ok(red.reach[x].has(id) && !red.direct[x].includes(id), `${x} → ${id} es redundante`);
      added += extra.length;
      const c = r[3];
      const P = p.preds[id].filter((x) => red.direct[x].includes(id));
      // Importación en UBUVirtual (T013): Moodle pide dos opciones por hueco. Una fila con una predecesora listada
      // (siempre inmediata) o ninguna no tiene nada que decidir: va como dato, sin casillas ni nota.
      if (listed.length < 2) {
        assert.equal(c, listed.length ? listed[0] : tr('none'), `${id}: dato`);
        assert.deepEqual(P, listed);
        assert.equal(q.answers[`${id}.imm`], undefined);
      } else {
        assert.deepEqual(c.mr.map((o) => o.label), listed);
        for (const o of c.mr) assert.equal(o.fraction, P.includes(o.label) ? MR_OK[P.length - 1] : `-${MR_OK[P.length - 1]}`);
        assert.deepEqual(q.answers[c.key], P.slice().sort());
      }
    });
    assert.equal(added, K[lv], `${lv}/${sd}`);
    // Cada redundante añadida cae en una fila con casillas (con ella y la inmediata por la que pasa).
    assert.ok(Object.keys(q.answers).length >= 1, 'al menos una fila con casillas');
    if (q.seed === sd) assert.deepEqual(q, M.question('immPred', M.exercise(lv, sd), ctx(), tr), 'determinista');
  }
  // Una tabla sin precedencias transitivas no sirve: con semilla, la siguiente; sin semilla (ejemplo), null.
  const chain = M.fromRows([{ id: 'A', duration: '1', links: '' }, { id: 'B', duration: '1', links: 'A' }], 'pred');
  assert.equal(M.question('immPred', chain, ctx(), tr), null);
  const q6 = M.question('immPred', ej6(), ctx(), tr);
  assert.ok(q6, 'el Ejercicio 6 tiene precedencias transitivas (B antes que H, por ejemplo)');
  const s = decodeLink(q6.links.ex);
  assert.equal(s.v, 'work', 'la tabla con las redundantes, en el taller (que las avisa)');
});

test('F3d T012 · immPred: en el banco, una tabla que se toma de la semilla siguiente no se repite en su categoría', () => {
  const bank = M.generate({ lang: 'es', nota: 'en', sf: false, labels: LABELS, stages: ['immPred'], levels: M.LEVELS, count: 30, seed: 99 }, tr);
  for (const lv of M.LEVELS) {
    const seeds = bank.questions.filter((q) => q.level === lv).map((q) => q.seed);
    assert.equal(new Set(seeds).size, seeds.length, lv);
    assert.equal(seeds.length, 30);
  }
});

test('F3d T012 · detective: un error de la red sembrada por core/detective, cuatro opciones (la buena y tres afirmaciones falsas), una sola respuesta (H5), imagen SVG y tabla', () => {
  let graphs = new Set();
  for (const lv of M.LEVELS) for (let sd = 1; sd <= 12; sd++) {
    const ex = M.exercise(lv, sd);
    const q = M.question('detective', ex, ctxSvg(), tr);
    if (!q) continue;
    graphs.add(q.graph);
    assert.equal(q.qtype, 'multichoice');
    assert.equal(q.single, true);
    assert.equal(q.options.length, 4);
    assert.deepEqual(q.options.map((o) => o.fraction).sort(), ['0', '0', '0', '100']);
    assert.equal(new Set(q.options.map((o) => o.text)).size, 4);
    // El error es el que siembra el núcleo con esta semilla.
    const seeded = DT.seed(ex.sol.project, { sd, graph: q.graph, kind: 'all', count: 1 });
    assert.deepEqual(q.error, seeded.errors[0]);
    // La imagen va como archivo con su texto alternativo, y debajo la misma red como tabla.
    assert.equal(q.files.length, 1);
    assert.equal(q.files[0].name, `pnl-detective-s${sd}.svg`);
    assert.ok(q.files[0].svg.startsWith('<svg') && q.files[0].svg.includes('</svg>'));
    const img = q.text.find((b) => b.img);
    assert.equal(img.img.src, q.files[0].name);
    assert.ok(img.img.alt && q.files[0].svg.includes(`<desc id="d">${img.img.alt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')}</desc>`));
    const ti = q.text.indexOf(img);
    assert.ok(q.text.slice(ti + 1).some((b) => b.table), 'la tabla, después de la imagen');
  }
  assert.deepEqual([...graphs].sort(), ['aoa', 'aon'], 'ROY o PERT según la semilla');
  // Sin ctx.svg, solo la tabla.
  const q = M.question('detective', M.exercise('medium', 3), ctx(), tr);
  assert.ok(q && !q.files && !q.text.some((b) => b.img));
});

test('F3d T012 · detective, Ej. 6: las tres opciones falsas son afirmaciones falsas sobre la red que se enseña', () => {
  const ex = ej6();
  const q = M.question('detective', ex, ctxSvg(), tr);
  assert.ok(q);
  const right = q.options.find((o) => o.fraction === '100');
  assert.equal(right.claim.type, q.error.type);
  for (const o of q.options.filter((x) => x.fraction === '0')) {
    assert.equal(M.claimHolds(o.claim, q.shown, ex.sol.project), false, o.text);
    assert.notEqual(o.claim.element, q.error.element);
  }
  assert.equal(M.claimHolds(right.claim, q.shown, ex.sol.project), true);
  // Con un error de la red, no se dan los tiempos; la tabla de la red tiene una fila por nodo (ROY) o por arco (PERT).
  const t = q.text.filter((b) => b.table).pop().table;
  if (q.graph === 'aon') assert.equal(t.rows.length, 12);
  else assert.equal(t.rows.length, q.shown.pert.arcs.length + q.shown.pert.dummies.length);
});

test('F3d T012 · detective: en 300 ejemplares, la opción buena describe el error y ninguna de las falsas se cumple', () => {
  let n = 0;
  for (const lv of M.LEVELS) for (let sd = 100; sd < 200; sd++) {
    const ex = M.exercise(lv, sd);
    const q = M.question('detective', ex, ctx(), tr);
    if (!q) continue;
    n++;
    for (const o of q.options) assert.equal(M.claimHolds(o.claim, q.shown, ex.sol.project), o.fraction === '100', `${lv}/${sd}: ${o.text}`);
  }
  assert.ok(n > 250, `${n}`);
});

test('F3d T012: el XML lleva la imagen como archivo (<file> y @@PLUGINFILE@@), <single>true</single> en el detective y está bien formado', () => {
  const IM = require('../js/i18n-moodle.js');
  for (const [lang, nota] of [['es', 'en'], ['en', 'es']]) {
    const t = IM.tr(lang);
    const bank = M.generate({ lang, nota, sf: false, labels: IM.labels(nota), stages: NEW, levels: M.LEVELS, count: 2, seed: 7, svg: NS.render }, t);
    assert.equal(bank.questions.length, 24);
    const xml = M.toXml(bank, t);
    assert.deepEqual(X.check(xml), { ok: true });
    const det = bank.questions.filter((q) => q.stage === 'detective');
    for (const q of det) {
      const name = q.files[0].name;
      assert.ok(xml.includes(`<img src="@@PLUGINFILE@@/${name}" alt="`), name);
      const m = xml.match(new RegExp(`<file name="${name}" path="/" encoding="base64">([A-Za-z0-9+/=]+)</file>`));
      assert.ok(m, `archivo ${name}`);
      assert.equal(Buffer.from(m[1], 'base64').toString('utf8'), q.files[0].svg);
    }
    // Las preguntas de detective, de una sola respuesta; la 4b sigue con varias (F3b).
    const blocks = xml.split('<question type="multichoice">').slice(1);
    assert.equal(blocks.length, det.length);
    for (const b of blocks) assert.ok(b.includes('<single>true</single>'));
    const xml4b = M.toXml(M.generate({ lang, nota, sf: false, labels: IM.labels(nota), stages: ['critPath'], levels: ['easy'], count: 1, seed: 7 }, t), t);
    assert.ok(xml4b.includes('<single>false</single>'));
    for (const st of NEW) assert.ok(xml.includes(`$course$/top/${t('root')}/${t(`stage.${st}`)}/`), st);
    assert.ok(/\{1:MULTIRESPONSE_H:/.test(xml) && /\{1:NUMERICAL:=\d+:0\}/.test(xml));
    if (lang === 'en') assert.ok(!/Ficticias|ninguna|Falta el arco/.test(xml));
  }
});

test('F3d T012: los textos de las etapas nuevas (bloque 3) están en los dos idiomas', () => {
  const IM = require('../js/i18n-moodle.js');
  require('../js/i18n-mqpage.js'); // F5i (T008): page.* va en i18n-mqpage
  for (const lang of ['es', 'en']) {
    const t = IM.tr(lang);
    for (const st of NEW) { assert.notEqual(t(`stage.${st}`), `mq.stage.${st}`); assert.notEqual(t(`page.stageHint.${st}`), `mq.page.stageHint.${st}`); }
    for (const k of ['stem.minDummy', 'stem.succ', 'stem.immPred', 'stem.detAon', 'stem.detAoa', 'page.labNote', 'fb.detOk', 'fb.detNo']) assert.notEqual(t(k), `mq.${k}`, k);
    for (const ty of Object.values(DT.TYPES).flatMap((g) => [...g.net, ...g.calc])) assert.notEqual(t(`opt.${ty}`), `mq.opt.${ty}`, ty);
  }
  assert.deepEqual(NEW.map((s) => IM.tr('es')(`stage.${s}`)), ['7 · Mínimo de ficticias', '8 · Sucesores de cada suceso', '9 · Precedencias inmediatas', '10 · Detective']);
  assert.deepEqual(NEW.map((s) => IM.tr('en')(`stage.${s}`)), ['7 · Fewest dummies', '8 · What leaves each event', '9 · Immediate predecessors', '10 · Detective']);
});

// ---------- revisión de nivel 2 (T018) ----------

// N-F3: con un error royCycle, un distractor «El arco a → b cierra un ciclo» no puede ser un arco que también está en el
// ciclo de la red que se enseña (sería tan cierto como la respuesta). Comprobado con un recorrido propio, sin claimHolds.
test('T018 · N-F3: ningún distractor royCycle es un arco que está en un ciclo de la red que se enseña (difícil 143 y 500 semillas por nivel)', () => {
  const onCycle = (arcs, a, b) => {
    const out = new Map(); for (const e of arcs) { if (!out.has(e.from)) out.set(e.from, []); out.get(e.from).push(e.to); }
    const seen = new Set([b]); const st = [b];
    while (st.length) { const x = st.pop(); if (x === a) return true; for (const y of out.get(x) || []) if (!seen.has(y)) { seen.add(y); st.push(y); } }
    return false;
  };
  let cyc = 0;
  const cases = [['hard', 143]];
  for (const lv of M.LEVELS) for (let sd = 1; sd <= 500; sd++) cases.push([lv, sd]);
  for (const [lv, sd] of cases) {
    const q = M.question('detective', M.exercise(lv, sd), ctx(), tr);
    if (!q || q.graph !== 'aon' || q.error.type !== 'royCycle') continue;
    cyc++;
    const arcs = q.shown.roy.arcs.filter((e) => e.from !== '_S' && e.to !== '_E');
    for (const o of q.options) {
      if (o.claim.type !== 'royCycle') continue;
      assert.equal(onCycle(arcs, o.claim.a, o.claim.b), o.fraction === '100', `${lv}/${sd}: ${o.text}`);
    }
  }
  assert.ok(cyc > 50, `${cyc} preguntas con royCycle`);
});

// R2-F4 (ronda 2): los dos sentidos de claimHolds de royCycle, sobre todas las preguntas ROY de detective: cada afirmación
// «el arco a → b cierra un ciclo» es cierta si y solo si es la respuesta, y hay distractores de este tipo (falsos).
test('T018 r2 · R2-F4: «el arco a → b cierra un ciclo» es cierta solo en la respuesta, y sale también como distractor falso', () => {
  const onCycle = (arcs, a, b) => {
    if (!arcs.some((e) => e.from === a && e.to === b)) return false;
    const out = new Map(); for (const e of arcs) { if (!out.has(e.from)) out.set(e.from, []); out.get(e.from).push(e.to); }
    const seen = new Set([b]); const st = [b];
    while (st.length) { const x = st.pop(); if (x === a) return true; for (const y of out.get(x) || []) if (!seen.has(y)) { seen.add(y); st.push(y); } }
    return false;
  };
  let wrong = 0; let right = 0;
  for (const lv of M.LEVELS) for (let sd = 1; sd <= 300; sd++) {
    const q = M.question('detective', M.exercise(lv, sd), ctx(), tr);
    if (!q || q.graph !== 'aon') continue;
    const arcs = q.shown.roy.arcs.filter((e) => e.from !== '_S' && e.to !== '_E');
    for (const o of q.options) {
      if (o.claim.type !== 'royCycle') continue;
      const truth = onCycle(arcs, o.claim.a, o.claim.b);
      assert.equal(truth, o.fraction === '100', `${lv}/${sd}: ${o.text}`);
      if (truth) right++; else wrong++;
    }
  }
  assert.ok(right > 20 && wrong > 50, `${right} respuestas y ${wrong} distractores de ciclo`);
});

// ---------- F3e T014: etapas 11 a 17 (spec f3e-probabilidad-montecarlo, AC12, AC14 y AC15; plan §0, P6 y H7) ----------
// Ejemplos citados (constitución, 8): Klastorin (Tema 6c), tres tiempos: A–C–E–F, 23,83, 8,25 y P(≤ 25) = 0,66 con la
// tabla; Hillier y Lieberman (Reliable Construction): 44, 9 y P(≤ 47) = 0,84; dos rutas (Tema 6c), plazo 17: 0,81 y 0,71;
// Klastorin discreto: E[T] = 23,248, P(T ≤ 20) = 0,157 y la criticidad de C, 0,660 (contando empates).
const PG = require('../js/core/probgen.js');
const T3 = require('../js/core/threept.js');
const TLc = require('../js/core/tcl.js');
const CS = require('../js/views/chart-svg.js');
const XP = require('../js/ex-prob.js');
const XM = require('../js/ex-mc.js');
const F3E = ['tclMoments', 'tclPath', 'tclProb', 'tclRoute', 'mcRead', 'mcDisc', 'mcRep'];
const KIND = { tclMoments: 'tcl', tclPath: 'tcl', tclProb: 'tcl', tclRoute: 'tcl', mcRead: 'read', mcDisc: 'disc', mcRep: 'rep' };
const chart = (m) => CS[m.kind](m);
// Todas las casillas de una pregunta (párrafos, tablas y bloques plegados): { key: casilla }.
function cells(q) {
  const out = {};
  const cell = (c) => { if (c && typeof c === 'object' && ('num' in c || 'nums' in c || 'mc' in c)) out[c.key] = c; };
  const walk = (blocks) => blocks.forEach((b) => {
    if (b.hole) cell(b.hole);
    if (b.table) b.table.rows.forEach((r) => r.forEach(cell));
    if (b.fold) walk(b.fold.blocks);
  });
  walk(q.text);
  return out;
}
// ¿Acepta Moodle el valor v en la casilla c? (NUMERICAL: |v − respuesta| ≤ tolerancia en alguna de sus respuestas.)
const accepts = (c, v) => ('num' in c ? [{ v: c.num, tol: c.tol || 0 }] : c.nums).some((a) => Math.abs(v - a.v) <= a.tol + 1e-9);
const tableOf = (q, h) => q.text.filter((b) => b.table).find((b) => b.table.head.includes(h));
const colOf = (q, h) => { const t = tableOf(q, h); const i = t.table.head.indexOf(h); return Object.fromEntries(t.table.rows.map((r) => [String(r[0]), r[i]])); };
const decNum = (s) => Number(String(s).replace(',', '.'));
const r2 = (v) => Math.round(v * 100) / 100;

test('F3e T014: las siete etapas van al final de STAGES_ALL; con todas marcadas, las doce de antes salen iguales', () => {
  assert.deepEqual(M.STAGES_F3E, F3E);
  assert.deepEqual(M.STAGES_ALL, [...M.STAGES, 'stmt', ...NEW, ...F3E, ...M.STAGES_LAG]);   // F5i: las 18 a 22, al final
  const IM = require('../js/i18n-moodle.js');
  const o = { lang: 'es', nota: 'en', sf: true, labels: IM.labels('en'), levels: ['easy', 'medium'], count: 1, seed: 7, svg: NS.render, chart };
  const old = M.generate(Object.assign({ stages: M.STAGES_ALL.slice(0, 12) }, o), IM.tr('es'));
  const all = M.generate(Object.assign({ stages: M.STAGES_ALL }, o), IM.tr('es'));
  const before = all.questions.filter((q) => !F3E.includes(q.stage) && !M.STAGES_LAG.includes(q.stage));
  assert.deepEqual(before.map((q) => q.name), old.questions.map((q) => q.name));
  assert.equal(M.toXml({ seed: 7, questions: before }, IM.tr('es')), M.toXml(old, IM.tr('es')));
  assert.equal(all.questions.filter((q) => F3E.includes(q.stage)).length, F3E.length * 2);
  assert.deepEqual(all.missing, []);
});

test('F3e T014 · tclMoments, Klastorin: tₑ y σ² de la fórmulas del PERT (±0,01), con a, m y b y las predecesoras como datos', () => {
  const ex = PG.fromExample('kl');
  const q = M.question('tclMoments', ex, ctx(), tr);
  const c = cells(q);
  const want = { A: [20 / 3, 4], B: [44 / 6, (8 / 6) ** 2], C: [47 / 6, (11 / 6) ** 2], D: [86 / 6, 1], E: [5, (4 / 6) ** 2], F: [26 / 6, (4 / 6) ** 2] };
  assert.equal(Object.keys(c).length, 12);
  for (const [id, [te, v]] of Object.entries(want)) {
    assert.ok(Math.abs(c[`${id}.te`].num - te) < 1e-9 && c[`${id}.te`].tol === 0.01, id);
    assert.ok(Math.abs(c[`${id}.var`].num - v) < 1e-9 && c[`${id}.var`].tol === 0.01, id);
    assert.ok(accepts(c[`${id}.te`], r2(te)) && !accepts(c[`${id}.te`], r2(te) + 0.02), id);
  }
  assert.deepEqual(colOf(q, 'a'), { A: '2', B: '4', C: '2', D: '12', E: '3', F: '3' });
  assert.deepEqual(colOf(q, 'col.preds'), { A: 'none', B: 'A', C: 'A', D: 'A', E: 'B, C', F: 'E' });
  assert.equal(q.qtype, 'cloze');
  assert.equal(q.seed, null);
  assert.deepEqual(q.category, ['root', 'stage.tclMoments']);
  // Con μ y σ² dados (ejemplo de las dos rutas) no hay a, m y b que pasar a medias: no vale para esta etapa.
  assert.equal(M.question('tclMoments', PG.fromExample('tr', { route: true }), ctx(), tr), null);
  const xml = M.toXml({ seed: 1, questions: [q] }, tr);
  assert.ok(xml.includes('{1:NUMERICAL:=6.666667:0.01}'));
  assert.deepEqual(X.check(xml), { ok: true });
});

test('F3e T014 · tclPath, Klastorin y Hillier: el camino crítico de las medias (opción múltiple), 23,83 y 8,25; 44 y 9', () => {
  const ex = PG.fromExample('kl');
  const q = M.question('tclPath', ex, ctx(), tr);
  const c = cells(q);
  // Da las medias y las varianzas de la etapa 11, a dos decimales.
  const m11 = M.question('tclMoments', ex, ctx(), tr).answers;
  for (const r of ex.rows) {
    assert.equal(decNum(colOf(q, 'tₑ')[r.id]), r2(m11[`${r.id}.te`]));
    assert.equal(decNum(colOf(q, 'σ²')[r.id]), r2(m11[`${r.id}.var`]));
  }
  assert.equal(c.path.answer, 'A – C – E – F');
  assert.deepEqual(c.path.mc.filter((o) => o.ok).map((o) => o.label), ['A – C – E – F']);
  assert.ok(c.path.mc.length >= 3 && c.path.mc.length <= 4);
  assert.ok(accepts(c.mu, 23.83) && accepts(c.var, 8.25) && accepts(c.var, 8.24), 'la suma de los datos de dos decimales también vale');
  assert.equal(c.mu.tol, 0.04);
  assert.ok(!accepts(c.mu, 23.88));
  const h = cells(M.question('tclPath', PG.fromExample('hl'), ctx(), tr));
  assert.equal(h.path.answer, 'A – B – C – E – F – J – L – N');
  assert.ok(accepts(h.mu, 44) && accepts(h.var, 9));
  const xml = M.toXml({ seed: 1, questions: [q] }, tr);
  assert.match(xml, /\{1:MULTICHOICE:([^}~]+~){2,3}[^}~]+\}/);
  assert.ok(xml.includes('=A – C – E – F'));
  assert.deepEqual(X.check(xml), { ok: true });
});

test('F3e T014 · tclPath (H7): de 3 a 4 caminos (el crítico, el de las m si es otro y los de más media); con menos, null', () => {
  let withM = 0; let n = 0;
  for (const lv of M.LEVELS) for (let sd = 1; sd <= 40; sd++) {
    const ex = M.stochExercise('tclPath', lv, sd);
    if (!ex) continue;
    const q = M.question('tclPath', ex, ctx(), tr);
    const model = { acts: ex.rows.map((r) => ({ id: r.id, preds: r.preds, dist: { kind: 'pert', a: r.a, m: r.m, b: r.b } })) };
    const P = TLc.paths(model, 0).list;
    const exam = TLc.exam(model, { prob: 0.5 });
    if (P.length < 3) { assert.equal(q, null, `${lv}/${sd}`); continue; }
    if (!q) continue;           // un empate que los datos de dos decimales no deciden igual (se descarta)
    n++;
    const c = cells(q).path;
    const labels = c.mc.map((o) => o.label);
    assert.equal(new Set(labels).size, labels.length);
    assert.equal(labels.length, Math.min(4, P.length));
    assert.deepEqual(labels, labels.slice().sort((x, y) => x.localeCompare(y, 'en', { numeric: true })));
    assert.equal(c.answer, exam.path.join(' – '));
    const sumM = (acts) => acts.reduce((s, id) => s + ex.rows.find((r) => r.id === id).m, 0);
    const bestM = Math.max(...P.map((p) => sumM(p.acts)));
    assert.ok(P.some((p) => sumM(p.acts) === bestM && labels.includes(p.acts.join(' – '))), `${lv}/${sd}: el de las m`);
    if (P.filter((p) => sumM(p.acts) === bestM).every((p) => p.acts.join(' – ') !== c.answer)) withM++;
    const muOf = (l) => P.find((p) => p.acts.join(' – ') === l).mu;
    assert.ok(labels.every((l) => l === c.answer || muOf(l) <= exam.mu + 1e-9));
  }
  assert.ok(n > 80 && withM >= 1, `${n} preguntas; ${withM} con el camino de las m distinto del crítico`);
  // El camino de las m entra aunque tenga menos media que otros: cinco caminos de una actividad, A el crítico de las
  // medias (4,33) y B el de las m (3,5 fija, la de menos media); sin la regla, las opciones serían A, C, D y E.
  const row = (id, a, m, b) => ({ id, a, m, b, preds: [] });
  const five = { kind: 'tcl', level: 'example', sd: null, rows: [row('A', 1, 2, 17), row('B', 3.5, 3.5, 3.5), row('C', 1, 3, 12), row('D', 1, 3, 11), row('E', 1, 3, 10)], deadline: 5, prob: 0.9, route: null };
  const f = cells(M.question('tclPath', five, ctx(), tr)).path;
  assert.deepEqual(f.mc.map((o) => [o.label, o.ok]), [['A', true], ['B', false], ['C', false], ['D', false]]);
  // Dos caminos (A–C y B–C): menos de tres opciones.
  const two = { kind: 'tcl', level: 'example', sd: null, rows: [{ id: 'A', a: 1, m: 2, b: 3, preds: [] }, { id: 'B', a: 1, m: 3, b: 5, preds: [] }, { id: 'C', a: 2, m: 2, b: 2, preds: ['A', 'B'] }], deadline: 6, prob: 0.9, route: null };
  assert.equal(M.question('tclPath', two, ctx(), tr), null);
});

test('F3e T014 · tclPath, redondeo de los datos: si con los datos de dos decimales el camino es otro, la tabla no vale (null)', () => {
  // X–Y suma 25/6 + 25/6 = 8,333… (se dan 4,17 y 4,17: 8,34) y Z, 25/3 = 8,333… (se da 8,33): empate exacto que gana Z por
  // varianza (1 frente a 0,5), pero con los datos que se enseñan X–Y tiene más media. W, fija, da el tercer camino.
  const row = (id, a, m, b, preds) => ({ id, a, m, b, preds: preds || [] });
  const ex = { kind: 'tcl', level: 'example', sd: null, rows: [row('X', 3, 4, 6), row('Y', 3, 4, 6, ['X']), row('Z', 6, 8, 12), row('W', 1, 1, 1)], deadline: 9, prob: 0.9, route: null };
  assert.deepEqual(TLc.exam({ acts: ex.rows.map((r) => ({ id: r.id, preds: r.preds, dist: { kind: 'pert', a: r.a, m: r.m, b: r.b } })) }, { prob: 0.5 }).path, ['Z']);
  assert.equal(M.question('tclPath', ex, ctx(), tr), null);
  // Con Z un poco más larga (b = 13), las dos cuentas eligen Z: hay pregunta.
  ex.rows[2] = row('Z', 6, 8, 13);
  assert.equal(cells(M.question('tclPath', ex, ctx(), tr)).path.answer, 'Z');
});

test('F3e T014 · mcRead: la pregunta de interpretación sale de las claras de probgen con la secuencia propia de la semilla', () => {
  const R = require('../js/core/rng.js');
  const keys = new Set();
  for (let sd = 1; sd <= 30; sd++) {
    const ex = M.stochExercise('mcRead', 'easy', sd);
    if (!ex) continue;
    const q = M.question('mcRead', ex, ctx(), tr);
    const k = Object.keys(q.answers).find((x) => x.startsWith('q.')).slice(2);
    assert.equal(k, ex.questions[R.int(R.mulberry32(((sd * 7) + 83) >>> 0), 0, ex.questions.length - 1)].key);
    keys.add(k);
  }
  assert.ok(keys.size >= 3, [...keys].join());
});

test('F3e T014 · tclProb, Klastorin y Hillier: da μ y σ²; z, P con la tabla o la exacta, y para el 95 % las tres z con su plazo (AC25)', () => {
  const kl = PG.fromExample('kl', { prob: 0.95 });
  const q = M.question('tclProb', kl, ctx(), tr);
  const c = cells(q);
  assert.equal(q.text[0].p, `stem.tclProb${JSON.stringify({ path: 'A – C – E – F', mu: '23,83', var: '8,25' })}`);
  assert.ok(accepts(c.z, 0.41) && !accepts(c.z, 0.43));
  assert.equal(r2(c.p.nums[0].v), 0.66);
  assert.ok(accepts(c.p, 0.6591) && accepts(c.p, T3.phi((25 - 23.83) / Math.sqrt(8.25))) && !accepts(c.p, 0.6628 + 0.006));
  for (const z of [1.64, 1.645, 1.65]) {
    assert.ok(accepts(c.zp, z), `z = ${z}`);
    assert.ok(accepts(c.Tp, 23.83 + z * Math.sqrt(8.25)), `plazo con z = ${z}`);
  }
  assert.ok(!accepts(c.zp, 1.66) && !accepts(c.Tp, 23.83 + 1.7 * Math.sqrt(8.25)));
  const h = cells(M.question('tclProb', PG.fromExample('hl'), ctx(), tr));
  assert.ok(accepts(h.z, 1) && accepts(h.p, 0.8413) && accepts(h.p, 0.84));
  // Sin el 95 %: la z de la tabla (±0,01) o la interpolada (±0,0005), y su plazo.
  const p90 = cells(M.question('tclProb', PG.fromExample('kl', { prob: 0.9 }), ctx(), tr));
  assert.deepEqual(p90.zp.nums.map((a) => [a.v, a.tol]), [[1.28, 0.01], [1.282, 0.0005]]);
  assert.ok(!accepts(p90.zp, 1.645));
  assert.equal(p90.Tp.nums.length, 2);
  const xml = M.toXml({ seed: 1, questions: [q] }, tr);
  assert.ok(xml.includes('{1:NUMERICAL:%100%0.6591:0.0005~%100%'));
  assert.ok(xml.includes('%100%1.645:0.0005~%100%1.65:0.0005}'));
  assert.deepEqual(X.check(xml), { ok: true });
});

test('F3e T014 · tclProb: z y P salen de los datos que se enseñan (μ y σ² a dos decimales), como los calcula el alumno', () => {
  // Fácil, semilla 13: μ = 16,333… y σ² = 0,222… se dan como 16,33 y 0,22; z = (17 − 16,33) / √0,22 = 1,43 (con los
  // exactos, 1,41: el alumno que usa los datos quedaría fuera de ±0,01).
  const ex = M.stochExercise('tclProb', 'easy', 13);
  assert.equal(ex.deadline, 17);
  const q = M.question('tclProb', ex, ctx(), tr);
  const c = cells(q);
  assert.deepEqual(JSON.parse(q.text[0].p.slice('stem.tclProb'.length)).mu, '16,33');
  assert.equal(c.z.num, 1.43);
  assert.equal(c.p.nums[0].v, 0.9236);
  assert.ok(accepts(c.z, (17 - 16.33) / Math.sqrt(0.22)) && !accepts(c.z, 1.41));
  // Fácil, semilla 7: 0,10 y 0,5398 con los datos (0,09 y 0,5359 con los exactos).
  const c7 = cells(M.question('tclProb', M.stochExercise('tclProb', 'easy', 7), ctx(), tr));
  assert.deepEqual([c7.z.num, c7.p.nums[0].v], [0.1, 0.5398]);
});

test('F3e T014 · tclRoute, dos rutas del Tema 6c con plazo 17: la crítica sola 0,81 (dato) y las dos 0,71', () => {
  const ex = PG.fromExample('tr', { route: true });
  const q = M.question('tclRoute', ex, ctx(), tr);
  const c = cells(q);
  const stem = JSON.parse(q.text[0].p.slice('stem.tclRoute'.length));
  assert.deepEqual(stem, { path: 'B – D', mu: '15', var: '5', T: 17, p: '0,8133', route: 'A – C' });
  assert.ok(accepts(c['r.mu'], 14) && accepts(c['r.var'], 7) && accepts(c['r.z'], 1.13));
  assert.ok(accepts(c['r.p'], 0.8708));
  assert.equal(Math.round(c.both.nums[0].v * 100) / 100, 0.71);
  assert.ok(accepts(c.both, 0.8133 * 0.8708) && !accepts(c.both, 0.8133 + 0.8708 - 1));
  assert.equal(M.question('tclRoute', PG.fromExample('tr'), ctx(), tr), null, 'sin la otra ruta no hay pregunta');
  assert.deepEqual(X.check(M.toXml({ seed: 1, questions: [q] }, tr)), { ok: true });
});

test('F3e T014 · mcDisc, Klastorin discreto: E[T] = 23,248, P(T ≤ 20) = 0,157 y la criticidad de C, 0,660 (±0,001), con las fracciones como datos', () => {
  const ex = PG.fromExample('kd');
  const q = M.question('mcDisc', ex, ctx(), tr);
  const c = cells(q);
  assert.ok(accepts(c.mean, 23.248) && accepts(c.pT, 0.157) && accepts(c['C.crit'], 0.66));
  assert.ok(!accepts(c.mean, 23.25 + 0.002));
  const sol = PG.solve('disc', ex);
  for (const id of ex.disc) assert.equal(c[`${id}.crit`].num, sol.crit[id]);
  assert.deepEqual(colOf(q, 'col.durP'), { A: '7 (1/3) · 8 (1/3) · 9 (1/3)', B: '2 (1/5) · 12 (4/5)', C: '5 (1/5) · 15 (1/5) · 25 (3/5)', D: '3 (3/10) · 12 (7/10)' });
  assert.deepEqual(X.check(M.toXml({ seed: 1, questions: [q] }, tr)), { ok: true });
});

test('F3e T014 · mcRep, réplicas de Klastorin (semilla 2026, las de M7): T de cada réplica (exacta) y las estimaciones k/n (±0,001)', () => {
  const ex = PG.fromExample('kl', { kind: 'rep', us: 2026, n: 5 });
  const q = M.question('mcRep', ex, ctx(), tr);
  const c = cells(q);
  const sol = PG.solve('rep', ex);
  sol.reps.forEach((o, i) => { assert.equal(c[`r${i + 1}.T`].num, o.T); assert.equal(c[`r${i + 1}.T`].tol, 0); });
  assert.ok(accepts(c.pT, sol.k / 5));
  for (const r of ex.rows) assert.ok(accepts(c[`${r.id}.crit`], sol.count[r.id] / 5), r.id);
  // La tabla de réplicas da las duraciones sorteadas (enteras) de cada actividad.
  const t = tableOf(q, 'col.run');
  assert.deepEqual(t.table.head, ['col.run', ...ex.rows.map((r) => r.id), 'T']);
  assert.deepEqual(t.table.rows.map((r) => r.slice(1, -1)), ex.reps);
  assert.deepEqual(X.check(M.toXml({ seed: 1, questions: [q] }, tr)), { ok: true });
});

test('F3e T014 · mcRead: los valores de la simulación de M7 (probgen), la imagen por ctx.chart y los gráficos como tabla (AC15)', () => {
  let done = 0;
  for (const [lv, sd] of [['easy', 3], ['medium', 2026], ['hard', 11]]) {
    const ex = M.stochExercise('mcRead', lv, sd) || PG.read(sd, lv).ex;
    const sol = PG.solve('read', ex);
    const q = M.question('mcRead', ex, ctx({ chart }), tr);
    const c = cells(q);
    assert.equal(c.pct.num, sol.pct.value);
    assert.equal(c.pct.tol, sol.classW);
    assert.ok(accepts(c.pct, sol.pct.value + sol.classW * 0.99) && !accepts(c.pct, sol.pct.value + sol.classW * 1.05));
    assert.ok(accepts(c.pT, sol.pT + 0.049) && !accepts(c.pT, sol.pT + 0.06));
    assert.ok(accepts(c.crit, sol.act.crit));
    const mc = Object.values(c).find((x) => 'mc' in x);
    const key = mc.key.slice(2);
    const iq = ex.questions.find((x) => x.key === key);
    assert.ok(iq, key);
    assert.equal(mc.mc.filter((o) => o.ok).length, 1);
    assert.equal(mc.mc.length, iq.options.length);
    // Dos imágenes: las de chart-svg con los datos de la simulación, como archivos con su texto alternativo.
    assert.equal(q.files.length, 2);
    assert.equal(q.files[0].svg, CS.dist({ durations: sol.sorted, deadline: ex.ask.deadline, title: 'chart.dist', desc: 'chart.distDesc', dec: ',',
      labels: { deadline: `chart.deadline${JSON.stringify({ d: String(ex.ask.deadline) })}`, x: 'chart.x', hist: 'chart.hist', cdf: 'chart.cdf' } }));
    const rows = ex.tcl.rows.map((r) => ({ id: r.id, crit: sol.crit[r.id], cruc: sol.cruc[r.id] }));
    assert.equal(q.files[1].svg, CS.indices({ rows, title: 'chart.idx', desc: 'chart.idxDesc', dec: ',', labels: { crit: 'chart.crit', cruc: 'chart.cruc' } }));
    const imgs = q.text.filter((b) => b.img);
    assert.deepEqual(imgs.map((b) => b.img.src), q.files.map((f) => f.name));
    assert.ok(imgs.every((b) => b.img.alt.length > 20));
    // La alternativa en texto: las clases y la frecuencia acumulada de chart-svg.table, y los índices a una cifra.
    const fold = q.text.find((b) => b.fold);
    const [freq, idx] = fold.fold.blocks.map((b) => b.table);
    assert.deepEqual(freq.rows.map((r) => decNum(r[1])), CS.table(sol.sorted).map((x) => x.cum));
    assert.deepEqual(freq.rows.map((r) => r[0].split(' – ').map(decNum)), CS.table(sol.sorted).map((x) => [x.from, x.to]));
    assert.deepEqual(idx.rows.map((r) => [r[0], decNum(r[1]), decNum(r[2])]), CS.indexTable(rows).map((x) => [x.id, x.crit, x.cruc]));
    const xml = M.toXml({ seed: 1, questions: [q] }, tr);
    assert.ok(xml.includes(`<file name="${q.files[0].name}" path="/" encoding="base64">`) && xml.includes(`@@PLUGINFILE@@/${q.files[1].name}`));
    assert.ok(xml.includes('<details><summary>fold.asTable</summary>'));
    assert.deepEqual(X.check(xml), { ok: true });
    done++;
  }
  assert.equal(done, 3);
  // Sin ctx.chart, sin imágenes; los gráficos siguen como tabla.
  const q0 = M.question('mcRead', M.stochExercise('mcRead', 'medium', 2026) || PG.read(2026, 'medium').ex, ctx(), tr);
  assert.equal(q0.files, undefined);
  assert.ok(q0.text.some((b) => b.fold) && !q0.text.some((b) => b.img));
});

// AC14: en tablas generadas, cada etapa pide lo que da probgen con los datos que enseña, enlaza a su ejercicio y a la
// solución, y la semilla del enlace abre en «Ejercicios» el mismo ejercicio.
for (const lv of M.LEVELS) {
  test(`F3e T014: las siete etapas con la solución del núcleo, sus enlaces y XML bien formado · ${lv}`, () => {
    const seen = Object.fromEntries(F3E.map((s) => [s, 0]));
    for (let sd = 1; sd <= 60 && F3E.some((s) => seen[s] < 3); sd++) {
      for (const stage of F3E) {
        if (seen[stage] >= 3 || (stage === 'mcRead' && sd > 12)) continue;
        const ex = M.stochExercise(stage, lv, sd);
        const cand = PG.candidate(KIND[stage], sd, lv, { route: stage === 'tclRoute' });
        assert.equal(!!ex, cand.ok, `${stage} ${sd}`);
        if (!ex) continue;
        const q = M.question(stage, ex, ctx({ lang: 'en', nota: 'es', chart }), tr);
        if (!q) continue;
        seen[stage]++;
        assert.equal(q.seed, sd);
        assert.equal(q.level, lv);
        assert.deepEqual(q.category, ['root', `stage.${stage}`, `level.${lv}`]);
        assert.equal(q.name, [`stage.${stage}`, `level.${lv}`, `n=${q.n}`, `s=${sd}`, `gv=${G.VERSION}`, `pg=${PG.VERSION}`].join(' · '));
        assert.deepEqual(q.tags, [`pnl-${stage}`, `level-${lv}`, 'lang-en', `gv-${G.VERSION}`, `pg-${PG.VERSION}`]);
        const c = cells(q);
        assert.deepEqual(Object.keys(q.answers).sort(), Object.keys(c).sort());
        const s = PG.solve(KIND[stage], ex);
        if (stage === 'tclMoments') for (const id of Object.keys(s.acts)) { assert.ok(accepts(c[`${id}.te`], s.acts[id].te)); assert.ok(accepts(c[`${id}.var`], s.acts[id].var)); }
        if (stage === 'tclPath') { assert.equal(c.path.answer, s.path.join(' – ')); assert.ok(accepts(c.mu, s.mu) && accepts(c.var, s.var)); }
        if (stage === 'tclProb') {
          // Con los datos que enseña (μ y σ² a dos decimales), como el examen; la solución exacta queda dentro de la tolerancia.
          const mu = r2(s.mu); const v = r2(s.var); const z = (ex.deadline - mu) / Math.sqrt(v);
          // La primera respuesta es la de la tabla; desde T021 (N-F5) puede haber otra, con σ redondeada a dos decimales.
          assert.equal('num' in c.z ? c.z.num : c.z.nums[0].v, T3.tableP(z).z2);
          assert.equal(c.p.nums[0].v, T3.tableP(z).p4);
          assert.ok(accepts(c.p, s.pExact) && accepts(c.zp, s.zp) && accepts(c.Tp, s.TpExact));
          if (ex.prob === 0.95) for (const zz of [1.64, 1.645, 1.65]) assert.ok(accepts(c.zp, zz));
        }
        if (stage === 'tclRoute') { assert.ok(accepts(c['r.mu'], s.route.mu) && accepts(c['r.var'], s.route.var) && accepts(c['r.p'], s.route.pExact) && accepts(c.both, s.route.bothExact)); }
        if (stage === 'mcRead') { assert.equal(c.pct.num, s.pct.value); assert.equal(c.pT.num, s.pT); assert.equal(c.crit.num, s.act.crit); }
        if (stage === 'mcDisc') { assert.equal(c.mean.num, s.mean); assert.equal(c.pT.num, s.pT); for (const id of ex.disc) assert.equal(c[`${id}.crit`].num, s.crit[id]); }
        if (stage === 'mcRep') { s.reps.forEach((o, i) => assert.equal(c[`r${i + 1}.T`].num, o.T)); assert.equal(c.pT.num, s.pT); for (const r of ex.rows) assert.equal(c[`${r.id}.crit`].num, s.crit[r.id]); }
        // «Abrir este ejercicio» (modo Examen): la misma semilla abre el mismo ejercicio, sin pasar a otra.
        const e = decodeLink(q.links.ex);
        assert.deepEqual([e.v, e.sd, e.lv, e.xm, e.gv, e.lang, e.nota], ['ex', sd, lv, 'exam', G.VERSION, 'en', 'es']);
        const kind = KIND[stage];
        if (kind === 'tcl') { assert.equal(e.xk, 'tcl'); assert.equal(e.xo, stage === 'tclRoute' ? 1 : 0); } else { assert.equal(e.xk, 'mc'); assert.equal(e.mv, kind); }
        const lab = PG[kind](e.sd, e.lv, { route: e.xo === 1 });
        assert.equal(lab.info.sdUsed, sd);
        assert.deepEqual(kind === 'read' ? lab.ex.tcl.rows : lab.ex.rows, kind === 'read' ? ex.tcl.rows : ex.rows);
        // «Ver la solución en M6 / M7»: el enlace de «Ejercicios».
        const state = Object.assign(U.defaults(), { lang: 'en', nota: 'es' });
        assert.equal(q.links.step, M.APP + (kind === 'tcl' ? XP.m6Hash(ex, state) : XM.m7Hash(ex, state)));
        assert.equal(q.links.stepKey, kind === 'tcl' ? 'link.m6' : 'link.m7');
        assert.equal(q.links.exKey, 'link.buildExam');
        const xml = M.toXml({ seed: 1, questions: [q] }, tr);
        assert.deepEqual(X.check(xml), { ok: true }, `${stage} ${sd}`);
        assert.ok(!/NaN|Infinity|undefined/.test(xml), `${stage} ${sd}`);
      }
    }
    for (const s of F3E) assert.equal(seen[s], 3, `${lv}: ${s}`);
  });
}

test('F3e T014: las etapas del TCL encadenadas con la misma tabla: cada una da los datos de la anterior (dos decimales)', () => {
  let n = 0;
  for (const lv of M.LEVELS) for (let sd = 1; sd <= 400 && n < 6; sd++) {
    const ex = M.stochExercise('tclRoute', lv, sd);
    if (!ex) continue;
    const q = Object.fromEntries(['tclMoments', 'tclPath', 'tclProb', 'tclRoute'].map((s) => [s, M.question(s, ex, ctx(), tr)]));
    if (!q.tclPath) continue;
    n++;
    for (const r of ex.rows) {
      assert.equal(decNum(colOf(q.tclPath, 'tₑ')[r.id]), r2(q.tclMoments.answers[`${r.id}.te`]));
      assert.equal(decNum(colOf(q.tclRoute, 'σ²')[r.id]), r2(q.tclMoments.answers[`${r.id}.var`]));
    }
    const st13 = JSON.parse(q.tclProb.text[0].p.slice('stem.tclProb'.length));
    assert.deepEqual([st13.path, decNum(st13.mu), decNum(st13.var)], [q.tclPath.answers.path, r2(q.tclPath.answers.mu), r2(q.tclPath.answers.var)]);
    const st14 = JSON.parse(q.tclRoute.text[0].p.slice('stem.tclRoute'.length));
    assert.equal(decNum(st14.p), q.tclProb.answers.p);
    assert.equal(st14.route, ex.route.join(' – '));
  }
  assert.equal(n, 6);
});

test('F3e T014: el banco con las siete etapas: sin huecos, sin semillas repetidas en un nivel y el mismo con cualquier reparto de pasos', () => {
  const o = OPTS({ stages: F3E, count: 2, seed: 20261118, chart });
  const a = M.generate(o, tr);
  assert.deepEqual(a.missing, []);
  assert.equal(a.questions.length, F3E.length * 3 * 2);
  for (const lv of M.LEVELS) {
    const seeds = a.questions.filter((q) => q.level === lv).map((q) => q.seed);
    assert.equal(new Set(seeds).size, seeds.length, lv);
  }
  // Orden: nivel y después etapa, como las de antes.
  assert.deepEqual([...new Set(a.questions.map((q) => `${q.level}|${q.stage}`))], M.LEVELS.flatMap((lv) => F3E.map((s) => `${lv}|${s}`)));
  const xml = M.toXml(a, tr);
  assert.deepEqual(X.check(xml), { ok: true });
  const r = M.runner(o, tr);
  while (!r.step(3).done);
  assert.equal(M.toXml(r.result(), tr), xml);
  // Las etapas con pocas semillas válidas tienen más intentos (TRIES_MULT): 1 intento por ejemplar y etapa los agota.
  assert.deepEqual(M.TRIES_MULT, { tclRoute: 20, mcDisc: 3 });
  const few = M.generate(OPTS({ stages: ['tclRoute', 'tclMoments'], levels: ['easy'], count: 3, triesPer: 1, seed: 5 }), tr);
  const made = (s) => few.questions.filter((q) => q.stage === s).length;
  assert.ok(made('tclRoute') <= 3 && made('tclMoments') <= 3);
  for (const m of few.missing) assert.ok(m.made < 3);
});

test('F3e T014: bancos en inglés y en español con los textos de i18n-moodle, sin claves ni parámetros sin sustituir (bloque 3)', () => {
  const IM = require('../js/i18n-moodle.js');
  const I = require('../js/i18n.js');
  for (const lang of ['es', 'en']) {
    const t = IM.tr(lang);
    const bank = M.generate({ lang, nota: lang, sf: false, labels: IM.labels(lang), stages: F3E, levels: ['medium'], count: 1, seed: 11, chart }, t);
    const xml = M.toXml(bank, t);
    assert.deepEqual(X.check(xml), { ok: true });
    const words = xml.replace(/href="[^"]*"/g, '').replace(/<tags>.*?<\/tags>/g, '').replace(/<file [^>]*>[^<]*<\/file>/g, '');
    assert.ok(!/(^|[^\w.])(stem|col|sol|ask|mcq|chart|fold|link|stage|level)\.[a-z]/i.test(words.replace(/<name>.*?<\/name>/g, '')), lang);
    assert.ok(!/\{(path|mu|var|T|p|pe|z|route|list|pct|a|r|c|n2|c2|u|o|pn|ps|v|w|k|n|mean|pT|zp|zpe|Tp|sd|pc|pr|both|d)\}/.test(words), lang);
    const other = lang === 'es' ? ['Activity', 'Predecessors', 'weeks', 'Solution', 'Replication', 'Criticality'] : ['Actividad', 'Predecesoras', 'semanas', 'Solución', 'Réplica', 'Criticidad'];
    for (const w of other) assert.ok(!words.includes(w), `${lang}: ${w}`);
  }
  // Las mismas claves en los dos idiomas.
  const keys = (o, pre) => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${pre}${k}.`) : [`${pre}${k}`]));
  assert.deepEqual(keys(I.dict.es.mq, '').sort(), keys(I.dict.en.mq, '').sort());
  for (const s of F3E) for (const lang of ['es', 'en']) assert.ok(I.dict[lang].mq.stage[s], `${lang}: ${s}`);
});

// ---------- F3e T021: arreglos de la revisión de nivel 2 (ronda 1) ----------

const normal1 = (mu, v, deadline) => TLc.exam({ acts: [{ id: 'T', preds: [], dist: { kind: 'normal', mu, var: v } }] }, { deadline });

test('F3e T021 N-F1 · la etapa 14 sola: z, P y «las dos» también con la suma de los tₑ y σ² de dos decimales de su tabla (media 357, fácil 878)', () => {
  for (const [lv, sd] of [['medium', 357], ['easy', 878]]) {
    const ex = M.stochExercise('tclRoute', lv, sd);
    const q = M.question('tclRoute', ex, ctx(), tr);
    const c = cells(q);
    const te = colOf(q, 'tₑ'); const va = colOf(q, 'σ²');
    const mu = r2(ex.route.reduce((s, id) => s + decNum(te[id]), 0)); const v = r2(ex.route.reduce((s, id) => s + decNum(va[id]), 0));
    const rB = normal1(mu, v, ex.deadline);
    assert.equal(rB.table.z2, 1.69, `${lv} ${sd}`);
    assert.ok(accepts(c['r.mu'], mu) && accepts(c['r.var'], v), `${lv} ${sd}: μ y σ² de la ruta`);
    assert.ok(accepts(c['r.z'], 1.69) && accepts(c['r.z'], 1.71), `${lv} ${sd}: z de la ruta de las dos maneras`);
    assert.ok(accepts(c['r.p'], rB.table.p4), `${lv} ${sd}: P de la ruta con la tabla`);
    // Las respuestas de la manera B están en el hueco tal cual (no solo dentro de la tolerancia de otra).
    assert.ok(c['r.z'].nums.some((a) => a.v === rB.table.z2) && c['r.p'].nums.some((a) => a.v === rB.table.p4), `${lv} ${sd}: z y P de la manera B`);
    const stem = JSON.parse(q.text[0].p.slice('stem.tclRoute'.length));
    assert.ok(accepts(c.both, decNum(stem.p) * rB.table.p4), `${lv} ${sd}: las dos`);
    assert.ok(!accepts(c['r.z'], 1.66) && !accepts(c['r.z'], 1.74));
    assert.deepEqual(X.check(M.toXml({ seed: 1, questions: [q] }, tr)), { ok: true });
  }
});

test('F3e T021 N-F2 · las tolerancias de Moodle (TOL) están fijadas: plazo ±0,05 y las cuentas a mano ±0,001, en su borde', () => {
  assert.deepEqual(M.TOL, { mom: 0.01, z: 0.01, pTable: 0.0005, pExact: 0.005, zExact: 0.0005, deadline: 0.05, read: 0.05, hand: 0.001 });
  const c = cells(M.question('tclProb', PG.fromExample('kl', { prob: 0.95 }), ctx(), tr));
  const Tp = 23.83 + 1.645 * Math.sqrt(8.25);
  assert.ok(accepts(c.Tp, Tp + 0.045) && !accepts(c.Tp, Tp + 0.12), 'plazo: ±0,05 (no ±0,01 ni ±0,1)');
  assert.ok(accepts(c.Tp, r2(Tp) + 0.03), 'plazo a dos decimales y 0,03 más');
  const d = cells(M.question('mcDisc', PG.fromExample('kd'), ctx(), tr));
  assert.ok(accepts(d.mean, 23.2489) && !accepts(d.mean, 23.2495), 'E[T] = 23,248 ± 0,001');
  assert.ok(accepts(d.pT, 0.1575) && !accepts(d.pT, 0.1595), 'P(T ≤ 20) = 0,157 ± 0,001');
});

test('F3e T021 N-F5 · la z con σ redondeada a dos decimales también vale en las etapas 13 y 14 (con su P de la tabla)', () => {
  // Fácil 48 (la 13): σ² = 0,11 da σ = 0,33; (T − μ) / 0,33 = 4,88, lejos de la z con σ = √0,11.
  const ex13 = M.stochExercise('tclProb', 'easy', 48);
  const q13 = M.question('tclProb', ex13, ctx(), tr);
  const c13 = cells(q13);
  const stem = JSON.parse(q13.text[0].p.slice('stem.tclProb'.length));
  const mu = decNum(stem.mu); const v = decNum(stem.var);
  const zs = r2((ex13.deadline - mu) / r2(Math.sqrt(v)));
  assert.equal(zs, 4.88);
  assert.ok(accepts(c13.z, zs) && accepts(c13.z, c13.z.nums ? c13.z.nums[0].v : c13.z.num));
  assert.ok(accepts(c13.p, T3.tableP(zs).p4));
  assert.ok(c13.z.nums.some((a) => a.v === zs) && c13.p.nums.some((a) => a.v === T3.tableP(zs).p4), 'z y P con σ redondeada, tal cual en el hueco');
  // Fácil 280 (la 14): la ruta con σ redondeada da z = −1.
  const ex14 = M.stochExercise('tclRoute', 'easy', 280);
  const q14 = M.question('tclRoute', ex14, ctx(), tr);
  const c14 = cells(q14);
  const te = colOf(q14, 'tₑ'); const va = colOf(q14, 'σ²');
  const rm = r2(ex14.route.reduce((s, id) => s + decNum(te[id]), 0)); const rv = r2(ex14.route.reduce((s, id) => s + decNum(va[id]), 0));
  const rz = r2((ex14.deadline - rm) / r2(Math.sqrt(rv)));
  assert.equal(rz, -1);
  assert.ok(accepts(c14['r.z'], rz) && accepts(c14['r.p'], T3.tableP(rz).p4));
  assert.deepEqual(c14['r.p'].nums.map((a) => a.v).slice(-1), [0.1587], 'la P de la tabla con z = −1, tal cual');
  // Klastorin: σ = √8,25 = 2,87 (2,8723); con σ redondeada, la misma z (0,41): una sola respuesta, como antes.
  const kl = cells(M.question('tclProb', PG.fromExample('kl'), ctx(), tr));
  assert.equal(kl.z.num, 0.41);
});

const S = require('../js/core/series.js');
test('F3e T021 ronda 2 R2-F1 · una respuesta repetida con otra tolerancia no se quita: la P exacta (±0,005) sigue aunque coincida con la de la tabla (fácil 98, la 13)', () => {
  const ex = M.stochExercise('tclProb', 'easy', 98);
  const q = M.question('tclProb', ex, ctx(), tr);
  const c = cells(q);
  assert.ok(accepts(c.p, 0.6293) && accepts(c.p, 0.63) && accepts(c.p, 0.6331), 'la tabla, 0,63 y la P de z = 0,34');
  assert.deepEqual(c.p.nums.map((a) => a.tol), [0.0005, 0.005]);
  const xml = M.toXml({ seed: 1, questions: [q] }, tr);
  assert.ok(xml.includes('{1:NUMERICAL:%100%0.6293:0.0005~%100%0.6293:0.005}'), 'el mismo hueco que en ac47eca');
  // En las series, igual (ya pasaba antes de T021).
  const st = ['tclProb'];
  let hit = null;
  for (let s = 1; s < 400 && !hit; s++) {
    const b = S.exercise(st, 'easy', s); const sq = b && S.question(st, b, ctx(), tr);
    if (!sq) continue;
    const cp = (function walk(bs) { for (const x of bs) if (x.hole && x.hole.key === '13:p') return x.hole; return null; }(sq.text));
    const vals = cp.nums.map((a) => a.v.toFixed(6));
    if (new Set(vals).size < vals.length) hit = cp;
  }
  assert.ok(hit, 'hay una serie con la P de la tabla y la exacta iguales');
  assert.ok(hit.nums.some((a) => a.tol === 0.005), 'conserva la tolerancia de la exacta');
});

test('F3e T021 ronda 2 R2-F5 · las cuentas a mano de Moodle, ±0,001 en su borde: criticidad de las discretas, P y criticidad de las réplicas', () => {
  const d = cells(M.question('mcDisc', PG.fromExample('kd'), ctx(), tr));
  const s = PG.solve('disc', PG.fromExample('kd'));
  assert.ok(accepts(d['C.crit'], s.crit.C + 0.0009) && !accepts(d['C.crit'], s.crit.C + 0.002), 'criticidad de C ± 0,001');
  let ex = null;
  for (let sd = 1; sd < 50 && !ex; sd++) ex = M.stochExercise('mcRep', 'easy', sd);
  const r = cells(M.question('mcRep', ex, ctx(), tr));
  const rs = PG.solve('rep', ex);
  assert.ok(accepts(r.pT, rs.pT + 0.0009) && !accepts(r.pT, rs.pT + 0.002), 'P de las réplicas ± 0,001');
  const id = ex.rows[0].id;
  assert.ok(accepts(r[`${id}.crit`], rs.crit[id] + 0.0009) && !accepts(r[`${id}.crit`], rs.crit[id] + 0.002), 'criticidad de las réplicas ± 0,001');
});
