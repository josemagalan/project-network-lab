'use strict';
// F5g · T011: lo que encontró la revisión de nivel 2 (reviews/f5g-tabla-examen), en Node. F2: con «Del enunciado a la tabla»
// el enlace va en la solución; F4: el TCL con 2 caminos; F5: el mínimo de ficticias, una vez por estructura; F6: AC8; F7:
// los adelantos; F8: «Duraciones inciertas» con posteriores; F9: un enlace dañado; F11: si las redes caben en papel; F13 y
// F14: los reintentos del enunciado y el nivel; F15: la tabla vacía en el «#»; F18: cualquier cpm.html.
const test = require('node:test');
const assert = require('node:assert/strict');

const I = require('../js/i18n.js');
require('../js/i18n-moodle.js'); require('../js/i18n-exam.js'); require('../js/i18n-det.js'); require('../js/i18n-prob.js'); require('../js/i18n-mc.js');
const IM = require('../js/i18n-moodle.js');
const E = require('../js/core/exam.js');
const EO = require('../js/core/examown.js');
const EA = require('../js/exam-app.js');
const U = require('../js/core/urlstate.js');
const PG = require('../js/core/probgen.js');
const MD = require('../js/core/mindummy.js');
const NS = require('../js/views/net-svg.js');
const CS = require('../js/views/chart-svg.js');

const ctxOf = (lang) => EA.docCtx(lang || 'es', 'en', { netSvg: NS, chartSvg: CS });
const modelA = (o, ctx) => { const job = E.start(o, 0, ctx, []); while (!E.step(job, 1)); return Object.assign({ letter: 'A' }, E.result(job)); };
const own = (rows, parts, extra) => Object.assign({ parts, level: 'medium', seed: 1, models: 1, example: 'own', own: rows, extras: { id: true, normal: true, grid: true, qr: true } }, extra || {});
const chain = (n) => Array.from({ length: n }, (_, i) => ({ id: String.fromCharCode(65 + i), duration: '3', links: i ? String.fromCharCode(64 + i) : '' }));
const free = (n) => Array.from({ length: n }, (_, i) => ({ id: String.fromCharCode(65 + i), duration: '3', links: '' }));

test('F5g T011 · F2: con la tabla propia y «Del enunciado a la tabla», el enlace del alumno va en la solución y no en el enunciado', () => {
  const rows = [{ id: 'A', duration: '2' }, { id: 'B', duration: '3' }, { id: 'C', duration: '4', links: 'A, B' }];
  const ctx = ctxOf();
  for (const [parts, inStudent] of [[['stmt', 'times'], false], [['times'], true]]) {
    const o = own(rows, parts);
    const m = modelA(o, ctx);
    assert.equal(m.ok, true, JSON.stringify(parts));
    const d = E.document(m, o, ctx);
    assert.equal(d.student.some((b) => b.link), inStudent, `${parts}: enunciado`);
    assert.equal(d.solution.some((b) => b.link), !inStudent, `${parts}: solución`);
  }
  // Con una tabla generada y el enunciado, como siempre (el enlace solo lleva la semilla).
  const g = { parts: ['stmt', 'times'], level: 'medium', seed: 3, models: 1, extras: { qr: true } };
  const mg = modelA(g, ctx);
  assert.ok(E.document(mg, g, ctx).student.some((b) => b.link));
});

test('F5g T011 · F4: el TCL con 2 caminos y con una cadena de 3 (con a, m y b) da el modelo A; F14: las réplicas, las del nivel', () => {
  const ctx = ctxOf();
  for (const rows of [
    [{ id: 'A', a: '1', m: '2', b: '3' }, { id: 'B', a: '2', m: '4', b: '9' }, { id: 'C', links: 'A, B', a: '1', m: '2', b: '4' }],
    [{ id: 'A', a: '1', m: '2', b: '4' }, { id: 'B', links: 'A', a: '2', m: '3', b: '7' }, { id: 'C', links: 'B', a: '1', m: '2', b: '3' }],
  ]) {
    const o = own(rows, ['times', 'tcl']);
    assert.equal(E.check(o).ok, true);
    const m = modelA(o, ctx);
    assert.equal(m.ok, true, JSON.stringify(m));
    assert.equal(E.document(m, o, ctx).ok, true);
  }
  // El nivel manda también en la forma del enunciado generado (ronda 2, F14): el Ejercicio 6 como tabla propia.
  const ej6 = EO.decode('A,2;B,3;C,2;D,8;E,4,A%2C%20B;F,3,B;G,2,B%2C%20C;H,1,E%2C%20F;I,2,E%2C%20F%2C%20G;J,3,I;K,1,D%2C%20H%2C%20J');
  const quote = (lv) => { const o = own(ej6, ['stmt'], { level: lv }); return E.document(modelA(o, ctx), o, ctx).student.find((b) => b.quote).quote; };
  assert.notDeepEqual(quote('easy'), quote('hard'));
  assert.equal(EO.base(EO.parse(ej6), { level: 'hard', seed: 1 }, EO.allowed(EO.parse(ej6), { level: 'hard', seed: 1 })).level, 'hard');
  const rows = [{ id: 'A', a: '1', m: '2', b: '4' }, { id: 'B', links: 'A', a: '2', m: '3', b: '7' }, { id: 'C', a: '1', m: '2', b: '6' }];
  for (const lv of ['easy', 'hard']) {
    const m = modelA(own(rows, ['times', 'rep'], { level: lv }), ctx);
    assert.equal(m.rep.n, PG.REPS[lv], lv);
    assert.equal(m.rep.raw.length, PG.REPS[lv], lv);
  }
});

test('F5g T011 · F5: el mínimo de ficticias se calcula una vez por estructura (cambiar una duración no lo repite)', () => {
  const calls = { n: 0 };
  const solve = MD.solve;
  MD.solve = function (...xs) { calls.n++; return solve.apply(this, xs); };
  try {
    const base = 'A,6;B,9;C,5;D,3,A;E,5,B%2C%20C;F,5,A%2C%20D;G,5,C%2C%20D;H,3,C%2C%20D%2C%20F;I,4,G;J,1,E%2C%20I;K,9,J;L,2,H';
    EO.allowed(EO.parse(EO.decode(base)), { level: 'hard', seed: 9, tcl: false });
    const n0 = calls.n;
    assert.ok(n0 >= 1);
    EO.allowed(EO.parse(EO.decode(base.replace('A,6', 'A,7'))), { level: 'hard', seed: 9, tcl: false });
    assert.equal(calls.n, n0, 'otra duración, la misma estructura');
    EO.allowed(EO.parse(EO.decode(`${base};M,2,L`)), { level: 'hard', seed: 9, tcl: false });
    assert.equal(calls.n, n0 + 1, 'otra estructura');
  } finally { MD.solve = solve; }
});

test('F5g T011 · F6 y F13: «Del enunciado a la tabla» no se puede marcar si ningún contexto sirve (AC8), y prueba otras semillas', () => {
  const nine = 'ABCDEFGHI'.split('');
  const t = EO.parse(nine.map((id) => ({ id, duration: '2' })).concat([{ id: 'J', duration: '2', links: nine.join(', ') }]));
  const al = EO.allowed(t, { level: 'medium', seed: 1, tcl: false });
  assert.equal(al.parts.stmt, 'stmt');
  const c = E.check(own(t.acts.map((a) => ({ id: a.id, duration: String(a.d), links: a.preds.join(', ') })), ['stmt', 'times']));
  assert.deepEqual(c.errors.find((e) => e.key === 'ownParts').params.reasons, { stmt: 'stmt' });
  // Con la semilla 354 no sale el enunciado de esta tabla; con la 360, sí: se usa esa.
  const t2 = EO.parse(EO.decode('A,7;B,10,A;C,10,B;D,7,C%2C%20B;E,9,A%2C%20D;F,3,D;G,4,A;H,11,A%2C%20E;I,4,F%2C%20H;J,7,G%2C%20F;K,8,B%2C%20H;L,2,C%2C%20I;M,6,E%2C%20J;N,10,F;O,6,K%2C%20C%2C%20D;P,3,B'));
  const a2 = EO.allowed(t2, { level: 'easy', seed: 354, tcl: false });
  assert.equal(a2.parts.stmt, true);
  assert.equal(a2.stmtSeed, 360);
});

test('F5g T011 · F7, F8, F9 y F18: adelantos, posteriores, enlaces dañados y cualquier cpm.html', () => {
  // F7: un adelanto (FC −2) también sobra.
  const gpr = (qt) => `cpm.html${U.encode(Object.assign(U.defaults(), { v: 'gpr', qe: 'own', qt }))}`;
  const lead = EO.fromLink(gpr([{ id: 'A', name: '', duration: '3', links: '' }, { id: 'B', name: '', duration: '2', links: 'A FS-2' }]));
  assert.deepEqual(lead, { ok: false, error: 'rels', rels: [{ from: 'A', to: 'B', type: 'FS', lag: -2 }] });
  // F8: «Duraciones inciertas» con posteriores: se pasa a predecesoras.
  const r = (id, links, a, m, b) => ({ id, name: '', a, m, b, links });
  const ut = { mode: 'succ', rows: [r('A', 'B, C', '1', '2', '3'), r('B', 'D', '2', '3', '4'), r('C', 'D', '1', '2', '6'), r('D', '', '2', '2', '2')] };
  const unc = EO.fromLink(`https://josemagalan.github.io/project-network-lab/cpm.html${U.encode(Object.assign(U.defaults(), { v: 'unc', ue: 'own', ut }))}`);
  assert.equal(unc.ok, true);
  assert.deepEqual(Object.fromEntries(EO.parse(unc.rows).acts.map((a) => [a.id, a.preds])), { A: [], B: ['A'], C: ['A'], D: ['B', 'C'] });
  // Una fila en blanco (la de «+ Añadir» sin rellenar) se salta, como en el laboratorio (ronda 2, N2).
  const ut2 = { mode: 'succ', rows: [r('A', 'B', '1', '2', '3'), r('B', '', '2', '3', '4'), r('', '', '', '', '')] };
  const unc2 = EO.fromLink(`cpm.html${U.encode(Object.assign(U.defaults(), { v: 'unc', ue: 'own', ut: ut2 }))}`);
  assert.equal(unc2.ok, true, JSON.stringify(unc2));
  assert.deepEqual(Object.fromEntries(EO.parse(unc2.rows).acts.map((a) => [a.id, a.preds])), { A: [], B: ['A'] });
  // F9: un enlace cortado o dañado no carga el ejemplo por defecto.
  for (const bad of ['cpm.html#v=work&t=P,5,,;Q,3,P,%2', 'cpm.html#v=work&t=%ZZ', `${gpr([{ id: 'A', name: '', duration: '3', links: '' }]).slice(0, -6)}%`]) {
    assert.deepEqual(EO.fromLink(bad), { ok: false, error: 'badTable' }, bad);
  }
  // F18 (decisión del autor): vale cualquier cpm.html (copias locales); no se abre, solo se lee.
  assert.equal(EO.fromLink('https://otro.example/copia/cpm.html#v=route&ex=ej6').ok, true);
  assert.deepEqual(EO.fromLink('https://example.com/otra.html#v=route&ex=ej6'), { ok: false, error: 'notLab' });
});

test('F5g T011 · F11: las redes que no caben en papel a 8 pt (cadena larga, muchas sueltas) dejan «Construir» sin marcar, con su razón; el detective va aparte', () => {
  const ctx = ctxOf();
  const fit = (rows) => E.paperFit(EO.parse(rows), ctx);
  assert.deepEqual(fit(chain(12)), { aon: true, aoa: true });
  assert.deepEqual(fit(chain(16)), { aon: false, aoa: false });
  assert.deepEqual(fit(free(13)), { aon: true, aoa: true });
  assert.deepEqual(fit(free(16)), { aon: false, aoa: false });
  assert.equal(E.paperFit(EO.parse([{ id: 'A' }]), ctx), null, 'sin tabla válida');
  assert.equal(E.paperFit(EO.parse(chain(3)), { lang: 'es' }), null, 'sin el dibujo');
  const rows = chain(16);
  const f = fit(rows);
  const c = E.check(own(rows, ['roy', 'pert', 'times'], { ownFit: f }));
  assert.deepEqual(c.errors.find((e) => e.key === 'ownParts').params.reasons, { roy: 'paper', pert: 'paper' });
  const d = E.check(own(rows, ['det', 'times'], { ownFit: f }));
  assert.equal(d.ok, true);
  assert.equal(d.det.own, true);
  assert.ok(d.warnings.some((w) => w.key === 'detOwnPaper'));
  for (const lang of ['es', 'en']) {
    for (const k of ['exam.page.own.why.paperRoy', 'exam.page.own.why.paperPert', 'exam.page.detOwnPaper', 'exam.page.own.noLink']) assert.notEqual(I.t(lang, k), k);
  }
  assert.equal(EA.whyKey('roy', 'paper'), 'exam.page.own.why.paperRoy');
  assert.equal(EA.whyKey('pert', 'paper'), 'exam.page.own.why.paperPert');
  // Con el enunciado y la PERT que no cabe, la solución de los sucesos da la red de referencia solo como tabla.
  const o = own(chain(14), ['stmt', 'times', 'succ'], { ownFit: fit(chain(14)) });
  const m = modelA(o, ctx);
  assert.equal(m.ok, true);
  const sol = E.document(m, o, ctx).solution;
  assert.equal(sol.some((b) => b.svg && /PERT/.test(b.alt || '')), false);
  assert.ok(sol.some((b) => b.p === I.t('es', 'exam.sol.refNet')));
  // Las que caben, como antes (la huella de AC17 no cambia: ownFit solo vale con la tabla propia).
  void IM;
});

test('F5g T011 · F15: una tabla sin nada escrito no va en el «#» (no se lee después como dañada)', () => {
  const s = EA.load('#lang=es&ee=own', '', 'es').state;
  assert.equal(EA.encode(Object.assign({}, s, { et: [{ id: '', duration: '', links: '', a: '', m: '', b: '' }] })), '#lang=es&nota=es&ee=own');
  assert.equal(EA.load(EA.encode(Object.assign({}, s, { et: [{ id: ' ' }] })), '', 'es').warning, undefined);
  assert.equal(EA.encode(Object.assign({}, s, { et: [{ id: 'A' }] })), '#lang=es&nota=es&ee=own&et=A');
});
