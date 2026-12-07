'use strict';
// F6c · Itinerario (spec f6c-itinerario): M1 por niveles, M2 hasta numerar, barra de itinerario y pseudocódigo por tramos;
// lo que se comprueba sin navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
require('../js/i18n-lab.js');
const E = require('../js/core/examples.js');
const P = require('../js/core/project.js');
const C = require('../js/core/cpm.js');
const T = require('../js/core/topo.js');
const G = require('../js/core/generator.js');
const U = require('../js/core/urlstate.js');
const Pr = require('../js/predict.js');
const NR = require('../js/narrate.js');
const Lrn = require('../js/learn.js');

const solve = (rows, mode) => { const p = P.parse(rows, mode).project; return { p, s: C.solve(p) }; };
const projects = () => {
  const out = E.list().map((x) => E.get(x.id || x)).filter((e) => !e.structureOnly).map((e) => [e.id, e.rows, e.mode]);
  for (let sd = 1; out.length < 11 + 200 && sd < 2000; sd++) {
    const g = G.generate(sd, G.LEVELS[['easy', 'medium', 'hard'][sd % 3]]);
    if (g.ok) out.push([`gen${sd}`, g.rows, g.mode]);
  }
  return out;
};

test('F6c C1 · Mecánicas: tabla, cinco niveles (A-B-C-D, E-F-G, H-I, J, K), la red y la pasada hacia delante en el 7', () => {
  const e = E.get('ej6');
  const { s } = solve(e.rows, e.mode);
  assert.equal(s.trace.length, 37);
  assert.deepEqual(s.trace.slice(0, 8).map((x) => x.kind + (x.level ? `${x.level}:${x.acts.join('')}` : '') + (x.act ? `:${x.act}` : '')),
    ['table', 'level1:ABCD', 'level2:EFG', 'level3:HI', 'level4:J', 'level5:K', 'build', 'forward:A']);
  assert.equal(s.trace.findIndex((x) => x.kind === 'float'), 31, 'M4 empieza en el paso 31');
});

test('F6c C1 · en los ejemplos y 200 tablas al azar: cada actividad en un solo nivel, el de topo.levels, y los pasos de nivel entre la tabla y la red', () => {
  const ps = projects();
  assert.ok(ps.length >= 211, `${ps.length} proyectos`);
  for (const [id, rows, mode] of ps) {
    const { p, s } = solve(rows, mode);
    const lv = T.order(p).levels;
    const steps = s.trace.filter((x) => x.kind === 'level');
    const max = Math.max(...p.activities.map((a) => lv.get(a.id)));
    assert.deepEqual(steps.map((x) => x.level), Array.from({ length: max }, (_, i) => i + 1), id);
    const seen = steps.flatMap((x) => x.acts);
    assert.equal(seen.length, p.activities.length, id);
    assert.equal(new Set(seen).size, p.activities.length, id);
    for (const x of steps) for (const a of x.acts) assert.equal(lv.get(a), x.level, `${id} ${a}`);
    // Cada actividad de un nivel tiene sus predecesoras en niveles anteriores, y alguna en el anterior (si no es el 1).
    for (const x of steps) for (const a of x.acts) {
      const pl = (p.preds[a] || []).map((q) => lv.get(q));
      assert.ok(pl.every((l) => l < x.level), `${id} ${a}`);
      if (x.level > 1) assert.ok(pl.includes(x.level - 1), `${id} ${a}`);
    }
    const kinds = s.trace.map((x) => x.kind);
    assert.deepEqual(kinds.slice(0, max + 2), ['table', ...Array(max).fill('level'), 'build'], id);
  }
});

test('F6c C2 · predicción de un nivel: un conjunto exacto, vacío sin rellenar, solución y reintento', () => {
  const e = E.get('ej6');
  const { s } = solve(e.rows, e.mode);
  const st = s.trace[3];   // nivel 3: H, I
  assert.equal(Pr.hasPrediction(st), true);
  assert.equal(Pr.retries(st), true);
  const chk = (set) => Pr.check(st, new Map([[Pr.LEVEL_ACTS, new Set(set)]])).get(Pr.LEVEL_ACTS);
  assert.equal(chk(['H', 'I']), 'ok');
  assert.equal(chk(['I', 'H']), 'ok');
  assert.equal(chk(['H']), 'wrong');
  assert.equal(chk(['H', 'I', 'J']), 'wrong');
  assert.equal(chk([]), 'empty');
  assert.deepEqual(Pr.levelDiff(st, new Map([[Pr.LEVEL_ACTS, new Set(['H', 'J'])]])), { missing: ['I'], extra: ['J'] });
  assert.deepEqual([...Pr.answersOf(st).get(Pr.LEVEL_ACTS)].sort(), ['H', 'I']);
  assert.equal(Pr.diagnose(st, new Map([[Pr.LEVEL_ACTS, new Set(['J'])]]), new Map()).size, 0, 'sin errores típicos');
});

test('F6c · la narración de los pasos de nivel y de la red completa, con los textos aprobados', () => {
  const e = E.get('ej6');
  const { p, s } = solve(e.rows, e.mode);
  const ctx = (lang, hide) => ({ lang, nota: 'en', solution: s, project: p, unit: 'días', hide, numFmt: String });
  const n = (k, lang, hide) => NR.narrate(s.trace[k], ctx(lang, hide));
  assert.deepEqual([n(1, 'es').title, n(1, 'es').text], ['La red por niveles · nivel 1', 'Nivel 1: las actividades sin predecesoras, A, B, C y D. Salen del nodo de inicio y forman la primera columna.']);
  assert.equal(n(2, 'es').text, 'Nivel 2: las actividades que ya tienen dibujadas todas sus predecesoras, E, F y G. Cada una va una columna a la derecha de su predecesora de nivel más alto.');
  assert.equal(n(3, 'es', true).text, '¿Qué actividades van en el nivel 3? Son las que ya tienen dibujadas todas sus predecesoras.');
  assert.equal(n(1, 'en', true).text, 'Which activities go in level 1? Those with no predecessors.');
  assert.equal(n(4, 'en').title, 'Building by levels · level 4');
  assert.equal(n(6, 'es').text, 'Se añade el nodo de fin, al que llegan las actividades sin sucesoras (K). La red ROY está completa: cada actividad es un nodo y cada flecha, una precedencia.');
  assert.equal(n(6, 'en').text, 'The end node is added; the activities with no successors (K) lead into it. The activity-on-node network is complete: each activity is a node and each arrow a precedence.');
});

test('F6c C3 · la marca rl=1: los pasos ≥ 1 de la ruta y del taller la llevan (también en la PERT); el paso 0 y las demás vistas, no', () => {
  const enc = (o) => U.encode(Object.assign(U.defaults(), o));
  assert.match(enc({ v: 'route', step: 1 }), /&rl=1&/);
  assert.match(enc({ v: 'work', step: 9, t: [{ id: 'A', duration: '2', links: '' }] }), /&rl=1&/);
  assert.doesNotMatch(enc({ v: 'route', step: 0 }), /rl=/);
  assert.match(enc({ v: 'route', step: 9, graph: 'aoa' }), /&rl=2&/, 'F6f (A4): en la PERT, rl=2');
  assert.doesNotMatch(enc({ v: 'unc', step: 3 }), /rl=/);
  const r = U.decode('#v=route&ex=ej6&step=7&rl=1&lang=es');
  assert.equal(r.warning, undefined, 'rl es una clave conocida');
  assert.equal(r.state.step, 7);
  assert.equal('rl' in r.state, false, 'no entra en el estado');
});

test('F6c C4 · los títulos de la barra son los de las tarjetas de la portada', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'portal-content.js'), 'utf8');
  const titles = [...src.matchAll(/m(\d)Title: '([^']*)'/g)];
  for (const lang of ['es', 'en']) {
    const want = titles.slice(lang === 'es' ? 0 : 8, lang === 'es' ? 8 : 16);
    for (const [, n, title] of want) assert.equal(I.t(lang, `it.titles.m${n}`), title, `${lang} m${n}`);
  }
  for (const k of ['label', 'home', 'pertTimes', 'pertTimesShort', 'prev', 'next']) assert.ok(I.t('es', `it.${k}`) !== `it.${k}` && I.t('en', `it.${k}`) !== `it.${k}`, k);
});

test('F6c C6 · el pseudocódigo por tramos: M1 hasta el nivel, M3 hasta la pasada hacia atrás, M2 hasta numerar', () => {
  for (const lang of ['es', 'en']) {
    assert.equal(Lrn.pseudo[lang].length, 13);
    // F6q: la línea del nivel empieza por el de Inicio (sin máximos de conjuntos vacíos).
    assert.match(Lrn.pseudo[lang][1], lang === 'es' ? /^nivel\(Inicio\) ← 0;\s+nivel\(j\) ← 1 \+ máx/ : /^level\(Start\) ← 0;\s+level\(j\) ← 1 \+ max/);
    assert.match(Lrn.pseudo[lang][Lrn.PSEUDO_UPTO.m3 - 1], /LS\(i\) ← LF\(i\) − d\(i\)/);
    assert.match(Lrn.pseudoPert[lang][Lrn.PSEUDO_UPTO.m2 - 1], lang === 'es' ? /^numerar/ : /^numbering/);
  }
  assert.equal(Lrn.PSEUDO_UPTO.m1, 2);
  assert.deepEqual(Lrn.pseudoLines({ kind: 'level' }), [1]);
  assert.deepEqual(Lrn.pseudoLines({ kind: 'build' }), [1]);
  assert.equal(Lrn.topicFor({ kind: 'level' }, 'net'), 'build');
  // Cada paso de cada tramo resalta líneas que se ven en su tramo.
  const e = E.get('ej6');
  const { s } = solve(e.rows, e.mode);
  for (const st of s.trace) {
    const m = ['table', 'level', 'build'].includes(st.kind) ? 'm1' : ['forward', 'backward'].includes(st.kind) ? 'm3' : 'm4';
    const upto = Lrn.PSEUDO_UPTO[m] || Lrn.pseudo.es.length;
    assert.ok(Lrn.pseudoLines(st).every((i) => i < upto), `${st.kind} en ${m}`);
  }
});

test('F6c C4 (revisión F3) · fuera de la ruta, la barra usa los destinos de las tarjetas de la portada', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  const pc = fs.readFileSync(path.join(__dirname, '..', 'js', 'portal-content.js'), 'utf8');
  const mapOf = (src, re) => Object.fromEntries([...src.match(re)[1].matchAll(/(\w+): '([^']*)'/g)].map((m) => [m[1], m[2]]));
  const bar = mapOf(app, /const portal = \{([^}]*)\}/);
  const cards = mapOf(pc, /const TARGETS = \{([^}]*)\}/);
  const norm = (h) => { const q = new URLSearchParams(h); q.delete('rl'); return [...q.entries()].sort().join('&'); };
  for (const m of ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']) assert.equal(norm(bar[m]), norm(cards[m]), m);
});
