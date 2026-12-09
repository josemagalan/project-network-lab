'use strict';
// T056: los errores del portal que salieron al revisar el cap. 17 del libro («Ejercicios») y los tres que quedaban de las
// revisiones anteriores (nota en la portada, lgv en Moodle, sr.off con las etapas 18–22).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
require('../js/i18n-lab.js');
require('../js/i18n-fx.js');
require('../js/i18n-mqpage.js');
const U = require('../js/core/urlstate.js');
const S = require('../js/store.js');
const GR = require('../js/core/grade.js');
const GG = require('../js/core/gprgen.js');
const M = require('../js/core/moodle.js');
const LG = require('../js/core/moodlelag.js');
const T = require('../js/i18n-moodle.js');
const P = require('../js/portal-content.js');
const OR = require('./oracle-grade.js');
const X = require('../js/ex.js');
const XG = require('../js/ex-gpr.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const exState = (extra) => Object.assign(U.defaults(), { v: 'ex', ex: null, sd: 14844 }, extra || {});

test('T056 (1) · la explicación de una suma o una resta da primero la fórmula y luego las cifras', () => {
  const m = X.model(exState(), 'es');
  const ans = OR.answersFrom(OR.fromProject(m.project), m.sol.net, { 'D.ES': 8 }, U.DEFAULT_ASK);
  const g = GR.grade(m.sol, ans, U.DEFAULT_ASK);
  const why = (k, lang, nota) => X.explain(m, ans, g, k, lang, nota);
  assert.match(why('D.EF', 'es', 'en'), /: EF de D = ES de D \+ d de D = 8 \+ 1 = 9\. /);
  assert.match(why('D.EF', 'es', 'es'), /: fᵢ de D = tᵢ de D \+ d de D = 8 \+ 1 = 9\. /);
  assert.match(why('D.EF', 'en', 'en'), /: EF of D = ES of D \+ d of D = 8 \+ 1 = 9\. /);
  assert.match(why('D.TF', 'es', 'en'), /: TF de D = LS de D − ES de D = 12 − 8 = 4\. /);
  // Con el mismo dato mal en varias casillas: la LS, la FF y la IF.
  const a2 = JSON.parse(JSON.stringify(ans));
  for (const f of ['LS', 'FF', 'IF']) a2.act.D[f] = '77';
  const g2 = GR.grade(m.sol, a2, U.DEFAULT_ASK);
  const w2 = (k) => X.explain(m, a2, g2, k, 'es', 'en');
  assert.equal(w2('D.LS'), 'Has escrito 77. Con tus datos esperaba 12: LS de D = LF de D − d de D = 13 − 1 = 12.');
  assert.equal(w2('D.FF'), 'Has escrito 77. Con tus datos esperaba 0: FF de D = ES de I − EF de D = 9 − 9 = 0.');
  assert.equal(w2('D.IF'), 'Has escrito 77. Con tus datos esperaba 0: IF de D = máx(0, ES de I − máx(LF de B, LF de C) − d de D) = máx(0, 9 − máx(8; 12) − 1) = 0.');
  // Ninguna explicación dice «EF de D = ES de D = 8 + 1» (se leía como EF = ES): tras el primer «=», un nombre seguido
  // de su cifra y de una suma o una resta.
  for (const g3 of [g, g2]) for (const k of Object.keys(g3.cells)) {
    const e = X.explain(m, g3 === g ? ans : a2, g3, k, 'es', 'en');
    assert.ok(!/: [^:=]+ = [A-Z]{2} de [A-Z] = \d+ [+−] /.test(e), `${k}: ${e}`);
  }
});

test('T056 (2) · los negativos, con el signo menos; y también se pueden escribir con él', () => {
  const m = X.model(exState(), 'es');
  const ans = OR.answersFrom(OR.fromProject(m.project), m.sol.net, { 'D.ES': 8 }, U.DEFAULT_ASK);
  ans.act.D.TF = '-2';
  const g = GR.grade(m.sol, ans, U.DEFAULT_ASK);
  assert.match(X.explain(m, ans, g, 'D.TF', 'es', 'en'), /^Has escrito −2\. /);
  assert.equal(GR.parse('−2'), -2);
  assert.equal(GR.parse('-2,5'), -2.5);
  assert.equal(require('../js/predict.js').parseAnswer('−3'), -3);
});

test('T056 (3) · «Aprende más» de Construir la PERT nombra los botones que hay en cada modo', () => {
  const src = read('js/learn-ex-pert.js');
  assert.match(src, /En Practicar, «Ver una solución» enseña una red correcta y deja elegir el método/);
  assert.match(src, /En Examen, al entregar, «Ver la red mínima» y «Ver la red de las reglas»/);
  assert.match(src, /In Practice, “See a solution” shows a correct network/);
  // Los nombres citados son los de la interfaz.
  assert.equal(I.t('es', 'reto.solution'), 'Ver una solución');
  assert.equal(I.t('es', 'cmp.names.min'), 'Mínimo exacto');
  assert.equal(I.t('es', 'cmp.names.rules'), 'Reglas de los conjuntos');
  assert.equal(I.t('en', 'cmp.names.rules'), 'Set rules');
});

test('T056 (4) · la ayuda de «Exportar» dice que «Resuelta» sale también al comprobar', () => {
  assert.equal(I.t('es', 'fx.exOnly'), '«Resuelta» aparece al comprobar, al entregar el ejercicio o al pedir la solución.');
  assert.equal(I.t('en', 'fx.exOnly'), '“Solved” appears once you check, hand in the exercise, or ask for the solution.');
});

test('T056 (5) · el rótulo de ayuda del lienzo vacío no va en el SVG ni en el TikZ', () => {
  assert.match(read('js/views/reto-canvas.js'), /class: 'reto-empty', 'data-fx-skip': '' \}/);
  assert.match(read('js/fig-export.js'), /copy\.querySelectorAll\('\[data-fx-skip\]'\)\) el\.remove\(\)/);
  const FT = require('../js/views/fig-tikz.js');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><text x="100" y="50" text-anchor="middle" data-fx-skip="">Crea sucesos</text><circle cx="10" cy="10" r="5"/></svg>';
  const tikz = FT.toTikz(FT.parse ? FT.parse(svg) : svg, { title: 't' });
  assert.ok(!/Crea sucesos/.test(tikz), tikz);
});

test('T056 (6) · Desfases: «sin contestar» de la corrección cuenta lo mismo que el aviso de entregar', () => {
  const ids = (ex) => Object.keys(XG.grade(ex, {}).cells).filter((k) => /^[A-Z]+\.crit$/.test(k)).map((k) => k.split('.')[0]);
  let n = 0;
  for (let sd = 1; sd <= 60; sd++) for (const lv of ['easy', 'medium', 'hard']) {
    const ex = XG.exercise({ lv, sd });
    let ga = {};
    ids(ex).forEach((id, i) => {
      if ((sd + i) % 3 === 0) { ga = XG.setCrit(ga, ex, id, true); if ((sd + i) % 2) ga = XG.setCls(ga, id, require('../js/core/gprgrade.js').CLASSES[0]); }
    });
    if (sd % 4 === 0) ga = XG.setField(ga, 'dur', '5');
    const g = XG.grade(ex, ga);
    const c = XG.counts(g, XG.answers(ga));
    assert.equal(c.blank, XG.blanks(ex, ga), `${lv} ${sd}`);
    // Cada casilla de la corrección cuenta una vez, salvo las marcadas sin clase que no son críticas (no tienen casilla).
    const extra = XG.answers(ga).crit.filter((id) => !XG.answers(ga).cls[id] && !g.cells[`${id}.cls`]).length;
    assert.equal(Object.values(c).reduce((a, b) => a + b, 0), Object.keys(g.cells).length + extra);
    n++;
  }
  assert.equal(n, 180);
});

test('T056 (7) · «Más opciones» dice lo que hay dentro en cada tipo', () => {
  assert.equal(I.t('es', 'ex.more'), 'Más opciones: semilla, Personalizar, qué se pide y enunciado');
  assert.equal(I.t('es', 'ex.moreAsk'), 'Más opciones: semilla, Personalizar y qué se pide');
  assert.equal(I.t('es', 'ex.moreCustom'), 'Más opciones: semilla y Personalizar');
  assert.equal(I.t('es', 'ex.moreSeed'), 'Más opciones: semilla');
  assert.equal(I.t('en', 'ex.moreSeed'), 'More options: seed');
  assert.match(read('js/ex.js'), /tt\(kind === 'calc' \? 'ex\.more' : kind === 'tcl' \? 'ex\.moreAsk' : kind === 'lag' \? 'ex\.moreSeed' : 'ex\.moreCustom'\)/);
});

test('T056 (8) · cambiar de modo o de lo que se pide no es un ejercicio nuevo; cambiar de nivel, sí (otra tabla)', () => {
  assert.equal(I.t('es', 'ex.loseRestart'), 'Se borrará lo que has escrito. ¿Empezar de nuevo?');
  assert.equal(I.t('es', 'ex.loseRestartYes'), 'Sí, empezar de nuevo');
  assert.equal(I.t('en', 'ex.loseRestartYes'), 'Yes, start again');
  assert.match(read('js/ex.js'), /\.every\(\(k\) => \['xm', 'ask', 'xo'\]\.includes\(k\)\)/);
  // El nivel cambia la tabla (misma semilla): por eso sigue diciendo «ejercicio nuevo».
  const rows = (lv) => X.model(exState({ lv }), 'es').project.activities.map((a) => `${a.id}${a.d}`).join();
  assert.notEqual(rows('easy'), rows('medium'));
  // El modo, no.
  assert.equal(X.model(exState({ xm: 'exam' }), 'es').project.activities.map((a) => `${a.id}${a.d}`).join(), rows('medium'));
});

test('T056 (9) · el detective tiene su línea de resumen del nivel, con los errores sembrados (corta: cabe a 1280×720)', () => {
  assert.equal(I.t('es', 'ex.sum.errOne'), '1 error');
  assert.equal(I.t('es', 'ex.sum.errN', { n: 3 }), '3 errores');
  assert.equal(I.t('en', 'ex.sum.errN', { n: 2 }), '2 errors');
  assert.match(read('js/ex.js'), /h\('span', \{ class: 'muted small ex-sum dt-sum', id: 'dtSum' \}, \[detSummary\(prm, s\.lv, lang\(\)\)\]\)/);
});

test('T056 (10) · un enlace #v=ex abierto sin semilla recibe la semilla y gv a la vez (y lgv en Desfases)', () => {
  const app = read('js/app.js');
  assert.match(app, /if \(state\.v === 'ex' && !state\.sd\) state = Object\.assign\(\{\}, state, \{ sd: newSeed\(\), gv: U\.GEN_VERSION \}, state\.xk === 'lag' \? \{ lgv: U\.LAG_GEN_VERSION \} : \{\}\);/);
});

test('T056 (11) · la portada y profesorado.html pasan a sus botones la nota con la que se abrieron', () => {
  assert.equal(P.resolveNota('?lang=es&nota=en'), 'en');
  assert.equal(P.resolveNota('?nota=es'), 'es');
  assert.equal(P.resolveNota('?nota=xx'), null);
  assert.equal(P.resolveNota(''), null);
  assert.equal(P.labHref('route', 'es', 'en'), 'cpm.html#v=route&ex=ej6&step=0&lang=es&nota=en');
  assert.equal(P.labHref('teach', 'es', 'en'), 'profesorado.html?lang=es&nota=en');
  assert.equal(P.labHref('home', 'en', 'es'), 'index.html?lang=en&nota=es');
  // Sin nota, como antes (F6d): la del idioma.
  assert.equal(P.labHref('route', 'es'), 'cpm.html#v=route&ex=ej6&step=0&lang=es');
  assert.equal(P.labHref('teach', 'en', null), 'profesorado.html?lang=en');
  for (const k of Object.keys(P.TARGETS)) {
    const href = P.labHref(k, 'es', 'en');
    if (href.startsWith('cpm.html#')) assert.equal(U.decode(`#${href.split('#')[1]}`).state.nota, 'en', k);
  }
  assert.match(read('js/portal.js'), /labHref\(link\.dataset\.lab, language, nota\)/);
});

test('T056 (12) · los enlaces de Desfases llevan lgv, la versión de su generador', () => {
  assert.equal(U.LAG_GEN_VERSION, GG.VERSION);
  const s = S.reduce(Object.assign(U.defaults(), { lang: 'es', nota: 'es' }), { type: 'ex', sd: 42, xk: 'lag' }, 1);
  assert.equal(s.lgv, GG.VERSION);
  assert.match(U.encode(s), new RegExp(`[#&]lgv=${GG.VERSION}(&|$)`));
  // Solo en Desfases.
  const c = S.reduce(Object.assign(U.defaults(), { lang: 'es', nota: 'es' }), { type: 'ex', sd: 42, xk: 'calc' }, 1);
  assert.equal(c.lgv, null);
  assert.doesNotMatch(U.encode(Object.assign({}, c, { lgv: 1 })), /lgv=/);
  // Un enlace con otra versión la conserva y «Ejercicios» lo dice.
  const old = U.decode('#v=ex&xk=lag&sd=42&lv=medium&lgv=7&lang=es').state;
  assert.equal(old.lgv, 7);
  assert.match(U.encode(old), /[#&]lgv=7(&|$)/);
  assert.equal(X.model(old, 'es').oldVersion, true);
  assert.equal(X.model(Object.assign({}, old, { lgv: GG.VERSION }), 'es').oldVersion, false);
  assert.equal(U.decode('#v=ex&xk=lag&sd=42&lgv=x').warning != null, true);
  // Los de Moodle (etapas 18–22).
  const ctx = { lang: 'es', nota: 'es', sf: false, labels: T.labels('es') };
  for (const stage of M.STAGES_LAG) {
    const ex = LG.exercise(stage, 'medium', 46);
    const q = LG.question(stage, ex, ctx, T.tr('es'), { APP: M.APP, MR_FRACTIONS: M.MR_FRACTIONS });
    assert.equal(U.decode(q.links.ex.slice(M.APP.length)).state.lgv, GG.VERSION, stage);
  }
});

test('T056 (13) · el texto de las etapas grises de las series nombra las 18–22', () => {
  assert.match(read('js/i18n-mqpage.js'), /de la 18 a la 22 son de desfases, con su propia tabla/);
  assert.match(read('js/i18n-mqpage.js'), /and 18 to 22 are lags, with their own table/);
  // Y es verdad: ninguna de las cinco puede ir en una serie.
  const SR = require('../js/core/series.js');
  for (const st of M.STAGES_LAG) assert.throws(() => SR.order([st]), RangeError, st);
});
