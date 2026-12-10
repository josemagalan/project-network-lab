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
  // F6b (E9): renovada; solo cambia «Activities … go from the same event…» en inglés (comprobado)
  // F6g: renovada; cambian los nombres de las ficticias con una actividad F (f1, f2…) y la etapa 4a (una fila de casillas);
  // con los nombres en minúscula en las dos versiones y sin la 4a, sale la de antes (comprobado).
  // F6r: renovada; solo cambia el enunciado de la etapa 11 («Con las fórmulas del PERT», no «Con la beta-PERT»), en los dos
  // idiomas (comprobado con el banco de 6b26058 frente al nuevo).
  // F6s: renovada; en inglés, solo cambian los textos de la terminología americana (comillas “ ”, replication, error carried forward, check, Form A; comprobado con eb8a332).
  // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
  // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
  assert.equal(h.digest('hex'), '46bfcbac1d801c592c4365ffe25a46a25f3265c939d4a6fa6ab46313e3e6e0e8');
});

test('F5i T010 · la imagen de la red se encoge al ancho de la pregunta solo en las etapas 18–22 (decisión del autor: las de 0–17, iguales)', () => {
  const tr = T.tr('es');
  const opts = { lang: 'es', nota: 'es', sf: false, labels: T.labels('es'), stages: M.STAGES_ALL, levels: ['easy', 'medium', 'hard'], count: 1, seed: 20261202,
    svg: (m) => NS.render(m), chart: (m) => (m.kind === 'dist' ? CS.dist(m) : CS.indices(m)) };
  const xml = M.toXml(M.generate(opts, tr), tr);
  const imgs = [...xml.matchAll(/<img [^>]*>/g)].map((x) => x[0]);
  const FIT = ' style="max-width:100%;height:auto">';
  const lag = imgs.filter((i) => /src="@@PLUGINFILE@@\/pnl-lag-/.test(i));
  const rest = imgs.filter((i) => !lag.includes(i));
  assert.equal(lag.length, 5 * 3, 'una imagen por etapa 18–22 y nivel');
  assert.ok(rest.length > 0, 'hay imágenes de las etapas de antes en el banco');
  for (const i of lag) assert.ok(i.endsWith(FIT), i);
  for (const i of rest) assert.ok(!i.includes('style='), i);
  // El `alt` sigue delante y escapado; sin `fit`, el bloque da lo de antes.
  for (const i of lag) assert.match(i, /^<img src="[^"]+" alt="[^"<>]+" style=/);
  const block = (fit) => M.toXml({ questions: [{ name: 'x', category: ['c'], qtype: 'cloze', text: [{ img: { src: 'a.svg', alt: 'A "B"', fit } }], general: [], tags: [], files: [] }] }, tr);
  assert.ok(!block(undefined).includes('style='));
  assert.ok(block(true).includes('alt="A &quot;B&quot;" style="max-width:100%;height:auto"'));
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

// ---------- T010 · revisión de nivel 2 (hallazgos F1–F10; reviews/f5i-moodle-desfases) ----------

// La verdad, sin pasar por core/moodlelag: la tabla de gprgen, leída y resuelta con core/gpr.
const GN = require('../js/views/gpr-net.js');
const truth = (level, seed) => { const gp = G.parse(GG.generate(level, seed).rows).project; return { gp, sol: G.solve(gp) }; };
const tablesOf = (qq) => qq.text.filter((b) => b.table).map((b) => b.table);
const cellVal = (c) => (c && typeof c === 'object' && 'num' in c ? c.num : c);

test('F5i T010 (F1) · P-B: con pocas semillas, ninguna tabla se repite en una categoría de desfases (y sí habría repetidas)', () => {
  // En difícil, semillas distintas dan a menudo la misma tabla (la siguiente que sirve): el caso existe en 1–40.
  const seen = new Map(); let dup = 0;
  for (let sd = 1; sd <= 40; sd++) { const k = JSON.stringify(GG.generate('hard', sd).rows); if (seen.has(k)) dup++; else seen.set(k, sd); }
  assert.ok(dup > 0, 'hay semillas con la misma tabla');
  const tr = T.tr('es');
  const bank = M.generate({ lang: 'es', nota: 'es', sf: false, labels: T.labels('es'), stages: M.STAGES_LAG, levels: ['hard'], count: 8, seed: 20261202, seedMax: 40 }, tr);
  const cats = new Map();
  for (const qq of bank.questions) {
    const k = qq.category.join('/');
    if (!cats.has(k)) cats.set(k, new Set());
    const rows = JSON.stringify(LG.exercise(qq.stage, qq.level, qq.seed).rows);
    assert.ok(!cats.get(k).has(rows), `tabla repetida en ${k} (s=${qq.seed})`);
    cats.get(k).add(rows);
  }
  assert.ok(cats.size >= 4 && bank.questions.length >= 20, `${cats.size} categorías, ${bank.questions.length} preguntas`);
});

test('F5i T010 (F2) · la notación elegida llega a la tabla, a las casillas de la etapa 21 y a la imagen', () => {
  const ES = /\b(FC|CC|CF)\b/; const EN = /\b(FS|SS|SF)\b/;
  for (const nota of ['es', 'en']) {
    const [ok, bad] = nota === 'es' ? [ES, EN] : [EN, ES];
    let seen = 0;
    for (let sd = 1; sd <= 30; sd++) {
      const qq = q('lagCrit', 'hard', sd, nota, nota);
      const rel = qq.text.find((b) => b.hole && b.hole.key === 'critRels').hole.mr.map((o) => o.label).join(' ');
      const tab = tablesOf(qq)[0].rows.map((r) => r[2]).join(' ');
      const svg = qq.files[0].svg;
      const labs = [...svg.matchAll(/font-weight="700">([^<]*)</g)].map((x) => x[1]).join(' ');
      for (const s of [rel, tab, labs]) assert.doesNotMatch(s, bad, `${nota} ${sd}: ${s}`);
      if (ok.test(rel) && ok.test(tab) && ok.test(labs)) seen++;
    }
    assert.ok(seen > 10, `${nota}: los códigos de la notación salen en los tres sitios`);
  }
});

test('F5i T010 (F3) · 21 y 22 toman la PRIMERA semilla que sirve (todas las de en medio no sirven, juzgado con core/gpr)', () => {
  const serves = (stage, level, s) => {
    const g = GG.generate(level, s);
    if (!g.ok) return false;
    const { sol } = truth(level, s);
    if (stage === 'lagCrit') return sol.critRels.length > 0 && sol.critRels.length <= 10 && sol.critical.length <= 10;
    return sol.critical.some((a) => sol.classes[a] && sol.classes[a].cls && sol.classes[a].cls !== 'normal');
  };
  let jumps = 0;
  for (const stage of ['lagCrit', 'lagClass']) {
    for (const level of ['easy', 'medium', 'hard']) {
      for (let sd = 1; sd <= 150; sd++) {
        const ex = LG.exercise(stage, level, sd);
        assert.ok(serves(stage, level, ex.seed), `${stage} ${level} ${sd}`);
        for (let s = sd; s < ex.seed; s++) assert.ok(!serves(stage, level, s), `${stage} ${level} ${sd}: la ${s} ya servía`);
        if (ex.seed > sd) jumps++;
      }
    }
  }
  assert.ok(jumps > 20, 'hay saltos que comprobar');
});

test('F5i T010 (F4) · los datos de la etapa anterior (duraciones, tiempos y duración del proyecto) son los de core/gpr', () => {
  const tr = T.tr('es');
  for (const level of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 25; sd++) {
      for (const stage of M.STAGES_LAG) {
        const qq = q(stage, level, sd);
        const { gp, sol } = truth(level, qq.seed);
        const d = Object.fromEntries(gp.activities.map((a) => [a.id, a.d]));
        const [prec] = tablesOf(qq);
        for (const r of prec.rows) assert.equal(r[1], d[r[0]], `${stage} ${level} ${sd}: duración de ${r[0]}`);
        if (stage !== 'lagEarly') assert.equal(qq.text[0].p, tr(`stem.${stage}`, { dur: sol.duration }), 'la duración del enunciado');
        if (stage === 'lagLate') for (const r of prec.rows) assert.deepEqual([r[3], r[4]], [sol.times[r[0]].ES, sol.times[r[0]].EF]);
        if (['lagFloats', 'lagCrit', 'lagClass'].includes(stage)) {
          for (const r of prec.rows) {
            const t = sol.times[r[0]];
            assert.deepEqual(r.slice(3, 7).map(cellVal), [t.ES, t.EF, t.LS, t.LF], `${stage} ${level} ${sd}: tiempos de ${r[0]}`);
          }
        }
        if (stage === 'lagClass') {
          const rels = sol.critRels.map((k) => `${gp.rels[k].from} → ${gp.rels[k].to} ${GN.relTag(gp.rels[k], 'es', 'es')}`).join(', ') || tr('none');
          assert.ok(qq.text.some((b) => b.p === tr('lag.given', { acts: sol.critical.join(', ') || tr('none'), rels })), `${level} ${sd}: las críticas dadas`);
        }
      }
    }
  }
});

test('F5i T010 (F5) · la solución de la retroalimentación es la de core/gpr, y los efectos de las clases, los de «Ejercicios»', () => {
  assert.deepEqual(LG.EFF, XG.EFF);
  // Los efectos, también contra core/gpr: alargar y acortar un poco una crítica de cada clase.
  const LIT = { normal: ['up', 'down'], reverse: ['down', 'up'], neutral: ['same', 'same'], bicritical: ['up', 'up'], incNormal: ['up', 'same'], decReverse: ['same', 'up'] };
  assert.deepEqual(LG.EFF, LIT);
  const tr = T.tr('es');
  for (const level of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 25; sd++) {
      for (const stage of M.STAGES_LAG) {
        const qq = q(stage, level, sd);
        const { gp, sol } = truth(level, qq.seed);
        const tab = qq.general.find((b) => b.table);
        const ids = gp.activities.map((a) => a.id);
        if (stage === 'lagEarly') {
          assert.deepEqual(tab.table.rows, ids.map((id) => [id, sol.times[id].ES, sol.times[id].EF]));
          assert.ok(qq.general.some((b) => b.p === `${tr('projectDur')} ${sol.duration}`));
        }
        if (stage === 'lagLate') assert.deepEqual(tab.table.rows, ids.map((id) => [id, sol.times[id].LS, sol.times[id].LF]));
        if (stage === 'lagFloats') assert.deepEqual(tab.table.rows, ids.map((id) => [id, sol.floats[id].TF, sol.floats[id].FF]));
        if (stage === 'lagClass') {
          const crit = sol.critical.filter((a) => sol.classes[a] && sol.classes[a].cls);
          assert.deepEqual(tab.table.rows, crit.map((id) => { const c = sol.classes[id].cls; return [id, tr(`lag.cls.${c}`), tr(`lag.eff.${LIT[c][0]}`), tr(`lag.eff.${LIT[c][1]}`)]; }));
        }
      }
    }
  }
});

test('F5i T010 (F7) · la etapa 21 no pierde la semilla con más de 10 críticas: toma la siguiente que sirve', () => {
  assert.equal(LG.MAX_MR, Math.max(...Object.keys(M.MR_FRACTIONS).map(Number)));
  const { sol } = truth('hard', 15448);
  assert.equal(sol.critRels.length, 11, 'la difícil 15448 tiene 11 relaciones críticas');
  const ex = LG.exercise('lagCrit', 'hard', 15448);
  assert.equal(ex.seed, 15449);
  assert.ok(q('lagCrit', 'hard', 15448), 'sale la pregunta');
  // Las demás etapas siguen con la semilla tal cual.
  assert.equal(LG.exercise('lagEarly', 'hard', 15448).seed, 15448);
});

test('F5i T010 (F8, F9) · READY.gx pide sus tres globales; la alternativa de la imagen dice cuántas actividades y relaciones', () => {
  const FL = require('../js/family-load.js');
  assert.equal(FL.READY.gx({ moodlelag: {}, gprNet: {}, netSvg: {} }), true);
  for (const miss of ['moodlelag', 'gprNet', 'netSvg']) {
    const P = { moodlelag: {}, gprNet: {}, netSvg: {} }; delete P[miss];
    assert.equal(FL.READY.gx(P), false, miss);
  }
  assert.equal(T.tr('es')('alt.lagNet', { n: 7, m: 9 }), 'Red ROY del proyecto: 7 actividades y 9 relaciones, con la relación en cada flecha. Su alternativa en texto es la tabla de datos.');
  assert.equal(T.tr('en')('alt.lagNet', { n: 7, m: 9 }), 'AON network of the project: 7 activities and 9 relationships, with the relationship on each arrow. Its text alternative is the data table.');
});

test('F5i T010 (F6, F10) · las etiquetas de la red: dentro de la imagen, sin pisar cajas, cada una sobre su flecha y casi nunca una encima de otra', () => {
  const rects = (svg) => [...svg.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="(\d)" fill="#fff" stroke="(#888|#222)"/g)]
    .map((x) => ({ x0: +x[1], y0: +x[2], x1: +x[1] + +x[3], y1: +x[2] + +x[4], tag: x[6] === '#888' }));
  const inter = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  // ¿Pasa la flecha (una polilínea) por la caja de la etiqueta?
  const crosses = (pts, r) => pts.slice(1).some((p, i) => {
    const a = pts[i];
    for (let k = 0; k <= 40; k++) { const x = a[0] + (p[0] - a[0]) * k / 40; const y = a[1] + (p[1] - a[1]) * k / 40; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return true; }
    return false;
  });
  let imgs = 0; let touching = 0; let hidden = 0; let tags = 0;
  for (const level of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 100; sd++) {
      const ex = LG.exercise('lagEarly', level, sd);
      const m = LG.netModel(ex, ctxOf('es', 'es'), T.tr('es'), 't', 'd');
      const svg = NS.render(m); imgs++;
      const [, W, H] = svg.match(/width="(\d+)" height="(\d+)"/).map(Number);
      const r = rects(svg); const tg = r.filter((x) => x.tag); const bx = r.filter((x) => !x.tag);
      // Una caja por línea de cada etiqueta, y cada etiqueta encima de su flecha (las polilíneas, en el orden de m.roy.arcs).
      const lines = [...svg.matchAll(/<polyline points="([^"]+)"/g)].map((x) => x[1].split(' ').map((p) => p.split(',').map(Number)));
      const withLab = m.roy.arcs.map((a, i) => [a, lines[i]]).filter(([a]) => m.labels.get(`${a.from}>${a.to}`));
      assert.equal(tg.length, withLab.reduce((t, [a]) => t + m.labels.get(`${a.from}>${a.to}`).length, 0));
      let k = 0;
      for (const [a, pts] of withLab) {
        const n = m.labels.get(`${a.from}>${a.to}`).length;
        const mine = tg.slice(k, k + n); k += n;
        // Las líneas de una etiqueta, como una sola caja (la flecha puede pasar entre dos líneas).
        const all = { x0: Math.min(...mine.map((x) => x.x0)), y0: Math.min(...mine.map((x) => x.y0)), x1: Math.max(...mine.map((x) => x.x1)), y1: Math.max(...mine.map((x) => x.y1)) };
        assert.ok(crosses(pts, all), `${level} ${sd}: la etiqueta de ${a.from}→${a.to} no está sobre su flecha`);
      }
      for (const x of tg) {
        tags++;
        assert.ok(x.x0 >= 0 && x.y0 >= 0 && x.x1 <= W && x.y1 <= H, `${level} ${sd}: dentro de la imagen`);
        assert.ok(x.x1 - x.x0 > 19.99 && Math.abs(x.y1 - x.y0 - 14) < 1e-9, 'una caja con sitio para el texto');
        assert.ok(!bx.some((b) => inter(x, b) > 0), `${level} ${sd}: una etiqueta sobre una caja`);
      }
      if (tg.some((x, i) => tg.slice(i + 1).some((y) => inter(x, y) > 0))) touching++;
      // Ronda 2 (N-1): ninguna etiqueta con más de la mitad tapada por otra.
      if (tg.some((x, i) => tg.slice(i + 1).some((y) => inter(x, y) > 0.5 * Math.min(inter(x, x), inter(y, y))))) hidden++;
    }
  }
  assert.ok(tags > 1000);
  assert.equal(hidden, 0, `${hidden} imágenes de ${imgs} con una etiqueta medio tapada`);
  assert.ok(touching <= 2, `${touching} imágenes de ${imgs} con etiquetas que se tocan (sin el reparto de T010, 73; 4 medio tapadas)`);
  // Las flechas de Inicio y de Fin, en el modelo y en la imagen.
  const m = LG.netModel(LG.exercise('lagEarly', 'medium', 5), ctxOf('es', 'es'), T.tr('es'), 't', 'd');
  assert.ok(m.roy.arcs.some((a) => a.from === '_S') && m.roy.arcs.some((a) => a.to === '_E'));
});
