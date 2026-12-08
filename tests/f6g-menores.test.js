'use strict';
// F6g: cambios menores de la evaluación de Fable (G1–G8).
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const C = require('../js/core/cpm.js');
const A = require('../js/core/aoa.js');
const N = require('../js/narrate.js');
const I = require('../js/i18n.js');
const M = require('../js/core/moodle.js');
const IM = require('../js/i18n-moodle.js');
const SR = require('../js/core/series.js');
const NS = require('../js/views/net-svg.js');

const load = (id) => { const ex = E.get(id); return P.parse(ex.rows, ex.mode, { structureOnly: !!ex.structureOnly }).project; };
const p6 = load('ej6');
const s6 = C.solve(p6);
const ctx = (lang, nota, extra) => Object.assign({ lang, nota, solution: s6, project: p6, unit: lang === 'es' ? 'días' : 'days' }, extra || {});
const fwd = (act) => s6.trace.find((x) => x.kind === 'forward' && x.act === act);
const bwd = (act) => s6.trace.find((x) => x.kind === 'backward' && x.act === act);

test('F6g G2 · una sola predecesora o sucesora: la frase en singular y la fórmula sin «máx { 9 } = 9»', () => {
  const j = N.narrate(fwd('J'), ctx('es', 'es'));
  assert.equal(j.text, 'J solo puede empezar cuando termine I.');
  assert.equal(j.lines[0], 'tᵢ(J) = fᵢ(I) = 9');
  const jb = N.narrate(bwd('J'), ctx('en', 'en'));
  assert.equal(jb.text, 'Activity J must finish before K starts.');
  assert.equal(jb.lines[0], 'LF(J) = LS(K) = 12');
  // Con varias, como antes.
  assert.match(N.narrate(fwd('E'), ctx('es', 'es')).lines[0], /^tᵢ\(E\) = máx \{ fᵢ\(A\), fᵢ\(B\) \} = máx \{ 2, 3 \} = 3$/);
  // Al predecir, la variante oculta de siempre.
  assert.match(N.narrate(fwd('J'), ctx('es', 'es', { hide: true })).text, /¿Cuándo empieza y cuándo termina\?$/);
});

test('F6g G2 · con el valor 1, la unidad en singular (días, semanas, meses y horas, ES y EN); otras, tal cual', () => {
  const p = P.parse([{ id: 'A', duration: '1', links: '' }], 'pred').project;
  const s = C.solve(p);
  const end = s.trace.find((x) => x.kind === 'forward' && x.act === C.END);
  const c = (lang, unit) => ({ lang, nota: 'en', solution: s, project: p, unit });
  assert.match(N.narrate(end, c('es', 'días')).text, /1 día\.$/);
  assert.match(N.narrate(end, c('es', 'semanas')).text, /1 semana\.$/);
  assert.match(N.narrate(end, c('en', 'days')).text, /1 day\.$/);
  assert.match(N.narrate(end, c('en', 'weeks')).text, /1 week\.$/);
  assert.match(N.narrate(end, c('es', 'jornadas')).text, /1 jornadas\.$/, 'sin singular conocido, tal cual');
  assert.equal(N.unitFor('es', 1, 'Días'), 'Día', 'revisión F6: con mayúscula');
  assert.equal(N.unitFor('es', 2, 'días'), 'días');
  const crit = s.trace.find((x) => x.kind === 'critical');
  assert.deepEqual(N.narrate(crit, c('es', 'días')).lines, ['A = 1 día']);
  assert.deepEqual(I.dict.es.unitOne.many.length, I.dict.es.unitOne.one.length);
  assert.deepEqual(I.dict.en.unitOne.many.length, I.dict.en.unitOne.one.length);
});

test('F6g G5 · f1, f2… si alguna actividad se llama F o F seguida de un número; si no, F1, F2…', () => {
  assert.equal(A.dummyPrefix(['A', 'F']), 'f');
  assert.equal(A.dummyPrefix(['A', 'F7']), 'f');
  assert.equal(A.dummyPrefix(['A', 'FA', 'G']), 'F');
  assert.deepEqual(A.build(p6).dummies.map((d) => d.name), ['f1', 'f2', 'f3']);
  assert.deepEqual(A.build(load('ej7')).dummies.map((d) => d.name), ['F1', 'F2', 'F3', 'F4', 'F5']);
  for (const m of ['prog', 'min', 'cs', 'kim', 'spinrad', 'cgl']) {
    require('../js/core/aoamethods.js');
    assert.ok(A.build(p6, { method: m }).dummies.every((d) => /^f\d+$/.test(d.name)), m);
  }
});

test('F6g G8 · Moodle 4a: una fila de casillas con todas las actividades, +100/c (y −100/(n − c), F6i), sin Sí/No; también en las series', () => {
  for (const [lang, nota] of [['es', 'es'], ['en', 'en']]) {
    const bank = M.generate({ lang, nota, sf: false, labels: IM.labels(nota), stages: ['critAct'], levels: ['easy', 'hard'], count: 2, seed: 4242, svg: NS.render }, IM.tr(lang));
    const xml = M.toXml(bank, IM.tr(lang));
    const holes = xml.match(/\{1:MULTIRESPONSE_H:[^}]*\}/g) || [];
    assert.equal(holes.length, 4, lang);
    for (const h of holes) {
      const fr = [...h.matchAll(/%(-?[\d.]+)%/g)].map((m) => Number(m[1]));
      const pos = fr.filter((x) => x > 0);
      assert.ok(Math.abs(pos.reduce((a, b) => a + b, 0) - 100) < 0.01, h);
      const neg = fr.filter((x) => x < 0);
      assert.ok(neg.every((x) => Math.abs(x + Number(M.critWrong(fr.length, pos.length))) < 1e-6), 'F6i: cada no crítica resta 100/(n − c)');
    }
    assert.doesNotMatch(xml, /\{1:MULTICHOICE:[^}]*(Sí|Yes)/, 'sin Sí/No');
    assert.match(xml, lang === 'es' ? /marca las actividades críticas/ : /check the critical activities/);
    const series = M.toXml(SR.generate({ lang, nota, sf: false, labels: IM.labels(nota), stages: ['early', 'critAct'], level: 'easy', count: 1, seed: 77 }, IM.tr(lang)), IM.tr(lang));
    assert.match(series, /\{1:MULTIRESPONSE_H:/);
    assert.doesNotMatch(series, /\{1:MULTICHOICE:[^}]*(Sí|Yes)/);
  }
});

test('F6g G4, G7 · la ficha 10 explica el paso del enlace; el comparador de la portada abre el caso tipo; el contador solo en el dominio publicado', () => {
  const PC = require('../js/portal-content.js');
  assert.match(PC.messages.es.t10Desc, /el paso cuenta desde 0 \(«step=12» es el paso 13\) y debe llevar rl=1 \(red ROY\) o rl=2 \(red PERT\)/);
  assert.match(PC.messages.en.t10Desc, /the step counts from 0/);
  assert.match(PC.TARGETS.cmp, /ex=tipo/);
  assert.equal(PC.COUNTER.host, 'josemagalan.github.io');
  for (const k of ['sameAll', 'tryTipo']) for (const lang of I.languages) assert.ok(I.dict[lang].cmp[k], `${lang}.cmp.${k}`);
});
