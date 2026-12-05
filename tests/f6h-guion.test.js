'use strict';
// F6h (m13 de Fable): en profesorado.html, dos clases de 50 minutos con enlaces listos y los errores frecuentes por módulo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { messages, labHref } = require('../js/portal-content.js');
const U = require('../js/core/urlstate.js');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const C = require('../js/core/cpm.js');
const A = require('../js/core/aoa.js');

const ROOT = path.join(__dirname, '..');
const teach = fs.readFileSync(path.join(ROOT, 'profesorado.html'), 'utf8');
const section = (id) => teach.match(new RegExp(`<section id="${id}"[\\s\\S]*?</section>`))[0];
const ex6 = E.get('ej6');
const p6 = P.parse(ex6.rows, ex6.mode).project;
const roy = C.solve(p6).trace;
const pert = A.build(p6).trace;
const decode = (k) => U.decode('#' + labHref(k, 'es').split('#')[1]);

test('F6h H1 · dos clases de cinco tramos que suman 50 minutos, cada tramo con su enlace; seis errores frecuentes', () => {
  const s = section('sessions');
  const cards = [...s.matchAll(/<article class="session-card"[\s\S]*?<\/article>/g)].map((m) => m[0]);
  assert.equal(cards.length, 2);
  for (const card of cards) {
    const items = [...card.matchAll(/<li>[\s\S]*?<\/li>/g)].map((m) => m[0]);
    assert.equal(items.length, 5);
    let at = 0;
    for (const li of items) {
      const [, from, to] = li.match(/<p class="s-min">(\d+)–(\d+) min<\/p>/).map(Number);
      assert.equal(from, at, 'los tramos van seguidos');
      at = to;
      assert.equal((li.match(/class="s-link"/g) || []).length, 1);
    }
    assert.equal(at, 50);
    // Los dos últimos tramos (para casa) no llevan pregunta; los demás, sí.
    assert.deepEqual(items.map((li) => li.includes('class="s-ask"')), [true, true, true, true, false]);
  }
  assert.equal((section('mistakes').match(/<li>/g) || []).length, 6);
  // Encabezados: h1 de la página, h2 de cada sección y h3 de cada clase.
  assert.equal((teach.match(/<h1\b/g) || []).length, 1);
  assert.match(s, /<h2 id="sessions-title"/);
  assert.match(section('mistakes'), /<h2 id="mistakes-title"/);
  assert.equal((s.match(/<h3 /g) || []).length, 2);
});

test('F6h H2 · cada enlace abre el paso que dice, con predicción donde hay pregunta', () => {
  const expect = {
    s1m0: ['m0', null, 1], s1m1: ['route', 'level', 1], tPred: ['route', 'forward', 1], s1back: ['route', 'backward', 1], s1ex: ['ex', null, 0],
    s2m4: ['route', 'float', 1], s2crit: ['route', 'critical', 1], s2m2: ['route', 'succTable', 1], s2pt: ['route', 'eventForward', 1], reto: ['route', 'succTable', 0],
  };
  const labs = [...section('sessions').matchAll(/href="([^"]+)" data-lab="([^"]+)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(labs.map(([, k]) => k), Object.keys(expect));
  for (const [href, k] of labs) {
    assert.equal(href.replace(/&amp;/g, '&'), labHref(k, 'es'), k);
    const { state, warning } = decode(k);
    assert.equal(warning, undefined, k);
    const [v, kind, pred] = expect[k];
    assert.equal(state.v, v, k);
    assert.equal(state.pred, pred, k);
    if (kind) assert.equal((state.graph === 'aoa' ? pert : roy)[state.step].kind, kind, k);
  }
  // Lo que nombran las preguntas.
  const st = (k) => decode(k).state;
  assert.equal(roy[st('s1m1').step].level, 2);
  assert.equal(roy[st('s1back').step].act, '@E', 'la pasada hacia atrás empieza en el fin');
  assert.equal(roy[st('s2m4').step].float, 'TF');
  assert.equal(pert[st('s2pt').step].event, 3);
  assert.equal(st('s1ex').lv, 'easy');
  assert.equal(st('reto').view, 'reto');
});

test('F6h H3 · las preguntas hablan de lo que hay en el Ejercicio 6', () => {
  const s = C.solve(p6);
  const predsOf = (a) => s.trace.find((x) => x.kind === 'forward' && x.act === a).formula.terms.map((t) => t.from).sort();
  const succsOf = (a) => s.trace.find((x) => x.kind === 'backward' && x.act === a).formula.terms.map((t) => t.from).sort();
  assert.deepEqual(predsOf('E'), ['A', 'B']);
  assert.deepEqual(predsOf('I'), ['E', 'F', 'G']);
  assert.deepEqual(succsOf('B'), ['E', 'F', 'G']);
  const fl = (f) => s.trace.find((x) => x.kind === 'float' && x.float === f);
  assert.ok(fl('FF').ask.includes('C.FF'), 'la holgura libre de C es la del ejemplo');
  assert.ok(fl('IF').ask.includes('G.IF'), 'la independiente de G es la del ejemplo');
  const net = A.build(p6);
  const into3 = net.arcs.filter((a) => a.to === 3).map((a) => a.act).concat(net.dummies.filter((d) => d.to === 3).map((d) => d.name));
  assert.deepEqual(into3.sort(), ['A', 'f1']);
  for (const lang of ['es', 'en']) assert.match(messages[lang].s2dAsk, /\bA\b[\s\S]*\bf1\b/);
});

test('F6h H4 · textos en los dos idiomas; el HTML trae el español; la portada lo anuncia', () => {
  const keys = [...section('sessions').concat(section('mistakes')).matchAll(/data-i18n="([^"]+)">([^<]*)</g)];
  assert.ok(keys.length > 50);
  for (const [, k, text] of keys) {
    assert.equal(text.replace(/&amp;/g, '&'), messages.es[k], k);
    assert.ok(messages.en[k] && messages.en[k].trim(), `en: ${k}`);
  }
  assert.match(messages.es.teachDesc, /, y dos clases preparadas\.$/);
  assert.match(messages.en.teachDesc, /, and two ready-made classes\.$/);
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(home.includes(`<p data-i18n="teachDesc">${messages.es.teachDesc}</p>`));
});
