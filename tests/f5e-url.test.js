'use strict';
// F5e · Colchones (spec f5e-colchones; plan P2–P4, T002): los ejemplos nuevos (ns74 y mec6) con el estado con que abren
// (opens), las claves wb, wf y wn, la duración con protección en la tabla propia (wt versión 2) y en core/resource.parse.
const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../js/core/urlstate.js');
const S = require('../js/store.js');
const R = require('../js/core/resource.js');
const X = require('../js/core/resex.js');
const B = require('../js/core/buffers.js');

const enc = (st) => U.encode(Object.assign(U.defaults(), { v: 'rs' }, st));
const dec = (h) => U.decode(h);

test('F5e T002 · ns74 y mec6 abren con recursos limitados, el calendario de la regla hacia atrás y los colchones', () => {
  const a = dec('#v=rs&we=ns74').state;
  assert.deepEqual([a.we, a.wc, a.ws, a.wp, a.wb, a.wf, a.wn], ['ns74', 'sgs', 'sb', 'slk', 1, 'half', 0]);
  const m = dec('#v=rs&we=mec6').state;
  assert.deepEqual([m.we, m.wc, m.ws, m.wp, m.wb], ['mec6', 'sgs', 'pb', 'slk', 1]);
  // Un enlace con el estado de partida no lleva nada más; lo que cambia, sí (también lo que vale lo de todos: ws=sf, wb=0).
  assert.equal(enc({ we: 'ns74', wc: 'sgs', ws: 'sb', wp: 'slk', wb: 1 }), '#v=rs&step=0&nota=en&we=ns74');
  assert.equal(enc({ we: 'ns74', wc: 'sgs', ws: 'sf', wp: 'slk', wb: 1 }), '#v=rs&step=0&nota=en&we=ns74&ws=sf');
  assert.equal(enc({ we: 'ns74', wc: 'sgs', ws: 'sb', wp: 'slk', wb: 0 }), '#v=rs&step=0&nota=en&we=ns74&wb=0');
  assert.equal(enc({ we: 'ns74', wc: 'es', ws: 'sb', wp: 'slk', wb: 1 }), '#v=rs&step=0&nota=en&we=ns74&wc=es');
  for (const st of [{ we: 'ns74', ws: 'sf' }, { we: 'ns74', wb: 0 }, { we: 'mec6', wp: 'lft', wf: 'rss', wn: 1 }, { we: 'ns74', wc: 'opt' }]) {
    const full = Object.assign({}, U.RS.OPENS[st.we], st);
    const back = dec(enc(full)).state;
    for (const k of Object.keys(full)) assert.deepEqual(back[k], full[k], `${JSON.stringify(st)} · ${k}`);
  }
});

test('F5e T002 · wb, wf y wn: se escriben si no son los de partida, también con un cálculo sin colchones', () => {
  assert.equal(enc({ we: 'k85', wc: 'sgs', ws: 'sb', wb: 1, wf: 'rss', wn: 2 }), '#v=rs&step=0&nota=en&we=k85&wc=sgs&ws=sb&wb=1&wf=rss&wn=2');
  const kd = dec('#v=rs&we=k85&wc=sgs&ws=sb&wb=1&wf=rss&wn=2');
  assert.deepEqual([kd.state.wb, kd.state.wf, kd.state.wn], [1, 'rss', 2]);
  assert.equal(kd.warning, undefined, 'un enlace bueno con wf y wn se lee sin aviso (revisión F4)');
  // Revisión F16: con otro cálculo (hacia delante, óptimo o a mano) se escriben igual, para volver a ellos como estaban.
  assert.equal(enc({ we: 'k85', wc: 'sgs', ws: 'sf', wb: 1, wf: 'rss', wn: 2 }), '#v=rs&step=0&nota=en&we=k85&wc=sgs&wb=1&wf=rss&wn=2');
  assert.equal(enc({ we: 'k81', wb: 1 }), '#v=rs&step=0&nota=en&wb=1');
  const off = enc({ we: 'ns74', wc: 'opt', ws: 'sb', wp: 'slk', wb: 0 });
  assert.equal(off, '#v=rs&step=0&nota=en&we=ns74&wc=opt&wb=0');
  assert.deepEqual([dec(off).state.wc, dec(off).state.wb], ['opt', 0], 'ns74 abre con colchones: el 0 no se pierde');
  for (const wc of ['man', 'opt']) assert.equal(dec(enc({ we: 'k85', wc, ws: 'sb', wb: 1, wf: 'rss' })).state.wf, 'rss', wc);
  // Revisión F15: el borde de arriba de wn (9, la décima cadena) se escribe y se lee.
  assert.equal(enc({ we: 'k85', wn: 9 }), '#v=rs&step=0&nota=en&we=k85&wn=9');
  const n9 = dec('#v=rs&we=k85&wn=9');
  assert.deepEqual([n9.state.wn, n9.warning], [9, undefined]);
  // Valores que no valen: el enlace se marca.
  for (const h of ['#v=rs&wb=2', '#v=rs&wf=otra', '#v=rs&wn=x', '#v=rs&wn=10']) assert.equal(dec(h).warning, 'malformed', h);
  // Fuera de la vista de recursos, las claves vuelven a su valor de partida.
  const r = dec('#v=route&wb=1&wf=rss&wn=3').state;
  assert.deepEqual([r.wb, r.wf, r.wn], [0, 'half', 0]);
});

test('F5e T002 · tabla propia: la duración con protección (p) en wt versión 2; los enlaces de la versión 1 se siguen leyendo', () => {
  const rows = [{ id: 'A', name: '', links: '', d: '4', r1: '1', r2: '', r3: '' }, { id: 'B', name: 'b', links: 'A', d: '3', r1: '', r2: '', r3: '' }];
  const v1 = enc({ we: 'own', wt: rows });
  const back1 = dec(v1).state.wt;
  assert.deepEqual(back1.map((r) => [r.id, r.d, 'p' in r]), [['A', '4', false], ['B', '3', false]]);
  // Revisión F5: un enlace literal de antes de la F5e (versión 1, hecho con el código de 3d3a1a4^) se lee igual y la
  // tabla sin p se sigue escribiendo así.
  const LIT = '#v=rs&step=0&nota=en&we=own&wt=LYxFhbLYiIIiFgihAiGkLGMLiEJERdgYiIULg8JGcRhUShJiiZdLsA';
  assert.equal(v1, LIT);
  const lit = dec(LIT);
  assert.equal(lit.warning, undefined);
  assert.deepEqual(lit.state.wt.map((r) => [r.id, r.name, r.links, r.d, r.r1, 'p' in r]), [['A', '', '', '4', '1', false], ['B', 'b', 'A', '3', '', false]]);
  // Sin ninguna p, el enlace es el mismo de antes (versión 1).
  const old = U.RS.cleanWt(rows);
  assert.equal(enc({ we: 'own', wt: old }), v1);
  const withP = rows.map((r, i) => Object.assign({}, r, { p: i === 0 ? '9' : '' }));
  const v2 = enc({ we: 'own', wt: withP });
  assert.notEqual(v2, v1);
  assert.deepEqual(dec(v2).state.wt.map((r) => [r.id, r.p]), [['A', '9'], ['B', undefined]]);
  assert.equal(U.RS.cleanWt(withP)[0].p, '9');
});

test('F5e T002 · core/resource.parse lee p: vacía (el doble, en buffers), un entero ≥ d o el error badProtected', () => {
  const row = (id, d, p) => ({ id, links: '', d, r1: '1', r2: '', r3: '', p });
  const ok = R.parse([row('A', '4', ''), row('B', '3', '7')], [{ name: 'R', cap: '' }], 'lim');
  assert.deepEqual(ok.project.activities.map((a) => [a.id, a.p]), [['A', undefined], ['B', 7]]);
  assert.ok(!('p' in ok.project.activities[0]), 'sin p, la actividad es la de siempre');
  assert.deepEqual(B.protectedOf(ok.project), { A: 8, B: 7 });
  for (const p of ['2', 'x', '3.5', '1000']) {
    const bad = R.parse([row('A', '4', p)], [{ name: 'R', cap: '' }], 'lim');
    assert.equal(bad.project, null, p);
    assert.deepEqual(bad.report.errors.map((e) => [e.code, e.row]), [['badProtected', 0]], p);
  }
  // Igual que la ajustada: vale (recorte 0).
  assert.equal(R.parse([row('A', '4', '4')], [{ name: 'R', cap: '' }], 'lim').project.activities[0].p, 4);
});

test('F5e T002 · los ejemplos: Nicholas y Steyn (tabla 7.4, con el técnico) y Mecánicas con 6 operarios', () => {
  const ns = X.get('ns74');
  assert.equal(ns.mode, 'lim');
  assert.deepEqual(ns.rows.map((r) => [r.id, r.links, r.d, r.r1, r.p]), [['P', '', '4', '0', '8'], ['Q', 'P', '6', '1', '12'], ['R', 'Q', '4', '0', '8'],
    ['S', '', '2', '0', '4'], ['T', 'S', '10', '1', '20'], ['Z', 'R, T', '2', '1', '4']]);
  assert.deepEqual(ns.res.map((r) => r.cap), [1]);
  assert.deepEqual(ns.expected, { T: 24, chain: ['S', 'T', 'Q', 'R', 'Z'], half: { project: 12, feeding: 2, commit: 36 }, rss: { project: 13, feeding: 4, commit: 37 } });
  const mec = X.get('mec6');
  assert.deepEqual(mec.rows.map((r) => [r.id, r.d, r.r1]), [['A', '2', '1'], ['B', '3', '2'], ['C', '2', '3'], ['D', '8', '3'], ['E', '4', '2'], ['F', '3', '1'],
    ['G', '2', '1'], ['H', '1', '1'], ['I', '2', '1'], ['J', '3', '1'], ['K', '1', '3']]);
  assert.deepEqual(mec.res.map((r) => r.cap), [6]);
  assert.deepEqual(mec.expected, { T: 14, chains: [['B', 'G', 'D', 'K'], ['B', 'G', 'F', 'I', 'J', 'K']], half: { project: 7, commit: 26 }, rss: { project: 9, commit: 28 } });
  // Las cifras, con el núcleo y el estado con que abren.
  for (const id of ['ns74', 'mec6']) {
    const ex = X.get(id); const o = U.RS.OPENS[id];
    const p = R.parse(ex.rows, ex.res.map((r) => ({ name: r.name.es, cap: String(r.cap) })), ex.mode).project;
    const s = R.sgs(p, { scheme: o.ws[0], dir: 'b', rule: o.wp });
    const chains = R.chains(p, s.S, 'b');
    assert.equal(s.T, ex.expected.T, id);
    assert.deepEqual(chains[0], (ex.expected.chains || [ex.expected.chain])[0], id);
    for (const rule of ['half', 'rss']) {
      const h = B.place(p, s.S, chains[0], { rule });
      assert.deepEqual([h.project.size, h.commit], [ex.expected[rule].project, ex.expected[rule].commit], `${id} ${rule}`);
      if (ex.expected[rule].feeding != null) assert.equal(h.feeding[0].size, ex.expected[rule].feeding);
    }
  }
  assert.ok(ns.title.es && ns.title.en && ns.source.es && ns.source.en && mec.title.es && mec.title.en && mec.source.es && mec.source.en);
});

test('F5e T002 · store: elegir ns74 o mec6 aplica su estado de partida; wb, wf y wn se cambian y vuelven al paso 0', () => {
  let s = Object.assign(U.defaults(), { v: 'rs', we: 'k81', ws: 'pf', wp: 'lft', step: 3 });
  s = S.reduce(s, { type: 'rs', we: 'ns74' });
  assert.deepEqual([s.we, s.wc, s.ws, s.wp, s.wb, s.wf, s.wn, s.step], ['ns74', 'sgs', 'sb', 'slk', 1, 'half', 0, 0]);
  s = S.reduce(Object.assign(s, { step: 2 }), { type: 'rs', wf: 'rss' });
  assert.deepEqual([s.wf, s.step], ['rss', 0]);
  s = S.reduce(Object.assign(s, { step: 2 }), { type: 'rs', wn: 1 });
  assert.deepEqual([s.wn, s.step], [1, 0]);
  // Revisión F13: volver a la primera cadena (wn = 0) y apagar los colchones también vuelven al paso 0.
  s = S.reduce(Object.assign(s, { step: 2 }), { type: 'rs', wn: 0 });
  assert.deepEqual([s.wn, s.step], [0, 0]);
  s = S.reduce(Object.assign(s, { step: 2 }), { type: 'rs', wn: 9 });
  assert.deepEqual([s.wn, s.step], [9, 0], 'revisión F15: 9 vale');
  s = S.reduce(Object.assign(s, { step: 2 }), { type: 'rs', wn: 1 });
  s = S.reduce(Object.assign(s, { step: 3 }), { type: 'rs', wb: 0 });
  assert.deepEqual([s.wb, s.step], [0, 0]);
  for (const bad of [{ wb: 2 }, { wf: 'x' }, { wn: -1 }, { wn: 10 }, { wn: 1.5 }]) {
    const t = S.reduce(s, Object.assign({ type: 'rs' }, bad));
    assert.deepEqual([t.wb, t.wf, t.wn], [s.wb, s.wf, s.wn], JSON.stringify(bad));
  }
  // Otro proyecto: mec6 con lo suyo; de vuelta a k81, sin colchones.
  s = S.reduce(s, { type: 'rs', we: 'mec6' });
  assert.deepEqual([s.ws, s.wp, s.wb, s.wf, s.wn], ['pb', 'slk', 1, 'half', 0]);
  s = S.reduce(s, { type: 'rs', we: 'k81' });
  assert.deepEqual([s.we, s.wc, s.wb], ['k81', 'es', 0]);
});
