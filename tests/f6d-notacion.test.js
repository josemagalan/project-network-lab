'use strict';
// F6d · Notación (spec f6d-notacion): la notación por defecto sigue al idioma, fórmulas de holguras con j y k, aviso de
// los sucesos en la PERT, tₑ para la media de una actividad y los textos nuevos; lo que se comprueba sin navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
require('../js/i18n-lab.js');
require('../js/i18n-det.js');
require('../js/i18n-unc.js');
const E = require('../js/core/examples.js');
const P = require('../js/core/project.js');
const C = require('../js/core/cpm.js');
const A = require('../js/core/aoa.js');
const U = require('../js/core/urlstate.js');
const N = require('../js/narrate.js');
const MA = require('../js/moodle-app.js');
const EA = require('../js/exam-app.js');
const UN = require('../js/unc.js');
const PC = require('../js/portal-content.js');

const ctx = (id, lang, nota) => {
  const ex = E.get(id);
  const project = P.parse(ex.rows, ex.mode).project;
  const solution = C.solve(project);
  return { lang, nota, project, solution, net: A.build(project, { solution }), unit: ex.unit[lang] };
};

test('F6d A · sin nota en el enlace, la del idioma; con nota, la del enlace', () => {
  const cases = [['#lang=es', 'es', 'es'], ['#lang=en', 'en', 'en'], ['#lang=es&nota=en', 'es', 'en'], ['#lang=en&nota=es', 'en', 'es'],
    ['#v=route&ex=ej6&lang=es', 'es', 'es'], ['', 'es', 'es'], ['#v=ex&lang=en&step=2', 'en', 'en'], ['#nota=en&lang=es', 'es', 'en']];
  for (const [hash, lang, nota] of cases) {
    const s = U.decode(hash).state;
    s.lang = s.lang || lang;
    assert.equal(U.langNota(s, hash).nota, nota, `cpm ${hash}`);
    assert.equal(MA.load(hash, '', lang === 'en' ? 'en-GB' : 'es-ES').state.nota, nota, `moodle ${hash}`);
    assert.equal(EA.load(hash, '', lang === 'en' ? 'en-GB' : 'es-ES').state.nota, nota, `examen ${hash}`);
  }
  // El idioma del navegador o de la consulta también decide la notación cuando el enlace no trae ninguno de los dos.
  assert.equal(MA.load('', '', 'en-US').state.nota, 'en');
  assert.equal(EA.load('', '?lang=en', 'es-ES').state.nota, 'en');
  assert.equal(EA.load('', '', 'es-ES').state.nota, 'es');
  // Lo que escribe la herramienta lleva siempre la notación (los enlaces compartidos no cambian).
  for (const v of ['route', 'work', 'm0', 'ex', 'moodle', 'unc', 'gpr', 'ct', 'rs']) {
    assert.match(U.encode(Object.assign(U.defaults(), { v, lang: 'es', nota: 'en' })), /(^|&)nota=en(&|$)/, v);
  }
  assert.match(EA.encode(Object.assign({}, EA.DEFAULTS, { lang: 'es', nota: 'en' })), /nota=en/);
  assert.equal(U.hasNota('#lang=es&notas=1'), false);
});

test('F6d C · con la notación de los apuntes, las holguras usan j para las sucesoras y k para las predecesoras', () => {
  const want = {
    es: { TF: 'HT = fᵢ* − tᵢ − dᵢ', FF: 'HL = mín(tⱼ : j sucesora de i) − tᵢ − dᵢ',
      IF: 'HI = máx(0, mín(tⱼ : j sucesora de i) − máx(fₖ* : k predecesora de i) − dᵢ)', SF: 'HS = fᵢ* − máx(fₖ* : k predecesora de i) − dᵢ' },
    en: { TF: 'HT = fᵢ* − tᵢ − dᵢ', FF: 'HL = min(tⱼ : j successor of i) − tᵢ − dᵢ',
      IF: 'HI = max(0, min(tⱼ : j successor of i) − max(fₖ* : k predecessor of i) − dᵢ)', SF: 'HS = fᵢ* − max(fₖ* : k predecessor of i) − dᵢ' },
  };
  for (const lang of ['es', 'en']) {
    const c = ctx('ej6', lang, 'es');
    for (const f of ['TF', 'FF', 'IF', 'SF']) {
      assert.equal(N.narrate(c.solution.trace.find((x) => x.kind === 'float' && x.float === f), c).lines[0], want[lang][f]);
    }
    // En la PERT, el paso de las holguras de las actividades, con las mismas fórmulas y (revisión, 5) diciendo que ahí i
    // es la actividad; con la anglosajona, sin esa frase.
    const pn = N.narrate(c.net.trace.find((x) => x.kind === 'floats'), c);
    assert.deepEqual(pn.lines, ['TF', 'FF', 'IF', 'SF'].map((f) => want[lang][f]));
    assert.equal(pn.text, `${I.t(lang, 'pertNarr.floats')} ${I.t(lang, 'pertNarr.floatsNote')}`);
    assert.equal(N.narrate(c.net.trace.find((x) => x.kind === 'floats'), ctx('ej6', lang, 'en')).text, I.t(lang, 'pertNarr.floats'));
    // Con la anglosajona, las de antes.
    const ce = ctx('ej6', lang, 'en');
    assert.equal(N.narrate(ce.solution.trace.find((x) => x.kind === 'float' && x.float === 'FF'), ce).lines[0],
      lang === 'es' ? 'FF = mín(ES sucesoras) − ES − d' : 'FF = min(ES of successors) − ES − d');
  }
});

test('F6d D · el aviso de los sucesos: en el suceso inicial y en la leyenda PERT, solo con la notación de los apuntes', () => {
  for (const lang of ['es', 'en']) {
    const note = I.t(lang, 'pertNarr.eventNote');
    for (const nota of ['es', 'en']) {
      const c = ctx('ej6', lang, nota);
      const steps = c.net.trace.filter((x) => x.kind === 'eventForward' || x.kind === 'eventBackward');
      const texts = steps.map((x) => N.narrate(x, c).text);
      assert.equal(texts.filter((x) => x.includes(note)).length, nota === 'es' ? 1 : 0, `${lang} ${nota}`);
      if (nota === 'es') assert.equal(texts[0], `${I.t(lang, 'pertNarr.eventFirst')} ${note}`);
      // En predicción también (no dice el resultado).
      const hid = N.narrate(steps[0], Object.assign({}, c, { hide: true })).text;
      assert.equal(hid.includes(note), nota === 'es');
    }
    const lab = Object.assign({}, I.notation('es'), I.eventNotation('es'));
    assert.match(I.t(lang, 'det.legendAoaEs', lab), lang === 'es' ? /^Bajo cada suceso: tᵢ \| tᵢ\* \| holgura \(tiempos del suceso, no de una actividad\)/
      : /^Under each event: tᵢ \| tᵢ\* \| slack \(times of the event, not of an activity\)/);
  }
  const src = fs.readFileSync(path.join(__dirname, '../js/ex-det.js'), 'utf8');
  assert.match(src, /s\.nota === 'es' \? 'legendAoaEs' : 'legendAoa'/);
});

test('F6d E · la media de una actividad es tₑ en las dos notaciones; μ, la del proyecto', () => {
  assert.equal(UN.labels('en').mean, 'tₑ');
  assert.equal(UN.labels('es').mean, 'tₑ');
  assert.deepEqual([UN.labels('en').a, UN.labels('en').m, UN.labels('en').b], ['a', 'm', 'b']);
  for (const lang of ['es', 'en']) assert.match(I.t(lang, 'unc.walk.field.mu'), /^μ/);
});

test('F6d B · la portada en español etiqueta M3 con la notación de los apuntes; la copia de index.html, igual', () => {
  assert.equal(PC.messages.es.m3Topics, 'tᵢ · fᵢ · tᵢ* · fᵢ* · Modo predicción · ¿Y si…?');
  assert.equal(PC.messages.en.m3Topics, 'ES · EF · LS · LF · Prediction mode · What if…?');
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.ok(html.includes(`data-i18n="m3Topics">${PC.messages.es.m3Topics}<`));
});

test('F6d (revisión, 1 y 7) · los enlaces del alumno del examen abren la notación del examen en los cuatro casos de idioma y notación', () => {
  const EX = require('../js/core/exam.js');
  const XL = require('../js/core/examlag.js');
  const XO = require('../js/core/examown.js');
  const IM = require('../js/i18n-moodle.js');
  const opened = (link) => {
    const hash = link.slice(link.indexOf('#'));
    const s = U.decode(hash).state;
    return U.langNota(s, hash).nota;
  };
  const own = XO.parse(XO.fromLink('cpm.html#v=route&ex=ej6').rows);
  for (const lang of ['es', 'en']) {
    for (const nota of ['es', 'en']) {
      const ctxX = { lang, nota, labels: IM.labels(nota), tr: IM.tr(lang) };
      for (const o of [{ parts: ['times', 'floats'] }, { parts: ['times', 'tcl'] }, { example: 'kl', parts: ['tcl'] }, { example: 'ej4', parts: ['times'] }]) {
        const oo = Object.assign({ level: 'medium', seed: 1, models: 1 }, o);
        const m = EX.project(oo, 0, ctxX);
        const d = EX.document(Object.assign({ letter: 'A' }, m), oo, ctxX);
        assert.equal(opened(d.link), nota, `${lang} ${nota} ${JSON.stringify(o)}: ${d.link}`);
      }
      assert.equal(opened(XL.link({ level: 'medium', seed: 3 }, { lang, nota }, 'cpm.html')), nota, `desfases ${lang} ${nota}`);
      assert.equal(opened(XO.studentLink(own, lang, nota)), nota, `tabla propia ${lang} ${nota}`);
      // El QR, igual de corto que antes cuando coincide con la del idioma en inglés.
      if (lang === 'en' && nota === 'en') assert.doesNotMatch(XO.studentLink(own, lang, nota), /nota=/);
    }
  }
  // M0 (revisión, 2): el enlace del enunciado propio lleva la notación de la página.
  const src = fs.readFileSync(path.join(__dirname, '../js/m0.js'), 'utf8');
  assert.match(src, /v: 'm0', st: 'own', ex: null, own: def, lang: def\.lang, nota: state\.nota,/);
});

test('F6d (revisión, 3 y 10) · solo cuenta una nota válida: vacía, mal escrita o en otra clave, la del idioma', () => {
  for (const [hash, want] of [['#lang=es&nota=', 'es'], ['#lang=es&nota=xx', 'es'], ['#lang=es&nota=EN', 'es'], ['#lang=es&nota', 'es'],
    ['#lang=es&xnota=en', 'es'], ['#lang=en&nota=es&x=1', 'es'], ['#nota=en', 'en'], ['#lang=en&nota=', 'en']]) {
    const s = U.decode(hash).state;
    s.lang = s.lang || 'es';
    assert.equal(U.langNota(s, hash).nota, want, `cpm ${hash}`);
    assert.equal(EA.load(hash, '', 'es-ES').state.nota, want, `examen ${hash}`);
  }
});
