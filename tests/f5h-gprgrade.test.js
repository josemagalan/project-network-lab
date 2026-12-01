'use strict';
// F5h · T003 (spec f5h-ejercicios-desfases, AC4, AC6 y AC7; plan P2, nota A1): solución y corrección con error
// consecuente de «Desfases» en «Ejercicios».
const test = require('node:test');
const assert = require('node:assert/strict');
const GR = require('../js/core/gprgrade.js');
const GG = require('../js/core/gprgen.js');
const G = require('../js/core/gpr.js');

/** Las respuestas de la solución (todo bien). */
function solved(S) {
  const act = {};
  for (const [a, t] of Object.entries(S.sol.times)) act[a] = { ES: String(t.ES), EF: String(t.EF), LS: String(t.LS), LF: String(t.LF), TF: String(S.sol.floats[a].TF), FF: String(S.sol.floats[a].FF) };
  return { act, dur: String(S.sol.duration), crit: S.sol.critical.slice(), rels: S.sol.critRels.slice(), cls: Object.fromEntries(Object.entries(S.sol.classes).map(([a, c]) => [a, c.cls])) };
}
const states = (g) => Object.fromEntries(Object.entries(g.cells).map(([k, c]) => [k, c.state]));

test('F5h gprgrade · con la solución, todo bien en 450 tablas generadas: las fórmulas dan lo de core/gpr (AC4)', () => {
  for (const lv of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 150; sd++) {
      const S = GR.solve(GG.generate(lv, sd).rows);
      const g = GR.grade(S, solved(S));
      const bad = Object.entries(g.cells).filter(([, c]) => c.state !== 'ok');
      assert.deepEqual(bad, [], `${lv} ${sd}`);
      assert.equal(g.score.pct, 100);
      // Y la «fórmula con los datos del alumno», con los datos de la solución, es la solución.
      for (const [k, c] of Object.entries(g.cells)) if (typeof c.right === 'number') assert.equal(c.expect, c.right, `${lv} ${sd} ${k}`);
    }
  }
});

test('F5h gprgrade · un ES mal arrastrado: lo que depende de él cuenta con error consecuente (CC, FF y FC; AC6)', () => {
  const S = GR.solve([{ id: 'A', duration: '3', links: '' }, { id: 'B', duration: '2', links: 'A SS+1' }, { id: 'C', duration: '4', links: 'A FF+2' }, { id: 'D', duration: '2', links: 'B, C' }]);
  assert.equal(S.sol.duration, 7);
  const ans = solved(S);
  // ES(C) = 2 (es 1: A FF+2 → 0 + 3 + 2 − 4) y sigue bien con su valor.
  Object.assign(ans.act.C, { ES: '2', EF: '6' });
  Object.assign(ans.act.D, { ES: '6', EF: '8', LS: '6', LF: '8' });
  ans.dur = '8';
  Object.assign(ans.act.C, { LS: '2', LF: '6', TF: '0', FF: '0' });
  Object.assign(ans.act.B, { LS: '4', LF: '6', TF: '3', FF: '2' });
  Object.assign(ans.act.A, { LS: '1', LF: '4', TF: '1', FF: '0' });
  ans.crit = ['C', 'D'];
  ans.rels = [3];
  const g = GR.grade(S, ans);
  const st = states(g);
  assert.equal(st['C.ES'], 'wrong');
  for (const k of ['C.EF', 'D.ES', 'D.EF', 'dur', 'D.LS', 'D.LF', 'C.LS', 'C.LF', 'B.LS', 'B.LF', 'B.TF', 'A.LS', 'A.LF', 'A.TF']) assert.equal(st[k], 'carried', k);
  // A.FF: mín(8 − 0 − 3, ES(B) − 0 − 1, ES(C) − 0 − 1) = 0, la de la solución.
  for (const k of ['A.ES', 'A.EF', 'A.FF', 'B.ES', 'B.EF', 'C.TF', 'C.FF', 'D.TF', 'D.FF']) assert.equal(st[k], 'ok', k);
  // B.FF: con los ES del alumno, mín(T − ES − d = 8 − 1 − 2, ES(D) − ES(B) − 2 = 6 − 1 − 2) = 3; escribió 2 (la de la solución).
  assert.equal(st['B.FF'], 'ok');
  // A no es crítica con su TF = 1: no marcarla cuenta con error consecuente; C y D, bien.
  assert.equal(st['A.crit'], 'carried');
  assert.equal(st['C.crit'], 'ok');
  assert.equal(st['D.crit'], 'ok');
  // Relaciones: A→C (1) no la marca (A no es crítica para él): consecuente; C→D (3), bien; B→D y A→B, bien sin marcar.
  assert.equal(st['r1.crit'], 'carried');
  assert.equal(st['r3.crit'], 'ok');
  assert.equal(st['r0.crit'], 'ok');
  // La explicación lleva los términos: ES(C) con el inicio y la relación A→C (FF+2).
  assert.deepEqual(g.cells['C.ES'].terms.map(({ rel, value }) => ({ rel, value })), [{ rel: null, value: 0 }, { rel: 1, value: 1 }]);
  assert.deepEqual(g.cells['C.ES'].uses, ['A.EF']);
  assert.deepEqual(g.cells['A.LS'].terms.map((x) => x.rel), [null, 0, 1]);
});

test('F5h gprgrade · las clases solo con la solución y solo en las críticas de verdad (A1); vacías, inválidas y la nota', () => {
  const S = GR.solve([{ id: 'A', duration: '3', links: '' }, { id: 'B', duration: '2', links: 'A SS+1' }, { id: 'C', duration: '4', links: 'A FF+2' }, { id: 'D', duration: '2', links: 'B, C' }]);
  const ans = solved(S);
  assert.deepEqual(ans.cls, { A: 'normal', C: 'neutral', D: 'normal' });
  ans.cls = { A: 'normal', C: 'normal', B: 'neutral' };
  ans.crit = ['A', 'B', 'C'];
  const g = GR.grade(S, ans);
  const st = states(g);
  assert.equal(st['A.cls'], 'ok');
  assert.equal(st['C.cls'], 'wrong');
  assert.equal(st['D.cls'], 'blank', 'D no marcada: su clase cuenta como vacía');
  assert.equal('B.cls' in g.cells, false, 'B no es crítica: su clase no se corrige');
  assert.equal(st['B.crit'], 'wrong');
  // Vacías, inválidas, coma decimal y el signo menos tipográfico.
  const e = GR.grade(S, { act: { A: { ES: '', EF: 'x', LS: '0,0', LF: '3', TF: '−0', FF: ' ' } } });
  assert.deepEqual([e.cells['A.ES'].state, e.cells['A.EF'].state, e.cells['A.LS'].state, e.cells['A.TF'].state, e.cells['A.FF'].state], ['blank', 'invalid', 'ok', 'ok', 'blank']);
  assert.ok(e.score.pct < 100 && e.score.pct >= 0);
  assert.equal(GR.solve([{ id: 'A', duration: '1', links: 'X' }]), null);
  assert.deepEqual(GR.CLASSES, ['normal', 'reverse', 'neutral', 'bicritical', 'incNormal', 'decReverse']);
  // Índices de relación fuera de rango o no enteros, ignorados.
  assert.equal(GR.grade(S, Object.assign(solved(S), { rels: [1, 3, 99, '2', -1] })).score.pct, 100);
  assert.equal(GR.weight({ from: 'A', to: 'B', type: 'SF', lag: 2 }, { A: 3, B: 5 }), -3);
  assert.equal(G.TYPES.length, 4);
});

test('F5h gprgrade · los términos usan el fin del alumno cuando la relación sale del fin o actúa sobre él (T004, opción A)', () => {
  // A(3) → B FC+2 (d 4); A → C CC+1 (d 2); B → D FF+1 (d 2); C → D CF+6. Solución: T = 10.
  const S = GR.solve([{ id: 'A', duration: '3', links: '' }, { id: 'B', duration: '4', links: 'A FS+2' }, { id: 'C', duration: '2', links: 'A SS+1' },
    { id: 'D', duration: '2', links: 'B FF+1, C SF+6' }]);
  const t = S.sol.times;
  assert.deepEqual([t.A.ES, t.B.ES, t.C.ES, t.D.ES, S.sol.duration], [0, 5, 1, 8, 10]);
  // fᵢ(A) mal (4) y sigue con él: tᵢ(B) = 4 + 2 = 6, error consecuente; con tᵢ(A) + d sería 5 (la B del núcleo de antes).
  const ans = solved(S);
  Object.assign(ans.act.A, { EF: '4' });
  Object.assign(ans.act.B, { ES: '6', EF: '10' });
  let st = states(GR.grade(S, ans));
  assert.equal(st['A.EF'], 'wrong');
  assert.equal(st['B.ES'], 'carried');
  assert.equal(st['B.EF'], 'carried');
  const g = GR.grade(S, ans);
  assert.deepEqual(g.cells['B.ES'].uses, ['A.EF']);
  assert.deepEqual(g.cells['B.ES'].terms.map((x) => x.value), [0, 6]);
  // Hacia atrás, FF y CF actúan sobre el fin de D: los términos usan su fᵢ*. fᵢ*(D) mal (11): tᵢ*(B) = 11 − 1 − 4 = 6, consecuente.
  const b = solved(S);
  Object.assign(b.act.D, { LF: '11' });
  Object.assign(b.act.B, { LS: '6', LF: '10', TF: '1' });
  const gb = GR.grade(S, b);
  assert.equal(gb.cells['D.LF'].state, 'wrong');
  assert.equal(gb.cells['B.LS'].state, 'carried');
  assert.deepEqual(gb.cells['B.LS'].uses, ['dur', 'D.LF']);
  assert.equal(gb.cells['B.TF'].state, 'carried');
  // tᵢ*(C): CF+6 → fᵢ*(D) − 6 = 5, frente a T − d = 8: manda la relación; consecuente con su fᵢ*(D).
  b.act.C.LS = '5';
  assert.equal(GR.grade(S, b).cells['C.LS'].state, 'carried');
  // La HT también vale como fᵢ* − fᵢ (como en «Cálculo»), y entonces la casilla dice esa vía.
  const c = solved(S);
  Object.assign(c.act.C, { LF: '4', TF: '1' });
  const gc = GR.grade(S, c).cells['C.TF'];
  assert.equal(gc.state, 'carried');
  assert.deepEqual(gc.uses, ['C.LF', 'C.EF']);
  // Lo que le sobra a cada relación: B → D FF+1 → fᵢ(D) − fᵢ(B) − 1; C → D CF+6 → fᵢ(D) − tᵢ(C) − 6.
  const f = GR.grade(S, solved(S));
  assert.deepEqual(f.cells['B.FF'].terms.map((x) => [x.rel, x.value]), [[null, 1], [2, 0]]);
  assert.deepEqual(f.cells['C.FF'].terms.map((x) => [x.rel, x.value]), [[null, 7], [3, 3]]);
  assert.deepEqual(f.cells['C.FF'].terms[1].uses, ['D.EF', 'C.ES']);
  // Una relación crítica se juzga con el término del alumno: B → D FF+1 manda con fᵢ(B).
  st = states(f);
  assert.deepEqual(S.sol.critRels.map((k) => st[`r${k}.crit`]), S.sol.critRels.map(() => 'ok'));
  assert.deepEqual([GR.fromEnd({ type: 'SF' }), GR.toEnd({ type: 'SF' }), GR.fromEnd({ type: 'FS' }), GR.toEnd({ type: 'FS' })], ['ES', 'F', 'EF', 'S']);
});
