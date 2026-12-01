'use strict';
// F5g · core/exam con la tabla propia del profesor como modelo A (spec f5g-tabla-examen, AC2, AC3, AC5–AC7, AC14, AC16,
// AC19 y AC20; plan P4; análisis A1–A4; T005). Oráculo: el mismo proyecto como ejemplo citado (ee = ej6 o kl, las cifras
// de la F3f) y como tabla propia dan las mismas cifras en todo lo que no depende de la semilla.
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/core/exam.js');
const O = require('../js/core/examown.js');
const SR = require('../js/core/series.js');
const SG = require('../js/core/stmtgen.js');
const ST = require('../js/core/statement.js');
const SX = require('../js/core/stochex.js');
const PR = require('../js/core/project.js');
const NS = require('../js/views/net-svg.js');
const IM = require('../js/i18n-moodle.js');

const trx = (lang) => { const base = IM.tr(lang); return (k, p) => (k.startsWith('exam.') ? `⟦${k}⟧${p ? JSON.stringify(p) : ''}` : base(k, p)); };
const ctx = { lang: 'es', nota: 'en', labels: IM.labels('en'), tr: trx('es'), svg: (m) => NS.render(m) };
const LAB = 'https://josemagalan.github.io/project-network-lab/cpm.html';
const row = (id, duration, links, a, m, b) => ({ id, duration: duration == null ? '' : String(duration), links: links || '', a: a == null ? '' : String(a), m: m == null ? '' : String(m), b: b == null ? '' : String(b) });
const EJ6 = O.fromLink(`${LAB}#v=route&ex=ej6`).rows;
const KL = SX.get('kl').rows.map((r) => row(r.id, '', r.links, r.a, r.m, r.b));
const opts = (o) => Object.assign({ level: 'medium', seed: 1, models: 1, det: 'aon' }, o);
const docOf = (o) => { const ms = E.models(o, ctx); return { ms, docs: ms.map((m) => E.document(m, o, ctx)) }; };
const texts = (blocks) => JSON.stringify(blocks);

test('F5g exam · check: la tabla propia con errores no genera; las partes que no permite, con su razón (AC4, AC5)', () => {
  const bad = E.check(opts({ parts: ['times'], example: 'own', own: [row('A', '2.5')] }));
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.errors.map((e) => e.key), ['own']);
  assert.deepEqual(bad.errors[0].params.errors.map((e) => e.code), ['badDuration']);
  assert.equal(E.check(opts({ parts: ['times'], example: 'own', own: [] })).errors[0].params.empty, true);
  const parts = E.check(opts({ parts: ['times', 'tcl', 'read', 'disc', 'rep'], example: 'own', own: EJ6 }));
  assert.deepEqual(parts.errors, [{ key: 'ownParts', params: { parts: ['tcl', 'read', 'disc', 'rep'], reasons: { tcl: 'noAmb', read: 'own', disc: 'own', rep: 'noAmb' } } }]);
  const route = E.check(opts({ parts: ['tcl'], items: { tcl: { on: ['route'] } }, example: 'own', own: KL }));
  assert.deepEqual(route.errors.map((e) => e.key), ['exampleRoute']);
  assert.equal(E.check(opts({ parts: ['times', 'floats', 'tcl', 'rep', 'stmt', 'roy', 'pert', 'det'], example: 'own', own: KL })).ok, true);
});

test('F5g exam · AC2: el modelo A es la tabla propia y B, C… los mismos que con «Tabla generada»', () => {
  const o = opts({ parts: ['times', 'floats', 'roy'], models: 3, seed: 42 });
  const own = E.models(Object.assign({}, o, { example: 'own', own: EJ6 }), ctx);
  const gen = E.models(o, ctx);
  assert.equal(own[0].example, 'own');
  assert.deepEqual(own[0].base.rows, SR.fromRows(PR.toRows(PR.parse(EJ6, 'pred').project, 'pred'), 'pred').rows);
  for (const k of [1, 2]) {
    assert.equal(own[k].sdUsed, gen[k].sdUsed);
    assert.deepEqual(own[k].base.rows, gen[k].base.rows);
  }
});

test('F5g exam · AC3: el Ejercicio 6 como tabla propia da las cifras del Ejercicio 6 como ejemplo citado', () => {
  const parts = ['roy', 'pert', 'times', 'floats', 'minDummy', 'succ'];
  const a = docOf(opts({ parts, example: 'ej6' })).docs[0];
  const b = docOf(opts({ parts, example: 'own', own: EJ6 })).docs[0];
  assert.equal(b.ok, true);
  assert.deepEqual(b.values, a.values);
  assert.deepEqual(b.points, a.points);
  // La solución dice que es la tabla del profesor (exam.ex.own) y no el nombre del ejemplo.
  assert.equal(b.solution[0].p, `⟦exam.sol.introEx⟧${JSON.stringify({ letter: 'A', name: '⟦exam.ex.own⟧' })}`);
});

test('F5g exam · AC3: Klastorin con a, m y b: lo determinista con las medias y el TCL con las cifras del ejemplo (salvo el plazo)', () => {
  const parts = ['times', 'floats', 'tcl'];
  const a = docOf(opts({ parts, example: 'kl', level: 'hard' })).docs[0];
  const b = docOf(opts({ parts, example: 'own', own: KL, level: 'hard', seed: 3 })).docs[0];
  assert.deepEqual(b.values.times, a.values.times);
  assert.deepEqual(b.values.floats, a.values.floats);
  for (const k of ['mom', 'path', 'mu', 'var']) assert.deepEqual(b.values.tcl[k], a.values.tcl[k], k);
  // El plazo y la probabilidad, los de la semilla (P-B).
  const al = O.allowed(O.parse(KL), { level: 'hard', seed: 3, tcl: true });
  const m = E.models(opts({ parts, example: 'own', own: KL, level: 'hard', seed: 3 }), ctx)[0];
  assert.equal(m.tcl.deadline, al.plan.deadline);
  assert.equal(m.tcl.prob, al.plan.prob);
});

test('F5g exam · AC7: «Del enunciado a la tabla» con texto generado; el enunciado no da la tabla y la solución sí', () => {
  const o = opts({ parts: ['stmt', 'times'], example: 'own', own: EJ6, seed: 9 });
  const { ms, docs } = docOf(o);
  const d = docs[0];
  assert.equal(d.ok, true);
  assert.ok(d.student.some((b) => b.quote), 'el texto');
  assert.ok(!d.student.some((b) => b.p === '⟦exam.data⟧'), 'sin la tabla de datos');
  // El texto es el de stmtgen con la semilla del enunciado; valida sin avisos y su tabla es la propia.
  const st = SR.stmtOf(ms[0].base);
  assert.ok(st);
  // validate da la lista de avisos (revisión F12: antes se comparaba .warnings, que no existe).
  const vw = ST.validate(st.made.def, { strict: true });
  assert.ok(Array.isArray(vw));
  assert.deepEqual(vw, []);
  const ref = st.made.def.ref.rows.map((r) => [r.id, String(r.duration), PR.parse(st.made.def.ref.rows.map((x) => ({ id: x.id, duration: String(x.duration), links: x.links })), 'pred').project.preds[r.id].join(',')]);
  const t = O.parse(EJ6);
  assert.deepEqual(ref, t.acts.map((a) => [a.id, String(a.d), a.preds.join(',')]));
  assert.equal(SG.VERSION, st.sv);
});

test('F5g exam · AC14: el detective sobre la tabla propia; si su red no admite los errores, proyecto aparte con aviso', () => {
  const o = opts({ parts: ['det', 'times'], example: 'own', own: EJ6, det: 'aon' });
  const c = E.check(o);
  assert.deepEqual(c.warnings, []);
  const m = E.models(o, ctx)[0];
  assert.equal(m.det.own, false);
  const tiny = [row('A', 2)];   // una sola actividad: en la ROY de nivel medio no caben los errores de red
  const c2 = E.check(Object.assign({}, o, { own: tiny }));
  assert.deepEqual(c2.warnings.map((w) => w.key), ['detOwnTable']);
  const m2 = E.models(Object.assign({}, o, { own: tiny }), ctx)[0];
  assert.equal(m2.ok, true);
  assert.equal(m2.det.own, true);
});

test('F5g exam · AC16: el ejemplo de error consecuente de la rúbrica sale de la tabla propia', () => {
  const own = [row('P1', 3), row('P2', 4), row('P3', 2, 'P1'), row('P4', 5, 'P1 P2'), row('P5', 1, 'P3 P4')];
  const d = docOf(opts({ parts: ['times', 'floats'], example: 'own', own })).docs[0];
  const ex = d.rubric.find((b) => b.consequent);
  assert.ok(ex);
  assert.deepEqual(Object.keys(ex.consequent.answers.act), ['P1', 'P2', 'P3', 'P4', 'P5']);
  assert.match(ex.p, /"a\\":\\"P\d\\"/);
});

test('F5g exam · AC19: el enlace del alumno del modelo A es el de la tabla propia (ruta guiada o M6)', () => {
  const d = docOf(opts({ parts: ['times'], example: 'own', own: EJ6 })).docs[0];
  assert.equal(d.link, O.studentLink(O.parse(EJ6), 'es', 'en'));
  assert.ok(d.link.startsWith(`${LAB}#v=route&t=`));
  const k = docOf(opts({ parts: ['tcl'], example: 'own', own: KL, level: 'hard' })).docs[0];
  assert.ok(k.link.startsWith(`${LAB}#v=unc&`));
});

test('F5g exam · AC20: sin mínimo de ficticias demostrado, la PERT es «la mejor encontrada» y su pregunta no se puede marcar', () => {
  const own = [['A', 4, ''], ['B', 15, ''], ['C', 15, 'A, B'], ['D', 14, 'A, B'], ['E', 1, ''], ['F', 3, 'A'], ['G', 1, 'B, E'], ['H', 15, 'F, G'],
    ['I', 5, 'E'], ['J', 11, 'H, I'], ['K', 13, 'J'], ['L', 2, 'H']].map((r) => row(...r));
  assert.deepEqual(E.check(opts({ parts: ['minDummy'], example: 'own', own, level: 'hard' })).errors[0].params.reasons, { minDummy: 'notExact' });
  const d = docOf(opts({ parts: ['pert'], example: 'own', own, level: 'hard' })).docs[0];
  assert.match(texts(d.solution), /⟦exam\.sol\.pertBest⟧/);
  assert.match(texts(d.solution), /⟦exam\.alt\.pertBest⟧/);
  assert.match(texts(d.rubric), /⟦exam\.rub\.pertBest⟧/);
  // Con el mínimo demostrado (Ejercicio 6), como siempre.
  const e = docOf(opts({ parts: ['pert'], example: 'own', own: EJ6 })).docs[0];
  assert.doesNotMatch(texts(e.solution), /pertBest/);
});

test('F5g exam · A4: con la tabla propia, la rejilla para dibujar va por su tamaño y no por el nivel', () => {
  assert.equal(E.gridLevel(7), 'easy'); assert.equal(E.gridLevel(8), 'medium'); assert.equal(E.gridLevel(10), 'medium'); assert.equal(E.gridLevel(11), 'hard');
  const own = Array.from({ length: 16 }, (_, i) => row(`A${i}`, 1 + (i % 5), i ? `A${i - 1}` : ''));
  const d = docOf(opts({ parts: ['roy', 'pert'], example: 'own', own, level: 'easy' })).docs[0];
  const grids = d.student.filter((b) => b.grid);
  assert.deepEqual(grids.map((g) => [g.grid, g.w, g.h]), [['aon', ...E.GRID.aon.hard], ['aoa', ...E.GRID.aoa.hard]]);
});
