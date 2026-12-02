'use strict';
// F5i · T002 y T003 (spec f5i-moodle-desfases, AC2–AC9; plan P1–P3, P6, P7, P-A, P-B y notas A2 y A5): las etapas 18 a 22
// del banco de Moodle (core/moodlelag y core/moodle), la red con las relaciones como imagen (views/net-svg) y la huella de
// los bancos de antes.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const M = require('../js/core/moodle.js');
const LG = require('../js/core/moodlelag.js');
const S = require('../js/core/series.js');
const GG = require('../js/core/gprgen.js');
const GR = require('../js/core/gprgrade.js');
const G = require('../js/core/gpr.js');
const U = require('../js/core/urlstate.js');
const X = require('../js/core/xml.js');
const NS = require('../js/views/net-svg.js');
const CS = require('../js/views/chart-svg.js');
const T = require('../js/i18n-moodle.js');
const XG = require('../js/ex-gpr.js');

const ctxOf = (lang, nota, svg) => ({ lang, nota, sf: false, labels: T.labels(nota), svg: svg === false ? undefined : (m) => NS.render(m) });
const KIT = { APP: M.APP, MR_FRACTIONS: M.MR_FRACTIONS };
const q = (stage, level, sd, lang = 'es', nota = 'es') => LG.question(stage, LG.exercise(stage, level, sd), ctxOf(lang, nota), T.tr(lang), KIT);
// Los huecos de una pregunta, en el orden del texto.
function holes(blocks) {
  const out = [];
  const walk = (c) => { if (c && typeof c === 'object' && ('num' in c || 'mr' in c || 'mc' in c)) out.push(c); };
  for (const b of blocks) { if (b.hole) walk(b.hole); if (b.table) for (const r of b.table.rows) r.forEach(walk); }
  return out;
}

test('F5i moodlelag · las etapas 18–22, al final de STAGES_ALL; 100/9 y 100/10 en las fracciones', () => {
  assert.deepEqual(M.STAGES_LAG, ['lagEarly', 'lagLate', 'lagFloats', 'lagCrit', 'lagClass']);
  assert.deepEqual(LG.STAGES, M.STAGES_LAG);
  assert.deepEqual(M.STAGES_ALL.slice(-5), M.STAGES_LAG);
  assert.deepEqual(M.STAGES_ALL.slice(0, -5), ['early', 'late', 'floats', 'critAct', 'critPath', 'evEarly', 'evLate', 'stmt', 'minDummy', 'succ', 'immPred', 'detective', ...M.STAGES_F3E]);
  assert.equal(M.MR_FRACTIONS[9], '11.11111');
  assert.equal(M.MR_FRACTIONS[10], '10');
  assert.ok(!S.ADMITTED.some((s) => M.STAGES_LAG.includes(s)), 'las series no las admiten');
});

test('F5i moodlelag · la tabla es la de core/gprgen con la semilla (la que abre «Ejercicios»); 21 y 22 buscan la siguiente que sirve (AC3, AC5, AC6; A2)', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 120; sd++) {
      for (const stage of M.STAGES_LAG) {
        const ex = LG.exercise(stage, level, sd);
        assert.ok(ex, `${stage} ${level} ${sd}`);
        assert.deepEqual(ex.rows, GG.generate(level, ex.seed).rows);
        if (stage === 'lagCrit') assert.ok(ex.sol.critRels.length > 0);
        if (stage === 'lagClass') assert.ok(LG.classed(ex.sol).some((a) => ex.sol.classes[a].cls !== 'normal'));
        if (!['lagCrit', 'lagClass'].includes(stage)) assert.equal(ex.seed, sd, 'las demás, la semilla tal cual');
        // La misma tabla que «Ejercicios» con esa semilla y ese nivel.
        assert.deepEqual(XG.exercise({ lv: level, sd: ex.seed }).gen.rows, ex.rows);
      }
    }
  }
  // Una fácil sin relación crítica salta a la siguiente; una con todas las críticas «normal», también en la 22.
  let sd = 1;
  while (GR.solve(GG.generate('easy', sd).rows).sol.critRels.length) sd++;
  assert.ok(LG.exercise('lagCrit', 'easy', sd).seed > sd);
  let s2 = 1;
  while (LG.fits('lagClass', GR.solve(GG.generate('easy', s2).rows).sol)) s2++;
  assert.ok(LG.exercise('lagClass', 'easy', s2).seed > s2);
  assert.equal(LG.SEARCH, 50);
});

test('F5i moodlelag · las respuestas son las de core/gpr (la pestaña «Desfases»), los huecos los de cada etapa y los datos los de la anterior (AC2, AC4, AC5, AC6)', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 40; sd++) {
      for (const stage of M.STAGES_LAG) {
        const qq = q(stage, level, sd);
        const ex = LG.exercise(stage, level, sd);
        const sol = G.solve(G.parse(ex.rows).project);
        const ids = ex.gp.activities.map((a) => a.id);
        const A = qq.answers;
        if (stage === 'lagEarly') {
          for (const a of ids) assert.deepEqual([A[`${a}.ES`], A[`${a}.EF`]], [sol.times[a].ES, sol.times[a].EF]);
          assert.equal(A.dur, sol.duration);
          assert.equal(holes(qq.text).length, ids.length * 2 + 1);
        } else if (stage === 'lagLate') {
          for (const a of ids) assert.deepEqual([A[`${a}.LS`], A[`${a}.LF`]], [sol.times[a].LS, sol.times[a].LF]);
          assert.equal(holes(qq.text).length, ids.length * 2);
        } else if (stage === 'lagFloats') {
          for (const a of ids) assert.deepEqual([A[`${a}.TF`], A[`${a}.FF`]], [sol.floats[a].TF, sol.floats[a].FF]);
        } else if (stage === 'lagCrit') {
          assert.deepEqual(A.critActs, sol.critical);
          const [acts, rels] = holes(qq.text);
          assert.equal(acts.vertical, undefined, 'las actividades, en fila');
          assert.equal(rels.vertical, true, 'las relaciones, una por línea (P-A)');
          for (const h of [acts, rels]) {
            const pos = h.mr.filter((o) => !o.fraction.startsWith('-'));
            assert.ok(pos.length >= 1);
            assert.ok(Math.abs(pos.reduce((s, o) => s + Number(o.fraction), 0) - 100) < 0.01, 'los aciertos suman 100');
            assert.ok(h.mr.filter((o) => o.fraction.startsWith('-')).every((o) => o.fraction === `-${pos[0].fraction}`), 'cada falsa resta 100/c');
          }
          assert.deepEqual(rels.mr.filter((o) => !o.fraction.startsWith('-')).map((o) => o.label), sol.critRels.map((k) => LG.relLabel(ex.gp.rels[k], 'es', 'es')));
        } else {
          const cls = LG.classed(sol);
          const hs = holes(qq.text);
          assert.equal(hs.length, cls.length);
          for (const h of hs) {
            assert.equal(h.mc.length, 6);
            assert.equal(h.mc.filter((o) => o.ok).length, 1, 'una sola correcta');
            assert.equal(h.mc.find((o) => o.ok).label, T.tr('es')(`lag.cls.${sol.classes[h.key.split('.')[0]].cls}`));
          }
          assert.ok(cls.some((a) => sol.classes[a].cls !== 'normal'));
        }
        // La tabla con las relaciones en la notación elegida, y la red como imagen con su alternativa (AC2).
        assert.ok(qq.files && qq.files.length === 1);
        const img = qq.text.find((b) => b.img);
        assert.equal(img.img.alt, T.tr('es')('alt.lagNet', { n: ids.length, m: ex.gp.rels.length }));
      }
    }
  }
});

test('F5i moodlelag · la etapa 21 usa 100/9 y 100/10 cuando hacen falta; la 22 da los datos de las críticas', () => {
  let found = null;
  for (let sd = 1; sd <= 3000 && !found; sd++) { const ex = LG.exercise('lagCrit', 'hard', sd); if (ex.sol.critical.length >= 9 || ex.sol.critRels.length >= 9) found = sd; }
  assert.ok(found);
  const qq = q('lagCrit', 'hard', found);
  const fr = holes(qq.text).flatMap((h) => h.mr.map((o) => o.fraction.replace('-', '')));
  assert.ok(fr.includes('11.11111') || fr.includes('10'));
  const c = q('lagClass', 'medium', 5);
  const ex = LG.exercise('lagClass', 'medium', 5);
  assert.ok(c.text.some((b) => b.p === T.tr('es')('lag.given', { acts: ex.sol.critical.join(', '), rels: ex.sol.critRels.map((k) => LG.relLabel(ex.gp.rels[k], 'es', 'es')).join(', ') })));
});

test('F5i moodlelag · los enlaces: el ejercicio en «Ejercicios» (xk=lag) y el paso a paso de «Desfases» con la misma tabla (AC9)', () => {
  for (const stage of M.STAGES_LAG) {
    const qq = q(stage, 'hard', 46, 'en', 'es');
    const ex = LG.exercise(stage, 'hard', 46);
    assert.ok(qq.links.ex.startsWith(`${M.APP}#`));
    const a = U.decode(qq.links.ex.slice(M.APP.length)).state;
    assert.deepEqual([a.v, a.xk, a.sd, a.lv, a.lang, a.nota], ['ex', 'lag', ex.seed, 'hard', 'en', 'es']);
    assert.deepEqual(XG.exercise(a).gen.rows, ex.rows);
    const b = U.decode(qq.links.step.slice(M.APP.length)).state;
    assert.deepEqual([b.v, b.qe, b.step], ['gpr', 'own', 1]);
    assert.deepEqual(b.qt.map((r) => [r.id, r.duration, r.links]), ex.rows.map((r) => [r.id, r.duration, r.links]));
    assert.deepEqual([qq.links.exKey, qq.links.stepKey], ['link.lagEx', 'link.lagStep']);
  }
});

test('F5i moodle · el banco con las cinco etapas: sin preguntas que falten, sin tablas repetidas en una categoría (P-B) y XML bien formado (AC7)', () => {
  for (const [lang, nota] of [['es', 'es'], ['en', 'en']]) {
    const tr = T.tr(lang);
    const bank = M.generate({ lang, nota, labels: T.labels(nota), stages: M.STAGES_LAG, levels: ['easy', 'medium', 'hard'], count: 6, seed: 20261202, svg: (m) => NS.render(m) }, tr);
    assert.deepEqual(bank.missing, []);
    assert.equal(bank.questions.length, 5 * 3 * 6);
    const seen = new Set();
    for (const qq of bank.questions) { const k = `${qq.stage}|${qq.table}`; assert.ok(!seen.has(k), k); seen.add(k); }
    const xml = M.toXml(bank, tr);
    const doc = X.parse(xml);
    assert.equal(doc.ok !== false, true, 'XML bien formado');
    assert.equal((xml.match(/<question type="cloze">/g) || []).length, 90);
    assert.equal((xml.match(/<question type="category">/g) || []).length, 15);
    assert.match(xml, /MULTIRESPONSE_H:/);
    assert.match(xml, /\{1:MULTIRESPONSE:/);
    assert.match(xml, /\{1:MULTICHOICE:/);
    assert.match(xml, /<file name="pnl-lag-/);
    // Lo mismo con la misma semilla (determinista).
    assert.equal(M.toXml(M.generate({ lang, nota, labels: T.labels(nota), stages: M.STAGES_LAG, levels: ['easy', 'medium', 'hard'], count: 6, seed: 20261202, svg: (m) => NS.render(m) }, tr), tr), xml);
  }
});

test('F5i net-svg · las relaciones en las flechas: una etiqueta por relación que la lleva, escapada; sin labels, el dibujo de antes (P3)', () => {
  const ex = LG.exercise('lagEarly', 'hard', 31);
  const tr = T.tr('es');
  const m = LG.netModel(ex, { lang: 'es', nota: 'es' }, tr, 'título <x>', 'desc & más');
  const svg = NS.render(m);
  const want = [...m.labels.values()].flat().map((l) => l.text).sort();
  const got = [...svg.matchAll(/<text [^>]*font-size="11" font-weight="700">([^<]*)<\/text>/g)].map((x) => x[1]).sort();
  assert.deepEqual(got, want);
  assert.match(svg, /<title id="t">título &lt;x&gt;<\/title><desc id="d">desc &amp; más<\/desc>/);
  assert.equal(NS.render(m), svg, 'determinista');
  const plain = NS.render(Object.assign({}, m, { labels: undefined }));
  assert.doesNotMatch(plain, /font-weight="700"/);
  const bad = new Map([['A>C', [{ text: '<b>&' }]]]);
  assert.match(NS.render(Object.assign({}, m, { labels: bad })), />&lt;b&gt;&amp;<\/text>/);
});

test('F5i AC8 · los bancos de las etapas 0–17 y las series salen como antes (huella tomada con 49b2821, antes del cambio)', () => {
  const STAGES = M.STAGES_ALL.filter((s) => !M.STAGES_LAG.includes(s));
  const h = crypto.createHash('sha256');
  for (const [lang, nota] of [['es', 'es'], ['en', 'en']]) {
    const tr = T.tr(lang);
    const opts = { lang, nota, sf: lang === 'en', labels: T.labels(nota), stages: STAGES, levels: ['easy', 'medium', 'hard'], count: 1, seed: 20261202,
      svg: (m) => NS.render(m), chart: (m) => (m.kind === 'dist' ? CS.dist(m) : CS.indices(m)) };
    h.update(M.toXml(M.generate(opts, tr), tr));
    for (const level of ['easy', 'medium', 'hard']) h.update(JSON.stringify(S.generate({ lang, nota, sf: false, labels: T.labels(nota), stages: S.ADMITTED, level, count: 1, seed: 20261202 }, tr)));
  }
  assert.equal(h.digest('hex'), '89cadaf260b84497c1e219ccecc02e37cdbd04033e0a1fdb3dfdd99aedc01131');
});

test('F5i T008 · principio 27: los textos de la página del exportador (mq.page) van en i18n-mqpage, que solo carga moodle.html; i18n-moodle, el de las preguntas y la cabecera (mq.app), también lo carga examen.html', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const scripts = (f) => [...fs.readFileSync(path.join(__dirname, '..', f), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((x) => x[1]);
  const mh = scripts('moodle.html');
  assert.equal(mh.indexOf('js/i18n-mqpage.js'), mh.indexOf('js/i18n-moodle.js') + 1);
  assert.ok(scripts('examen.html').includes('js/i18n-moodle.js'));
  assert.equal(scripts('examen.html').includes('js/i18n-mqpage.js'), false);
  assert.equal(scripts('cpm.html').some((s) => /i18n-m(oodle|qpage)/.test(s)), false);
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n-moodle.js'), 'utf8');
  assert.doesNotMatch(src, /^ {4}page: \{/m, 'sin mq.page en i18n-moodle');
  assert.match(src, /^ {4}app: \{/m, 'mq.app, en i18n-moodle: lo usa la cabecera de examen.html');
  const I = require('../js/i18n.js');
  require('../js/i18n-mqpage.js');
  for (const lang of ['es', 'en']) {
    assert.equal(typeof I.dict[lang].mq.page.fam.lag, 'string');
    assert.equal(typeof I.dict[lang].mq.app.docTitle, 'string');
    assert.equal(typeof I.dict[lang].mq.stem.lagEarly, 'string');
  }
});
