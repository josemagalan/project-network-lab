'use strict';
// F6f: construcción de la red PERT poco a poco (A) y holguras con números (B, C).
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const C = require('../js/core/cpm.js');
const A = require('../js/core/aoa.js');
const U = require('../js/core/urlstate.js');
const Pr = require('../js/predict.js');
const N = require('../js/narrate.js');
const I = require('../js/i18n.js');

const load = (id) => { const ex = E.get(id); return P.parse(ex.rows, ex.mode, { structureOnly: !!ex.structureOnly }).project; };
const p6 = load('ej6');
const s6 = C.solve(p6);
const net6 = A.build(p6);
const fl = (f) => s6.trace.find((x) => x.kind === 'float' && x.float === f);
const ctx = (lang, nota) => ({ lang, nota, solution: s6, project: p6, unit: lang === 'es' ? 'días' : 'days', net: net6 });

test('F6f B1 · ejemplos del Ejercicio 6: HT B y D; HL C y A; HI G y F; HS G y F', () => {
  const got = Object.fromEntries(C.FLOATS.map((f) => [f, fl(f).examples.map((e) => `${e.act}:${e.kind}`)]));
  assert.deepEqual(got, { TF: ['B:zero', 'D:max'], FF: ['C:less', 'A:same'], IF: ['G:less', 'F:same'], SF: ['G:less', 'F:same'] });
  assert.deepEqual(fl('FF').ask, ['C.FF', 'A.FF']);
  assert.equal(C.floatShowcase(s6.floats), 'G');
});

test('F6f B1 · sin candidata falta el ejemplo; con la resta negativa, mejor esa', () => {
  // Todas críticas: un solo ejemplo de HT y ninguno de las demás.
  const allCrit = { A: { TF: 0, FF: 0, IF: 0, SF: 0 }, B: { TF: 0, FF: 0, IF: 0, SF: 0 } };
  const ex = C.floatExamples(allCrit, { A: 0, B: 0 }, () => true);
  assert.deepEqual(ex.TF.map((e) => e.kind), ['zero']);
  assert.deepEqual([ex.FF, ex.IF, ex.SF], [[], [], []]);
  // A → X → Y, B → Y, Z larga: la independiente de X sale de una resta negativa (5 − 8 − 1).
  const p = P.parse([{ id: 'A', duration: '1', links: '' }, { id: 'X', duration: '1', links: 'A' }, { id: 'B', duration: '5', links: '' },
    { id: 'Y', duration: '1', links: 'X, B' }, { id: 'Z', duration: '10', links: '' }], 'pred').project;
  const s = C.solve(p);
  assert.equal(s.rawIF.X, -4);
  const ifs = s.trace.find((x) => x.kind === 'float' && x.float === 'IF');
  assert.equal(ifs.examples[0].act, 'X');
  assert.equal(ifs.traps['X.IF'].negIF, -4);
  const note = N.narrate(ifs, { lang: 'es', nota: 'es', solution: s, project: p, unit: 'días' }).examples[0].note;
  assert.match(note, /La resta da −4; como nunca es negativa, vale 0\./);
  const floatShow = C.floatShowcase({ A: { TF: 0, FF: 0, IF: 0, SF: 0 }, B: { TF: 2, FF: 2, IF: 2, SF: 2 } });
  assert.equal(floatShow, 'B', 'sin diferencias, la primera no crítica');
});

test('F6f B1 · narración: la línea con nombres y números y su frase, en las dos notaciones e idiomas', () => {
  const es = N.narrate(fl('FF'), ctx('es', 'es'));
  assert.equal(es.exHead, 'Por ejemplo:');
  assert.equal(es.examples[0].line, 'HL(C) = tᵢ(G) − tᵢ(C) − d(C) = 3 − 0 − 2 = 1');
  assert.equal(es.examples[0].note, 'Puede retrasarse 3 sin retrasar el proyecto, pero solo 1 sin retrasar a G.');
  const en = N.narrate(fl('FF'), ctx('en', 'en'));
  assert.equal(en.examples[0].line, 'FF(C) = ES(G) − ES(C) − d(C) = 3 − 0 − 2 = 1');
  const ifl = N.narrate(fl('IF'), ctx('es', 'es')).examples[0].line;
  assert.equal(ifl, 'HI(G) = máx(0, tᵢ(I) − máx { fᵢ*(B), fᵢ*(C) } − d(G)) = máx(0, 7 − máx { 3, 5 } − 2) = 0');
  assert.equal(N.narrate(fl('TF'), ctx('es', 'es')).examples[1].note, 'D puede retrasarse 4 días sin retrasar el proyecto.');
  assert.match(N.narrate(fl('SF'), ctx('en', 'en')).examples[0].note, /^If B and C finish as late as possible/);
  // Al predecir: qué se calcula, sin ejemplos.
  const hid = N.narrate(fl('FF'), Object.assign(ctx('en', 'en'), { hide: true }));
  assert.match(hid.text, /Work out the free float of C and A\.$/);
  assert.equal(hid.examples, undefined);
});

test('F6f B1 · «todas valen lo mismo» cuando no hay ejemplo', () => {
  const step = { kind: 'float', float: 'IF', reveals: [], examples: [] };
  assert.equal(N.narrate(step, ctx('es', 'es')).exHead, 'En este proyecto todas valen lo mismo que la holgura libre.');
  assert.equal(N.narrate(step, ctx('en', 'en')).exHead, 'In this project they all equal the free float.');
});

test('F6f B2 · desglose: solo las holguras reveladas, cada una con su cálculo', () => {
  const rev = new Map([['G.TF', 2], ['G.FF', 2]]);
  assert.deepEqual(N.floatBreakdown('G', ctx('es', 'es'), rev), ['HT(G) = fᵢ*(G) − tᵢ(G) − d(G) = 7 − 3 − 2 = 2', 'HL(G) = tᵢ(I) − tᵢ(G) − d(G) = 7 − 3 − 2 = 2']);
  assert.deepEqual(N.floatBreakdown('G', ctx('es', 'es'), new Map()), []);
  assert.deepEqual(N.floatBreakdown('@S', ctx('es', 'es'), rev), []);
});

test('F6f B3 · predicción: solo las del ejemplo, dos intentos y el diagnóstico del error típico', () => {
  const st = fl('FF');
  assert.equal(Pr.retries(st), true);
  const r = Pr.check(st, new Map([['C.FF', '3'], ['A.FF', '1']]));
  assert.deepEqual(Object.fromEntries(r), { 'C.FF': 'wrong', 'A.FF': 'ok' }, 'no corrige las que no pregunta');
  assert.equal(Pr.diagnose(st, new Map([['C.FF', '3'], ['A.FF', '1']])).get('C.FF'), 'asTF');
  assert.equal(Pr.diagnose(st, new Map([['C.FF', '2'], ['A.FF', '3']])).get('C.FF'), 'offByOne');
  assert.equal(Pr.diagnose(st, new Map([['C.FF', '1'], ['A.FF', '3']])).get('A.FF'), 'noDur');
  const ifs = fl('IF');
  assert.equal(Pr.diagnose(ifs, new Map([['G.IF', '2'], ['F.IF', '1']])).get('G.IF'), 'asTF', 'HT = HL = 2: manda la primera');
  const sfs = fl('SF');
  assert.equal(Pr.diagnose(sfs, new Map([['G.SF', '9'], ['F.SF', '1']])).get('G.SF'), undefined, 'sin error típico');
  // «Mostrar la solución» pone todas las respuestas.
  assert.equal(Pr.answersOf(st, String).get('K.FF'), '0');
});

test('F6f B4 · el camino crítico se pregunta: casillas, dos intentos y qué falta o sobra', () => {
  const cr = s6.trace.find((x) => x.kind === 'critical');
  assert.deepEqual(cr.acts, ['B', 'E', 'I', 'J', 'K']);
  assert.equal(Pr.hasPrediction(cr), true);
  assert.equal(Pr.retries(cr), true);
  const given = new Map([[Pr.CRIT_ACTS, new Set(['B', 'E', 'I', 'C'])]]);
  assert.equal(Pr.check(cr, given).get(Pr.CRIT_ACTS), 'wrong');
  assert.deepEqual(Pr.critDiff(cr, given), { missing: ['J', 'K'], extra: ['C'] });
  assert.equal(Pr.check(cr, new Map([[Pr.CRIT_ACTS, new Set(cr.acts)]])).get(Pr.CRIT_ACTS), 'ok');
  assert.equal(Pr.check(cr, new Map()).get(Pr.CRIT_ACTS), 'empty');
  assert.deepEqual([...Pr.answersOf(cr).get(Pr.CRIT_ACTS)], cr.acts);
  assert.equal(Pr.diagnose(cr, given).size, 0);
  assert.equal(N.narrate(cr, Object.assign(ctx('es', 'es'), { hide: true })).text, 'Marca las actividades críticas: las que no pueden retrasarse nada.');
});

test('F6f A2 · la traza PERT por reglas: colocar en dos pasos (28 pasos con el Ejercicio 6)', () => {
  const kinds = net6.trace.map((x) => x.kind);
  assert.equal(kinds.length, 28);
  assert.deepEqual(kinds.slice(0, 8), ['succTable', 'ruleEqual', 'ruleContained', 'ruleShared', 'placeEvents', 'placeActs', 'number', 'eventForward']);
  const c = ctx('es', 'es');
  assert.equal(N.narrate(net6.trace[4], c).text, 'Cada conjunto de posteriores distinto es un suceso, más el inicial y el final: 9 sucesos. Cada uno lleva al lado su conjunto. Las ficticias de las reglas ya los unen.');
  assert.match(N.narrate(net6.trace[5], c).text, /Ficticias de la red: 3\.$/);
  assert.equal(N.narrate(net6.trace[4], Object.assign({}, c, { net: Object.assign({}, net6, { dummies: [] }) })).text.endsWith('Esta red no necesita ficticias.'), true);
});

test('F6f A1 · las ficticias de cada regla con su origen y su destino', () => {
  const c = ctx('es', 'es');
  const st = net6.trace.find((x) => x.kind === 'ruleContained');
  assert.deepEqual(N.ruleDummies(st, c).map((x) => x.text), [
    'F1: del suceso de { E, F, G } al suceso de { E }. Representa B → E.',
    'F2: del suceso de { E, F, G } al suceso de { G }. Representa B → G.',
    'F3: del suceso de { H, I } al suceso de { I }. Representa E → I y F → I.']);
  assert.equal(N.ruleDummies(net6.trace.find((x) => x.kind === 'ruleShared'), c).every((x) => !x.current), true, 'las de antes, sin current');
  // Una ficticia de identidad (Ejercicio 7): sin precedencia, del final de una actividad.
  const p7 = load('ej7');
  const n7 = A.build(p7);
  const eq = N.ruleDummies(n7.trace.find((x) => x.kind === 'ruleEqual'), { lang: 'en', net: n7 });
  assert.equal(eq[0].text, 'F1: from the end of I to the end event. It separates G and I, which would go from the same event to the same event.');
  assert.equal(N.eventSet('es', n7.events.find((e) => e.kind === 'identity'), n7), 'fin de I');
  assert.equal(N.eventSet('es', n7.events.find((e) => e.kind === 'start'), n7), '');
  assert.equal(N.eventSet('es', net6.events[1], net6), '{ E, F, G }');
  assert.deepEqual(N.ruleDummies(net6.trace[0], c), []);
});

test('F6f C1, C3 · PERT: un ejemplo con sus cuatro holguras y el camino crítico preguntado', () => {
  const st = net6.trace.find((x) => x.kind === 'floats');
  assert.equal(st.example, 'G');
  assert.deepEqual(st.ask, ['G.TF', 'G.FF', 'G.IF', 'G.SF']);
  const n = N.narrate(st, ctx('es', 'es'));
  assert.equal(n.exHead, 'Por ejemplo, G, como en la red ROY:');
  assert.equal(n.examples.length, 4);
  assert.match(N.narrate(st, Object.assign(ctx('es', 'es'), { hide: true })).text, /Calcula las cuatro holguras de G\.$/);
  const r = Pr.check(st, new Map([['G.TF', '2'], ['G.FF', '2'], ['G.IF', '0'], ['G.SF', '0']]));
  assert.equal(r.size, 4);
  assert.equal([...r.values()].every((v) => v === 'ok'), true);
  assert.equal(Pr.diagnose(st, new Map([['G.TF', '2'], ['G.FF', '2'], ['G.IF', '2'], ['G.SF', '0']])).get('G.IF'), 'asTF');
  assert.deepEqual(net6.trace[net6.trace.length - 1].acts, ['B', 'E', 'I', 'J', 'K']);
});

test('F6f A4 · los enlaces nuevos de la PERT llevan rl=2; los de la ROY, rl=1', () => {
  const st = Object.assign(U.defaults(), { v: 'route', ex: 'ej6', step: 9, graph: 'aoa' });
  assert.match(U.encode(st), /[#&]rl=2(&|$)/);
  assert.match(U.encode(Object.assign({}, st, { graph: 'aon' })), /[#&]rl=1(&|$)/);
});

test('F6f · textos nuevos en los dos idiomas', () => {
  for (const lang of I.languages) {
    const d = I.dict[lang];
    for (const k of ['head', 'allSame', 'tfZero', 'tfMax', 'ffLess', 'ffSame', 'ifLess', 'ifLessOne', 'ifNeg', 'ifSame', 'sfLess', 'sfLessOne', 'sfSame', 'pert']) assert.ok(d.floatEx[k], `${lang}.floatEx.${k}`);
    for (const k of ['floatHidden', 'floatHiddenPert', 'critHidden']) assert.ok(d[k], `${lang}.${k}`);
    for (const k of ['asTF', 'asFF', 'negIF', 'noDur']) assert.ok(d.predict.diag[k], `${lang}.predict.diag.${k}`);
    for (const k of ['critActs', 'notCrit', 'missedCrit']) assert.ok(d.predict[k], `${lang}.predict.${k}`);
    for (const k of ['ruleDummiesHead', 'ruleDummy', 'ruleDummyEqual', 'evShortIdentity', 'progCardTitle', 'progCardText', 'progCardLink']) assert.ok(d.pertNarr[k], `${lang}.pertNarr.${k}`);
    for (const k of ['set', 'start', 'end', 'identity']) { assert.ok(d.pertNarr.evFrom[k]); assert.ok(d.pertNarr.evTo[k]); }
    assert.ok(d.view.succSetHint && d.view.floatHint && d.sel.floatsHead && d.sel.floatsSelect);
  }
});

// ---------- Revisión de nivel 1 ----------

test('F6f revisión F1 · un paso de holgura sin ejemplo no tiene predicción (A → B → C)', () => {
  const p = P.parse([{ id: 'A', duration: '1', links: '' }, { id: 'B', duration: '1', links: 'A' }, { id: 'C', duration: '1', links: 'B' }], 'pred').project;
  const s = C.solve(p);
  for (const f of ['FF', 'IF', 'SF']) {
    const st = s.trace.find((x) => x.kind === 'float' && x.float === f);
    assert.deepEqual(st.ask, [], f);
    assert.equal(Pr.hasPrediction(st), false, f);
  }
  assert.equal(Pr.hasPrediction(s.trace.find((x) => x.kind === 'float' && x.float === 'TF')), true);
});

test('F6f revisión F3, F11 · con una sola predecesora, en singular; sin unidad, sin espacio doble', () => {
  const ex = E.get('roy10');
  const p = P.parse(ex.rows, ex.mode).project;
  const s = C.solve(p);
  const st = s.trace.find((x) => x.kind === 'float' && x.float === 'IF');
  assert.equal(N.narrate(st, { lang: 'es', nota: 'es', solution: s, project: p, unit: 'días' }).examples[0].note, 'Si E termina lo más tarde posible, le quedan 0 sin mover a ninguna sucesora.');
  assert.match(N.narrate(st, { lang: 'en', nota: 'en', solution: s, project: p, unit: 'days' }).examples[0].note, /^If E finishes as late as possible/);
  const tf = N.narrate(fl('TF'), Object.assign(ctx('es', 'es'), { unit: '' })).examples[1].note;
  assert.equal(tf, 'D puede retrasarse 4 sin retrasar el proyecto.');
});
