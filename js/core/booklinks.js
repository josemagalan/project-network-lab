/*
 * booklinks — enlaces del portal al libro (F6n): por clave, el capítulo (número, archivo, título) y la sección (ancla,
 * título), que el libro comprueba. url(key, lang) y parts(key, lang): la línea «En el libro: …». R4f: una edición por
 * idioma (EDITIONS); sin la suya, la española con «(in Spanish)».
 */
(function (root) {
  'use strict';

  const BASE = 'https://josemagalan.github.io/project-network-lab-book/';

  const CH = {
    2: ['02-enunciado', 'Del enunciado a la tabla'],
    3: ['03-roy', 'La red ROY'],
    4: ['04-pert', 'La red PERT y las ficticias'],
    5: ['05-tiempos', 'Calcular los tiempos'],
    6: ['06-holguras', 'Holguras y caminos críticos'],
    7: ['07-tres-tiempos', 'Duraciones inciertas: tres tiempos'],
    8: ['08-tcl', 'El TCL y sus trampas'],
    9: ['09-montecarlo', 'Montecarlo e índices'],
    11: ['11-desfases', 'Precedencias con desfases'],
    12: ['12-coste-tiempo', 'Coste–tiempo'],
    13: ['13-recursos', 'Recursos'],
    15: ['15-portal', 'Un recorrido por el portal'],
    16: ['16-taller', 'Trabajar con tu propia red'],
    17: ['17-ejercicios', 'Los ejercicios del portal'],
    18: ['18-examen', 'Exámenes imprimibles'],
    19: ['19-moodle', 'Bancos de preguntas para Moodle'],
    20: ['20-asignatura', 'Preparar una asignatura'],
  };

  // Secciones: [capítulo, ancla, título].
  const S = {
    leer: [2, 'sec-enunciado-leer', 'Leer un enunciado'],
    validar: [2, 'sec-enunciado-validar', 'Validar y depurar la tabla'],
    dibujar: [3, 'sec-roy-dibujar', 'De la tabla a la red'],
    progresivo: [4, 'sec-pert-progresivo', 'El dibujo progresivo'],
    reglas: [4, 'sec-pert-reglas', 'Las reglas de los conjuntos'],
    numerar: [4, 'sec-pert-numerar', 'Numerar los sucesos'],
    cs: [4, 'sec-pert-cs', 'Agrupar por precedentes'],
    kim: [4, 'sec-pert-kim', 'El método de Kim'],
    spinrad: [4, 'sec-pert-spinrad', 'Spinrad y Corneil, Gotlieb y Lee'],
    cuantas: [4, 'sec-pert-cuantas', 'Comparar los métodos'],
    delante: [5, 'sec-tiempos-delante', 'La pasada hacia delante'],
    atras: [5, 'sec-tiempos-atras', 'La pasada hacia atrás'],
    sucesos: [5, 'sec-tiempos-sucesos', 'Los tiempos de los sucesos en la red PERT'],
    leerRes: [5, 'sec-tiempos-leer', 'Leer los resultados: notaciones, cajas y Gantt'],
    matriz: [5, 'sec-tiempos-matriz', 'La matriz de encadenamiento'],
    total: [6, 'sec-holguras-total', 'La holgura total'],
    criticos: [6, 'sec-holguras-criticos', 'Actividades y caminos críticos'],
    hsucesos: [6, 'sec-holguras-sucesos', 'Holguras calculadas sobre los sucesos'],
    corregir: [17, 'sec-ejercicios-corregir', 'Cómo corrige'],
  };

  // Clave → sección (texto) o capítulo (número). Ejercicios: { theory: [capítulos], marking: sección }.
  const MAP = {
    // «Aprende más» de la ruta y del taller (temas de learn.js) y de M0.
    m0: 'leer', table: 'validar', build: 'dibujar',
    succTable: 'reglas', ruleEqual: 'reglas', ruleContained: 'reglas', ruleShared: 'reglas', place: 'reglas',
    number: 'numerar', minDummies: 'cuantas',
    forward: 'delante', backward: 'atras', eventForward: 'sucesos', eventBackward: 'sucesos', matrix: 'matriz', gantt: 'leerRes',
    float: 'total', critical: 'criticos', eventSlack: 'hsucesos', pertFloats: 'hsucesos',
    // Comparador de métodos de la red PERT (learn.js, methods).
    'cmp-prog': 'progresivo', 'cmp-rules': 'reglas', 'cmp-cs': 'cs', 'cmp-kim': 'kim', 'cmp-spinrad': 'spinrad', 'cmp-cgl': 'spinrad', 'cmp-min': 'cuantas',
    // Módulos con su propio «Aprende más»: el capítulo.
    m5: 7, m6: 8, m7: 9, gpr: 11, ct: 12, rs: 13,
    // Ejercicios: la teoría de cada tipo y cómo corrige.
    'ex-calc': { theory: [5, 6] }, 'ex-roy': { theory: [3] }, 'ex-pert': { theory: [4] }, 'ex-det': { theory: [3, 4, 5, 6] },
    'ex-tcl': { theory: [8] }, 'ex-mc': { theory: [9] }, 'ex-lag': { theory: [11] },
    // Páginas del profesorado.
    exam: 18, moodle: 19,
  };

  const TX = {
    es: { lead: 'En el libro: ', sec: '«{s}», en el capítulo {n}', ch: 'capítulo {n}, «{t}»',
      exOne: 'la teoría, en el capítulo ', exTwo: 'la teoría, en los capítulos ', and: ' y ', andLast: ' y ', exMark: ', y cómo corrige, en el ',
      exam: 'Cómo preparar y corregir un examen, en el capítulo 18 del libro', moodle: 'Cómo generar e importar un banco, en el capítulo 19 del libro' },
    en: { lead: 'In the book (in Spanish): ', sec: '“{s}”, Chapter {n}', ch: 'Chapter {n}, “{t}”',
      exOne: 'the theory in Chapter ', exTwo: 'the theory in Chapters ', and: ' and ', andLast: ', and ', exMark: ', and how it is graded in Chapter ',
      exam: 'How to prepare and grade an exam, in Chapter 18 of the book (in Spanish)', moodle: 'How to generate and import a bank, in Chapter 19 of the book (in Spanish)' },
  };
  // Ediciones (T6): la inglesa, en /en/, con los títulos de en/*.qmd.
  const EDITIONS = {
    es: { base: BASE, ch: {}, s: {} },
    en: { base: BASE + 'en/',
      ch: {
        2: 'From statement to table', 3: 'The activity-on-node network',
        4: 'The activity-on-arrow network and dummies', 5: 'Calculating the times', 6: 'Float and critical paths',
        7: 'Uncertain durations: three estimates', 8: 'The CLT and its pitfalls', 9: 'Monte Carlo and indices',
        11: 'Precedences with lags', 12: 'Time–cost trade-off', 13: 'Resources', 15: 'A tour of the portal',
        16: 'Working with your own network', 17: 'The portal’s exercises', 18: 'Printable exams',
        19: 'Question banks for Moodle', 20: 'Planning a course' },
      s: {
        leer: 'Reading a statement', validar: 'Validating and cleaning up the table', dibujar: 'From table to network',
        progresivo: 'Progressive drawing', reglas: 'The set rules', numerar: 'Numbering the events',
        cs: 'Grouping by predecessors', kim: 'Kim’s method', spinrad: 'Spinrad; Corneil, Gotlieb, and Lee',
        cuantas: 'Comparing the methods', delante: 'The forward pass', atras: 'The backward pass',
        sucesos: 'Event times in the activity-on-arrow network',
        leerRes: 'Reading the results: notations, boxes, and Gantt charts', matriz: 'The chain matrix',
        total: 'Total float', criticos: 'Critical activities and paths', hsucesos: 'Floats calculated on the events',
        corregir: 'How exercises are graded' } },
  };
  // Lo que cambia en la línea inglesa con edición inglesa.
  const TX_EN_BOOK = { lead: 'In the book: ', exam: 'How to prepare and grade an exam, in Chapter 18 of the book',
    moodle: 'How to generate and import a bank, in Chapter 19 of the book' };

  const L = (lang) => (lang === 'en' ? 'en' : 'es');
  const fill = (s, v) => s.replace(/\{(\w)\}/g, (m, k) => (k in v ? v[k] : m));
  /** La edición que se enlaza en un idioma: la suya si existe; si no, la española. */
  const edition = (lang) => EDITIONS[L(lang)] || EDITIONS.es;
  const own = (lang) => edition(lang) === EDITIONS[L(lang)];
  const tx = (lang) => (L(lang) === 'en' && own('en') ? { ...TX.en, ...TX_EN_BOOK } : TX[L(lang)]);
  const chTitle = (n, lang) => edition(lang).ch[n] || CH[n][1];
  const secTitle = (k, lang) => edition(lang).s[k] || S[k][2];

  const chUrl = (n, lang) => `${edition(lang).base}${CH[n][0]}.html`;
  const secUrl = (k, lang) => `${chUrl(S[k][0], lang)}#${S[k][1]}`;

  function has(key) { return Object.prototype.hasOwnProperty.call(MAP, key); }

  function url(key, lang) {
    if (!has(key)) return null;
    const v = MAP[key];
    if (typeof v === 'string') return secUrl(v, lang);
    if (typeof v === 'number') return chUrl(v, lang);
    return chUrl(v.theory[0], lang);
  }

  function parts(key, lang) {
    if (!has(key)) return null;
    const t = tx(lang);
    const v = MAP[key];
    if (key === 'exam' || key === 'moodle') return [{ href: chUrl(v, lang), text: t[key] }];
    const out = [{ text: t.lead }];
    if (typeof v === 'string') out.push({ href: secUrl(v, lang), text: fill(t.sec, { s: secTitle(v, lang), n: S[v][0] }) });
    else if (typeof v === 'number') out.push({ href: chUrl(v, lang), text: fill(t.ch, { n: v, t: chTitle(v, lang) }) });
    else {
      const th = v.theory;
      out.push({ text: th.length > 1 ? t.exTwo : t.exOne });
      // Con más de dos, comas y «y» antes del último («3, 4, 5 y 6»; en inglés, «3, 4, 5, and 6»).
      th.forEach((n, i) => { if (i) out.push({ text: i === th.length - 1 ? (th.length > 2 ? t.andLast : t.and) : ', ' }); out.push({ href: chUrl(n, lang), text: String(n) }); });
      out.push({ text: t.exMark }, { href: secUrl('corregir', lang), text: '17' });
    }
    return out;
  }

  // Todas las direcciones del mapa, en la edición española (para las pruebas y para la comprobación del libro).
  function all() {
    const out = [];
    for (const n of Object.keys(CH)) out.push({ url: chUrl(n), ch: Number(n), title: CH[n][1] });
    for (const k of Object.keys(S)) out.push({ url: secUrl(k), ch: S[k][0], anchor: S[k][1], title: S[k][2] });
    return out;
  }

  const hreflang = (lang) => (own(lang) ? L(lang) : 'es');

  const api = { BASE, CH, S, MAP, TX, EDITIONS, has, url, chUrl, parts, all, edition, hreflang };
  root.PNL = root.PNL || {};
  root.PNL.booklinks = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
