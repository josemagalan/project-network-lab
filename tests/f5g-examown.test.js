'use strict';
// F5g · core/examown: la tabla propia del examen (spec f5g-tabla-examen, AC4, AC5, AC7–AC11, AC13, AC19 y AC20; plan P1–P3,
// P-A a P-C; análisis A1, A2, A3 y A7; T003). Las tablas de referencia son ejemplos citados del laboratorio escritos como
// tabla propia: el Ejercicio 6 de los apuntes (core/examples, ej6) y Klastorin y Hillier (core/stochex, kl y hl).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const O = require('../js/core/examown.js');
const U = require('../js/core/urlstate.js');
const EX = require('../js/core/examples.js');
const SX = require('../js/core/stochex.js');
const MS = require('../js/core/mspdi.js');
const PR = require('../js/core/project.js');
const C = require('../js/core/cpm.js');
const QR = require('../js/core/qr.js');

const row = (id, duration, links, a, m, b) => ({ id, duration: duration == null ? '' : String(duration), links: links || '', a: a == null ? '' : String(a), m: m == null ? '' : String(m), b: b == null ? '' : String(b) });
const LAB = 'https://josemagalan.github.io/project-network-lab/cpm.html';
/** El Ejercicio 6 como tabla propia (de posteriores a predecesoras con core/project). */
const ej6 = () => O.fromLink(`${LAB}#v=route&ex=ej6&lang=es`).rows;
const amb = (id) => SX.get(id).rows.map((r) => row(r.id, '', r.links, r.a, r.m, r.b));
const codes = (t) => t.errors.map((e) => `${e.code}@${e.row}`);

test('F5g examown · parse: una tabla válida da sus actividades y el proyecto de core/project (Ejercicio 6)', () => {
  const t = O.parse(ej6());
  assert.equal(t.ok, true);
  assert.equal(t.amb, false);
  assert.equal(t.acts.length, 11);
  // La duración del proyecto es la del ejemplo (core/examples).
  assert.equal(C.solve(t.project).duration, EX.get('ej6').expected.duration);
  // Las filas en blanco no cuentan y no cambian el número de fila de los errores.
  const rows = ej6(); rows.splice(2, 0, row('', '', ''));
  assert.equal(O.parse(rows).ok, true);
  assert.deepEqual(O.parse([row('', '', '')]), { ok: false, empty: true, amb: false, acts: [], project: null, errors: [] });
});

test('F5g examown · parse (P-A): duraciones enteras de 0 a 99; cada error, en su fila (AC4)', () => {
  const t = O.parse([row('A', '2.5'), row('B', 100, 'A'), row('C', '-1'), row('D', 'x'), row('E', '', 'A'), row('F', 0, 'A'), row('G', 99, 'F')]);
  assert.deepEqual(codes(t), ['badDuration@0', 'badDuration@1', 'badDuration@2', 'badDuration@3', 'badDuration@4']);
  assert.equal(O.parse([row('A', 0), row('B', 99, 'A'), row('C', '7', 'a b')]).ok, true);
});

test('F5g examown · parse: los errores de estructura de core/project, con su fila; ciclo; más de 16 filas', () => {
  assert.deepEqual(codes(O.parse([row('A', 1), row('A', 2), row('B', 1, 'Z'), row('FIN', 1), row('A-B', 1)])),
    ['duplicateId@1', 'unknownRef@2', 'reservedId@3', 'badId@4']);
  assert.deepEqual(O.parse([row('A', 1, 'B'), row('B', 1, 'A')]).errors.map((e) => e.code), ['cycle']);
  assert.deepEqual(O.parse([row('A', 1, 'A')]).errors.map((e) => e.code), ['cycle']);
  const many = Array.from({ length: 17 }, (_, i) => row(`A${i}`, 1));
  assert.deepEqual(O.parse(many).errors.map((e) => e.code), ['tooMany']);
  assert.equal(O.parse(many.slice(0, 16)).ok, true);
});

test('F5g examown · parse: a, m y b en todas las filas o en ninguna, de 0 a 99 con dos decimales, a ≤ m ≤ b; d = tₑ', () => {
  const t = O.parse(amb('kl'));
  assert.equal(t.ok, true);
  assert.equal(t.amb, true);
  assert.deepEqual(t.acts.map((a) => a.d), SX.get('kl').rows.map((r) => Math.round((r.a + 4 * r.m + r.b) / 6 * 100) / 100));
  assert.equal(O.parse(amb('hl')).ok, true, 'Hillier, con m de 3,5');
  assert.deepEqual(codes(O.parse([row('A', '', '', 1, 2, 3), row('B', 4, 'A'), row('C', '', 'A', 1, '', 3), row('D', '', 'A', '1,5', '2,25', 3),
    row('E', '', 'A', '1.255', 2, 3), row('F', '', 'A', 3, 2, 4), row('G', '', 'A', 1, 2, 100)])),
  ['ambPartial@1', 'ambPartial@2', 'badAmb@4', 'ambOrder@5', 'badAmb@6']);
});

test('F5g examown · encode y decode (el valor de et): ida y vuelta; null si no vale (A7)', () => {
  const rows = [row('A', 3, ''), row('B', '4', 'A, x;y', '1,5', 2, 3), row('C<b>', 'ñ&%', 'B')];
  const e = O.encode(rows);
  assert.ok(!/[&#=\s]/.test(e), e);
  assert.deepEqual(O.decode(e), rows.map((r) => Object.assign(row('', ''), r)));
  assert.equal(O.encode([row('A', 3)]), 'A,3');
  assert.equal(O.decode(''), null);
  assert.equal(O.decode('A,1;'.repeat(17).slice(0, -1)), null, '17 filas');
  assert.equal(O.decode(`A,${'1'.repeat(1999)}`), null, 'más de 2000');
  assert.equal(O.decode('A,1,,1,2,3,9'), null, 'siete campos');
  assert.equal(O.decode('A,%E0%A4%A'), null, 'mal codificado');
  assert.equal(O.decode(`${'A'.repeat(9)},1`), null, 'identificador de más de 8');
});

test('F5g examown · allowed (P2): sin a, m y b, ni TCL ni réplicas; «Leer» y discretas nunca; el enunciado y el mínimo (AC5)', () => {
  const t = O.parse(ej6());
  const al = O.allowed(t, { level: 'medium', seed: 5, tcl: false });
  assert.deepEqual(al.parts, { stmt: true, roy: true, pert: true, det: true, times: true, floats: true, minDummy: true, succ: true, tcl: 'noAmb', read: 'own', disc: 'own', rep: 'noAmb', lag: true });
  assert.equal(al.exact, true);
  assert.equal(al.plan, null);
  assert.ok(Number.isInteger(al.stmtSeed));
  // Determinista: lo mismo otra vez (memo) y con un objeto nuevo.
  assert.deepEqual(O.allowed(O.parse(ej6()), { level: 'medium', seed: 5, tcl: false }), al);
});

test('F5g examown · allowed: una duración 0 impide el enunciado (P-A); con a, m y b, una m no entera también (A2)', () => {
  const rows = ej6(); rows[0].duration = '0';
  assert.equal(O.allowed(O.parse(rows), { level: 'easy', seed: 1, tcl: false }).parts.stmt, 'zero');
  assert.equal(O.allowed(O.parse(amb('hl')), { level: 'hard', seed: 1, tcl: true }).parts.stmt, 'mDec');
  assert.equal(O.allowed(O.parse(amb('kl')), { level: 'hard', seed: 1, tcl: true }).parts.stmt, true);
});

test('F5g examown · allowed: con a, m y b, el TCL y las réplicas; plazo y probabilidad de la semilla (P-B)', () => {
  const t = O.parse(amb('kl'));
  const a1 = O.allowed(t, { level: 'medium', seed: 1, tcl: true });
  assert.equal(a1.parts.tcl, true);
  assert.equal(a1.parts.rep, true);
  assert.ok(Number.isInteger(a1.plan.deadline) && a1.plan.deadline >= 1);
  assert.ok([0.8, 0.85, 0.9, 0.95, 0.99].includes(a1.plan.prob));
  // Otra semilla, otro sorteo (en alguna de las diez siguientes cambia).
  const plans = new Set(Array.from({ length: 10 }, (_, k) => JSON.stringify(O.allowed(t, { level: 'medium', seed: 2 + k, tcl: true }).plan)));
  assert.ok(plans.size > 1);
});

test('F5g examown · allowed (A1): TCL deshabilitado sin incertidumbre (flat), con empate de σ² (tie) o con críticas distintas al redondear', () => {
  const flat = [row('A', '', '', 2, 2, 2), row('B', '', 'A', 3, 3, 3)];
  const f = O.allowed(O.parse(flat), { level: 'easy', seed: 1, tcl: true });
  assert.equal(f.parts.tcl, 'flat');
  assert.equal(f.parts.rep, 'flat');
  const tie = [row('A', '', '', 1, 2, 3), row('B', '', '', 1, 2, 3), row('C', '', 'A B', 1, 1, 1)];
  assert.equal(O.allowed(O.parse(tie), { level: 'easy', seed: 1, tcl: true }).parts.tcl, 'tie');
  // A–C: 6,33 + 2 = 8,33; B–D: 4,17 + 4,17 = 8,34 con las medias a dos decimales; exactas, las dos 8,3333.
  const rc = [row('A', '', '', 4, 6, 10), row('B', '', '', 2, 4, 7), row('C', '', 'A', 2, 2, 2), row('D', '', 'B', 4, 4, 5)];
  assert.equal(O.allowed(O.parse(rc), { level: 'easy', seed: 1, tcl: true }).parts.tcl, 'roundCrit');
});

test('F5g examown · allowed (AC20): el mínimo de ficticias sin demostrar deshabilita su pregunta', () => {
  // Una tabla del generador de la F3a (difícil con 12 actividades, semilla 1) en la que core/mindummy no lo demuestra.
  const rows = [['A', 4, ''], ['B', 15, ''], ['C', 15, 'A, B'], ['D', 14, 'A, B'], ['E', 1, ''], ['F', 3, 'A'], ['G', 1, 'B, E'], ['H', 15, 'F, G'],
    ['I', 5, 'E'], ['J', 11, 'H, I'], ['K', 13, 'J'], ['L', 2, 'H']].map((r) => row(...r));
  const al = O.allowed(O.parse(rows), { level: 'hard', seed: 1, tcl: false });
  assert.equal(al.exact, false);
  assert.equal(al.parts.minDummy, 'notExact');
  assert.equal(al.parts.pert, true);
});

test('F5g examown · base: las filas de series (con a, m y b, la m) y, con el TCL, el ejercicio con el plan', () => {
  const t = O.parse(amb('kl'));
  const al = O.allowed(t, { level: 'hard', seed: 3, tcl: true });
  const b = O.base(t, { level: 'hard', seed: 3, tcl: true }, al);
  assert.deepEqual(b.rows.map((r) => r.duration), SX.get('kl').rows.map((r) => String(r.m)));
  assert.equal(b.tcl.kind, 'tcl');
  assert.equal(b.tcl.deadline, al.plan.deadline);
  assert.equal(b.tcl.prob, al.plan.prob);
  assert.equal(b.seed, al.stmtSeed);
  assert.equal(O.base(t, { level: 'hard', seed: 3, tcl: false }, al).tcl, null);
});

test('F5g examown · pasteRows: como el taller (id, duración, predecesoras) y con a, m y b; la cabecera se salta', () => {
  assert.deepEqual(O.pasteRows('A\t3\t\nB\t2\tA'), [row('A', 3, ''), row('B', 2, 'A')]);
  assert.deepEqual(O.pasteRows('Actividad;a;m;b;Predecesoras\nA;1;2;3;\nB;2;4;9;A'), [row('A', '', '', 1, 2, 3), row('B', '', 'A', 2, 4, 9)]);
  assert.deepEqual(O.pasteRows(''), []);
});

test('F5g examown · fromLink (AC10): taller, ejemplos de la ruta, «Duraciones inciertas» y «Desfases» con FC 0', () => {
  const own = U.encode(Object.assign(U.defaults(), { v: 'work', t: [{ id: 'A', name: 'Diseño', duration: '3', links: '' }, { id: 'B', name: '', duration: '2', links: 'A' }] }));
  const r = O.fromLink(`${LAB}${own}`);
  assert.equal(r.ok, true);
  assert.deepEqual(r.rows, [row('A', 3, ''), row('B', 2, 'A')]);
  assert.deepEqual(r.warnings, [{ code: 'names' }]);
  assert.equal(O.fromLink(`cpm.html${own}`).ok, true, 'también sin el dominio');
  // Ejercicio 1: solo estructura: sin duraciones, con aviso.
  const e1 = O.fromLink(`${LAB}#v=route&ex=ej1`);
  assert.equal(e1.ok, true);
  assert.ok(e1.warnings.some((w) => w.code === 'noDur'));
  assert.ok(e1.rows.every((x) => x.duration === ''));
  // «Duraciones inciertas»: Klastorin trae a, m y b; las de μ y σ² o discretas, no.
  const kl = O.fromLink(`${LAB}#v=unc&ue=kl`);
  assert.equal(kl.ok, true);
  assert.deepEqual(kl.rows, amb('kl'));
  assert.deepEqual(O.fromLink(`${LAB}#v=unc&um=m6&ue=tr`), { ok: false, error: 'uncKind' });
  assert.deepEqual(O.fromLink(`${LAB}#v=unc&um=m7&ue=kd`), { ok: false, error: 'uncKind' });
  const ut = U.encode(Object.assign(U.defaults(), { v: 'unc', ue: 'own', ut: { mode: 'pred', rows: [{ id: 'A', name: '', a: '1', m: '2', b: '3', links: '' }] } }));
  assert.deepEqual(O.fromLink(`${LAB}${ut}`).rows, [row('A', '', '', 1, 2, 3)]);
});

test('F5g examown · fromLink: «Desfases» con CC, FF, CF o desfase, recursos, coste–tiempo y otros sitios, error (AC10)', () => {
  const g = O.fromLink(`${LAB}#v=gpr&qe=n16`);
  assert.equal(g.ok, false);
  assert.equal(g.error, 'rels');
  assert.deepEqual(g.rels, [{ from: 'A', to: 'B', type: 'SS', lag: 5 }, { from: 'A', to: 'B', type: 'FF', lag: 10 }]);
  const fc = U.encode(Object.assign(U.defaults(), { v: 'gpr', qe: 'own', qt: [{ id: 'A', name: '', duration: '3', links: '' }, { id: 'B', name: '', duration: '2', links: 'A FS' }] }));
  assert.deepEqual(O.fromLink(`${LAB}${fc}`).rows, [row('A', 3, ''), row('B', 2, 'A')]);
  assert.deepEqual(O.fromLink(`${LAB}#v=rs`), { ok: false, error: 'labView' });
  assert.deepEqual(O.fromLink(`${LAB}#v=ct`), { ok: false, error: 'labView' });
  assert.deepEqual(O.fromLink('https://example.com/cpm.html'), { ok: false, error: 'notLab' });
  assert.deepEqual(O.fromLink('hola'), { ok: false, error: 'notLab' });
  const big = U.encode(Object.assign(U.defaults(), { v: 'work', t: Array.from({ length: 17 }, (_, i) => ({ id: `A${i}`, name: '', duration: '1', links: '' })) }));
  assert.deepEqual(O.fromLink(`${LAB}${big}`), { ok: false, error: 'tooMany' });
});

test('F5g examown · fromXml (AC11, P-C): FC sin desfase sí; con recursos, aviso; con otras relaciones, error con las que sobran', () => {
  const dir = path.join(__dirname, 'fixtures', 'mspdi');
  const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  for (const sub of ['msp', 'pl']) {
    const mec = O.fromXml(read(`${sub}/f5f-prueba-3-mec6.xml`));
    assert.equal(mec.ok, true, sub);
    assert.ok(mec.warnings.some((w) => w.code === 'resDropped'));
    assert.equal(O.parse(mec.rows).ok, true);
    const rb = O.fromXml(read(`${sub}/f5f-prueba-1-rosebud.xml`));
    assert.equal(rb.ok, false);
    assert.equal(rb.error, 'rels');
    assert.ok(rb.rels.length > 0 && rb.rels.every((x) => x.type !== 'FS' || x.lag !== 0));
  }
  // Un .xml del taller (con la escritura de la F5f): ida y vuelta del Ejercicio 6.
  const t = O.parse(ej6());
  const xml = MS.write({ kind: 'work', title: 'ej6', activities: t.acts.map((a) => ({ id: a.id, name: '', d: a.d })),
    rels: t.acts.flatMap((a) => a.preds.map((p) => ({ from: p, to: a.id, type: 'FS', lag: 0 }))) }, { start: '2026-12-07', lang: 'es', target: 'msp' });
  const back = O.fromXml(xml);
  assert.equal(back.ok, true);
  assert.deepEqual(O.parse(back.rows).acts, t.acts);
  assert.equal(O.fromXml('<html></html>').ok, false);
  assert.equal(O.fromXml('no').error, 'xml');
});

test('F5g examown · studentLink (A3, AC19): la ruta guiada con la tabla, que urlstate lee igual, y cabe en el QR con 16 actividades', () => {
  const t = O.parse(ej6());
  const l = O.studentLink(t, 'en', 'es');
  assert.ok(l.startsWith(`${LAB}#v=route&t=`));
  const s = U.decode(l.split('#')[1]).state;
  assert.equal(s.v, 'route'); assert.equal(s.lang, 'en'); assert.equal(s.nota, 'es');
  assert.deepEqual(PR.parse(s.t, 'pred').project, t.project);
  // 16 actividades con cuatro predecesoras cada una: el enlace cabe en un QR de la versión 20.
  const rows16 = Array.from({ length: 16 }, (_, i) => row(`A${i + 10}`, 99, Array.from({ length: Math.min(i, 4) }, (_, k) => `A${i + 9 - k}`).join(', ')));
  const l16 = O.studentLink(O.parse(rows16), 'es', 'es');
  assert.ok(Buffer.byteLength(l16) <= 666, String(Buffer.byteLength(l16)));
  assert.ok(QR.encode(l16).version <= 20);
  // Con a, m y b: M6 con la tabla propia de «Duraciones inciertas».
  const k = O.studentLink(O.parse(amb('kl')), 'es', 'en');
  const ks = U.decode(k.split('#')[1]).state;
  assert.equal(ks.v, 'unc'); assert.equal(ks.um, 'm6'); assert.equal(ks.ue, 'own');
  assert.deepEqual(ks.ut.rows.map((r) => [r.id, r.a, r.m, r.b]), SX.get('kl').rows.map((r) => [r.id, String(r.a), String(r.m), String(r.b)]));
});
