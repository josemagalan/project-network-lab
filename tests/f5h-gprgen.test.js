'use strict';
// F5h · T002 (spec f5h-ejercicios-desfases, AC2 y AC3; plan P1, nota A3): el generador de tablas con desfases.
const test = require('node:test');
const assert = require('node:assert/strict');
const GG = require('../js/core/gprgen.js');
const G = require('../js/core/gpr.js');

const N = 300;
const rule = {
  easy: { n: [5, 6], types: ['FS', 'SS'] },
  medium: { n: [7, 8], types: ['FS', 'SS', 'FF', 'SF'] },
  hard: { n: [9, 10], types: ['FS', 'SS', 'FF', 'SF'] },
};

test('F5h gprgen · cada nivel cumple sus reglas (tamaño, relaciones, desfases, duraciones) en 300 semillas (AC2)', () => {
  for (const lv of Object.keys(rule)) {
    const seen = new Set();
    for (let sd = 1; sd <= N; sd++) {
      const g = GG.generate(lv, sd);
      assert.equal(g.ok, true, `${lv} ${sd}`);
      const p = G.parse(g.rows);
      assert.ok(p.project, `${lv} ${sd}: la tabla vale`);
      const gp = p.project;
      assert.ok(gp.activities.length >= rule[lv].n[0] && gp.activities.length <= rule[lv].n[1], `${lv} ${sd}: tamaño`);
      for (const a of gp.activities) assert.ok(Number.isInteger(a.d) && a.d >= 1 && a.d <= 9, `${lv} ${sd}: duración ${a.d}`);
      for (const r of gp.rels) {
        seen.add(r.type);
        assert.ok(rule[lv].types.includes(r.type), `${lv} ${sd}: ${r.type}`);
        assert.ok(Number.isInteger(r.lag) && r.lag <= 5 && r.lag >= (lv === 'hard' ? -3 : 0), `${lv} ${sd}: desfase ${r.lag}`);
      }
      if (lv === 'hard') {
        assert.ok(gp.rels.some((r) => r.lag < 0), `${sd}: al menos un adelanto`);
        const pairs = gp.rels.map((r) => `${r.from}>${r.to}`);
        assert.ok(new Set(pairs).size < pairs.length, `${sd}: un par con dos relaciones`);
      }
      // Las predecesoras, en la forma canónica de la tabla propia de «Desfases».
      for (const r of g.rows) for (const l of r.links ? r.links.split(', ') : []) assert.match(l, /^[A-J] (FS|SS|FF|SF)([+-][1-5])?$/);
    }
    assert.deepEqual([...seen].sort(), rule[lv].types.slice().sort(), `${lv}: salen todas sus relaciones`);
  }
});

test('F5h gprgen · determinista con la semilla; los tercios del difícil (A3) y la semilla usada (P-B)', () => {
  assert.deepEqual(GG.generate('hard', 77), GG.generate('hard', 77));
  assert.deepEqual(GG.generate('easy', 5).rows, GG.generate('easy', 5).rows);
  assert.notDeepEqual(GG.generate('medium', 5).rows, GG.generate('medium', 6).rows);
  let moved = 0;
  for (let sd = 1; sd <= N; sd++) {
    const g = GG.generate('hard', sd);
    const sol = G.solve(G.parse(g.rows).project);
    assert.equal(g.force, ['notFinal', 'rare', null][sd % 3]);
    if (g.force === 'notFinal') assert.ok(sol.notFinal.length > 0, `${sd}: duración marcada por una no final`);
    if (g.force === 'rare') assert.ok(Object.values(sol.classes).some((c) => GG.RARE.includes(c.cls)), `${sd}: una clase poco frecuente`);
    if (g.force === null) assert.equal(g.sdUsed, sd);
    assert.equal(g.sdUsed, GG.seedAt(sd, g.tries - 1));
    if (g.sdUsed !== sd) moved++;
    assert.ok(g.tries <= GG.TRIES);
  }
  assert.ok(moved > 0);
  for (const lv of ['easy', 'medium']) for (let sd = 1; sd <= 50; sd++) { const g = GG.generate(lv, sd); assert.equal(g.force, null); assert.equal(g.sdUsed, sd); }
  assert.equal(GG.generate('hard', 999999).ok, true);
  assert.equal(GG.seedAt(999999, 1), 1);
  assert.deepEqual(GG.generate('x', 1), { ok: false, reason: 'level' });
  for (const sd of [0, 1000000, 1.5, '3']) assert.deepEqual(GG.generate('easy', sd), { ok: false, reason: 'seed' });
  assert.equal(GG.generate('easy', 1).gv, GG.VERSION);
});

test('F5h gprgen · huella de algunas semillas (cambiar las reglas cambia las tablas: subir VERSION)', () => {
  const h = (lv, sd) => GG.generate(lv, sd).rows.map((r) => `${r.id}${r.duration}[${r.links}]`).join(' ');
  assert.equal(h('easy', 1), h('easy', 1));
  assert.equal(GG.VERSION, 1);
  assert.equal(h('hard', 3), 'A4[] B5[] C4[A FF] D8[A SS+3, A FF+3, C FS] E3[B SF-1, C SS-2, D FS] F6[C SS-2, D FF-2, E FS] G5[D SS+2] H9[E FS, F SF-1] I5[G FS+3, H SF+1]');
});
