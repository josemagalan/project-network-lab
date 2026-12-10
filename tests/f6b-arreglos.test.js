'use strict';
// F6b · arreglos rápidos tras la evaluación externa (spec f6b-arreglos-rapidos): lo que se comprueba sin navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'js')).filter((x) => /^i18n-.*\.js$/.test(x))) require(`../js/${f}`);
const CS = require('../js/views/chart-svg.js');
const QV = require('../js/views/question-view.js');

const ROOT = path.join(__dirname, '..');
const get = (o, k) => k.split('.').reduce((x, p) => (x ? x[p] : undefined), o);

// E9: las claves inglesas y los marcadores de actividad que empiezan frase (lista aprobada, reviews/f6b-textos.md).
const E9 = {
  'issue.redundant': ['a'], 'diag.parallel': ['a'], 'diag.missingPrecedence': ['a'], 'narr.forwardFirst': ['act'], 'narr.forward': ['act'],
  'narr.backwardLast': ['act'], 'narr.backward': ['act'], 'narr.forwardFirstHidden': ['act'], 'narr.forwardHidden': ['act'],
  'narr.backwardLastHidden': ['act'], 'narr.backwardHidden': ['act'], 'narr.forwardOneHidden': ['act'], 'narr.backwardOneHidden': ['act'],
  'progNarr.initial': ['act'], 'progNarr.pred': ['act'], 'progNarr.existing': ['act'], 'progNarr.new': ['act'],
  'progNarr.directOne': ['p'], 'progNarr.directN': ['ps'], 'progNarr.directOnlyOne': ['p'], 'progNarr.directOnlyN': ['ps'],
  'progNarr.notFreeOne': ['p'], 'progNarr.notFreeN': ['ps'], 'progNarr.otherSuccs': ['p'], 'progNarr.hiddenNone': ['act'],
  'progNarr.hiddenOne': ['act'], 'progNarr.hiddenN': ['act'], 'pertNarr.ruleEqual': ['acts'], 'ex.explain.pathNotStart': ['a'],
  'xb.bad.self': ['x'], 'xb.issue.missingPrecedence': ['a'], 'xb.issue.startIn': ['a'], 'xb.issue.startOut': ['a'],
  'xb.issue.endIn': ['a'], 'xb.issue.endOut': ['a'], 'ct.issue.noCrash': ['ids'], 'ct.walk.reachedOne': ['list'],
  'ct.walk.reached': ['list'], 'ct.walk.notCriticalOne': ['list'], 'ct.walk.notCritical': ['list'], 'ct.walk.atLimitOne': ['list'],
  'ct.walk.atLimit': ['list'], 'det.exp.pertParallel': ['act'], 'det.exp.calcCritOn': ['x'], 'det.exp.calcCritOff': ['x'],
  'gpr.wi.ok': ['id'], 'gpr.wi.wrong': ['id'],
  'gpr.wi.notCrit': ['id'], 'gpr.wi.zero': ['id'], 'gpr.pert.split': ['id'], 'gpr.gantt.note': ['id'], 'gpr.walk.fwdFirst': ['id'],
  'gpr.walk.bwdLast': ['id'], 'mx.explain.discCrit': ['a'], 'mq.opt.pertParallel': ['a'],
  'rs.bf.delay': ['to'], 'rs.bf.walk.feedAsk': ['from'], 'rs.place.bad.unplaced': ['id'], 'rs.place.bad.pred': ['id'],
  'rs.place.bad.succ': ['id'], 'rs.place.placed': ['id'], 'rs.place.removed': ['id'], 'rs.manual.bad.window': ['id'],
  'rs.manual.bad.pred': ['id'], 'rs.manual.bad.succ': ['id'], 'rs.manual.moved': ['id'], 'rs.walk.burMoveTitle': ['id'],
  'rs.walk.burStayTitle': ['id'], 'rs.walk.burIntro': ['id'], 'rs.walk.pickTitle': ['id'], 'rs.walk.startFree': ['id'],
  'rs.walk.startWait': ['id'], 'rs.walk.timeTitle': ['list'], 'rs.walk.timeTitleOne': ['list'], 'rs.walk.wait': ['id'],
  'rs.walk.setLabel': ['id'], 'rs.walk.pickOkTie': ['id'], 'rs.walk.pickNotEligOne': ['id', 'list'], 'rs.walk.pickNotElig': ['id', 'list'],
  'rs.walk.pickLower': ['best'], 'rs.walk.pickLowerMany': ['best'], 'rs.walk.startOk': ['id'], 'rs.walk.startLater': ['id'],
  'rs.walk.burEmpty': ['id'], 'rs.walk.burWindow': ['id'], 'rs.walk.setOk': ['list'], 'rs.walk.setOkOne': ['list'],
  'rs.walk.setMissing': ['id'], 'rs.walk.setLower': ['a'], 'xgp.critOf': ['a'], 'xgp.clsX.ok': ['a'], 'xgp.clsX.blank': ['a'],
  'xgp.clsX.unmarked': ['a'],
};

test('F6b K3 · en inglés, ninguna frase de la lista empieza por la letra de la actividad sin «Activity»', () => {
  for (const [k, phs] of Object.entries(E9)) {
    const en = get(I.dict.en, k); const es = get(I.dict.es, k);
    assert.equal(typeof en, 'string', k); assert.equal(typeof es, 'string', k);
    for (const ph of phs) {
      assert.doesNotMatch(en, new RegExp(`(^|[.!?:;]\\s+)\\{${ph}\\}`), `${k}: {${ph}}`);
      assert.match(en, new RegExp(`(Activity|activity|Activities|activities) \\{${ph}\\}`), `${k}: {${ph}}`);
    }
    assert.doesNotMatch(es, /Activity|Activities/, `${k}: el español no cambia`);
  }
});

test('F6b K4 · la vista previa de Moodle quita los códigos del nombre de la pregunta y conserva el resto', () => {
  assert.equal(QV.displayName('0 · Enunciado → tabla · media · n=9 · s=1 · gv=1 · sv=2'), '0 · Enunciado → tabla · media');
  assert.equal(QV.displayName('18 · Desfases: tiempos tempranos · fácil · n=6 · s=3 · lgv=1'), '18 · Desfases: tiempos tempranos · fácil');
  assert.equal(QV.displayName('Serie 1–2 · media · n=8 · s=4 · gv=1 · pg=2'), 'Serie 1–2 · media');
  assert.equal(QV.displayName('Sin códigos'), 'Sin códigos');
});

test('F6b K5 · el pie del laboratorio lleva a las herramientas del profesorado, en los dos idiomas', () => {
  const html = fs.readFileSync(path.join(ROOT, 'cpm.html'), 'utf8');
  assert.match(html, /<a id="footMoodle" href="moodle\.html#v=moodle&amp;lang=es" data-i18n="app\.footerMoodle">bancos de Moodle<\/a>/);
  assert.match(html, /<a id="footExam" href="examen\.html#lang=es" data-i18n="app\.footerExam">examen imprimible<\/a>/);
  assert.deepEqual(['footerTeach', 'footerMoodle', 'footerExam'].map((k) => I.t('en', `app.${k}`)), ['For teachers', 'Moodle question banks', 'printable exam']);
  for (const f of ['moodle.html', 'examen.html']) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), 'utf8'), /footTeach|foot-teach/, `${f}: su pie no cambia`);
});

test('F6b K7 · ningún archivo publicado cita slideshowes; la fuente de los desfases son los apuntes', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'tests' ? []
    : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(ROOT).filter((x) => /\.(js|html|css|md|json)$/.test(x))) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /slideshowes/i, f);
  const src = fs.readFileSync(path.join(ROOT, 'js', 'core', 'gprex.js'), 'utf8');
  assert.match(src, /'J\. M\. Galán, Gestión de Proyectos \(UBU\), Tema 6b, tipos de prelación con demora, con D = 3'/);
  assert.match(src, /'J\. M\. Galán, Project Management \(Universidad de Burgos\), Unit 6b, precedence types with lag, with D = 3'/);
});

test('F6b E10 · chart-svg: el tornado a 350 px y el histograma con números; sin las opciones, las imágenes de antes (Moodle y examen)', () => {
  const rows = [{ id: 'A', crit: 0.5, cruc: 0.3 }, { id: 'I', crit: 1, cruc: 0.8 }, { id: 'B', crit: 0, cruc: 0 }];
  const base = { rows, title: 't', desc: 'd', labels: { crit: 'Criticidad', cruc: 'Crucialidad' }, dec: ',' };
  const wide = CS.indices(base); const narrow = CS.indices(Object.assign({ w: 350 }, base));
  assert.match(wide, /^<svg[^>]* width="640"/); assert.match(narrow, /^<svg[^>]* width="350"/);
  assert.match(narrow, /font-size="12"/);
  // Las barras, dentro de la imagen y proporcionales al índice (±0,05, la tolerancia de la corrección): 125 px por unidad.
  for (const m of narrow.matchAll(/<rect class="(crit|cruc)" x="([\d.]+)" y="\d+" width="([\d.]+)"/g)) {
    assert.ok(Number(m[2]) >= 0 && Number(m[2]) + Number(m[3]) <= 350, m[0]);
  }
  const iRow = [...narrow.matchAll(/<rect class="crit" x="[\d.]+" y="(\d+)" width="([\d.]+)"/g)].map((m) => Number(m[2]));
  assert.ok(Math.abs(iRow[1] / 125 - 1) < 0.05 && Math.abs(iRow[0] / 125 - 0.5) < 0.05, String(iRow));
  assert.equal(CS.indices(Object.assign({ w: 9999 }, base)), wide, 'un ancho fuera de rango deja el de siempre');
  assert.equal(CS.indices(Object.assign({ w: 300 }, base)), wide, 'y uno demasiado estrecho, también');
  const durs = Array.from({ length: 400 }, (_, i) => 30 + (i % 40) / 5);
  const d0 = CS.dist({ durations: durs, deadline: 34, title: 't', desc: 'd', dec: ',', labels: { x: 'x', hist: 'h', cdf: 'c' } });
  const d1 = CS.dist({ durations: durs, deadline: 34, title: 't', desc: 'd', dec: ',', labels: { x: 'x', hist: 'h', cdf: 'c' }, histTicks: true });
  const ticks = (s) => [...s.matchAll(/<text class="tx" x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)</g)].map((m) => [m[1], Number(m[2]), m[3]]);
  const t0 = ticks(d0); const t1 = ticks(d1);
  assert.equal(t1.length, 2 * t0.length);
  const under = t1.filter((x) => x[1] === 192); const cdf = t1.filter((x) => x[1] !== 192);
  assert.deepEqual(under.map((x) => [x[0], x[2]]), t0.map((x) => [x[0], x[2]]), 'los mismos números, bajo el histograma');
  assert.deepEqual(cdf.map((x) => [x[0], x[1] - 18, x[2]]), t0, 'los de la función, 18 px más abajo');
  assert.match(d1, /height="436"/);
  // Los números del histograma, después de la línea del plazo y con halo blanco.
  assert.ok(d1.lastIndexOf('class="dl"') < d1.indexOf('y="192"'));
  assert.match(d1, /<text class="tx" x="[\d.]+" y="192" text-anchor="middle" stroke="#fff"/);
});
