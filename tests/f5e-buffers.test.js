'use strict';
// F5e · Colchones de la cadena crítica (spec f5e-colchones; plan P1, T001): core/buffers. Las cifras de Nicholas y Steyn
// (2012, tabla 7.4 y figs. 7.16–7.20) vienen del libro; las de colocación y las de Mecánicas con 6 operarios, de la
// cuenta a mano del plan («Cifras que comprobará T001»), hecha con la regla de colocación de Newbold (pp. 97–98).
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/core/resource.js');
const B = require('../js/core/buffers.js');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');

const row = (id, links, d, use) => ({ id, links, d: String(d), r1: use == null ? '' : String(use), r2: '', r3: '' });
// Tabla 7.4: ajustadas (la mitad de las de la tabla); el técnico (1) en Q, T y Z.
const NS = [row('P', '', 4, 0), row('Q', 'P', 6, 1), row('R', 'Q', 4, 0), row('S', '', 2, 0), row('T', 'S', 10, 1), row('Z', 'R, T', 2, 1)];
const ns = (cap) => R.parse(NS, [{ name: 'Técnico', cap: cap == null ? '' : String(cap) }], 'lim').project;
// Mecánicas con los operarios del cap. 13 del libro y 6 disponibles.
const OPS = { A: 1, B: 2, C: 3, D: 3, E: 2, F: 1, G: 1, H: 1, I: 1, J: 1, K: 3 };
const pj = P.parse(E.get('ej6').rows, E.get('ej6').mode).project;
const mec = R.parse(pj.activities.map((a) => row(a.id, pj.preds[a.id].join(', '), a.d, OPS[a.id])), [{ name: 'Operarios', cap: '6' }], 'lim').project;

const late = (p, scheme, rule) => R.sgs(p, { scheme, dir: 'b', rule });
const pick = (S, ids) => Object.fromEntries(ids.map((id) => [id, S[id]]));

test('F5e T001 · size: 50 % y raíz de la suma de cuadrados, hacia arriba a un entero (sin falsos decimales)', () => {
  assert.deepEqual(B.size('half', [4, 6, 4, 2]), { exact: 8, size: 8 });
  assert.deepEqual(B.size('rss', [4, 6, 4, 2]), { exact: Math.sqrt(72), size: 9 });
  assert.deepEqual(B.size('half', [2, 4, 1]), { exact: 3.5, size: 4 });
  assert.equal(B.size('rss', [3, 4]).size, 5, '√25 = 5, no 6');
  assert.equal(B.size('half', [0.1, 0.2, 0.3]).size, 1, '0,3 → 1');
  assert.equal(B.size('rss', [0.1 * 3]).size, 1);
  assert.equal(B.size('half', [0.2, 0.4, 0.4, 15]).size, 8, '16/2 = 8 aunque la suma en binario sea 16,000…01');
  assert.deepEqual(B.size('half', []), { exact: 0, size: 0 });
  assert.deepEqual(B.size('rss', [0, 0]), { exact: 0, size: 0 });
  assert.equal(B.size('half', [1.1, 3.2, 1.7]).size, 3, '(1,1 + 3,2 + 1,7) / 2 = 3,0000000000000004 en binario: 3');
  assert.equal(B.size('half', [-2]).size, 0, 'un recorte negativo no da un colchón negativo');
  assert.throws(() => B.size('otra', [1]));
});

test('F5e T001 · protectedOf: el doble de la ajustada si no se da; si no, la dada', () => {
  const p = ns(1);
  assert.deepEqual(B.protectedOf(p), { P: 8, Q: 12, R: 8, S: 4, T: 20, Z: 4 });
  const q = Object.assign({}, p, { activities: p.activities.map((a) => (a.id === 'T' ? Object.assign({}, a, { p: 13 }) : a)) });
  assert.equal(B.protectedOf(q).T, 13);
});

test('F5e T001 · feeding: una por cada actividad fuera de la cadena que precede a una de la cadena; su camino más largo', () => {
  assert.deepEqual(B.feeding(ns(null), ['P', 'Q', 'R', 'Z']), [{ from: 'T', to: ['Z'], path: ['S', 'T'] }]);
  assert.deepEqual(B.feeding(ns(1), ['S', 'T', 'Q', 'R', 'Z']), [{ from: 'P', to: ['Q'], path: ['P'] }]);
  // Calendario de 22 con el técnico: P–Q–T–Z; R va de Q a Z y S antes de T. Por el orden de la cadena: T antes que Z.
  assert.deepEqual(B.feeding(ns(1), ['P', 'Q', 'T', 'Z']), [{ from: 'S', to: ['T'], path: ['S'] }, { from: 'R', to: ['Z'], path: ['R'] }]);
  // Mecánicas, B–G–D–K: C ante G; H y J ante K (H por A–E–H, 7; J por A–E–I–J, 11; empate de predecesoras, la primera de la tabla).
  assert.deepEqual(B.feeding(mec, ['B', 'G', 'D', 'K']), [
    { from: 'C', to: ['G'], path: ['C'] },
    { from: 'H', to: ['K'], path: ['A', 'E', 'H'] },
    { from: 'J', to: ['K'], path: ['A', 'E', 'I', 'J'] },
  ]);
  assert.deepEqual(B.feeding(mec, ['B', 'G', 'F', 'I', 'J', 'K']).map((f) => [f.from, f.to, f.path]), [
    ['C', ['G'], ['C']], ['E', ['I'], ['A', 'E']], ['D', ['K'], ['D']], ['H', ['K'], ['A', 'E', 'H']]]);
});

test('F5e T001 · Nicholas y Steyn sin el límite: P–Q–R–Z; S–T no cabe ante Z y Z se retrasa (fig. 7.18: compromiso en 28)', () => {
  const p = ns(null);
  const s = late(p, 's', 'slk');
  assert.deepEqual([s.T, R.chains(p, s.S, 'b')], [16, [['P', 'Q', 'R', 'Z']]]);
  const h = B.place(p, s.S, ['P', 'Q', 'R', 'Z'], { rule: 'half' });
  assert.deepEqual(h.project, { cuts: [4, 6, 4, 2], exact: 8, size: 8, start: 20, commit: 28 });
  assert.equal(h.feeding.length, 1);
  assert.deepEqual(h.feeding[0], { from: 'T', to: 'Z', path: ['S', 'T'], cuts: [2, 10], exact: 6, size: 6, start: 12, end: 18, moved: { S: 2, T: 2 }, delay: 4 });
  assert.deepEqual(pick(h.S, ['P', 'Q', 'R', 'S', 'T', 'Z']), { P: 0, Q: 4, R: 10, S: 0, T: 2, Z: 18 });
  assert.deepEqual([h.T, h.commit], [20, 28]);
  assert.deepEqual(h.warnings, [{ kind: 'delay', from: 'T', to: 'Z', by: 4 }]);
  const r = B.place(p, s.S, ['P', 'Q', 'R', 'Z'], { rule: 'rss' });
  assert.deepEqual([r.project.size, r.feeding[0].size, r.feeding[0].delay, r.S.Z, r.T, r.commit], [9, 11, 9, 23, 25, 34]);
  assert.equal(r.feeding[0].exact, Math.sqrt(104));
  // El calendario de entrada no cambia.
  assert.deepEqual(s.S, { P: 0, Q: 4, R: 10, S: 2, T: 4, Z: 14 });
});

test('F5e T001 · Nicholas y Steyn con el técnico, serie y slk (24, S–T–Q–R–Z): P se adelanta (fig. 7.20)', () => {
  const p = ns(1);
  const s = late(p, 's', 'slk');
  assert.deepEqual([s.T, R.chains(p, s.S, 'b')], [24, [['S', 'T', 'Q', 'R', 'Z']]]);
  const chain = ['S', 'T', 'Q', 'R', 'Z'];
  const h = B.place(p, s.S, chain, { rule: 'half' });
  assert.deepEqual([h.project.size, h.feeding[0].size, h.feeding[0].moved, h.feeding[0].delay, h.S.P, h.T, h.commit], [12, 2, { P: 2 }, 0, 6, 24, 36]);
  assert.deepEqual([h.feeding[0].start, h.feeding[0].end], [10, 12]);
  assert.deepEqual(h.warnings, []);
  const r = B.place(p, s.S, chain, { rule: 'rss' });
  assert.deepEqual([r.project.size, r.feeding[0].size, r.S.P, r.commit], [13, 4, 4, 37]);
});

test('F5e T001 · con el técnico y otra regla (22, P–Q–T–Z): dos colchones de alimentación, los dos caben', () => {
  const p = ns(1);
  const s = late(p, 'p', 'slk');
  assert.deepEqual([s.T, R.chains(p, s.S, 'b')], [22, [['P', 'Q', 'T', 'Z']]]);
  const h = B.place(p, s.S, ['P', 'Q', 'T', 'Z'], { rule: 'half' });
  assert.deepEqual(h.feeding.map((f) => [f.from, f.to, f.size, f.moved, f.delay]), [['S', 'T', 1, { S: 1 }, 0], ['R', 'Z', 2, { R: 2 }, 0]]);
  assert.deepEqual([h.project.size, h.commit], [11, 33]);
  const r = B.place(p, s.S, ['P', 'Q', 'T', 'Z'], { rule: 'rss' });
  assert.deepEqual(r.feeding.map((f) => [f.from, f.size, f.moved]), [['S', 2, { S: 2 }], ['R', 4, { R: 4 }]]);
  assert.deepEqual([r.project.size, r.commit], [13, 35]);
});

test('F5e T001 · Mecánicas con 6 operarios (paralelo, slk, 14; B–G–D–K): adelantar en cascada y retrasar K', () => {
  const s = late(mec, 'p', 'slk');
  assert.equal(s.T, 14);
  assert.deepEqual(R.chains(mec, s.S, 'b'), [['B', 'G', 'D', 'K'], ['B', 'G', 'F', 'I', 'J', 'K']]);
  const h = B.place(mec, s.S, ['B', 'G', 'D', 'K'], { rule: 'half' });
  assert.deepEqual(h.feeding.map((f) => [f.from, f.to, f.size, f.moved, f.delay]), [
    ['C', 'G', 1, { C: 1 }, 0],
    ['H', 'K', 4, { H: 4 }, 0],
    ['J', 'K', 6, { A: 1, E: 1, F: 1, I: 1, J: 1 }, 5],
  ]);
  assert.deepEqual(h.S, { A: 1, B: 0, C: 0, D: 5, E: 3, F: 4, G: 3, H: 8, I: 7, J: 9, K: 18 });
  assert.deepEqual([h.project.size, h.T, h.commit], [7, 19, 26]);
  assert.deepEqual(h.warnings, [{ kind: 'delay', from: 'J', to: 'K', by: 5 }]);
  const r = B.place(mec, s.S, ['B', 'G', 'D', 'K'], { rule: 'rss' });
  assert.deepEqual(r.feeding.map((f) => [f.from, f.size, f.delay]), [['C', 2, 1], ['H', 5, 0], ['J', 6, 4]]);
  assert.deepEqual(r.S, { A: 1, B: 0, C: 0, D: 6, E: 3, F: 4, G: 4, H: 8, I: 7, J: 9, K: 18 });
  assert.deepEqual([r.project.size, r.T, r.commit], [9, 19, 28]);
  assert.deepEqual(r.warnings.map((w) => [w.kind, w.from, w.by]), [['delay', 'C', 1], ['delay', 'J', 4]]);
  // La otra cadena: B–G–F–I–J–K (recortes 3, 2, 3, 2, 3, 1): 7 con el 50 % y 6 con la raíz.
  assert.deepEqual([B.place(mec, s.S, ['B', 'G', 'F', 'I', 'J', 'K'], { rule: 'half' }).project.size, B.place(mec, s.S, ['B', 'G', 'F', 'I', 'J', 'K'], { rule: 'rss' }).project.size], [7, 6]);
});

test('F5e T001 · un colchón que, al adelantar la alimentación, se pasa de lo disponible: se avisa y no se arregla', () => {
  // Cadena C–Z (C 5 días, sin grúa). A (3 días, 2 grúas) va sola; B (2 días, 1 grúa) va ante Z. Con 2 grúas: A 0–3, B 3–5.
  const rows = [row('C', '', 5, 0), row('A', '', 3, 2), row('B', '', 2, 1), row('Z', 'C, B', 1, 0)];
  const p = R.parse(rows, [{ name: 'Grúa', cap: '2' }], 'lim').project;
  const h = B.place(p, { C: 0, A: 0, B: 3, Z: 5 }, ['C', 'Z'], { rule: 'half' });
  // B (recorte 2) → colchón 1: B tiene que acabar en 4; empieza en 2, encima de A en el periodo 3 (2 + 1 > 2).
  assert.deepEqual([h.feeding[0].size, h.S.B, h.feeding[0].delay], [1, 2, 0]);
  assert.deepEqual(h.warnings, [{ kind: 'resource', from: 'B', to: 'Z', res: 0, periods: [3] }]);
  // Con la raíz (2): B en 1–3, encima de A en los periodos 2 y 3.
  assert.deepEqual(B.place(p, { C: 0, A: 0, B: 3, Z: 5 }, ['C', 'Z'], { rule: 'rss' }).warnings, [{ kind: 'resource', from: 'B', to: 'Z', res: 0, periods: [2, 3] }]);
});

test('F5e T001 · w propio y una sola actividad sin recorte: colchón 0, nada se mueve', () => {
  const p = ns(1);
  const s = late(p, 's', 'slk');
  const w = Object.assign(B.protectedOf(p), { P: 4 });
  const h = B.place(p, s.S, ['S', 'T', 'Q', 'R', 'Z'], { rule: 'rss', w });
  assert.deepEqual([h.feeding[0].size, h.feeding[0].moved, h.S.P], [0, {}, 8]);
});

test('F5e T001 · bordes de feeding y place: empates, varias sucesoras de la cadena, antecesoras con holgura, conflictos previos', () => {
  // Empate de caminos: X y Y (2 días) llegan a W; W va ante Z (cadena C–Z). Gana la primera de la tabla.
  const p1 = R.parse([row('C', '', 6, 0), row('X', '', 2, 0), row('Y', '', 2, 0), row('W', 'X, Y', 1, 0), row('Z', 'C, W', 1, 0)], [{ name: 'R', cap: '' }], 'lim').project;
  assert.deepEqual(B.feeding(p1, ['C', 'Z']), [{ from: 'W', to: ['Z'], path: ['X', 'W'] }]);
  const p1b = R.parse([row('C', '', 6, 0), row('Y', '', 2, 0), row('X', '', 2, 0), row('W', 'X, Y', 1, 0), row('Z', 'C, W', 1, 0)], [{ name: 'R', cap: '' }], 'lim').project;
  assert.deepEqual(B.feeding(p1b, ['C', 'Z'])[0].path, ['Y', 'W']);
  // X precede a dos de la cadena (C1 y C2): el colchón va ante la primera, C1.
  const p2 = R.parse([row('C1', '', 3, 0), row('X', '', 1, 0), row('C2', 'C1, X', 3, 0), row('Z', 'C2', 1, 0)].map((r) => (r.id === 'C1' ? Object.assign(r, { links: 'X' }) : r)), [{ name: 'R', cap: '' }], 'lim').project;
  const S2 = { X: 2, C1: 3, C2: 6, Z: 9 };
  assert.deepEqual(B.feeding(p2, ['C1', 'C2', 'Z']), [{ from: 'X', to: ['C1', 'C2'], path: ['X'] }]);
  const h2 = B.place(p2, S2, ['C1', 'C2', 'Z'], { rule: 'half' });
  assert.deepEqual([h2.feeding[0].to, h2.feeding[0].start, h2.S.X], ['C1', 2, 1]);
  // Una antecesora con holgura no se retrasa: X (1 día) en 0, B (2) en 6–8 ante Z (8); colchón 1: B a 5–7, X se queda en 0.
  const p3 = R.parse([row('C', '', 8, 0), row('X', '', 1, 0), row('B', 'X', 2, 0), row('Z', 'C, B', 1, 0)], [{ name: 'R', cap: '' }], 'lim').project;
  const h3 = B.place(p3, { C: 0, X: 0, B: 6, Z: 8 }, ['C', 'Z'], { rule: 'half', w: { C: 16, X: 1, B: 4, Z: 2 } });
  assert.deepEqual([h3.feeding[0].size, h3.feeding[0].moved, h3.S.X, h3.S.B], [1, { B: 1 }, 0, 5]);
  // Un conflicto que ya estaba en el calendario dado no se atribuye al colchón.
  const p4 = R.parse([row('C', '', 5, 0), row('A', '', 3, 2), row('D', '', 3, 1), row('B', '', 1, 0), row('Z', 'C, B', 1, 0)], [{ name: 'Grúa', cap: '2' }], 'lim').project;
  const h4 = B.place(p4, { C: 0, A: 0, D: 0, B: 4, Z: 5 }, ['C', 'Z'], { rule: 'half' });
  assert.deepEqual([h4.S.B, h4.warnings], [3, []]);
});

// ---------- T006 · paso a paso con predicción ----------

const Pr = require('../js/predict.js');

test('F5e T006 · trace: la cadena, el colchón del proyecto, cada colchón de alimentación y la fecha comprometida', () => {
  const s = late(mec, 'p', 'slk');
  const chains = R.chains(mec, s.S, 'b');
  const tr = B.trace(mec, s.S, chains, { n: 0, rule: 'half' });
  assert.deepEqual(tr.map((x) => x.kind), ['bfChain', 'bfProject', 'bfFeed', 'bfFeed', 'bfFeed', 'bfEnd']);
  assert.deepEqual(tr[0].reveals, [{ field: 'bf.chain', value: ['B', 'G', 'D', 'K'], ok: chains }]);
  assert.deepEqual(tr[1].reveals, [{ field: 'bf.project', value: 7 }]);
  assert.deepEqual(tr.slice(2, 5).map((x) => [x.from, x.reveals]), [
    ['C', [{ field: 'bf.at', value: 'G' }, { field: 'bf.size', value: 1 }]],
    ['H', [{ field: 'bf.at', value: 'K' }, { field: 'bf.size', value: 4 }]],
    ['J', [{ field: 'bf.at', value: 'K' }, { field: 'bf.size', value: 6 }]]]);
  assert.deepEqual(tr[5].reveals, [{ field: 'bf.commit', value: 26 }]);
  // Antes y después de cada colchón: C se adelanta en el primero; K se retrasa en el último.
  assert.deepEqual([tr[2].before.C, tr[2].S.C, tr[4].before.K, tr[4].S.K], [1, 0, 13, 18]);
  assert.deepEqual(tr[5].S, B.place(mec, s.S, chains[0], { rule: 'half' }).S);
  // Con la raíz y la otra cadena.
  const t2 = B.trace(mec, s.S, chains, { n: 1, rule: 'rss' });
  assert.deepEqual([t2[0].reveals[0].value, t2[1].reveals[0].value], [['B', 'G', 'F', 'I', 'J', 'K'], 6]);
});

test('F5e T006 · predict: la cadena (cualquiera de las que hay), delante de qué actividad y los números', () => {
  const s = late(mec, 'p', 'slk');
  const chains = R.chains(mec, s.S, 'b');
  const tr = B.trace(mec, s.S, chains, { n: 0, rule: 'half' });
  const chk = (st, a) => Object.fromEntries(Pr.check(st, new Map(Object.entries(a))));
  assert.deepEqual(chk(tr[0], { 'bf.chain': new Set(['K', 'D', 'G', 'B']) }), { 'bf.chain': 'ok' });
  assert.deepEqual(chk(tr[0], { 'bf.chain': new Set(['B', 'G', 'F', 'I', 'J', 'K']) }), { 'bf.chain': 'ok' }, 'la otra cadena también vale');
  assert.deepEqual(chk(tr[0], { 'bf.chain': new Set(['B', 'G', 'D']) }), { 'bf.chain': 'wrong' });
  assert.deepEqual(chk(tr[0], { 'bf.chain': new Set(['B', 'G', 'D', 'K', 'A']) }), { 'bf.chain': 'wrong' });
  assert.deepEqual(chk(tr[0], { 'bf.chain': new Set() }), { 'bf.chain': 'empty' });
  assert.deepEqual(chk(tr[0], {}), { 'bf.chain': 'empty' });
  assert.deepEqual(chk(tr[1], { 'bf.project': '7' }), { 'bf.project': 'ok' });
  assert.deepEqual(chk(tr[1], { 'bf.project': '9' }), { 'bf.project': 'wrong' });
  assert.deepEqual(chk(tr[3], { 'bf.at': 'K', 'bf.size': '4' }), { 'bf.at': 'ok', 'bf.size': 'ok' });
  assert.deepEqual(chk(tr[3], { 'bf.at': 'D', 'bf.size': '3,5' }), { 'bf.at': 'wrong', 'bf.size': 'wrong' });
  assert.deepEqual(chk(tr[3], { 'bf.at': '' }), { 'bf.at': 'empty', 'bf.size': 'empty' });
  assert.deepEqual(chk(tr[5], { 'bf.commit': '26' }), { 'bf.commit': 'ok' });
  // Las respuestas correctas (Mostrar la solución en la ruta y el taller) también valen aquí.
  for (const st of tr) assert.ok([...Pr.check(st, Pr.answersOf(st)).values()].every((v) => v !== 'wrong'), st.kind);
});
