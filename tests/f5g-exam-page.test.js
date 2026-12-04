'use strict';
// F5g · T007 (spec f5g-tabla-examen; plan P6 y P7; tableros 168–171): la tabla propia en examen.html, la parte sin DOM.
// El estado del «#» (ee=own y et), las partes que se quitan (withOwn), las familias, las líneas de los errores, de lo que
// no se carga y de los avisos del editor (exam-own), y el modelo A con tablas pequeñas o con muchos sucesores.
const test = require('node:test');
const assert = require('node:assert/strict');

const I = require('../js/i18n.js');
require('../js/i18n-moodle.js');
require('../js/i18n-exam.js');
require('../js/i18n-xch.js');
const IM = require('../js/i18n-moodle.js');
const EA = require('../js/exam-app.js');
const XO = require('../js/exam-own.js');
const E = require('../js/core/exam.js');
const EO = require('../js/core/examown.js');

const tES = (k, p) => I.t('es', k, p);
const tEN = (k, p) => I.t('en', k, p);
const numES = (v) => String(v).replace('.', ',');

test('F5g T007 · el «#» lleva la tabla propia (et) solo con ee=own, en la forma de core/examown, y vuelve igual', () => {
  const { state, warning } = EA.load('#lang=es&ee=own&ep=times-floats&et=A,4;B,3,A;C,2,A%2C%20B', '', 'es');
  assert.equal(warning, undefined);
  assert.equal(state.ee, 'own');
  assert.deepEqual(state.et.map((r) => [r.id, r.duration, r.links]), [['A', '4', ''], ['B', '3', 'A'], ['C', '2', 'A, B']]);
  assert.equal(EA.encode(state), '#lang=es&nota=es&ee=own&et=A,4;B,3,A;C,2,A%2C%20B');
  assert.deepEqual(EA.load(EA.encode(state), '', 'es').state, state);
  // Con otro proyecto, la tabla no va en el enlace.
  assert.equal(EA.encode(Object.assign({}, state, { ee: '' })), '#lang=es&nota=es');
  assert.equal(EA.encode(Object.assign({}, state, { ee: 'ej6' })), '#lang=es&nota=es&ee=ej6');
  // Un texto que no vale (más de 16 filas, una casilla demasiado larga): se ignora y se avisa.
  const many = Array.from({ length: 17 }, (_, i) => `A${i},1`).join(';');
  for (const et of [many, `A,${'9'.repeat(13)}`, '%E0%A4%A']) {
    const r = EA.load(`#lang=es&ee=own&et=${et}`, '', 'es');
    assert.equal(r.warning, true, et.slice(0, 20));
    assert.equal(r.state.et, null);
  }
  // Las etiquetas viajan como texto (AC13).
  const tag = EA.load(`#lang=es&ee=own&et=${encodeURIComponent('<b>')},1`, '', 'es').state;
  assert.equal(tag.et[0].id, '<b>');
});

test('F5g T007 · sin tabla, una fila «A»; optsOf lleva las filas como o.own y searchKey cambia con la tabla', () => {
  const s = EA.load('#lang=es&ee=own', '', 'es').state;
  assert.deepEqual(EA.ownRows(s.et), [{ id: 'A', duration: '', links: '', a: '', m: '', b: '' }]);
  const o = EA.optsOf(s);
  assert.equal(o.example, 'own');
  assert.deepEqual(o.own, EA.ownRows(null));
  assert.equal('own' in EA.optsOf(EA.load('#lang=es', '', 'es').state), false);
  const k1 = EA.searchKey(EA.optsOf(EA.load('#lang=es&ee=own&et=A,4;B,3,A', '', 'es').state));
  const k2 = EA.searchKey(EA.optsOf(EA.load('#lang=es&ee=own&et=A,4;B,5,A', '', 'es').state));
  assert.notEqual(k1, k2);
});

test('F5g T007 · withOwn: un enlace con «Leer», «Discretas» o, sin a, m y b, el TCL y las réplicas las pierde con aviso (AC6)', () => {
  const r = EA.load('#lang=es&ee=own&ep=times-tcl-read-disc-rep&pt=times:4-tcl:2&et=A,4;B,3,A', '', 'es');
  assert.equal(r.warning, true);
  assert.deepEqual(r.state.ep, ['times']);
  assert.deepEqual(r.state.pt, { times: 4 });
  const amb = EA.load('#lang=es&ee=own&ep=times-tcl-rep&et=A,,,2,4,6;B,,A,1,2,9', '', 'es');
  assert.equal(amb.warning, undefined);
  assert.deepEqual(amb.state.ep, ['times', 'tcl', 'rep']);
  assert.deepEqual(EA.ownStatic(null), { read: 'own', disc: 'own', tcl: 'noAmb', rep: 'noAmb' });
  assert.deepEqual(EA.ownStatic(amb.state.et), { read: 'own', disc: 'own' });
  // Con las razones de core/examown.allowed: fuera las partes que no son true, con sus puntos, y la otra ruta del TCL.
  const s = Object.assign({}, amb.state, { ep: ['stmt', 'times', 'minDummy', 'tcl'], pt: { stmt: 2, minDummy: 1 }, eq: ['tcl.route'] });
  const w = EA.withOwn(s, { stmt: 'zero', minDummy: 'notExact', tcl: true });
  assert.deepEqual(w.ep, ['times', 'tcl']);
  assert.deepEqual(w.pt, {});
  assert.deepEqual(w.eq, []);
  assert.equal(EA.whyKey('read', 'own'), 'exam.page.own.why.ownRead');
  assert.equal(EA.whyKey('disc', 'own'), 'exam.page.own.why.ownDisc');
  assert.equal(EA.whyKey('stmt', 'zero'), 'exam.page.own.why.zero');
  for (const [p, c] of [['read', 'own'], ['disc', 'own'], ['tcl', 'noAmb'], ['tcl', 'flat'], ['tcl', 'tie'], ['tcl', 'roundCrit'], ['minDummy', 'notExact'], ['stmt', 'zero'], ['stmt', 'mDec'], ['stmt', 'stmt']]) {
    for (const lang of ['es', 'en']) assert.notEqual(I.t(lang, EA.whyKey(p, c)), EA.whyKey(p, c), `${lang} ${c}`);
  }
});

test('F5g T007 · las familias de la tabla propia: el editor (xo), el enunciado (sg) y lo estocástico (st), además de las de las partes', () => {
  assert.deepEqual(EA.familiesOf(['times', 'floats'], 'own'), ['sg', 'lab', 'so', 'xo']);
  assert.deepEqual(EA.familiesOf(['pert', 'det'], 'own'), ['sg', 'lab', 'so', 'dt', 'xo']);
  // Con el TCL, so en vez de st (sin chart-svg, que solo usa «Leer una simulación»).
  assert.deepEqual(EA.familiesOf(['tcl', 'rep'], 'own'), ['sg', 'lab', 'so', 'pr', 'xo']);
  // Los ejemplos y la tabla generada, como antes.
  assert.deepEqual(EA.familiesOf(['times'], 'ej6'), ['xe']);
  assert.deepEqual(EA.familiesOf(['times'], ''), []);
});

test('F5g T007 · exam-own: la fila «A» sin nada no da errores; los errores, con la casilla y la línea («Fila n · id: …»)', () => {
  assert.equal(XO.untouched([XO.emptyRow('A')]), true);
  assert.equal(XO.untouched([{ id: 'A', duration: '4' }]), false);
  assert.equal(XO.hasAmb([{ id: 'A', a: '1' }]), true);
  assert.equal(XO.hasAmb([{ id: 'A', duration: '1' }]), false);
  const rows = [{ id: 'A', duration: '4' }, { id: 'b', duration: '2.5', links: 'A' }, { id: 'C', duration: '1', links: 'X' }, { id: '', duration: 'x' }];
  const p = EO.parse(rows);
  assert.deepEqual(p.errors.map((e) => [e.code, e.row]), [['badDuration', 1], ['unknownRef', 2], ['badDuration', 3], ['badId', 3]]);
  assert.deepEqual(XO.errorLines(p, rows, tES), [
    'Fila 2 · B: la duración tiene que ser un número entero de 0 a 99.',
    'Fila 3: «X» no es una actividad de la tabla.',
    'Fila 4: la duración tiene que ser un número entero de 0 a 99.',
    'Fila 4: el identificador debe tener de 1 a 4 letras o cifras.']);
  assert.deepEqual(XO.errorLines(p, rows, tEN)[0], 'Row 2 · B: the duration must be a whole number from 0 to 99.');
  assert.deepEqual(XO.fieldsOf({ code: 'badDuration' }), ['duration']);
  assert.deepEqual(XO.fieldsOf({ code: 'unknownRef' }), ['links']);
  assert.deepEqual(XO.fieldsOf({ code: 'duplicateId' }), ['id']);
  assert.deepEqual(XO.fieldsOf({ code: 'ambPartial' }, { a: '1', m: '', b: '3' }), ['m']);
  assert.deepEqual(XO.fieldsOf({ code: 'badAmb' }, { a: '1', m: 'x', b: '3' }), ['m']);
  assert.deepEqual(XO.fieldsOf({ code: 'ambOrder' }, { a: '3', m: '2', b: '5' }), ['a', 'm']);
  assert.deepEqual(XO.fieldsOf({ code: 'ambOrder' }, { a: '1', m: '6', b: '5' }), ['m', 'b']);
  assert.deepEqual(XO.fieldsOf({ code: 'ambOrder' }, { a: '7', m: '6', b: '5' }), ['a', 'm', 'b']);
  const amb = [{ id: 'A', a: '3', m: '2', b: '4' }, { id: 'B', a: '1', m: '', b: '2', links: 'A' }];
  assert.deepEqual(XO.errorLines(EO.parse(amb), amb, tES), ['Fila 1 · A: tiene que ser a ≤ m ≤ b.', 'Fila 2 · B: faltan a, m o b: si los escribes, van en todas las filas.']);
  const many = Array.from({ length: 17 }, (_, i) => ({ id: `A${i}`, duration: '1' }));
  assert.ok(XO.errorLines(EO.parse(many), many, tES).includes('Como mucho 16 actividades.'));
});

test('F5g T007 · exam-own: lo que no se carga dice por qué; las relaciones que sobran, con la notación elegida', () => {
  const rels = [{ from: 'A', to: 'B', type: 'SF', lag: 6 }, { from: 'A', to: 'C', type: 'FS', lag: -1 }, { from: 'C', to: 'D', type: 'FF', lag: 1.5 }, { from: 'D', to: 'E', type: 'SS', lag: 0 }];
  assert.equal(XO.relList(rels, 'en', numES), 'A → B (SF +6), A → C (FS −1), C → D (FF +1,5), D → E (SS)');
  assert.equal(XO.relList(rels, 'es', numES), 'A → B (CF +6), A → C (FC −1), C → D (FF +1,5), D → E (CC)');
  assert.deepEqual(XO.loadError({ error: 'rels', rels: rels.slice(0, 1) }, null, tES, 'en', numES),
    [null, 'El examen solo usa relaciones fin–comienzo sin desfase. Sobran: A → B (SF +6).']);
  assert.deepEqual(XO.loadError({ error: 'rels', rels: rels.slice(0, 1) }, 'r.xml', tES, 'en', numES),
    ['No se ha abierto r.xml.', 'El examen solo usa relaciones fin–comienzo sin desfase. Sobran: A → B (SF +6).']);
  for (const code of ['notLab', 'labView', 'uncKind', 'tooMany', 'badTable']) {
    for (const t of [tES, tEN]) assert.doesNotMatch(XO.loadError({ error: code }, null, t, 'en', numES)[1], /exam\.page/);
  }
  assert.deepEqual(XO.loadError({ error: 'xml', xml: 'badXml' }, 'p.mpp', tES, 'en', numES)[0], 'No se ha abierto p.mpp.');
  assert.match(XO.loadError({ error: 'xml', xml: 'badXml' }, 'p.mpp', tES, 'en', numES)[1], /\.mpp/);
  assert.deepEqual(XO.warnLines([{ code: 'names' }, { code: 'resDropped' }, { code: 'xml', xml: 'summary', ids: ['Fase 1'] }], tES), [
    'Los nombres de las actividades no salen en el examen: se han quitado.', 'Los recursos no se usan en el examen: se han quitado.',
    'Tareas de resumen descartadas (sus tareas se quedan): Fase 1.']);
  // Lo pegado o cargado: 16 filas y los topes de las casillas.
  const c = XO.clip(Array.from({ length: 20 }, (_, i) => ({ id: `A${i}`, duration: '1', links: 'x'.repeat(300) })).concat([{ id: '' }]));
  assert.equal(c.rows.length, 16);
  assert.equal(c.cut, 4);
  assert.equal(c.rows[0].links.length, 200);
});

test('F5g T007 · el modelo A con tabla propia sale con 3 actividades y con un suceso de 10 sucesoras (sin lo que pide Moodle)', () => {
  const tr = (k, p) => (k.startsWith('exam.') ? I.t('es', k, p) : IM.tr('es')(k, p));
  const ctx = { lang: 'es', nota: 'en', labels: IM.labels('en'), tr };
  const nine = 'ABCDEFGHI'.split('');
  const cases = [
    [[{ id: 'A', duration: '4' }, { id: 'B', duration: '3', links: 'A' }, { id: 'C', duration: '0', links: 'A, B' }], ['times', 'floats', 'succ', 'roy', 'pert']],
    [nine.map((id) => ({ id, duration: '2' })).concat([{ id: 'J', duration: '1', links: nine.join(', ') }]), ['times', 'floats', 'succ', 'pert']],
  ];
  for (const [own, parts] of cases) {
    const o = { parts, level: 'medium', seed: 1, models: 2, example: 'own', own, extras: { id: true, normal: true, grid: true, qr: true } };
    assert.equal(E.check(o).ok, true);
    const job = E.start(o, 0, ctx, []);
    while (!E.step(job, 1));
    const m = Object.assign({ letter: 'A' }, E.result(job));
    assert.equal(m.ok, true, JSON.stringify(m));
    const d = E.document(m, o, ctx);
    assert.equal(d.ok, true);
    assert.match(d.link, /cpm\.html#v=route&t=/);
  }
});
