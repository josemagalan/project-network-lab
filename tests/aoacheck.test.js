'use strict';
// core/aoacheck: diagnóstico de cualquier red PERT y ficticias que se pueden quitar (spec f2b-metodos-reto,
// T003; AC6, AC10 y AC11). Referencias independientes: tests/oracle-mindummy.js y tests/oracle-removable.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const A = require('../js/core/aoa.js');
const M = require('../js/core/mindummy.js');
const K = require('../js/core/aoacheck.js');
const OM = require('./oracle-mindummy.js');
const OR = require('./oracle-removable.js');

const load = (rows, mode = 'succ', opts) => {
  const { project, report } = P.parse(rows, mode, opts);
  assert.ok(project, JSON.stringify(report));
  return project;
};
const loadEx = (id) => { const ex = E.get(id); return load(ex.rows, ex.mode, { structureOnly: !!ex.structureOnly }); };
const fromSucc = (succ) => load(Object.keys(succ).map((id) => ({ id, duration: '1', links: succ[id].join(', ') })));
const succOf = (p) => Object.fromEntries(p.activities.map((a) => [a.id, [...p.succs[a.id]]]));
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function randomSucc(rand, n) {
  const ids = Array.from({ length: n }, (_, i) => `A${i + 1}`);
  return Object.fromEntries(ids.map((id, i) => [id, ids.slice(i + 1, i + 7).filter(() => rand() < 0.35)]));
}
// AoaNet (sucesos 1..N) → red del oráculo (sucesos 0..N−1), y al revés como red del alumno.
const toOracle = (net) => ({ nodes: net.events.length, arcs: net.arcs.map((e) => ({ act: e.act, from: e.from - 1, to: e.to - 1 })),
  dummies: net.dummies.map((d) => ({ from: d.from - 1, to: d.to - 1 })) });
const toStudent = (o) => ({ events: Array.from({ length: o.nodes }, (_, i) => ({ id: i, n: null })),
  arcs: o.arcs.map((e) => ({ ...e })), dummies: o.dummies.map((d) => ({ ...d })) });
const codes = (r) => r.problems.map((x) => x.code);

// Ejercicio 6 en forma de red del alumno, numerada como la de las reglas.
const ej6 = () => {
  const net = A.build(loadEx('ej6'));
  return { events: net.events.map((e) => ({ id: `s${e.n}`, n: e.n })),
    arcs: net.arcs.map((e) => ({ act: e.act, from: `s${e.from}`, to: `s${e.to}` })),
    dummies: net.dummies.map((d) => ({ from: `s${d.from}`, to: `s${d.to}` })) };
};

test('referencia: las redes de los seis ejercicios del autor (Tema 6) no tienen ningún error', () => {
  for (const id of ['ej1', 'ej2', 'ej3', 'ej4', 'ej6', 'ej7']) {
    const p = loadEx(id);
    assert.deepEqual(K.diagnose(A.build(p), p), { ok: true, problems: [] }, id);
  }
});

test('referencia: Corneil, Gotlieb y Lee (1973), figura 6, antes de quitar a8: solo sobra la de tipo (3) redundante', () => {
  // a < e, f, g; b < f, g, h; c < g, h, i; d < g, i, j (sin duraciones). Red de sus §2–§3 sin el recubrimiento.
  const p = fromSucc({ A: ['E', 'F', 'G'], B: ['F', 'G', 'H'], C: ['G', 'H', 'I'], D: ['G', 'I', 'J'], E: [], F: [], G: [], H: [], I: [], J: [] });
  const net = { events: Array.from({ length: 10 }, (_, i) => ({ id: i, n: null })),
    arcs: [['A', 0, 1], ['B', 0, 2], ['C', 0, 3], ['D', 0, 4], ['E', 1, 5], ['F', 6, 5], ['G', 7, 5], ['H', 8, 5], ['I', 9, 5], ['J', 4, 5]]
      .map(([act, from, to]) => ({ act, from, to })),
    dummies: [[1, 6], [6, 7], [2, 6], [8, 7], [2, 8], [9, 7], [3, 8], [3, 9], [4, 9]].map(([from, to]) => ({ from, to })) };
  assert.deepEqual(K.removable(net, p), [{ i: 3, name: undefined, how: 'delete' }], 'la ficticia del inicio de H al de G');
});

test('un error de cada tipo, con las actividades o sucesos implicados', () => {
  const p = loadEx('ej6');
  const cases = [
    ['missingArc', (n) => { n.arcs = n.arcs.filter((e) => e.act !== 'K'); }],
    ['duplicateArc', (n) => { n.arcs.push({ ...n.arcs[0] }); }],
    ['unknownAct', (n) => { n.arcs.push({ act: 'Z', from: 's1', to: 's2' }); }],
    ['incompleteArc', (n) => { n.arcs.find((e) => e.act === 'K').to = null; }],
    ['parallel', (n) => { const a = n.arcs.find((e) => e.act === 'A'); const b = n.arcs.find((e) => e.act === 'B'); b.from = a.from; b.to = a.to; }],
    ['looseEvent', (n) => { n.events.push({ id: 'suelto', n: 99 }); }],
    ['start', (n) => { n.events.push({ id: 'x', n: 98 }); n.arcs.find((e) => e.act === 'D').from = 'x'; }],
    ['end', (n) => { n.events.push({ id: 'y', n: 97 }); n.arcs.find((e) => e.act === 'H').to = 'y'; }],
    ['cycle', (n) => { const k = n.arcs.find((e) => e.act === 'K'); n.dummies.push({ from: k.to, to: 's1' }); }],
    ['order', (n) => { n.events.forEach((e) => { e.n = 100 - e.n; }); }],
    ['unnumbered', (n) => { n.events[2].n = null; }],
    ['sameNumber', (n) => { n.events[3].n = n.events[2].n; }],
    ['missingPrecedence', (n) => { n.dummies.pop(); }],
    ['falsePrecedence', (n) => { const c = n.arcs.find((e) => e.act === 'C'); n.dummies.push({ from: c.to, to: n.arcs.find((e) => e.act === 'E').from }); }],
  ];
  for (const [code, mutate] of cases) {
    const net = ej6(); mutate(net);
    const r = K.diagnose(net, p);
    assert.equal(r.ok, false, code);
    assert.ok(codes(r).includes(code), `${code}: ${JSON.stringify(r.problems)}`);
  }
  const r = K.diagnose((() => { const n = ej6(); n.dummies.pop(); return n; })(), p);
  assert.ok(r.problems.find((x) => x.code === 'missingPrecedence').ids.length === 2, 'nombra las dos actividades');
});

test('dos sucesos con el mismo número son un error aunque cumplan i < j, con los sucesos y el número', () => {
  const p = fromSucc({ A: ['C'], B: ['C'], C: [] });
  // A y B en paralelo desde el inicio hasta sucesos propios (unidos al de C por ficticias): 2 y 3 no se tocan.
  const net = { events: [0, 1, 2, 3, 4].map((id) => ({ id, n: id + 1 })),
    arcs: [{ act: 'A', from: 0, to: 1 }, { act: 'B', from: 0, to: 2 }, { act: 'C', from: 3, to: 4 }], dummies: [{ from: 1, to: 3 }, { from: 2, to: 3 }] };
  assert.equal(K.diagnose(net, p).problems.some((x) => x.code === 'sameNumber'), false);
  net.events[2].n = 2;
  assert.deepEqual(K.diagnose(net, p).problems, [{ code: 'sameNumber', ids: [], events: [1, 2], n: 2 }]);
  assert.equal(K.valid(net, p), false);
  // Junto a sucesos sin número, salen los dos errores.
  net.events[4].n = null;
  assert.deepEqual(K.diagnose(net, p).problems.map((x) => x.code), ['unnumbered', 'sameNumber']);
});

test('dos sucesos iniciales o finales y un ciclo nombran los sucesos implicados', () => {
  const p = loadEx('ej6');
  const at = (mutate, code) => { const n = ej6(); mutate(n); return K.diagnose(n, p).problems.find((x) => x.code === code); };
  const s = at((n) => { n.events.push({ id: 'x', n: 98 }); n.arcs.find((e) => e.act === 'D').from = 'x'; }, 'start');
  assert.deepEqual(s.events.slice().sort(), [ej6().events[0].id, 'x'].sort());
  const e = at((n) => { n.events.push({ id: 'y', n: 97 }); n.arcs.find((x) => x.act === 'H').to = 'y'; }, 'end');
  assert.ok(e.events.includes('y') && e.events.length === 2, JSON.stringify(e));
  // Un ciclo en el medio (de H a E): solo sus sucesos, no los que van detrás.
  const c = at((n) => { const h = n.arcs.find((x) => x.act === 'H'); n.dummies.push({ from: h.to, to: n.arcs.find((x) => x.act === 'E').from }); }, 'cycle');
  const n6 = ej6(); const of = (a) => n6.arcs.find((x) => x.act === a);
  for (const k of [of('E').from, of('E').to, of('H').to]) assert.ok(c.events.includes(k), JSON.stringify(c));
  assert.ok(!c.events.includes(of('K').to), 'el final no está en el ciclo');
  assert.ok(!c.events.includes(of('A').from), 'el inicial tampoco');
});

test('ficticia innecesaria: solo cuando la red es correcta en todo lo demás', () => {
  const p = fromSucc({ A: ['B'], B: [] });
  const net = { events: [0, 1, 2, 3].map((id) => ({ id, n: id + 1 })), arcs: [{ act: 'A', from: 0, to: 1 }, { act: 'B', from: 2, to: 3 }], dummies: [{ from: 1, to: 2 }] };
  assert.deepEqual(K.diagnose(net, p).problems, [{ code: 'unnecessaryDummy', ids: [], dummy: 0, how: 'merge' }]);
  net.events[3].n = null;
  assert.deepEqual(codes(K.diagnose(net, p)), ['unnumbered'], 'con otro error no se habla de la ficticia');
});

test('removable coincide con el oráculo en 500 redes pequeñas (con ficticias sobrantes añadidas al azar)', () => {
  const rand = rng(20261109);
  let withExtra = 0;
  for (let k = 0; k < 500; k++) {
    const succ = randomSucc(rand, 2 + Math.floor(rand() * 5));
    const p = fromSucc(succ);
    const o = toOracle(A.build(p));
    const a = Math.floor(rand() * o.nodes); const b = Math.floor(rand() * o.nodes);
    const extra = { ...o, dummies: [...o.dummies, { from: a, to: b }] };
    const net = a !== b && OM.check(succOf(p), extra) ? (withExtra++, extra) : o;
    assert.deepEqual(K.removable(toStudent(net), p).map(({ i, how }) => ({ i, how })), OR.removable(succOf(p), net), JSON.stringify(succ));
  }
  assert.ok(withExtra > 50, `casos con una ficticia sobrante: ${withExtra}`);
});

test('las redes de las reglas (2000 tablas) y del mínimo (300) no dan errores de lógica', () => {
  const rand = rng(7);
  for (let k = 0; k < 2000; k++) {
    const p = fromSucc(randomSucc(rand, 1 + Math.floor(rand() * 12)));
    const nets = k < 300 ? [A.build(p), M.solve(p, { budget: 2000 }).net] : [A.build(p)];
    for (const net of nets) {
      const bad = K.diagnose(net, p).problems.filter((x) => x.code !== 'unnecessaryDummy');
      assert.deepEqual(bad, [], net.method);
    }
  }
});

test('diagnóstico = oráculo: una red mutada al azar es correcta para uno exactamente cuando lo es para el otro', () => {
  const rand = rng(11);
  let broken = 0;
  for (let k = 0; k < 1500; k++) {
    const p = fromSucc(randomSucc(rand, 2 + Math.floor(rand() * 7)));
    const o = toOracle(A.build(p));
    const pick = (n) => Math.floor(rand() * n);
    const m = { nodes: o.nodes, arcs: o.arcs.map((e) => ({ ...e })), dummies: o.dummies.map((d) => ({ ...d })) };
    const kind = pick(3);
    if (kind === 0) { const e = m.arcs[pick(m.arcs.length)]; e[rand() < 0.5 ? 'from' : 'to'] = pick(m.nodes); }
    else if (kind === 1 && m.dummies.length) m.dummies.splice(pick(m.dummies.length), 1);
    else m.dummies.push({ from: pick(m.nodes), to: pick(m.nodes) });
    if (m.arcs.some((e) => e.from === e.to) || m.dummies.some((d) => d.from === d.to)) continue;
    const want = OM.check(succOf(p), m);
    const got = K.diagnose(toStudent(m), p).problems.filter((x) => !['unnecessaryDummy', 'unnumbered', 'looseEvent'].includes(x.code)).length === 0;
    if (!want) broken++;
    if (m.nodes === new Set([...m.arcs, ...m.dummies].flatMap((e) => [e.from, e.to])).size) assert.equal(got, want, JSON.stringify(m));
  }
  assert.ok(broken > 300, `redes rotas: ${broken}`);
});

test('aoa.verify (F2a) y diagnose coinciden en si una red de un método es correcta', () => {
  const rand = rng(5);
  for (let k = 0; k < 1000; k++) {
    const p = fromSucc(randomSucc(rand, 1 + Math.floor(rand() * 10)));
    const net = A.build(p);
    const dummies = rand() < 0.5 && net.dummies.length ? net.dummies.slice(1) : net.dummies;
    const mutated = { ...net, dummies };
    const ok = K.diagnose(mutated, p).problems.filter((x) => x.code !== 'unnecessaryDummy').length === 0;
    assert.equal(ok, A.verify(mutated, p).ok);
  }
});

test('revisión F2b, F1: el diagnóstico no cuenta como errores las precedencias que se siguen de otro error', () => {
  // Red de las reglas del Ejercicio 6 (f1 2→3, f2 2→4, f3 5→6; minúscula porque hay una actividad F, F6g). Sin F3 faltan E → I y F → I; A → I, A → J, E → J y
  // F → J son consecuencia y no se cuentan. Una ficticia de más del final de C al inicio de E da C → E falsa, y
  // C → H (por E → H, correcta) no se cuenta.
  const p = loadEx('ej6');
  const net = A.build(p);
  const without = Object.assign({}, net, { dummies: net.dummies.filter((d) => d.name !== 'f3') });
  assert.deepEqual(K.diagnose(without, p).problems, [{ code: 'missingPrecedence', ids: ['E', 'I'] }, { code: 'missingPrecedence', ids: ['F', 'I'] }]);
  const arc = (x) => net.arcs.find((a) => a.act === x);
  const extra = Object.assign({}, net, { dummies: [...net.dummies, { name: 'f4', from: arc('C').to, to: arc('E').from }] });
  assert.deepEqual(K.diagnose(extra, p).problems.filter((x) => x.code === 'falsePrecedence'), [{ code: 'falsePrecedence', ids: ['C', 'E'] }]);
});

test('revisión F2b, F1: quitar una ficticia al azar da siempre al menos una precedencia directa de la tabla, y solo directas', () => {
  const rand = rng(3101);
  for (let k = 0; k < 300; k++) {
    const p = fromSucc(randomSucc(rand, 3 + Math.floor(rand() * 10)));
    const net = A.build(p);
    for (const d of net.dummies) {
      const probs = K.diagnose(Object.assign({}, net, { dummies: net.dummies.filter((x) => x !== d) }), p).problems;
      const miss = probs.filter((x) => x.code === 'missingPrecedence');
      assert.ok(miss.length > 0 || probs.length > 0, 'algún error');
      for (const { ids: [a, b] } of miss) assert.ok(p.succs[a].includes(b), `${a} → ${b} es directa`);
    }
  }
});

test('revisión F2b, F10: dos ficticias alternativas sobran cada una, pero no las dos a la vez', () => {
  const p = loadEx('ej6');
  const net = A.build(p);
  const f1 = net.dummies.find((d) => d.name === 'f1');
  const dup = Object.assign({}, net, { dummies: [...net.dummies, Object.assign({}, f1, { name: 'f4' })] });
  assert.deepEqual(K.removable(dup, p).map((r) => r.name), ['f1', 'f4']);
  assert.equal(K.removableTogether(dup, p), false);
  require('../js/core/aoamethods.js');
  const cs = A.build(p, { method: 'cs' });
  assert.equal(K.removable(cs, p).length, 2);
  assert.equal(K.removableTogether(cs, p), true, 'Agrupar por precedentes: F4 y F6 se quitan las dos');
});

test('revisión F2b, ronda 2: el filtro de errores consecuentes, también en redes a medias y con una ficticia falsa en cadena', () => {
  const p = loadEx('ej6');
  const net = A.build(p);
  const arc = (x) => net.arcs.find((a) => a.act === x);
  // E sin destino: solo «actividad a medias»; ninguna precedencia que falte (A → H y A → I pasan por E).
  const half = Object.assign({}, net, { arcs: net.arcs.map((a) => (a.act === 'E' ? Object.assign({}, a, { to: null }) : a)) });
  assert.deepEqual(K.diagnose(half, p).problems.filter((x) => /Precedence/.test(x.code)), []);
  // I sin destino: tampoco E → J, F → J ni G → J.
  const halfI = Object.assign({}, net, { arcs: net.arcs.map((a) => (a.act === 'I' ? Object.assign({}, a, { to: null }) : a)) });
  assert.deepEqual(K.diagnose(halfI, p).problems.filter((x) => /Precedence/.test(x.code)), []);
  // Ficticia de más del final de E y F (5) al inicio de G (4): E → G y F → G falsas; A → G se sigue de A → E y no se cuenta.
  const extra = Object.assign({}, net, { dummies: [...net.dummies, { name: 'F4', from: arc('E').to, to: arc('G').from }] });
  assert.deepEqual(K.diagnose(extra, p).problems.filter((x) => x.code === 'falsePrecedence').map((x) => x.ids.join('→')), ['E→G', 'F→G']);
});

test('revisión F2b, ronda 2: «todas a la vez» también cuando hace falta buscar un orden (y con más de 4)', () => {
  require('../js/core/aoamethods.js');
  const cases = [
    [{ A1: ['A3'], A2: ['A5', 'A7', 'A8'], A3: ['A7'], A4: ['A6'], A5: ['A8', 'A9'], A6: ['A7', 'A8'], A7: ['A9'], A8: [], A9: [] }, [[2, 7], [5, 8]], 3],
    [{ A1: ['A3', 'A5', 'A6'], A2: ['A4', 'A5', 'A8'], A3: [], A4: ['A5', 'A7', 'A8'], A5: ['A8', 'A9', 'A10'], A6: ['A7', 'A8'], A7: [], A8: ['A11'], A9: ['A10'], A10: ['A11'], A11: [] }, [[4, 5], [2, 10], [6, 7]], 5],
  ];
  for (const [succ, extra, n] of cases) {
    const p = fromSucc(succ);
    const net = A.build(p, { method: 'kim' });
    const g = Object.assign({}, net, { dummies: [...net.dummies, ...extra.map(([from, to], i) => ({ from, to, name: `X${i}` }))] });
    const rs = K.removable(g, p);
    assert.equal(rs.length, n);
    assert.equal(K.removableTogether(g, p), true, `${n} ficticias: se pueden quitar todas`);
  }
  // Una fusión que convierte en bucle otra ficticia paralela no rompe la búsqueda.
  const p = fromSucc({ A1: ['A3'], A2: ['A6', 'A7'], A3: ['A4', 'A7'], A4: ['A6'], A5: ['A6', 'A7'], A6: [], A7: [] });
  const net = A.build(p);
  const g = Object.assign({}, net, { dummies: [...net.dummies, { from: 5, to: 6, name: 'X0' }, { from: 4, to: 6, name: 'X1' }] });
  assert.doesNotThrow(() => K.removableTogether(g, p));
});
