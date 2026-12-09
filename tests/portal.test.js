'use strict';
// Portada (AC20): textos en los dos idiomas, enlaces al laboratorio en el paso correcto, sin JavaScript y sin CDN.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { messages, resolveLanguage, labHref, TARGETS } = require('../js/portal-content.js');
const U = require('../js/core/urlstate.js');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const C = require('../js/core/cpm.js');
const A = require('../js/core/aoa.js');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const amp = (s) => s.replace(/&/g, '&amp;');

test('cada texto visible y cada etiqueta accesible existen en los dos idiomas', () => {
  assert.deepEqual(Object.keys(messages.es).sort(), Object.keys(messages.en).sort());
  const keys = [...html.matchAll(/data-i18n(?:-aria)?="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 100);
  for (const key of keys) {
    for (const lang of ['es', 'en']) assert.ok(typeof messages[lang][key] === 'string' && messages[lang][key].trim(), `${lang}: ${key}`);
  }
  for (const key of ['docTitle', 'description']) assert.ok(messages.es[key] && messages.en[key]);
});

test('el HTML trae el texto español de cada clave, para que sin JavaScript se lea igual', () => {
  for (const m of html.matchAll(/data-i18n="([^"]+)">([^<]*)</g)) {
    assert.equal(m[2].replace(/&amp;/g, '&'), messages.es[m[1]], m[1]);
  }
});

test('un enlace compartido manda sobre la preferencia guardada; los valores no válidos caen en uno admitido', () => {
  assert.equal(resolveLanguage('?lang=en', 'es', 'es-ES'), 'en');
  assert.equal(resolveLanguage('?lang=es', 'en', 'en-GB'), 'es');
  assert.equal(resolveLanguage('?lang=fr', 'en', 'es-ES'), 'en');
  assert.equal(resolveLanguage('', null, 'en-US'), 'en');
  assert.equal(resolveLanguage('', 'fr', 'fr-FR'), 'es');
  assert.equal(resolveLanguage('', null, null), 'es');
});

test('M1, M3 y M4 abren la ruta del Ejercicio 6 en el paso de su tipo, y el estado se decodifica sin avisos', () => {
  const ex = E.get('ej6');
  const trace = C.solve(P.parse(ex.rows, ex.mode).project).trace;
  const stepOf = (target) => U.decode('#' + labHref(target, 'es').split('#')[1]);
  // F6c (E2): M1 abre el nivel 1 (con la marca rl=1 de la numeración nueva).
  const expect = { route: 'table', m1: 'level', m3: 'forward', m4: 'float' };
  for (const [target, kind] of Object.entries(expect)) {
    const { state, warning } = stepOf(target);
    assert.equal(warning, undefined, target);
    assert.equal(state.v, 'route');
    assert.equal(state.ex, 'ej6');
    assert.equal(trace[state.step].kind, kind, target);
  }
  assert.equal(trace[stepOf('m3').state.step - 1].kind, 'build', 'M3 empieza en la primera actividad');
  assert.equal(trace[stepOf('m4').state.step].float, 'TF', 'M4 empieza en la holgura total');
  assert.equal(stepOf('work').state.v, 'work');
});

test('todos los destinos conservan el idioma, y el HTML ya los trae en español', () => {
  // F6e (T1): la portada y la página del profesorado (profesorado.html) llevan los destinos; esa página y la portada
  // leen el idioma de la consulta (?lang=), el resto de páginas, del «#».
  const teach = fs.readFileSync(path.join(ROOT, 'profesorado.html'), 'utf8');
  for (const target of Object.keys(TARGETS)) {
    for (const lang of ['es', 'en']) {
      const href = labHref(target, lang);
      if (href.includes('#')) assert.equal(U.decode('#' + href.split('#')[1]).state.lang, lang);
      else assert.equal(new URL(href, 'https://x/').searchParams.get('lang'), lang, target);
    }
    const tag = `href="${amp(labHref(target, 'es'))}" data-lab="${target}"`;
    assert.ok(html.includes(tag) || teach.includes(tag), target);
  }
  assert.equal(labHref('teach', 'en'), 'profesorado.html?lang=en');
  assert.equal(labHref('home', 'es'), 'index.html?lang=es');
  assert.throws(() => labHref('m9', 'es'));
  assert.throws(() => labHref('m1', 'fr'));
});

test('ocho módulos y tres extensiones (E1–E3, F6b T2), sin etiquetas «Disponible»; ids únicos y anclas que existen', () => {
  assert.equal((html.match(/class="module-card tone-/g) || []).length, 11);
  for (const m of ['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'E1', 'E2', 'E3']) assert.ok(html.includes(`<span class="card-num">${m}</span>`), m);
  // Las extensiones (precedencias generalizadas, coste–tiempo y recursos) se numeran E1–E3 desde la F6b (T2).
  // F6b (T2): sin las etiquetas «Disponible» ni códigos de fase en las tarjetas.
  assert.doesNotMatch(html, /data-i18n="available"|>F5[abc]<|Disponible/);
  for (const l of ['es', 'en']) for (const k of ['available', 'soonPhase3', 'soonPhase4']) assert.equal(messages[l][k], undefined, `${l}.${k}`);
  assert.equal((html.match(/data-i18n="soonPhase2"/g) || []).length, 0, 'la fase 2 ya no tiene nada en preparación');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const m of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), m[1]);
});

test('F4a T013 y F4b T013: M5, M6 y M7 disponibles abren su apartado en ambos idiomas; nada de la fase 4 en preparación', () => {
  for (const target of ['m5', 'm6', 'm7']) {
    for (const lang of ['es', 'en']) {
      const { state, warning } = U.decode('#' + labHref(target, lang).split('#')[1]);
      assert.equal(warning, undefined);
      assert.deepEqual([state.v, state.um, state.lang], ['unc', target, lang]);
    }
    const card = [...html.matchAll(/<article\b[\s\S]*?<\/article>/g)].map((m) => m[0]).find((s) => s.includes(`>${target.toUpperCase()}</span>`));
    assert.ok(card.includes(`data-lab="${target}"`));
    assert.doesNotMatch(card, /tone-soon|soonPhase4/);
  }
  assert.equal((html.match(/data-i18n="soonPhase4"|tone-soon/g) || []).length, 0);
});

test('F4a T013 y F5a T015: la barra publica Duraciones inciertas entre Taller y Ejercicios, y Precedencias generalizadas después de Taller (P12), sin pestañas ocultas', () => {
  const lab = fs.readFileSync(path.join(ROOT, 'cpm.html'), 'utf8');
  const nav = lab.match(/<nav class="tabs"[\s\S]*?<\/nav>/)[0];   // F6c: la barra de itinerario es otro nav de la cabecera
  // F5b T015 (P14): coste–tiempo no tiene pestaña propia; se entra por «Extensiones» (navGpr) con el selector de su barra.
  assert.deepEqual([...nav.matchAll(/id="(nav\w+)"/g)].map((m) => m[1]), ['navM0', 'navRoute', 'navWork', 'navGpr', 'navUnc', 'navEx']);
  assert.deepEqual([...nav.matchAll(/<a\b[^>]*\bhidden\b[^>]*>/g)], []);
});

test('scripts, estilos, iconos y logotipos son locales y existen; sin CDN ni innerHTML', () => {
  const files = [...html.matchAll(/(?:src|href)="((?:css|js|img)\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(files.length >= 8);
  for (const file of files) assert.ok(fs.existsSync(path.join(ROOT, file)), file);
  assert.ok(fs.existsSync(path.join(ROOT, 'cpm.html')));
  assert.ok(!/https?:\/\/cdn/.test(html));
  for (const f of ['js/portal.js', 'js/portal-content.js']) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), 'utf8'), /innerHTML/);
  const images = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  for (const img of images) assert.match(img, /alt="[^"]+"/);
});

test('AC14: M2 abre la construcción de la red PERT del Ejercicio 6 (paso 0) en el idioma elegido', () => {
  const ex = E.get('ej6');
  const trace = A.build(P.parse(ex.rows, ex.mode).project).trace;
  for (const lang of ['es', 'en']) {
    const { state, warning } = U.decode('#' + labHref('m2', lang).split('#')[1]);
    assert.equal(warning, undefined);
    assert.deepEqual([state.v, state.ex, state.graph, state.step, state.lang], ['route', 'ej6', 'aoa', 0, lang]);
    assert.equal(trace[state.step].kind, 'succTable');
  }
  assert.ok(html.includes('data-lab="m2"'));
  // T024: el segundo enlace de M2 abre el comparador de métodos con los métodos por defecto.
  for (const lang of ['es', 'en']) {
    const { state, warning } = U.decode('#' + labHref('cmp', lang).split('#')[1]);
    assert.equal(warning, undefined);
    // F6g (G7): con el caso tipo, donde los métodos por defecto dan redes distintas.
    assert.deepEqual([state.v, state.ex, state.graph, state.view, state.lang, state.pair], ['route', 'tipo', 'aoa', 'cmp', lang, null]);
    assert.ok(messages[lang].m2Compare, lang);
  }
  assert.ok(html.includes('data-lab="cmp"><span data-i18n="m2Compare">'));
  // T026: el tercero, el reto de ficticias del Ejercicio 6, que empieza sin sucesos.
  for (const lang of ['es', 'en']) {
    const { state, warning } = U.decode('#' + labHref('reto', lang).split('#')[1]);
    assert.equal(warning, undefined);
    assert.deepEqual([state.v, state.ex, state.graph, state.view, state.lang, state.sn], ['route', 'ej6', 'aoa', 'reto', lang, null]);
    assert.ok(messages[lang].m2Reto, lang);
  }
  assert.ok(html.includes('data-lab="reto"><span data-i18n="m2Reto">'));
  for (const lang of ['es', 'en']) assert.ok(messages[lang].m2Open, lang);
});

test('T020 · AC20 y F6b (E1, E5): M0 abre Electrona en la ruta paso a paso y, con el segundo botón, en practicar, en el idioma elegido, sin avisos', () => {
  for (const lang of ['es', 'en']) {
    for (const [target, mm] of [['m0', 'route'], ['m0p', 'practice']]) {
      const { state, warning } = U.decode('#' + labHref(target, lang).split('#')[1]);
      assert.equal(warning, undefined);
      assert.deepEqual([state.v, state.st, state.mm, state.lang, state.t, state.mk], ['m0', 'ej5', mm, lang, null, null]);
    }
  }
  const card = html.slice(html.indexOf('<span class="card-num">M0</span>') - 200, html.indexOf('<span class="card-num">M1</span>'));
  assert.match(card, /class="module-card tone-blue"/);
  assert.match(card, /<a class="button" href="cpm\.html#v=m0&amp;st=ej5&amp;mm=route&amp;lang=es" data-lab="m0"><span data-i18n="m0Open">Empezar paso a paso<\/span>/);
  assert.match(card, /<a class="button secondary" href="cpm\.html#v=m0&amp;st=ej5&amp;lang=es" data-lab="m0p"><span data-i18n="m0Practice">Practicar con un enunciado<\/span>/);
  assert.equal(messages.en.m0Open, 'Start step by step');
  assert.equal(messages.en.m0Practice, 'Practice with a statement');
  assert.ok(card.includes(`<p data-i18n="m0Desc">${messages.es.m0Desc}</p>`), 'index.html lleva el texto en español');
  assert.match(messages.es.m0Desc, /Electrona.*Mecánicas del Sureste/);
  assert.ok(html.includes(`<p data-i18n="fitNote">${messages.es.fitNote}</p>`));
  assert.deepEqual([messages.es.fitNote, messages.en.fitNote], ['Una misma red de M1 a M7', 'One network from M1 to M7']);
});

test('F3a T017 · AC17: «Ejercicios generados» está disponible y abre «Ejercicios» en el idioma elegido, con semilla nueva', () => {
  for (const lang of ['es', 'en']) {
    const { state, warning } = U.decode('#' + labHref('ex', lang).split('#')[1]);
    assert.equal(warning, undefined);
    // Sin semilla: la elige la interfaz al abrir (plan §0); nivel medio, Practicar y lo que se pide por defecto.
    assert.deepEqual([state.v, state.sd, state.lv, state.xm, state.lang, state.ans], ['ex', null, 'medium', 'practice', lang, null]);
    assert.deepEqual(state.ask, U.DEFAULT_ASK);
  }
  const start = html.indexOf('data-i18n="practiceEyebrow"');
  const card = html.slice(start, html.indexOf('</article>', start));
  assert.match(card, /data-lab="ex"><span data-i18n="practiceOpen">Generar un ejercicio<\/span>/);
  assert.equal(messages.en.practiceOpen, 'Generate an exercise');
  // El texto describe lo que hay: desde la F3e (T018, texto aprobado), los seis tipos de «Ejercicios».
  assert.match(messages.es.practiceDesc, /tiempos y holguras.*ROY y PERT.*detective.*TCL.*Montecarlo.*Practicar o Examen/);
  assert.match(messages.en.practiceDesc, /times and floats.*AON and AOA.*detective.*CLT.*Monte Carlo.*Practice or Exam/);
  assert.ok(html.includes(`<p data-i18n="practiceDesc">${messages.es.practiceDesc}</p>`), 'index.html lleva el texto en español');
  // El taller nombra la tabla al azar.
  assert.match(messages.es.workTopics, /Tabla al azar/);
  assert.match(messages.en.workTopics, /Random table/);
  // F3b (T012): el banco de Moodle, disponible, abre el exportador en el idioma elegido.
  assert.equal((html.match(/data-i18n="soonPhase3"/g) || []).length, 0);
  const mStart = html.indexOf('data-i18n="moodleEyebrow"');
  const mCard = html.slice(mStart, html.indexOf('</article>', mStart));
  assert.match(mCard, /data-lab="moodle"><span data-i18n="moodleOpen">Para el profesorado: bancos de preguntas para Moodle<\/span>/);
  // F3e (T017, P2; tablero 106): la tarjeta abre la página del exportador, moodle.html, y nombra lo nuevo.
  assert.equal(labHref('moodle', 'en'), 'moodle.html#v=moodle&lang=en');
  assert.equal(labHref('moodle', 'es'), 'moodle.html#v=moodle&lang=es');
  assert.match(mCard, /<a class="button" href="moodle\.html#v=moodle&amp;lang=es" data-lab="moodle">/);
  assert.match(messages.es.moodleDesc, /probabilidad con el TCL, Montecarlo y desfases/);   // F6l: y los desfases
  assert.match(messages.es.moodleDesc, /series encadenadas/);
  assert.match(messages.en.moodleDesc, /probability with the CLT, Monte Carlo, and lags/);
  assert.match(messages.en.moodleDesc, /chained series/);
  assert.equal(messages.es.moodleTopics, 'Moodle XML · Cloze · Por etapas · Series');
  assert.equal(messages.en.moodleTopics, 'Moodle XML · Cloze · By stage · Series');
  // Los demás enlaces siguen yendo al laboratorio.
  for (const k of ['m0', 'm7', 'work', 'ex']) assert.match(labHref(k, 'es'), /^cpm\.html#/, k);
});

// F3f (T016, P5; AC20): la tarjeta del examen imprimible, la última de «Para todos los módulos», abre examen.html con
// el idioma de la portada; examen.html lee ese «#» sin avisos y pone lo demás por defecto (exam-app.load).
test('F3f T016 · AC20: «Examen imprimible» está disponible y abre examen.html en el idioma elegido, sin avisos', () => {
  const EA = require('../js/exam-app.js');
  for (const lang of ['es', 'en']) {
    const href = labHref('exam', lang);
    assert.equal(href, `examen.html#lang=${lang}`);
    // El idioma del enlace manda sobre el del navegador.
    const { state, warning } = EA.load(`#${href.split('#')[1]}`, '', lang === 'es' ? 'en-US' : 'es-ES');
    assert.equal(warning, undefined, lang);
    assert.equal(state.lang, lang);
    // F6d (E8): y la notación de su idioma (en español, la de los apuntes).
    assert.equal(state.nota, lang);
    assert.deepEqual(Object.assign({}, state, { lang: EA.DEFAULTS.lang, nota: EA.DEFAULTS.nota }), EA.DEFAULTS, 'lo demás, por defecto');
  }
  const mStart = html.indexOf('data-i18n="moodleEyebrow"');
  const start = html.indexOf('data-i18n="examEyebrow"');
  assert.ok(mStart > 0 && start > mStart, 'después del banco de Moodle');
  const section = html.slice(html.indexOf('id="workshop"'), html.indexOf('</section>', html.indexOf('id="workshop"')));
  assert.ok(section.includes('data-i18n="examEyebrow"'), 'en «Para todos los módulos»');
  // F6e (T1): tras el examen, la tarjeta del profesorado, la última.
  assert.equal(section.lastIndexOf('<article class="module-card">'), section.indexOf('<article class="module-card">', section.indexOf('data-i18n="examEyebrow"')), 'la última tarjeta');
  assert.ok(section.lastIndexOf('data-i18n="teachEyebrow"') > section.indexOf('data-i18n="examEyebrow"'));
  const card = html.slice(start, html.indexOf('</article>', start));
  assert.match(card, /<h3 data-i18n="examTitle">Examen imprimible<\/h3>/);
  assert.match(card, /<a class="button" href="examen\.html#lang=es" data-lab="exam"><span data-i18n="examOpen">/);
  // El título es el de la página (i18n-exam, aprobado en T010).
  const I = require('../js/i18n.js');
  require('../js/i18n-exam.js'); // fusiona dict.es.exam y dict.en.exam
  assert.equal(messages.es.examTitle, I.t('es', 'exam.page.title'));
  assert.equal(messages.en.examTitle, I.t('en', 'exam.page.title'));
  assert.equal(messages.es.examEyebrow, messages.es.moodleEyebrow);
  assert.equal(messages.en.examEyebrow, messages.en.moodleEyebrow);
  // Dice lo que hay: los tres documentos, el papel y el QR.
  assert.match(messages.es.examDesc, /enunciado.*solución.*rúbrica/);
  assert.match(messages.en.examDesc, /statement.*solution.*marking guide/);
  assert.match(messages.es.examDesc, /QR/); assert.match(messages.en.examDesc, /QR/);
  for (const k of ['examDesc', 'examTopics', 'examOpen']) assert.ok(html.includes(`data-i18n="${k}">${messages.es[k]}<`), `index.html lleva ${k} en español`);
  // Los demás enlaces siguen yendo a su página.
  assert.match(labHref('moodle', 'es'), /^moodle\.html#/);
  for (const k of ['m0', 'm7', 'work', 'ex']) assert.match(labHref(k, 'es'), /^cpm\.html#/, k);
});

// Contador de la portada (constitución v2.1.0, principios 2 y 20): solo en index.html, asíncrono, con la ruta fija.
test('GoatCounter cuenta solo la portada, con una sola ruta, y el laboratorio no carga nada externo', () => {
  const { COUNTER } = require('../js/portal-content.js');
  // F6g (G4): el guion lo añade portal.js solo en el dominio publicado; index.html no lo lleva.
  assert.equal([...html.matchAll(/<script\b[^>]*>/g)].filter((m) => /goatcounter|zgo\.at/.test(m[0])).length, 0);
  assert.equal(COUNTER.host, 'josemagalan.github.io');
  assert.equal(COUNTER.script, 'https://gc.zgo.at/count.js');
  assert.equal(COUNTER.endpoint, 'https://josemagalan.goatcounter.com/count');
  const pj = fs.readFileSync(path.join(ROOT, 'js', 'portal.js'), 'utf8');
  assert.match(pj, /location\.hostname === \(window\.PNL_COUNTER_HOST \|\| COUNTER\.host\)/);
  assert.match(pj, /gc\.async = true/);
  assert.equal(COUNTER.url, `https://josemagalan.goatcounter.com/counter/${encodeURIComponent(COUNTER.path)}.json`);
  assert.match(html, /<span id="visitCount" hidden><\/span>/);
  const lab = fs.readFileSync(path.join(ROOT, 'cpm.html'), 'utf8');
  assert.doesNotMatch(lab, /goatcounter|zgo\.at|https?:\/\/[^"]*\.js/);
  for (const f of fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).filter((x) => x.endsWith('.js') && !/portal/.test(x))) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), /goatcounter|zgo\.at/, f);
  }
});

test('el total de páginas vistas se escribe en el idioma de la portada; sin total, no hay texto', () => {
  const { visitsText } = require('../js/portal-content.js');
  assert.equal(visitsText('es', '1,234'), 'Páginas vistas: 1 234');
  assert.equal(visitsText('es', '12,345'), 'Páginas vistas: 12 345');
  assert.equal(visitsText('en', '12,345'), 'Page views: 12,345');
  assert.equal(visitsText('en', 7), 'Page views: 7');
  for (const raw of [null, undefined, '', 'n/a']) assert.equal(visitsText('es', raw), null);
  assert.equal(visitsText('fr', '3'), null);
});

test('F5a T015 · AC15: la tarjeta «Precedencias generalizadas» va en un grupo propio al final de los módulos y abre la pestaña en el idioma elegido, sin avisos', () => {
  for (const lang of ['es', 'en']) {
    const { state, warning } = U.decode('#' + labHref('gpr', lang).split('#')[1]);
    assert.equal(warning, undefined);
    assert.deepEqual([state.v, state.step, state.lang], ['gpr', 0, lang]);
  }
  const modules = html.slice(html.indexOf('id="modules-title"'), html.indexOf('class="fit-section"'));
  const group = modules.indexOf('data-i18n="groupExt"');
  assert.ok(group > modules.indexOf('<span class="card-num">M7</span>'), 'después de M5–M7');
  const card = modules.slice(group);
  assert.match(card, /<span class="card-num">E1<\/span>/);
  assert.match(card, /data-lab="gpr"><span data-i18n="gprOpen">Abrir precedencias generalizadas<\/span>/);
  for (const k of ['groupExt', 'gprQuestion', 'gprTitle', 'gprDesc', 'gprTopics', 'gprOpen']) {
    assert.ok(card.includes(`data-i18n="${k}"`), k);
    assert.ok(messages.es[k] && messages.en[k], k);
  }
  assert.equal(messages.en.gprTitle, 'Generalized precedences');
});

test('F5b T015 · la tarjeta «Coste–tiempo» va en el grupo de extensiones, después de «Precedencias generalizadas», y abre la pestaña en el idioma elegido, sin avisos', () => {
  for (const lang of ['es', 'en']) {
    const { state, warning } = U.decode('#' + labHref('ct', lang).split('#')[1]);
    assert.equal(warning, undefined);
    assert.deepEqual([state.v, state.step, state.lang], ['ct', 0, lang]);
  }
  const modules = html.slice(html.indexOf('id="modules-title"'), html.indexOf('class="fit-section"'));
  const group = modules.slice(modules.indexOf('data-i18n="groupExt"'));
  assert.ok(group.indexOf('<span class="card-num">E2</span>') > group.indexOf('<span class="card-num">E1</span>'));
  assert.match(group, /data-lab="ct"><span data-i18n="ctOpen">Abrir coste–tiempo<\/span>/);
  for (const k of ['ctQuestion', 'ctTitle', 'ctDesc', 'ctTopics', 'ctOpen']) {
    assert.ok(group.includes(`data-i18n="${k}"`), k);
    assert.ok(messages.es[k] && messages.en[k], k);
  }
  assert.equal(messages.es.ctTitle, 'Coste–tiempo');
  assert.equal(messages.en.ctTitle, 'Time–cost');
});

test('F5c T014 · la tarjeta «Recursos» va en el grupo de extensiones, después de «Coste–tiempo», y abre la vista en el idioma elegido, sin avisos', () => {
  for (const lang of ['es', 'en']) {
    const { state, warning } = U.decode('#' + labHref('rs', lang).split('#')[1]);
    assert.equal(warning, undefined);
    assert.deepEqual([state.v, state.step, state.lang], ['rs', 0, lang]);
  }
  const modules = html.slice(html.indexOf('id="modules-title"'), html.indexOf('class="fit-section"'));
  const group = modules.slice(modules.indexOf('data-i18n="groupExt"'));
  assert.ok(group.indexOf('<span class="card-num">E3</span>') > group.indexOf('<span class="card-num">E2</span>'));
  assert.match(group, /data-lab="rs"><span data-i18n="rsOpen">Abrir recursos<\/span>/);
  for (const k of ['rsQuestion', 'rsTitle', 'rsDesc', 'rsTopics', 'rsOpen']) {
    assert.ok(group.includes(`data-i18n="${k}"`), k);
    assert.ok(messages.es[k] && messages.en[k], k);
    assert.ok(group.includes(`>${messages.es[k]}<`), `${k}: el HTML trae el texto en español`);
  }
  assert.equal(messages.es.rsTitle, 'Recursos');
  assert.equal(messages.en.rsTitle, 'Resources');
});
