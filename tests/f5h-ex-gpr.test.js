'use strict';
// F5h · T007 (spec f5h-ejercicios-desfases, AC1, AC5–AC10 y AC11; plan P4–P6, notas A1, A2, A4 y A5): la parte sin DOM
// del tipo «Desfases» de «Ejercicios» (js/ex-gpr.js), su estado en el enlace (xk=lag, ga) y en el reductor, y la huella de
// los demás tipos y de los enlaces de hoy.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const X = require('../js/ex-gpr.js');
const EX = require('../js/ex.js');
const GR = require('../js/core/gprgrade.js');
const GG = require('../js/core/gprgen.js');
const U = require('../js/core/urlstate.js');
const S = require('../js/store.js');
const I = require('../js/i18n.js');

/** Un ejercicio a mano (las filas de la tabla propia de «Desfases»). */
const own = (rows) => ({ ok: true, gen: { ok: true, sd: 1, sdUsed: 1, rows }, S: GR.solve(rows) });
// El ejemplo de los textos aprobados (T004): B → D CC+2 con tᵢ(B) = 3 y C → D con fᵢ(C) = 8. F empieza con un adelanto.
const ROWS = [{ id: 'A', duration: '3', links: '' }, { id: 'B', duration: '2', links: 'A' }, { id: 'C', duration: '8', links: '' },
  { id: 'D', duration: '4', links: 'B SS+2, C' }, { id: 'F', duration: '1', links: 'A SS-2' }];
/** Lo escrito con la solución (todo bien), como ga. */
function solvedGa(ex) {
  const { gp, sol } = ex.S;
  let ga = null;
  for (const a of gp.activities) for (const f of GR.FIELDS) ga = X.setField(ga, `${a.id}.${f}`, String(f in sol.times[a.id] ? sol.times[a.id][f] : sol.floats[a.id][f]));
  ga = X.setField(ga, 'dur', String(sol.duration));
  for (const id of sol.critical) { ga = X.setCrit(ga, ex, id, true); if (sol.classes[id] && sol.classes[id].cls) ga = X.setCls(ga, id, sol.classes[id].cls); }
  for (const k of sol.critRels) ga = X.setRel(ga, k, true);
  return ga;
}

test('F5h ex-gpr · el tipo en «Ejercicios»: KINDS, hasWork con ga y el nivel sin «Personalizar» (AC1)', () => {
  assert.deepEqual(EX.KINDS, ['calc', 'roy', 'pert', 'det', 'tcl', 'mc', 'lag']);
  assert.equal(EX.kindReady.lag, true);
  assert.equal(EX.kindOf({ xk: 'lag' }), 'lag');
  assert.equal(EX.hasWork({ xk: 'lag', ga: null }), false);
  assert.equal(EX.hasWork({ xk: 'lag', ga: { 'A.ES': '0' } }), true);
  assert.equal(I.t('es', 'ex.kind.lag'), 'Desfases');
  assert.equal(I.t('en', 'ex.kind.lag'), 'Lags');
  assert.deepEqual(['easy', 'medium', 'hard', 'custom', undefined].map((lv) => X.levelOf({ lv })), ['easy', 'medium', 'hard', 'medium', 'medium']);
  assert.equal(X.levelText('hard', 'es', 'es'), '9–10 actividades · las cuatro relaciones · desfases de −3 a 5 · un par con dos relaciones');
  assert.equal(X.levelText('easy', 'en', 'en'), '5–6 activities · FS and SS · lags from 0 to 5');
  assert.equal(X.levelText('medium', 'es', 'es'), '7–8 actividades · FC, CC, FF y CF · desfases de 0 a 5');
});

test('F5h ex-gpr · el ejercicio es el de core/gprgen con la semilla, y el aviso de la semilla usada (AC2, AC3; P-B)', () => {
  for (const lv of ['easy', 'medium', 'hard']) {
    for (const sd of [1, 2, 3, 77, 999999]) {
      const ex = X.exercise({ lv, sd });
      const gen = GG.generate(lv, sd);
      assert.ok(ex.ok);
      assert.deepEqual(ex.gen, gen);
      assert.deepEqual(ex.S, GR.solve(gen.rows));
      assert.equal(X.exercise({ lv, sd }), ex, 'en caché');
      assert.equal(X.movedText(ex, 'es'), gen.sdUsed === sd ? '' : `Se usa la tabla de la semilla ${gen.sdUsed}: la de la semilla ${sd} no sirve para este ejercicio.`);
    }
  }
  let sd = 1;
  while (GG.generate('hard', sd).sdUsed === sd) sd++;
  assert.match(X.movedText(X.exercise({ lv: 'hard', sd }), 'en'), new RegExp(`^The table of seed ${GG.generate('hard', sd).sdUsed} is used: the one of seed ${sd} `));
  assert.equal(X.exercise({ lv: 'easy', sd: null }).ok, false);
});

test('F5h ex-gpr · lo escrito (ga): casillas, críticas en el orden de la tabla, relaciones por índice y la clase por su número', () => {
  const ex = own(ROWS);
  let ga = X.setField(null, 'A.ES', '0');
  ga = X.setField(ga, 'D.ES', '12345678901');
  assert.equal(ga['D.ES'], '12345678', 'con el tope del enlace');
  assert.equal(X.setField({ 'A.ES': '0' }, 'A.ES', ''), null, 'vaciar la última casilla deja ga vacío');
  ga = X.setCrit(ga, ex, 'D', true);
  ga = X.setCrit(ga, ex, 'C', true);
  assert.deepEqual(ga.crit, ['C', 'D']);
  ga = X.setRel(ga, 2, true); ga = X.setRel(ga, 0, true); ga = X.setRel(ga, 2, true);
  assert.deepEqual(ga.rels, ['0', '2']);
  ga = X.setCls(ga, 'D', 'decReverse');
  assert.equal(ga['D.cls'], '5');
  ga = X.setCls(ga, 'C', 'nada');
  assert.equal('C.cls' in ga, false);
  ga = X.setCrit(ga, ex, 'D', false);
  assert.equal(ga['D.cls'], '5', 'desmarcar no borra la clase elegida');
  const a = X.answers(Object.assign({}, ga, { 'B.cls': '9', 'x.y': 'z' }));
  assert.deepEqual(a, { act: { A: { ES: '0' }, D: { ES: '12345678' } }, dur: '', crit: ['C'], rels: [0, 2], cls: { D: 'decReverse' } });
  // En el enlace y de vuelta, igual; con xk=lag y nada más.
  const s = Object.assign(U.defaults(), { v: 'ex', xk: 'lag', sd: 41, lv: 'hard', ga, xm: 'exam', xd: 1 });
  const hash = U.encode(s);
  assert.match(hash, /&xk=lag&/);
  assert.match(hash, /&ga=/);
  const back = U.decode(hash);
  assert.equal(back.warning, undefined);
  assert.deepEqual(back.state.ga, ga);
  assert.deepEqual([back.state.xk, back.state.sd, back.state.lv, back.state.xm, back.state.xd], ['lag', 41, 'hard', 'exam', 1]);
  assert.doesNotMatch(U.encode(Object.assign({}, s, { xk: 'tcl' })), /ga=/, 'ga solo con xk=lag');
  assert.equal(U.decode(hash.replace('xk=lag', 'xk=tcl')).state.ga, null);
  assert.equal(U.decode(hash.replace(/ga=[^&]*/, 'ga=A.QQ:1')).warning, 'malformed');
  // Una casilla con coma y con «%» se guarda tal cual.
  const odd = X.setField(X.setField(null, 'A.ES', '1,5'), 'B.EF', '7%');
  assert.deepEqual(U.decode(U.encode(Object.assign({}, s, { ga: odd }))).state.ga, odd);
  // «Personalizar» no existe en este tipo: un enlace con lv=custom abre la media.
  const c = U.decode(U.encode(Object.assign({}, s, { xk: 'calc', lv: 'custom', gp: { n: [6, 8], pred: 1.5, dummies: null, critical: [1, 2], dmax: 9 } })).replace('lv=custom', 'lv=custom&xk=lag'));
  assert.deepEqual([c.state.lv, c.state.gp, c.warning], ['medium', null, 'malformed']);
  // Con 10 actividades todo escrito, el enlace cabe de sobra (plan, riesgos).
  const big = X.exercise({ lv: 'hard', sd: 3 });
  const full = X.setField(solvedGa(big), 'A.ES', '−12,25');
  assert.ok(U.encode(Object.assign({}, s, { sd: 3, ga: full })).length < 2000);
});

test('F5h ex-gpr · el reductor: ga solo hasta entregar; otro ejercicio lo borra; «Desfases» sin «Personalizar»', () => {
  const base = Object.assign(U.defaults(), { v: 'ex', xk: 'lag', sd: 5, lv: 'easy' });
  let s = S.reduce(base, { type: 'ga', value: { 'A.ES': '0', crit: ['A'] } }, 10);
  assert.deepEqual(s.ga, { 'A.ES': '0', crit: ['A'] });
  assert.equal(S.reduce(s, { type: 'ga', value: { 'A.QQ': '0' } }, 10).ga, s.ga, 'lo que no vale no cambia nada');
  assert.equal(S.reduce(s, { type: 'ga', value: null }, 10).ga, null);
  const done = Object.assign({}, s, { xm: 'exam', xd: 1 });
  assert.equal(S.reduce(done, { type: 'ga', value: { 'A.ES': '9' } }, 10).ga, s.ga, 'entregada, no cambia');
  const next = S.reduce(s, { type: 'ex', sd: 6, lv: 'easy', xk: 'lag' }, 10);
  assert.deepEqual([next.ga, next.sd, next.xk], [null, 6, 'lag']);
  const cust = S.reduce(Object.assign({}, base, { xk: 'calc' }), { type: 'ex', xk: 'lag', lv: 'custom', gp: { n: [6, 8], pred: 1.5, dummies: null, critical: [1, 2], dmax: 9 } }, 10);
  assert.deepEqual([cust.xk, cust.lv, cust.gp], ['lag', 'medium', null]);
});

test('F5h ex-gpr · todo bien con la solución en 90 ejercicios; las etiquetas de las casillas (AC4)', () => {
  for (const lv of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 30; sd++) {
      const ex = X.exercise({ lv, sd });
      const g = X.grade(ex, solvedGa(ex));
      assert.equal(g.score.pct, 100, `${lv} ${sd}`);
      for (const k of Object.keys(g.cells)) assert.deepEqual(X.explain(ex, solvedGa(ex), g, k, 'es', 'es').length, k.endsWith('.cls') ? 1 : 0, `${lv} ${sd} ${k}`);
    }
  }
  const ex = own(ROWS);
  assert.equal(X.label('D.ES', ex, 'es', 'es'), 'tᵢ de D');
  assert.equal(X.label('D.FF', ex, 'en', 'en'), 'FF of D');
  assert.equal(X.label('dur', ex, 'es', 'es'), 'duración del proyecto');
  assert.equal(X.label('D.crit', ex, 'es', 'es'), 'Crítica de D');
  assert.equal(X.label('r1.crit', ex, 'es', 'es'), 'relación B → D CC+2');
  assert.equal(X.label('r2.crit', ex, 'en', 'en'), 'relationship C → D FS');
  assert.equal(X.label('D.cls', ex, 'en', 'es'), 'class of D');
});

test('F5h ex-gpr · las explicaciones escritas a mano: términos con el que manda, error consecuente con su origen, la duración y el adelanto (AC6, AC7)', () => {
  const ex = own(ROWS);
  const ok = solvedGa(ex);
  const why = (ga, key, lang = 'es', nota = 'es') => X.explainText(ex, ga, X.grade(ex, ga), key, lang, nota);
  // El ejemplo de los textos aprobados.
  assert.equal(why(X.setField(ok, 'D.ES', '7'), 'D.ES'), ['Has escrito 7. Con tus datos esperaba 8: tᵢ(D) = máx(0; 5; 8) = 8.', 'tᵢ(D) es el mayor de estos términos:',
    '· Inicio del proyecto: 0', '· B → D CC+2: tᵢ(B) + 2 = 3 + 2 = 5', '· C → D FC: fᵢ(C) = 8 ← manda'].join('\n'));
  assert.equal(why(X.setField(ok, 'D.ES', '7'), 'D.ES', 'en', 'en'), ['You wrote 7. With your data I expected 8: ES(D) = max(0; 5; 8) = 8.', 'ES(D) is the largest of these terms:',
    '· Project start: 0', '· B → D SS+2: ES(B) + 2 = 3 + 2 = 5', '· C → D FS: EF(C) = 8 ← governs'].join('\n'));
  // Un fᵢ(C) mal y tᵢ(D) con él: error consecuente que empieza en fᵢ(C) (opción A de T004).
  const carried = X.setField(X.setField(ok, 'C.EF', '9'), 'D.ES', '9');
  const g = X.grade(ex, carried);
  assert.deepEqual([g.cells['C.EF'].state, g.cells['D.ES'].state], ['wrong', 'carried']);
  assert.equal(why(carried, 'C.EF'), 'Has escrito 9. Con tus datos esperaba 8: fᵢ(C) = tᵢ(C) + d(C) = 0 + 8 = 8.');
  assert.equal(why(carried, 'D.ES').split('\n')[0], 'Has escrito 9, que sale bien de tus datos: tᵢ(D) = máx(0; 5; 9) = 9. No coincide con la solución porque arrastra un error anterior (empieza en fᵢ de C): no se penaliza.');
  assert.equal(why(carried, 'D.ES').split('\n')[4], '· C → D FC: fᵢ(C) = 9 ← manda');
  // El adelanto: las relaciones dan menos de 0 y manda el inicio.
  assert.equal(why(X.setField(ok, 'F.ES', '1'), 'F.ES'), ['Has escrito 1. Con tus datos esperaba 0: tᵢ(F) = máx(0; −2) = 0.', 'tᵢ(F) es el mayor de estos términos:',
    '· Inicio del proyecto: 0 ← manda', '· A → F CC-2: tᵢ(A) − 2 = 0 − 2 = −2',
    'Las relaciones dan menos de 0, y ninguna actividad empieza antes que el proyecto: manda el inicio.'].join('\n'));
  // Hacia atrás y la holgura libre, con el fin del proyecto.
  assert.equal(why(X.setField(ok, 'B.LS', '3'), 'B.LS'), ['Has escrito 3. Con tus datos esperaba 6: tᵢ*(B) = mín(10; 6) = 6.', 'tᵢ*(B) es el menor de estos términos:',
    '· Fin del proyecto: T − d(B) = 12 − 2 = 10', '· B → D CC+2: tᵢ*(D) − 2 = 8 − 2 = 6 ← manda'].join('\n'));
  assert.equal(why(X.setField(ok, 'A.FF', '3'), 'A.FF'), ['Has escrito 3. Con tus datos esperaba 0: HL(A) = mín(9; 0; 2) = 0.',
    'HL(A) es el menor de estos términos: lo que le sobra a cada relación que sale y lo que queda hasta el fin del proyecto.',
    '· Fin del proyecto: T − fᵢ(A) = 12 − 3 = 9', '· A → B FC: tᵢ(B) − fᵢ(A) = 3 − 3 = 0 ← manda', '· A → F CC-2: tᵢ(F) − tᵢ(A) + 2 = 0 − 0 + 2 = 2'].join('\n'));
  assert.equal(why(X.setField(ok, 'D.FF', '1'), 'D.FF').split('\n')[0], 'Has escrito 1. Con tus datos esperaba 0: HL(D) = T − fᵢ(D) = 12 − 12 = 0.', 'un solo término, con su cuenta');
  // fᵢ*, HT (también como fᵢ* − fᵢ) y la duración.
  assert.equal(why(X.setField(ok, 'B.LF', '9'), 'B.LF'), 'Has escrito 9. Con tus datos esperaba 8: fᵢ*(B) = tᵢ*(B) + d(B) = 6 + 2 = 8.');
  assert.equal(why(X.setField(ok, 'B.TF', '4'), 'B.TF'), 'Has escrito 4. Con tus datos esperaba 3: HT(B) = tᵢ*(B) − tᵢ(B) = 6 − 3 = 3.');
  // tᵢ*(B) = 7 y fᵢ*(B) = 10, las dos mal; HT(B) = 5 solo sale como fᵢ* − fᵢ (con tᵢ* − tᵢ daría 4).
  const lf = X.setField(X.setField(X.setField(ok, 'B.LS', '7'), 'B.LF', '10'), 'B.TF', '5');
  assert.equal(why(lf, 'B.TF'), 'Has escrito 5, que sale bien de tus datos: HT(B) = fᵢ*(B) − fᵢ(B) = 10 − 5 = 5. No coincide con la solución porque arrastra un error anterior (empieza en fᵢ* de B): no se penaliza.');
  assert.equal(why(X.setField(ok, 'dur', '11'), 'dur'), ['Has escrito 11. Con tus datos esperaba 12: T = máx(fᵢ(A); fᵢ(B); fᵢ(C); fᵢ(D); fᵢ(F)) = máx(3; 5; 8; 12; 1) = 12.',
    'T es el mayor fᵢ de todas las actividades, no solo de las finales: con CC o CF, una sucesora puede acabar antes que su predecesora.'].join('\n'));
  // Vacía y no numérica.
  assert.equal(why(X.setField(ok, 'B.EF', ''), 'B.EF'), I.t('es', 'ex.explain.blank'));
  assert.equal(why(X.setField(ok, 'B.EF', 'x5 '), 'B.EF'), '«x5» no es un número: escribe una cifra con coma o punto decimal.');
});

test('F5h ex-gpr · las explicaciones de las actividades y relaciones críticas y de la clase (AC6, AC7; A1)', () => {
  const ex = own(ROWS);
  const { sol } = ex.S;
  assert.deepEqual([sol.critical, sol.critRels, sol.duration], [['C', 'D'], [2], 12]);
  const ok = solvedGa(ex);
  const why = (ga, key, lang = 'es', nota = 'es') => X.explainText(ex, ga, X.grade(ex, ga), key, lang, nota);
  const def = 'Una relación es crítica si une dos actividades críticas y manda: su término da el tᵢ de la sucesora.';
  assert.equal(why(X.setRel(ok, 2, false), 'r2.crit'), `No marcaste C → D FC, pero une dos actividades críticas y manda: fᵢ(C) = 8, que es tu tᵢ(D).\n${def}`);
  assert.equal(why(X.setRel(ok, 1, true), 'r1.crit'), `Marcaste B → D CC+2, pero con tus holguras B no es crítica (HT = 3).\n${def}`);
  const notGov = X.setRel(X.setField(ok, 'B.TF', '0'), 1, true);
  assert.equal(why(notGov, 'r1.crit'), `Marcaste B → D CC+2, pero no manda: con tus datos da 5, y tu tᵢ(D) es 8.\n${def}`);
  assert.equal(why(notGov, 'r1.crit', 'en', 'en'), 'You checked B → D SS+2, but it does not govern: with your data it gives 5, and your ES(D) is 8.\nA relationship is critical if it joins two critical activities and governs: its term gives the ES of the successor.');
  // Con una HT de C mal (y C sin marcar), la relación C → D sin marcar cuadra con sus datos: error consecuente.
  const rc = X.setRel(X.setCrit(X.setField(ok, 'C.TF', '1'), ex, 'C', false), 2, false);
  assert.equal(X.grade(ex, rc).cells['r2.crit'].state, 'carried');
  assert.equal(why(rc, 'r2.crit'), 'Tu marca en C → D FC cuadra con tus tiempos y tus holguras. No coincide con la solución porque arrastra un error anterior (empieza en HT de C): no se penaliza.');
  assert.equal(why(rc, 'C.crit'), I.t('es', 'ex.explain.critCarried', { a: 'C', tf: 'HT', v: '1' }));
  assert.equal(why(X.setCrit(ok, ex, 'A', true), 'A.crit'), I.t('es', 'ex.explain.critMarked', { a: 'A', tf: 'HT', v: '3' }));
  // La clase: solo con la solución y solo en las críticas de verdad.
  const cls = sol.classes.D.cls;
  const e = X.EFF[cls];
  const p = { a: 'D', cls: I.t('es', `xgp.cls.${cls}`), up: I.t('es', `xgp.eff.${e[0]}`), down: I.t('es', `xgp.eff.${e[1]}`) };
  assert.equal(why(ok, 'D.cls'), I.t('es', 'xgp.clsX.ok', p));
  const other = cls === 'neutral' ? 'normal' : 'neutral';
  assert.equal(why(X.setCls(ok, 'D', other), 'D.cls'), I.t('es', 'xgp.clsX.wrong', Object.assign({ got: I.t('es', `xgp.cls.${other}`) }, p)));
  assert.equal(why(X.setCls(ok, 'D', null), 'D.cls'), I.t('es', 'xgp.clsX.blank', p));
  assert.equal(why(X.setCrit(ok, ex, 'D', false), 'D.cls'), I.t('es', 'xgp.clsX.unmarked', p));
  assert.equal(X.grade(ex, X.setCls(X.setCrit(ok, ex, 'A', true), 'A', 'normal')).cells['A.cls'], undefined, 'A no es crítica: su clase no se corrige');
});

test('F5h ex-gpr · «Ver la solución paso a paso»: la pestaña «Desfases» con la misma tabla en el paso 1 (AC9; A2)', () => {
  const ex = X.exercise({ lv: 'hard', sd: 12 });
  const hash = X.gprHash(ex, { lang: 'en', nota: 'es' });
  const st = U.decode(hash).state;
  assert.deepEqual([st.v, st.qe, st.step, st.lang, st.nota], ['gpr', 'own', 1, 'en', 'es']);
  assert.deepEqual(st.qt.map((r) => [r.id, r.duration, r.links]), ex.gen.rows.map((r) => [r.id, r.duration, r.links]));
  assert.deepEqual(GR.solve(st.qt).sol, ex.S.sol, 'la misma solución (AC4)');
});

test('F5h ex-gpr · la nota y el recuento con los textos de «Ejercicios»', () => {
  const ex = own(ROWS);
  const g = X.grade(ex, X.setField(X.setField(solvedGa(ex), 'C.EF', '9'), 'D.ES', '9'));
  assert.equal(X.scoreText(g, 'es'), `Nota: ${String(g.score.pct).replace('.', ',')} % (${g.score.got} de ${g.score.total})`);
  assert.equal(X.countText(g, 'es').split(' · ')[0], '1 incorrecta');
  assert.match(X.countText(g, 'en'), /^1 wrong · \d+ with an error carried forward$/);
});

test('F5h ex-gpr · A5 y AC11: los ejercicios de Cálculo, TCL y Montecarlo y los enlaces de hoy, iguales que antes (huellas tomadas antes del cambio)', () => {
  const R = path.join(__dirname, '..');
  const GEN = require(path.join(R, 'js/core/generator.js'));
  const PG = require(path.join(R, 'js/core/probgen.js'));
  const out = [];
  for (const lv of ['easy', 'medium', 'hard']) {
    for (const sd of [1, 7, 2026, 31415]) {
      out.push(GEN.generate(sd, GEN.LEVELS[lv]));
      for (const [kind, o] of [['tcl', {}], ['tcl', { route: true }], ['read', {}], ['disc', {}], ['rep', {}]]) { const j = PG.start(kind, sd, lv, o); PG.step(j, {}); out.push([kind, o, PG.result(j)]); }
    }
  }
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(out)).digest('hex'), '8372162c76528fb03a91a2d92b777506108796fc3c69274110fab3331e98cc32');
  const D = U.defaults();
  const states = [
    { v: 'ex', sd: 12, lv: 'hard' }, { v: 'ex', sd: 3, xk: 'tcl', xo: 1, pa: { mu: '12', path: ['A', 'C'] } }, { v: 'ex', sd: 3, xk: 'mc', mv: 'rep', xm: 'exam', xd: 1 },
    { v: 'ex', sd: 9, xk: 'det', dg: 'aoa' }, { v: 'ex', sd: 5, lv: 'custom', gp: { n: [6, 8], pred: 1.5, dummies: null, critical: [1, 2], dmax: 9 } },
    { v: 'gpr', qe: 'own', qt: [{ id: 'A', duration: '3', links: '', name: '' }, { id: 'B', duration: '2', links: 'A SS+2', name: '' }], step: 1 },
    { v: 'route', ex: 'ej3', step: 4 }, { v: 'unc', um: 'm6', ue: 'kl' },
  ];
  const hashes = states.map((s) => U.encode(Object.assign({}, D, s)));
  // Lo decodificado, sin la clave nueva (ga, null fuera de xk=lag).
  // T056 (12): ni lgv, null fuera de xk=lag.
  const back = hashes.map((h) => { const d = U.decode(h); assert.equal(d.state.ga, null); delete d.state.ga; assert.equal(d.state.lgv, null); delete d.state.lgv; return JSON.stringify(d); });
  // F6c: renovada; sin los pasos de nivel de la traza ROY (y sin rl=1) sale la de antes (comprobado).
  assert.equal(crypto.createHash('sha256').update(JSON.stringify([hashes, back])).digest('hex'), 'fe6dfa6e64d39392f3d9580038a4badf2a9eb8aa017d51fd241045c04e58bd98');
});

test('F5h T008 · «Aprende más»: la sección «Desfases» de «Ejercicios» con la notación elegida, y la frase de la pestaña «Desfases» (P7)', () => {
  const LX = require('../js/learn-ex.js');
  require('../js/learn-ex-lag.js');
  const LG = require('../js/learn-gpr.js');
  const es = LX.section('lag', 'es');
  assert.equal(es.title, 'Desfases');
  assert.equal(LX.section('lag', 'en').title, 'Lags');
  assert.equal(LX.fill(es.blocks[0], 'es').endsWith('En fácil hay FC y CC; en media, las cuatro; en difícil, además, adelantos, un par de actividades con dos relaciones y, a veces, la duración marcada por una actividad no final o una crítica de clase poco frecuente.'), true);
  const table = es.blocks.find((b) => Array.isArray(b) && b[0] === 'table');
  assert.deepEqual(table[2].map((r) => LX.fill(r[0], 'es')), ['tᵢ', 'fᵢ y fᵢ*', 'Duración del proyecto', 'tᵢ*', 'HT', 'HL', 'Actividad crítica', 'Relación crítica', 'Clase']);
  assert.deepEqual(table[2].map((r) => LX.fill(r[0], 'en')).slice(0, 2), ['ES', 'EF y LF']);
  assert.equal(LX.fill('{fs}, {ss}, {sf} y {x}', 'en'), 'FS, SS, SF y {x}');
  assert.equal(LX.fill('sin llaves', 'es'), 'sin llaves');
  assert.deepEqual(es.blocks.find((b) => Array.isArray(b) && b[0] === 'links')[1], [['Desfases · paso a paso', { v: 'gpr', step: 1 }]]);
  assert.match(LG.es.after, /^Para practicar con proyectos nuevos, «Ejercicios» tiene el tipo «Desfases»/);
  assert.match(LG.en.after, /^To practice with new projects, “Exercises” has the “Lags” type/);
});

// ---------- Revisión de nivel 2 (T011): las pruebas que faltaban ----------

test('F5h T011 (F6) · el aviso de «Entregar» no delata las críticas: las clases solo cuentan en las actividades marcadas sin clase', () => {
  const ex = X.exercise({ lv: 'medium', sd: 5 });
  const { gp, sol } = ex.S;
  const empty = X.blanks(ex, null);
  // Sin escribir nada: las casillas de tiempos y holguras y la duración (las marcas de críticas nunca están vacías).
  assert.equal(empty, gp.activities.length * 6 + 1);
  // Marcar una actividad (crítica de verdad o no) suma una casilla por llenar; elegir su clase la quita.
  for (const id of gp.activities.map((a) => a.id)) {
    const marked = X.setCrit(null, ex, id, true);
    assert.equal(X.blanks(ex, marked), empty + 1, `${id} marcada`);
    assert.equal(X.blanks(ex, X.setCls(marked, id, 'normal')), empty, `${id} con clase (crítica de verdad: ${sol.critical.includes(id)})`);
  }
});

test('F5h T011 (F2, F3, F4, F9) · gprgrade a mano: una casilla vacía se sustituye por la correcta, el error consecuente en la HL, la nota exacta y la tolerancia', () => {
  const ex = own(ROWS);
  const ok = solvedGa(ex);
  const st = (ga, k) => X.grade(ex, ga).cells[k].state;
  // F2: fᵢ(A) vacía → para tᵢ(B) se usa la correcta (3): un 0 en tᵢ(B) no sale de ningún dato del alumno.
  assert.equal(st(X.setField(X.setField(ok, 'A.EF', ''), 'B.ES', '0'), 'B.ES'), 'wrong');
  assert.equal(st(X.setField(ok, 'A.EF', 'x'), 'B.ES'), 'ok', 'no numérica: también la correcta');
  // T vacía → para tᵢ*(D) se usa la correcta (12).
  assert.equal(st(X.setField(X.setField(ok, 'dur', ''), 'D.LS', '-4'), 'D.LS'), 'wrong');
  // F3: la HL con los datos del alumno: su fᵢ(D) y su T.
  const ef = X.setField(X.setField(ok, 'D.EF', '14'), 'D.FF', '-2');
  assert.deepEqual([st(ef, 'D.EF'), st(ef, 'D.FF')], ['wrong', 'carried']);
  const dur = X.setField(X.setField(ok, 'dur', '13'), 'D.FF', '1');
  assert.deepEqual([st(dur, 'dur'), st(dur, 'D.FF')], ['wrong', 'carried']);
  // F4: la nota exacta, con el error consecuente como acierto y un decimal.
  const g = X.grade(ex, X.setField(X.setField(ok, 'C.EF', '9'), 'D.ES', '9'));
  assert.deepEqual(g.score, { got: 41, total: 42, pct: 97.6 });
  assert.equal(X.scoreText(g, 'es'), 'Nota: 97,6 % (41 de 42)');
  assert.equal(X.scoreText(g, 'en'), 'Score: 97.6% (41 of 42)');
  // F9: dos decimales: 0,4 no es 0; 0,004 sí.
  assert.equal(st(X.setField(ok, 'A.ES', '0.4'), 'A.ES'), 'wrong');
  assert.equal(st(X.setField(ok, 'A.ES', '0,004'), 'A.ES'), 'ok');
  // La relación crítica se juzga con el tᵢ de la sucesora del alumno: con tᵢ(D) = 9, C → D no manda (da 8).
  const rel = X.setRel(X.setField(ok, 'D.ES', '9'), 2, false);
  assert.equal(st(rel, 'r2.crit'), 'carried');
});

test('F5h T011 (F1) · las clases poco frecuentes del tercio difícil son al revés, bicrítica y al revés decreciente (AC2)', () => {
  assert.deepEqual(GG.RARE, ['reverse', 'bicritical', 'decReverse']);
  const rare = new Set(['reverse', 'bicritical', 'decReverse']);
  let seen = new Set();
  for (let sd = 1; sd <= 300; sd++) {
    if (sd % 3 !== 1) continue;
    const S = GR.solve(GG.generate('hard', sd).rows);
    const cls = Object.values(S.sol.classes).map((c) => c.cls).filter((c) => rare.has(c));
    assert.ok(cls.length, `hard ${sd}`);
    seen = new Set([...seen, ...cls]);
  }
  assert.ok(seen.has('reverse') && seen.has('decReverse'), [...seen].join());
  // La semilla 46 (tercio «rara») usa la tabla de la 55, cuya única clase rara es al revés decreciente.
  const g46 = GG.generate('hard', 46);
  assert.equal(g46.sdUsed, 55);
  assert.deepEqual(Object.values(GR.solve(g46.rows).sol.classes).map((c) => c.cls).filter((c) => rare.has(c)), ['decReverse']);
});

test('F5h T011 (F5) · la tabla de efectos de cada clase (ayuda y explicaciones) es la de core/gpr: qué pasa al alargar y al acortar', () => {
  const sign = { '+': 'up', '-': 'down', '0': 'same' };
  const seen = new Set();
  for (const lv of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 200; sd++) {
      const S = GR.solve(GG.generate(lv, sd).rows);
      for (const c of Object.values(S.sol.classes)) {
        if (!c.cls) continue;
        assert.deepEqual(X.EFF[c.cls], [sign[c.up], sign[c.down]], `${lv} ${sd} ${c.cls}`);
        seen.add(c.cls);
      }
    }
  }
  assert.ok(seen.size >= 4, [...seen].join());
  // Las seis, como en la tabla de los textos aprobados (T004, §3).
  assert.deepEqual(X.EFF, { normal: ['up', 'down'], reverse: ['down', 'up'], neutral: ['same', 'same'], bicritical: ['up', 'up'], incNormal: ['up', 'same'], decReverse: ['same', 'up'] });
});

test('F5h T011 (F10, F11) · ga completo de ida y vuelta por el enlace; una lista de relaciones con un hueco no marca la 0', () => {
  for (const [lv, sd] of [['hard', 3], ['hard', 46], ['medium', 2026]]) {
    const ex = X.exercise({ lv, sd });
    const ga = solvedGa(ex);
    const back = U.decode(U.encode(Object.assign(U.defaults(), { v: 'ex', xk: 'lag', lv, sd, ga })));
    assert.equal(back.warning, undefined);
    assert.deepEqual(back.state.ga, ga, `${lv} ${sd}`);
    assert.equal(X.grade(ex, back.state.ga).score.pct, 100);
  }
  assert.deepEqual(X.answers({ rels: ['', ' ', '2', 'x'] }).rels, [2]);
});

test('F5h T011 (F12) · la duración marcada por una actividad no final, en la explicación; el aviso del inicio solo con relaciones por debajo de 0', () => {
  const ex = X.exercise({ lv: 'hard', sd: 3 });
  assert.deepEqual(ex.S.sol.notFinal, ['H']);
  const text = X.explainText(ex, X.setField(solvedGa(ex), 'dur', '25'), X.grade(ex, X.setField(solvedGa(ex), 'dur', '25')), 'dur', 'es', 'es').split('\n');
  assert.equal(text[2], 'Aquí la marca H, que no es una actividad final.');
  // Con un término 0 (A CC sin desfase), no se dice que «las relaciones dan menos de 0».
  const zero = own([{ id: 'A', duration: '3', links: '' }, { id: 'B', duration: '2', links: 'A SS' }]);
  const ga = X.setField(solvedGa(zero), 'B.ES', '1');
  assert.doesNotMatch(X.explainText(zero, ga, X.grade(zero, ga), 'B.ES', 'es', 'es'), /menos de 0/);
});
