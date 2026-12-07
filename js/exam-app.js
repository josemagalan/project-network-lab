/*
 * exam-app — la página del examen imprimible, examen.html (spec f3f-examen-imprimible, AC9 y AC15–AC17; plan P6 y P7,
 * §3; T010; tableros 107–109). Como moodle.html: cabecera con el título, Idioma, Notación y «Volver al laboratorio»;
 * carga su base (núcleo de la F3b, series, core/exam, core/qr, exam-view y sus textos) y, al marcar una parte, sus
 * familias (family-load). A la izquierda, nivel, semilla y modelos; la tabla «Partes, apartados y puntos» por grupos
 * (cada parte con su casilla, sus apartados y sus puntos; el total o el aviso y «Volver a la propuesta»); el aviso del
 * detective aparte y la red del detective sin construcción; plegados, la cabecera, los extras y el papel. A la derecha,
 * las pestañas del documento y los botones del modelo, «Copiar enlace» y la vista previa del documento a la vista (T011):
 * los modelos se buscan a trozos, uno tras otro (core/exam start y step, un intento cada vez), con «Buscando…» si tarda
 * más de 300 ms; los documentos se guardan por modelo, idioma, notación, puntos, extras y apartados.
 * T012 (plan P2; tableros 110–113): la vista previa en hojas de papel (exam-view.pages), a escala para caber en su columna,
 * con la línea de estado (modelo, semilla, páginas y papel); la regla @page del papel elegido (un <style> propio);
 * «Imprimir» (window.print con el documento a la vista: en papel solo salen sus hojas) e «Imprimir todos los enunciados»
 * (espera a los modelos con el progreso a la vista, pone los enunciados de todos en #exPrintOut, cada uno desde una hoja
 * nueva, e imprime; al acabar, afterprint deja la página como estaba).
 * T013: «Proyecto»: la tabla generada o un ejemplo de los apuntes como modelo A (ee); las partes que no permite se quitan y
 * no se pueden marcar (withExample), y sus archivos llegan al elegirlo (familias xe y xs).
 * F5g (T007; tableros 168–171): «Tabla propia» en «Proyecto» (ee=own) con la tabla en el «#» (et, la forma de
 * core/examown); el editor llega con la familia xo (exam-own.js) y, al usarlos, los lectores de enlaces (xl) y de .xml (xm).
 * Las partes que no permite la tabla salen deshabilitadas con su razón debajo; las que no permite y estaban marcadas se
 * quitan (withOwn: al abrir un enlace, con el aviso de la dirección). Teclear en la tabla guarda el «#» sin rehacer la
 * página; la vista previa se rehace al dejar de teclear.
 * Estado en el «#» (P7): las claves de §3, con lista blanca; un valor que no vale vuelve al defecto y se avisa, como
 * en cpm.html. La cabecera del enunciado va siempre como texto (textContent y value), 600 caracteres como mucho.
 * La parte sin DOM (KEYS, DEFAULTS, decode, load, encode, optsOf, familiesOf, backHref, GROUPS, docCtx, searchKey,
 * viewBlocks, pageCss, footOf, statusOf, withExample) se prueba en Node;
 * PNL.examApp.state() da el estado a las pruebas de navegador.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const E = isNode ? require('./core/exam.js') : root.PNL.exam;
  const FL = isNode ? require('./family-load.js') : root.PNL.familyLoad;
  const EO = isNode ? require('./core/examown.js') : root.PNL.examown;

  // ---------- estado del enlace (§3) ----------
  const KEYS = ['lang', 'nota', 'ep', 'lv', 'sd', 'em', 'eq', 'es', 'pt', 'ee', 'et', 'ed', 'ea', 'eh', 'pp', 'dv', 'mi'];   // F6p: es, la escala
  const HEAD_FIELDS = ['subject', 'call', 'date', 'duration', 'instructions'];
  const HEADER_MAX = 600;
  const EXTRAS = 'ingq';
  // F6a (D1): ea por defecto sin «q» (el enlace y el QR del enunciado, desmarcados).
  const DEFAULTS = {
    lang: 'es', nota: 'en', ep: ['times', 'floats'], lv: 'medium', sd: 1, em: 1, eq: [], es: 10, pt: {}, ee: '', et: null, ed: 'aon', ea: 'ing',
    eh: { subject: '', call: '', date: '', duration: '', instructions: '' }, pp: 'a4', dv: 's', mi: 0,
  };
  /** Los grupos de la tabla de partes (tablero 107). */
  const GROUPS = [
    { id: 'calc', parts: ['stmt', 'times', 'floats', 'minDummy', 'succ'] },
    { id: 'build', parts: ['roy', 'pert'] },
    { id: 'det', parts: ['det'] },
    { id: 'prob', parts: ['tcl', 'read', 'disc', 'rep'] },
    // F5j: la parte «Desfases», la última.
    { id: 'lag', parts: ['lag'] },
  ];
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const headerLength = (eh) => HEAD_FIELDS.reduce((n, k) => n + String((eh && eh[k]) || '').length, 0);
  const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return null; } };
  /** El texto con max unidades como mucho, sin dejar medio carácter (un sustituto alto suelto) al final (I-F1). */
  const clipText = (v, max) => { const x = String(v).slice(0, Math.max(0, max)); return /[\uD800-\uDBFF]$/.test(x) ? x.slice(0, -1) : x; };
  /** Sin sustitutos sueltos, que encodeURIComponent no admite (por si llegan de otro sitio que la cabecera). */
  const wellFormed = (v) => String(v).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\uFFFD');
  const allItems = () => E.PARTS.flatMap((p) => (E.ITEMS[p] || []).map((x) => `${p}.${x}`));
  // F6p: los puntos de una parte, en pasos de la escala (sobre 10, cuartos; sobre 20, medios; sobre 100, enteros).
  const ptsOk = (x, scale = 10) => /^\d{1,3}(\.\d{1,2})?$/.test(x) && Number(x) <= scale && Number.isInteger(Number(x) * E.UNITS[scale]);
  const intIn = (x, lo, hi) => (/^\d+$/.test(x) && Number(x) >= lo && Number(x) <= hi ? Number(x) : undefined);
  /** Cada clave: su valor a partir del texto del «#», o undefined si no vale. */
  const PARSE = {
    lang: (v) => (v === 'es' || v === 'en' ? v : undefined),
    nota: (v) => (v === 'es' || v === 'en' ? v : undefined),
    ep: (v) => {
      const xs = v ? v.split('-') : [];
      return xs.every((p) => E.PARTS.includes(p)) ? E.PARTS.filter((p) => xs.includes(p)) : undefined;
    },
    lv: (v) => (E.LEVELS.includes(v) ? v : undefined),
    sd: (v) => intIn(v, 1, E.SEED_MAX),
    em: (v) => intIn(v, 1, E.MAX_MODELS),
    eq: (v) => {
      const xs = v ? v.split('-') : [];
      const ok = allItems();
      if (!xs.every((x) => ok.includes(x))) return undefined;
      // Ninguna parte se queda sin apartados (la página no deja quitar el último; un enlace tampoco; I-F6).
      return bareParts(xs).length ? undefined : ok.filter((x) => xs.includes(x));
    },
    es: (v) => (E.SCALES.map(String).includes(v) ? Number(v) : undefined),
    // Con la escala del enlace (decode lee pt al final; sin escala, 10).
    pt: (v, s) => {
      const out = {};
      for (const kv of v ? v.split('-') : []) {
        const [p, x] = kv.split(':');
        if (!E.PARTS.includes(p) || x == null || !ptsOk(x, (s && s.es) || 10)) return undefined;
        out[p] = Number(x);
      }
      return Object.fromEntries(E.PARTS.filter((p) => p in out).map((p) => [p, out[p]]));
    },
    ee: (v) => (v === '' || E.EXAMPLES.includes(v) || v === E.OWN ? v : undefined),
    // F5g: la tabla propia (16 filas y 2000 caracteres como mucho; core/examown.decode).
    et: (v) => { const rows = EO.decode(v); return rows && rows.length ? rows : undefined; },
    ed: (v) => (v === 'aon' || v === 'aoa' ? v : undefined),
    ea: (v) => ([...v].every((c) => EXTRAS.includes(c)) ? [...EXTRAS].filter((c) => v.includes(c)).join('') : undefined),
    eh: (v) => {
      const xs = v.split('|');
      if (xs.length !== HEAD_FIELDS.length) return undefined;
      const vals = xs.map(dec);
      if (vals.some((x) => x == null)) return undefined;
      const eh = Object.fromEntries(HEAD_FIELDS.map((k, i) => [k, vals[i]]));
      return headerLength(eh) <= HEADER_MAX ? eh : undefined;
    },
    pp: (v) => (v === 'a4' || v === 'letter' ? v : undefined),
    dv: (v) => (['s', 'o', 'r'].includes(v) ? v : undefined),
    mi: (v) => intIn(v, 0, E.MAX_MODELS - 1),
  };

  /** El estado del «#» (sin idioma si no lo trae) y si había algo que no valía. */
  function decode(hash) {
    const s = clone(DEFAULTS); s.lang = null;
    let warning; let ptRaw;
    for (const pair of String(hash || '').replace(/^#/, '').split('&')) {
      if (!pair) continue;
      const i = pair.indexOf('=');
      const k = i < 0 ? pair : pair.slice(0, i);
      const raw = i < 0 ? null : pair.slice(i + 1);
      if (!KEYS.includes(k) || raw == null) { warning = true; continue; }
      const v = k === 'eh' || k === 'et' ? raw : dec(raw);
      if (k === 'pt') { ptRaw = v; continue; }   // F6p: los puntos, al final, con la escala del enlace
      const r = v == null ? undefined : PARSE[k](v);
      if (r === undefined) { warning = true; s[k] = k === 'lang' ? null : clone(DEFAULTS[k]); continue; }
      s[k] = r;
    }
    if (ptRaw !== undefined) {
      const r = ptRaw == null ? undefined : PARSE.pt(ptRaw, s);
      if (r === undefined) warning = true; else s.pt = r;
    }
    if (s.mi >= s.em) { if (s.mi) warning = true; s.mi = 0; }
    return { state: s, warning };
  }

  /** F6a (revisión F7): un enlace de antes de la F6a, sin sd y con alguna clave del examen además de lang y nota: era el
   *  examen de la semilla 1 (encode no la escribía), y se lee así. La página escribe siempre sd desde la F6a. */
  const legacyLink = (hash) => {
    const hs = String(hash || '');
    const keys = hs.replace(/^#/, '').split('&').map((p) => p.split('=')[0]);
    return !/(^#|&)sd=/.test(hs) && keys.some((k) => KEYS.includes(k) && k !== 'lang' && k !== 'nota');
  };
  /** Una semilla al azar para un examen nuevo (F6a, D1): crypto.getRandomValues, de 1 a SEED_MAX. */
  const randomSeed = () => 1 + (root.crypto.getRandomValues(new Uint32Array(1))[0] % E.SEED_MAX);

  /** El estado de un enlace: el idioma del «#», si no el de ?lang= y si no el del navegador (como moodle.html). */
  function load(hash, search, navLang) {
    const r = decode(hash);
    let { state, warning } = r;
    // Un ejemplo con partes que no permite (T013): se quitan y se avisa.
    if (state.ee) {
      const w = state.ee === E.OWN ? withOwn(state, ownStatic(state.et)) : withExample(state, state.ee);
      if (JSON.stringify(w) !== JSON.stringify(state)) { state = w; warning = true; }
    }
    if (!state.lang) {
      const q = new URLSearchParams(search || '').get('lang');
      state.lang = q === 'en' || q === 'es' ? q : (String(navLang || '').toLowerCase().startsWith('en') ? 'en' : 'es');
    }
    // F6d (E8): sin nota en el enlace, la de su idioma (la de los apuntes en español).
    // La misma expresión que urlstate.hasNota (examen.html no carga urlstate): mantener las dos iguales.
    if (!/(^#?|&)nota=(es|en)(&|$)/.test(String(hash || ''))) state.nota = state.lang === 'es' ? 'es' : 'en';
    return { state, warning };
  }

  /** El «#» canónico: idioma y notación siempre; lo demás, solo si no es el valor por defecto, en el orden de §3. */
  function encode(s, o) {
    const out = [`lang=${s.lang}`, `nota=${s.nota}`];
    if (!sameList(s.ep, DEFAULTS.ep)) out.push(`ep=${s.ep.join('-')}`);
    if (s.lv !== DEFAULTS.lv) out.push(`lv=${s.lv}`);
    // F6a (D1): la página escribe siempre la semilla (o.seed), también la 1: sin ella en el enlace, se elige otra al azar.
    if (s.sd !== DEFAULTS.sd || (o && o.seed)) out.push(`sd=${s.sd}`);
    if (s.em !== DEFAULTS.em) out.push(`em=${s.em}`);
    if (s.eq.length) out.push(`eq=${s.eq.join('-')}`);
    if (s.es !== DEFAULTS.es) out.push(`es=${s.es}`);
    const pt = E.PARTS.filter((p) => p in s.pt);
    if (pt.length) out.push(`pt=${pt.map((p) => `${p}:${s.pt[p]}`).join('-')}`);
    if (s.ee) out.push(`ee=${s.ee}`);
    // Sin nada escrito, sin et (un et vacío se leería como dañado; revisión F15).
    if (s.ee === E.OWN && s.et && s.et.some((r) => ['id', 'duration', 'links', 'a', 'm', 'b'].some((f) => String(r[f] == null ? '' : r[f]).trim()))) out.push(`et=${EO.encode(s.et)}`);
    if (s.ed !== DEFAULTS.ed) out.push(`ed=${s.ed}`);
    if (s.ea !== DEFAULTS.ea) out.push(`ea=${s.ea}`);
    if (headerLength(s.eh)) out.push(`eh=${HEAD_FIELDS.map((k) => encodeURIComponent(wellFormed(s.eh[k] || ''))).join('|')}`);
    if (s.pp !== DEFAULTS.pp) out.push(`pp=${s.pp}`);
    if (s.dv !== DEFAULTS.dv) out.push(`dv=${s.dv}`);
    if (s.mi !== DEFAULTS.mi) out.push(`mi=${s.mi}`);
    return `#${out.join('&')}`;
  }

  /** Los apartados que van marcados por defecto (los de core/exam: todos menos la otra ruta del TCL). */
  let defaultItems = null;
  /** Las partes que los apartados cambiados xs (los de eq) dejarían sin ninguno. */
  const bareParts = (xs) => Object.keys(E.ITEMS).filter((p) => E.ITEMS[p].every((x) => itemsOn()[p].includes(x) === xs.includes(`${p}.${x}`)));
  const itemsOn = () => (defaultItems = defaultItems || E.check({ parts: E.PARTS, level: 'medium', models: 1 }).items);

  /** Las opciones de core/exam: eq cambia cada apartado respecto a su defecto; los puntos, solo de las partes marcadas. */
  function optsOf(s) {
    const items = {};
    for (const p of s.ep) {
      if (!E.ITEMS[p]) continue;
      const toggled = s.eq.filter((x) => x.startsWith(`${p}.`)).map((x) => x.slice(p.length + 1));
      if (!toggled.length) continue;
      items[p] = { off: toggled.filter((x) => itemsOn()[p].includes(x)), on: toggled.filter((x) => !itemsOn()[p].includes(x)) };
    }
    const pts = s.ep.filter((p) => p in s.pt);
    const o = {
      parts: s.ep.slice(), items, level: s.lv, seed: s.sd, models: s.em, scale: s.es,
      points: pts.length ? Object.fromEntries(pts.map((p) => [p, s.pt[p]])) : null,
      example: s.ee || null, det: s.ed, paper: s.pp, header: Object.assign({}, s.eh),
      extras: { id: s.ea.includes('i'), normal: s.ea.includes('n'), grid: s.ea.includes('g'), qr: s.ea.includes('q') },
    };
    if (s.ee === E.OWN) o.own = ownRows(s.et);
    return o;
  }

  /** Las familias que piden las partes, en el orden de family-load. */
  const FAMILY_OF = { stmt: ['sg'], roy: ['lab'], pert: ['lab'], minDummy: ['lab'], succ: ['lab'], det: ['lab', 'dt'], tcl: ['st', 'pr'], read: ['st', 'pr'], disc: ['st', 'pr'], rep: ['st', 'pr'], lag: ['xg'] };
  /** Con un ejemplo citado (T013): examples y stochex (xe); los de tres tiempos y discretas, además probgen (st); con el
   *  enunciado, los de los apuntes (xs). */
  const familiesOf = (parts, example) => {
    const set = new Set((parts || []).flatMap((p) => FAMILY_OF[p] || []));
    // Con la tabla propia, so en vez de st (sin los gráficos de «Leer una simulación», que no se puede marcar).
    if (example === E.OWN && set.delete('st')) set.add('so');
    // F5g: con la tabla propia, el editor (xo) y, para saber qué partes permite, el enunciado (sg), lo estocástico (st) y el
    // dibujo de las redes (lab: si caben en papel; revisión F11).
    if (example === E.OWN) ['sg', 'lab', 'so', 'xo'].forEach((f) => set.add(f));
    else if (example) {
      set.add('xe');
      if (['kl', 'hl', 'kd'].includes(example)) set.add('st');
      else if ((parts || []).includes('stmt')) set.add('xs');
    }
    return Object.keys(FL.FAMILIES).filter((f) => set.has(f));
  };
  /** Elegir el proyecto (T013): con un ejemplo, fuera las partes que no permite (con sus puntos y apartados) y la otra ruta. */
  function withExample(s, id) {
    const out = clone(s);
    out.ee = id || '';
    if (!id) return out;
    return keepParts(s, out, E.partsOf(id) || []);
  }
  /** Las partes de ok (con sus puntos y apartados) y sin la otra ruta del TCL. */
  function keepParts(s, out, ok) {
    out.ep = s.ep.filter((p) => ok.includes(p));
    out.eq = s.eq.filter((x) => out.ep.includes(x.split('.')[0]) && x !== 'tcl.route');
    // Si sin la otra ruta el TCL se queda sin apartados, vuelve a los suyos por defecto (revisión de nivel 2, ronda 2, F5).
    const bare = bareParts(out.eq);
    if (bare.length) out.eq = out.eq.filter((x) => !bare.includes(x.split('.')[0]));
    out.pt = Object.fromEntries(Object.entries(s.pt).filter(([p]) => out.ep.includes(p)));
    return out;
  }
  // ---------- F5g: la tabla propia ----------
  /** Las filas de la tabla propia (sin tabla, una fila «A», como en «Desfases»). */
  const ownRows = (et) => (et && et.length ? et : [{ id: 'A', duration: '', links: '', a: '', m: '', b: '' }]);
  /** Lo que se sabe de las partes sin las familias: nunca «Leer» ni «Discretas»; sin a, m y b, ni el TCL ni las réplicas. */
  function ownStatic(et) {
    const t = EO.parse(ownRows(et));
    const r = { read: 'own', disc: 'own' };
    if (!t.amb) { r.tcl = 'noAmb'; r.rep = 'noAmb'; }
    return r;
  }
  /** La tabla propia como proyecto (ee=own): fuera las partes que no permite (reasons[p] distinto de true) y la otra ruta. */
  function withOwn(s, reasons) {
    const out = clone(s);
    out.ee = E.OWN;
    return keepParts(s, out, E.PARTS.filter((p) => reasons[p] == null || reasons[p] === true));
  }
  /** La clave del texto de la razón de una parte que no se puede marcar. */
  const whyKey = (p, code) => `exam.page.own.why.${code === 'own' ? (p === 'read' ? 'ownRead' : 'ownDisc') : code === 'paper' ? (p === 'roy' ? 'paperRoy' : 'paperPert') : code}`;
  /** «Volver al laboratorio»: cpm.html con el mismo idioma y la misma notación. */
  const backHref = (s) => `cpm.html#lang=${s.lang}&nota=${s.nota}`;

  // ---------- los documentos (T011) ----------
  /** El ctx de core/exam: textos exam.… de i18n-exam, exam.det.<tipo> de i18n-det (det.exp) y los demás de i18n-moodle; dibujos
   *  de las redes y de los gráficos si sus familias están (P = PNL). */
  function docCtx(lang, nota, P) {
    const I = isNode ? require('./i18n.js') : root.PNL.i18n;
    const IM = isNode ? require('./i18n-moodle.js') : root.PNL.i18nMoodle;
    const det = (k) => k.startsWith('exam.det.') && k !== 'exam.det.lab' && k !== 'exam.det.labEv';
    const tr = (k, p) => (det(k) ? I.t(lang, `det.exp.${k.slice(9)}`, p) : k.startsWith('exam.') ? I.t(lang, k, p) : I.t(lang, `mq.${k}`, p));
    const NS = P && P.netSvg; const CS = P && P.chartSvg;
    // F5j (nota A2): clash(m), si en la red de «Desfases» se tocan etiquetas o una pisa una caja (views/net-svg con stats).
    const clash = NS ? (m) => { const st = {}; NS.render(Object.assign({}, m, { stats: st })); return st.touch > 0 || st.onBox > 0; } : null;
    return { lang, nota, labels: IM.labels(nota), tr, svg: NS ? (m) => NS.render(m) : null, chart: CS ? (m) => (m.kind === 'dist' ? CS.dist(m) : CS.indices(m)) : null, clash };
  }
  /** Lo que decide la búsqueda de los modelos: las partes, las etapas de las series, el nivel, la semilla, el ejemplo y la red
   *  del detective (los puntos, los extras, la cabecera, el papel, el idioma y lo que está a la vista, no). */
  function searchKey(o) {
    const c = E.check(o);
    return JSON.stringify({ parts: c.parts, stages: c.ok ? E.stagesOf(c) : null, level: o.level, seed: o.seed, example: o.example || null, det: o.det,
      own: c.own && c.own.ok ? c.own.acts : null, fit: o.ownFit || null });
  }
  /** Los bloques del documento a la vista: el enunciado con su cabecera delante; la solución y la rúbrica con su título. */
  function viewBlocks(d, dv, st, t) {
    if (dv === 'o') return [{ title: t('exam.head.solTitle') }, ...d.solution];
    if (dv === 'r') return [{ title: t('exam.head.rubTitle') }, ...d.rubric];
    return [{ head: st.eh, id: st.ea.includes('i'), instructions: st.eh.instructions || t('exam.head.instructions') }, ...d.student];
  }

  // ---------- el papel (T012) ----------
  /** La regla @page del papel elegido: A4 o carta (plan P2). Sin márgenes: así el navegador no imprime su cabecera ni su pie,
   *  que llevan la URL con la semilla (F6a, revisión F3); los 15 mm los pone css/exam.css en cada hoja. */
  const pageCss = (pp) => `@page { size: ${pp === 'letter' ? 'letter' : 'A4'}; margin: 0; }`;
  const seedText = (v) => (v == null ? '—' : v);
  /** El pie de cada hoja: el modelo, la semilla usada y el documento. */
  // F6a (D1): el pie del enunciado solo lleva el modelo (ni la semilla ni el ejemplo, que dan el proyecto en el laboratorio).
  // full: con la semilla también en el enunciado (el título de las figuras que exporta el docente, que no va en la hoja).
  const footOf = (meta, dv, t, full) => `${dv === 's' && !full ? t('exam.head.footStudent', { l: meta.letter })
    : meta.example ? t('exam.head.footEx', { l: meta.letter, name: t(`exam.ex.${meta.example}`) })
      : t('exam.head.foot', { l: meta.letter, s: seedText(meta.sdUsed) })} · ${t(`exam.page.docs.${dv}`)}`;
  /** El modelo que describe la línea de estado: con solo «Desfases», la semilla de su tabla y sin el ejemplo (F5j, F7). */
  const statusModel = (model, d) => (d && d.meta && d.meta.lagOnly ? Object.assign({}, model, { example: null, seed: d.meta.seed, sdUsed: d.meta.sdUsed }) : model);
  /** La línea de estado de la vista previa: modelo, semilla (y la usada, si es otra), páginas y papel. */
  function statusOf(m, n, pp, t) {
    const paper = t(pp === 'letter' ? 'exam.page.paperLetter' : 'exam.page.paperA4');
    const pages = n === 1 ? t('exam.page.pagesOne', { paper }) : t('exam.page.pages', { n, paper });
    if (m.example) return t('exam.page.statusEx', { l: m.letter, name: t(`exam.ex.${m.example}`), pages });
    return t('exam.page.status', {
      l: m.letter, s: seedText(m.seed), u: m.sdUsed != null && m.sdUsed !== m.seed ? t('exam.page.used', { u: m.sdUsed }) : '',
      pages: n === 1 ? t('exam.page.pagesOne', { paper }) : t('exam.page.pages', { n, paper }),
    });
  }

  // ---------- la página ----------
  function boot() {
    const I = root.PNL.i18n;
    const { h, clear } = root.PNL.dom;
    const EV = root.PNL.examView;
    const doc = root.document;
    const $ = (id) => doc.getElementById(id);
    let state = null;
    let moreOpen = false;
    let lastAnnounced = '';
    const t = (k, p) => I.t(state.lang, k, p);
    const num = (v) => (state.lang === 'es' ? String(v).replace('.', ',') : String(v));
    const announce = (text) => { if (text !== lastAnnounced) { $('live').textContent = text; lastAnnounced = text; } };
    const loader = FL.create({ doc, onFail: () => { $('loadFailed').hidden = false; }, onOk: () => { $('loadFailed').hidden = true; } });
    // ---------- F5g: la tabla propia (T007) ----------
    const isOwn = () => state.ee === E.OWN;
    /** Las familias de la tabla propia y de las partes marcadas están: ya se puede preguntar a core/exam. */
    const ownReady = () => loader.ready(familiesOf(state.ep, state.ee));
    /** ¿Valen las opciones? (con la tabla propia, solo con sus familias). */
    /** Si las redes de la tabla caben en papel a 8 pt (core/exam.paperFit, con el dibujo de net-svg), por tabla e idioma. */
    const fitMemo = new Map();
    function fitOf(rows) {
      const tt = EO.parse(ownRows(rows));
      if (!tt.ok) return null;
      const k = JSON.stringify([state.lang, tt.acts]);
      if (!fitMemo.has(k)) { if (fitMemo.size >= 16) fitMemo.delete(fitMemo.keys().next().value); fitMemo.set(k, E.paperFit(tt, docCtx(state.lang, state.nota, root.PNL))); }
      return fitMemo.get(k);
    }
    /** Las opciones de core/exam de la página: con la tabla propia y sus familias, también ownFit. */
    const optsNow = () => {
      const o = optsOf(state);
      if (o.example === E.OWN && ownReady()) { const f = fitOf(state.et); if (f) o.ownFit = f; }
      return o;
    };
    const okNow = () => (!isOwn() || ownReady()) && E.check(optsNow()).ok;
    let ownLoading = null;
    let fromLink = true;      // al abrir un enlace: si sus partes no valen con la tabla, se quitan con el aviso
    let editor = null;
    let typeTimer = null;
    /** Qué permite la tabla: lo de siempre (ownStatic) y, con las familias y la tabla sin errores, core/examown.allowed. */
    function ownReasons() {
      const r = ownStatic(state.et);
      if (!ownReady()) return r;
      const tt = EO.parse(ownRows(state.et));
      return tt.ok ? Object.assign(r, EO.allowed(tt, { level: state.lv, seed: state.sd, tcl: state.ep.includes('tcl'), fit: fitOf(state.et) }).parts) : r;
    }
    /** Las filas que llegan del editor: al teclear, solo el «#» y, al dejar de teclear, la página; si no, la página ya. */
    function onRows(rows, o) {
      state = Object.assign({}, state, { et: rows });
      writeHash();
      root.clearTimeout(typeTimer);
      if (o && o.typed) typeTimer = root.setTimeout(render, 350); else render();
    }
    function ownEditor() {
      if (!editor) editor = root.PNL.examOwnPage.create({ t, num, lang: () => state.lang, nota: () => state.nota, rows: () => state.et, onRows, need: (f) => loader.need(f) });
      else editor.sync();
      return editor;
    }

    function writeHash() {
      const hash = encode(state, { seed: true });
      if (root.location.hash !== hash) root.history.replaceState(null, '', hash);
    }
    /** o.left: el cambio llega al salir de una casilla (su «change»); la página se rehace cuando el foco ya está en el control siguiente. */
    function set(patch, o) {
      state = Object.assign({}, state, patch);
      if (state.mi >= state.em) state.mi = 0;
      writeHash();
      if (o && o.left) renderLater(); else render();
    }
    // El «change» de una casilla de texto llega cuando el foco ya está saliendo de ella (con Tab o con el ratón): rehacer la
    // página entonces quita el control al que va el foco, y el foco se pierde. Se rehace en cuanto el foco ha llegado y, con
    // el ratón, después del clic (si no, se perdería el clic en una casilla de marcar o en un botón). render() lo vuelve a poner
    // en el control que lo tenga (revisión del cap. 18).
    let leaveTimer = null;
    let pointerDown = false;
    doc.addEventListener('pointerdown', () => { pointerDown = true; }, true);
    doc.addEventListener('pointerup', () => { pointerDown = false; }, true);
    doc.addEventListener('pointercancel', () => { pointerDown = false; }, true);
    function renderLater() {
      root.clearTimeout(leaveTimer);
      leaveTimer = root.setTimeout(function go() { if (pointerDown) leaveTimer = root.setTimeout(go, 30); else render(); }, 0);
    }
    function read() {
      const { state: s, warning } = load(root.location.hash, root.location.search, root.navigator.language);
      // F6a (D1): sin semilla en el enlace, una al azar (fuera del núcleo, que sigue siendo determinista); writeHash la escribe.
      if (!/(^#|&)sd=/.test(root.location.hash) && !legacyLink(root.location.hash)) s.sd = randomSeed();
      state = s;
      const banner = $('urlWarning');
      banner.hidden = !warning;
      if (warning) banner.textContent = I.t(state.lang, 'app.urlWarning');
    }

    // La regla @page del papel elegido, en un <style> propio (T012).
    const pageStyle = doc.createElement('style');
    pageStyle.id = 'xmPage';
    doc.head.appendChild(pageStyle);
    function renderTexts() {
      if (pageStyle.textContent !== pageCss(state.pp)) pageStyle.textContent = pageCss(state.pp);
      doc.documentElement.lang = state.lang;
      doc.title = t('exam.page.docTitle');
      doc.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
      $('selLang').value = state.lang;
      $('selNota').value = state.nota;
      $('backLink').href = backHref(state);
    }

    // ---------- controles ----------
    const select = (id, label, options, value, onchange) => h('label', { class: 'xm-field' }, [label,
      h('select', { id, onchange: (e) => onchange(e.target.value) }, options.map(([v, text]) => h('option', { value: v, selected: String(v) === String(value) }, [text])))]);

    function partRow(p, c, prop, why0) {
      const on = state.ep.includes(p);
      // Con un ejemplo (T013), las partes que no permite no se pueden marcar; con la tabla propia (F5g), con su razón debajo.
      const why = isOwn() && why0 && why0[p] != null && why0[p] !== true ? why0[p] : null;
      const barred = isOwn() ? !!why : !!state.ee && !(E.partsOf(state.ee) || []).includes(p);
      const name = t(`exam.part.${p}`);
      const toggle = (e) => {
        const ep = E.PARTS.filter((x) => (x === p ? e.target.checked : state.ep.includes(x)));
        const pt = Object.assign({}, state.pt); delete pt[p];
        set({ ep, pt, eq: e.target.checked ? state.eq : state.eq.filter((x) => !x.startsWith(`${p}.`)) });
      };
      const items = on && E.ITEMS[p] ? h('div', { class: 'xm-items', role: 'group', 'aria-label': t('exam.page.itemsOf', { part: name }) }, E.ITEMS[p].map((x) => {
        const checked = c.items[p] && c.items[p].includes(x);
        const last = checked && c.items[p].length === 1;
        return h('label', { class: 'xm-item-check' }, [h('input', { type: 'checkbox', id: `exItem-${p}-${x}`, checked, disabled: last || (!!state.ee && x === 'route'),
          onchange: () => { const k = `${p}.${x}`; set({ eq: allItems().filter((y) => (y === k ? !state.eq.includes(k) : state.eq.includes(y))) }); } }), t(`exam.item.${x}`)]);
      })) : h('div', { class: 'xm-items' }, []);
      const value = p in state.pt ? state.pt[p] : prop[p];
      const pts = on ? h('input', { type: 'text', inputmode: 'decimal', id: `exPts-${p}`, class: 'xm-pts-in', size: 4, value: num(value), 'aria-label': t('exam.page.pointsOf', { part: name }),
        onchange: (e) => {
          const x = String(e.target.value).trim().replace(',', '.');
          if (!ptsOk(x, state.es)) { announce(t('exam.page.pointsBad', { max: state.es, step: num(1 / E.UNITS[state.es]) })); renderLater(); return; }
          set({ pt: Object.assign({}, state.pt, { [p]: Number(x) }) }, { left: true });
        } }) : null;
      return h('div', { class: on ? 'xm-prow on' : 'xm-prow' }, [
        h('label', { class: 'xm-pcheck' }, [h('input', { type: 'checkbox', id: `exPart-${p}`, checked: on, disabled: barred && !on, onchange: toggle, 'aria-describedby': why ? `exWhy-${p}` : null }), name]),
        items, h('div', { class: 'xm-pts' }, [pts]),
        why ? h('p', { class: 'xo-why', id: `exWhy-${p}` }, [t(whyKey(p, why))]) : null,
      ]);
    }

    function form() {
      const own = isOwn();
      const ready = !own || ownReady();
      // Con la tabla propia y sin sus familias todavía, las partes y los puntos de siempre (sin el proyecto).
      const opts = ready ? optsNow() : Object.assign(optsOf(state), { example: null, own: undefined });
      const c = E.check(opts);
      const prop = c.ok || c.errors.every((e) => e.key !== 'empty') ? E.points(opts) : {};
      const why = own ? ownReasons() : null;
      const levels = E.LEVELS.map((l) => [l, t(`mq.level.${l}`)]);
      // El proyecto (T013): la tabla generada o un ejemplo de los apuntes; encoge con su columna (los nombres son largos).
      const project = select('exProject', t('exam.page.project'), [['', t('exam.page.projectGen')], ...E.EXAMPLES.map((id) => [id, t(`exam.ex.${id}`)]), [E.OWN, t('exam.page.projectOwn')]], state.ee, (v) => {
        if (editor) editor.reset();
        set(v === E.OWN ? withOwn(state, ownStatic(state.et)) : withExample(state, v));
      });
      project.classList.add('xm-project');
      const top = h('div', { class: 'xm-row' }, [
        select('exLevel', t('exam.page.level'), levels, state.lv, (v) => set({ lv: v })),
        h('label', { class: 'xm-field' }, [t('exam.page.seed'), h('input', { type: 'number', id: 'exSeed', min: 1, max: E.SEED_MAX, step: 1, inputmode: 'numeric', value: String(state.sd),
          onchange: (e) => { const v = intIn(String(e.target.value).trim(), 1, E.SEED_MAX); if (v === undefined) { renderLater(); return; } set({ sd: v }, { left: true }); } })]),
        select('exModels', t('exam.page.models'), Array.from({ length: E.MAX_MODELS }, (_, i) => [i + 1, String(i + 1)]), state.em, (v) => set({ em: Number(v) })),
        // F6p: la escala de la nota; al cambiarla, los puntos propios vuelven a la propuesta.
        select('exScale', t('exam.page.scale'), E.SCALES.map((x) => [x, t('exam.page.scaleOf', { n: x })]), state.es, (v) => set({ es: Number(v), pt: {} })),
        project,
      ]);
      const groups = GROUPS.map((g) => h('div', { class: 'xm-group' }, [h('p', { class: 'xm-group-name' }, [t(`exam.page.group.${g.id}`)]), ...g.parts.map((p) => partRow(p, c, prop, why))]));
      let total;
      if (!state.ep.length) total = h('p', { class: 'xm-warn', role: 'status' }, [t('exam.page.empty')]);
      else {
        const w = c.warnings.find((x) => x.key === 'pointsSum');
        total = w ? h('p', { class: 'xm-warn', role: 'status' }, [t('exam.page.sumWarn', { n: num(w.params.sum), scale: state.es })])
          : h('p', { class: 'xm-total', role: 'status' }, [t('exam.page.total', { n: state.es })]);
      }
      const reset = h('button', { type: 'button', id: 'exReset', class: 'ghost', disabled: !Object.keys(state.pt).length, onclick: () => set({ pt: {} }) }, [t('exam.page.reset')]);
      const parts = h('fieldset', { class: 'xm-parts' }, [h('legend', {}, [t('exam.page.parts')]), h('p', { class: 'xm-hint' }, [t('exam.page.partsHint')]), ...groups,
        h('div', { class: 'xm-sum' }, [total, reset])]);
      const out = [h('p', { class: 'xm-lead' }, [t('exam.page.lead')]), root.PNL.dom.bookLine('exam', state.lang, 'exBookLink'), top].filter(Boolean);   // F6n
      if (own) out.push(ready ? ownEditor().el : h('section', { class: 'xo', id: 'exOwnBox', 'aria-busy': 'true' }, [h('h2', {}, [t('exam.page.own.title')])]));
      else if (state.ee) out.push(h('p', { id: 'exExampleNote', class: 'xm-hint', role: 'status' }, [t('exam.page.exampleNote')]));
      out.push(parts);
      // F6a (D4): con la red PERT del alumno y los tiempos de los sucesos, cada examen se corrige con su propia red.
      // Con el enunciado y sin «Construir la red PERT», también: el alumno dibuja la red de su propia tabla (revisión del cap. 18).
      if (c.parts && c.parts.includes('times') && c.items.times.includes('events') && (c.parts.includes('pert') || c.parts.includes('stmt'))) {
        out.push(h('p', { class: 'xm-hint', id: 'exPertEvents', role: 'status' }, [t(c.parts.includes('pert') ? 'exam.page.pertEvents' : 'exam.page.stmtEvents')]));
      }
      for (const k of ['detOwn', 'detOwnEx', 'detOwnTable', 'detOwnPaper']) if (c.warnings.some((x) => x.key === k)) out.push(h('p', { class: 'xm-warn', role: 'status' }, [t(`exam.page.${k}`)]));
      // F5g (AC19): el enlace de la tabla que no cabe en un QR de la versión 20 va solo escrito, y se avisa.
      // Con «Del enunciado a la tabla», el enlace de la tabla va en la solución, no en el enunciado (revisión F2).
      if (own && ready && c.ok && state.ea.includes('q') && state.ep.includes('stmt')) out.push(h('p', { class: 'xm-hint', id: 'exOwnNoLink', role: 'status' }, [t('exam.page.own.noLink')]));
      // Con el enunciado o sin él, si el enlace no cabe en un QR, se avisa (ronda 2, N3).
      if (own && ready && c.ok && state.ea.includes('q')) {
        try { root.PNL.qr.encode(EO.studentLink(c.own, state.lang, state.nota), { ecc: 'M' }); } catch { out.push(h('p', { class: 'xm-warn', id: 'exQrLong', role: 'status' }, [t('exam.page.qrLong')])); }
      }
      if (state.ep.includes('det') && !state.ep.includes('roy') && !state.ep.includes('pert')) {
        out.push(h('div', { class: 'xm-row' }, [select('exDetGraph', t('exam.page.detGraph'), [['aon', t('exam.page.graphAon')], ['aoa', t('exam.page.graphAoa')]], state.ed, (v) => set({ ed: v }))]));
      }
      out.push(more());
      return out;
    }

    function more() {
      const field = (k) => h('label', { class: 'xm-field xm-head-field' }, [t(`exam.page.${k}`), h('input', { type: 'text', id: `exHead-${k}`, value: state.eh[k], autocomplete: 'off',
        oninput: limit, onchange: (e) => setHead(k, e.target.value) })]);
      const count = h('p', { class: 'xm-hint', id: 'exHeadCount', 'aria-live': 'polite' }, [t('exam.page.headerCount', { n: headerLength(state.eh), max: HEADER_MAX })]);
      function limit(e) {
        // Ningún campo deja pasar de 600 caracteres en total: lo que sobra se corta.
        const k = e.target.id.replace('exHead-', '');
        const others = headerLength(Object.assign({}, state.eh, { [k]: '' }));
        if (others + e.target.value.length > HEADER_MAX) e.target.value = clipText(e.target.value, HEADER_MAX - others);
        count.textContent = t('exam.page.headerCount', { n: others + e.target.value.length, max: HEADER_MAX });
      }
      // La cabecera no cambia el formulario: se guarda en el «#» y se rehace solo la vista previa. Rehacer toda la página
      // en el «change», que llega al salir del campo, quitaba el campo al que iba el foco (con Tab o con el ratón) y lo
      // que se escribía después no llegaba a ninguna parte (revisión del cap. 18).
      function setHead(k, v) {
        state = Object.assign({}, state, { eh: Object.assign({}, state.eh, { [k]: v }) });
        writeHash();
        preview();
      }
      const instr = h('label', { class: 'xm-field xm-head-field xm-wide-field' }, [t('exam.page.instructions'), h('textarea', { id: 'exHead-instructions', rows: 3, placeholder: t('exam.head.instructions'),
        oninput: limit, onchange: (e) => setHead('instructions', e.target.value) })]);
      instr.lastChild.value = state.eh.instructions;
      const extra = (ch, key) => h('label', { class: 'xm-check' }, [h('input', { type: 'checkbox', id: `exExtra-${ch}`, checked: state.ea.includes(ch),
        onchange: (e) => set({ ea: [...EXTRAS].filter((x) => (x === ch ? e.target.checked : state.ea.includes(x))).join('') }) }), t(`exam.page.${key}`)]);
      return h('details', { class: 'xm-more', open: moreOpen, ontoggle: (e) => { moreOpen = e.target.open; } }, [
        h('summary', {}, [t('exam.page.more')]),
        h('fieldset', { class: 'xm-sub' }, [h('legend', {}, [t('exam.page.header')]), h('div', { class: 'xm-head-grid' }, [field('subject'), field('call'), field('date'), field('duration'), instr]), count]),
        h('fieldset', { class: 'xm-sub' }, [h('legend', {}, [t('exam.page.extras')]), extra('i', 'extraId'), extra('n', 'extraNormal'), extra('g', 'extraGrid'), extra('q', 'extraQr')]),
        h('div', { class: 'xm-row' }, [select('exPaper', t('exam.page.paper'), [['a4', t('exam.page.paperA4')], ['letter', t('exam.page.paperLetter')]], state.pp, (v) => set({ pp: v }))]),
      ]);
    }

    // ---------- documento y modelo a la vista ----------
    const DOCS = ['s', 'o', 'r'];
    function side() {
      const tabs = h('div', { class: 'xm-tabs', role: 'tablist', 'aria-label': t('exam.page.docs.label') }, DOCS.map((d) => h('button', {
        type: 'button', role: 'tab', id: `exDoc-${d}`, 'aria-selected': d === state.dv ? 'true' : 'false', 'aria-controls': 'exPreview', tabindex: d === state.dv ? '0' : '-1',
        onclick: () => set({ dv: d }),
        onkeydown: (e) => {
          const i = DOCS.indexOf(d);
          const j = e.key === 'ArrowRight' ? (i + 1) % 3 : e.key === 'ArrowLeft' ? (i + 2) % 3 : e.key === 'Home' ? 0 : e.key === 'End' ? 2 : -1;
          if (j < 0) return;
          e.preventDefault();
          set({ dv: DOCS[j] });
          $(`exDoc-${DOCS[j]}`).focus();
        },
      }, [t(`exam.page.docs.${d}`)])));
      const models = h('div', { class: 'xm-models', role: 'group', 'aria-label': t('exam.page.modelsLabel') }, Array.from({ length: state.em }, (_, i) => h('button', {
        type: 'button', id: `exModel-${i}`, class: 'ghost', 'aria-pressed': i === state.mi ? 'true' : 'false', onclick: () => set({ mi: i }),
      }, [t('exam.page.model', { l: 'ABCDEFGH'[i] })])));
      const copy = h('button', { type: 'button', id: 'exCopy', class: 'ghost', onclick: () => {
        const done = () => announce(t('exam.page.copied'));
        const fail = () => announce(t('exam.page.copyFailed'));
        try { root.navigator.clipboard.writeText(root.location.href).then(done, fail); } catch { fail(); }
      } }, [t('exam.page.copy')]);
      const ok = okNow();
      const print = h('button', { type: 'button', id: 'exPrint', class: 'ghost primary', disabled: true, onclick: () => { endPrintAll(); root.print(); } }, [t('exam.page.print')]);
      const all = h('button', { type: 'button', id: 'exPrintAll', class: 'ghost', disabled: !ok || !!printJob, onclick: startPrintAll }, [t('exam.page.printAll')]);
      return [h('div', { class: 'xm-side-head' }, [tabs, models]), h('div', { class: 'xm-actions' }, [print, all, copy]),
        h('p', { id: 'exPrintStatus', class: 'xm-print-wait', role: 'status' }, [printJob ? printWait() : '']),
        h('div', { id: 'exPreview', class: 'xm-preview', role: 'tabpanel', 'aria-labelledby': `exDoc-${state.dv}`, tabindex: '0' }, []),
        h('p', { id: 'exStatus', class: 'xm-status' }, [])];
    }

    function render() {
      const ae = doc.activeElement;
      const focused = ae && ae.id;
      const caret = ae && ((ae.tagName === 'INPUT' && ae.type === 'text') || ae.tagName === 'TEXTAREA') ? [ae.selectionStart, ae.selectionEnd] : null;
      root.clearTimeout(typeTimer);
      root.clearTimeout(leaveTimer);
      if (isOwn()) {
        if (!ownReady()) {
          if (!ownLoading) ownLoading = (loader.need(familiesOf(state.ep, state.ee)) || Promise.resolve()).then(() => { ownLoading = null; render(); }, () => { ownLoading = null; });
        } else {
          // Las partes marcadas que la tabla no permite se quitan; al abrir un enlace, con el aviso de la dirección (AC6).
          const w = withOwn(state, ownReasons());
          if (JSON.stringify(w) !== JSON.stringify(state)) {
            state = w;
            writeHash();
            if (fromLink) { $('urlWarning').hidden = false; $('urlWarning').textContent = I.t(state.lang, 'app.urlWarning'); }
          }
          fromLink = false;
        }
      } else fromLink = false;
      // Lo plegado se lee del DOM: el evento toggle llega más tarde que un cambio hecho justo después de abrirlo (CI 149).
      const more = doc.querySelector('.xm-more');
      if (more) moreOpen = more.open;
      renderTexts();
      const view = $('exView');
      clear(view);
      view.appendChild(h('div', { class: 'xm-layout' }, [
        h('div', { class: 'xm-form' }, form()),
        h('section', { class: 'xm-side', 'aria-label': t(`exam.page.docs.${state.dv}`) }, side()),
      ]));
      preview();
      if (focused && $(focused)) {
        $(focused).focus();
        if (caret) try { $(focused).setSelectionRange(caret[0], caret[1]); } catch { /* no es de texto */ }
      }
    }

    // ---------- la vista previa (T011): modelos a trozos y documentos en caché ----------
    // Los modelos se buscan uno tras otro (el B evita la tabla del A…), un intento cada vez: la página recupera el control
    // entre intentos (como el exportador de la F3b: un intento difícil puede pasar de 40 ms; decisión de T011).
    const LETTERS = 'ABCDEFGH';
    const search = { key: null, o: null, models: [], job: null, gen: 0, running: false, searches: 0 };
    const docs = new Map();
    let current = null;
    let pendingSince = 0;
    let sheets = 0;
    let printJob = null;
    const now = () => (root.performance ? root.performance.now() : Date.now());
    const viewCtx = () => ({
      lang: state.lang, t,
      qr: (text) => { try { return root.PNL.qr.svg(root.PNL.qr.encode(text, { ecc: 'M' }), { title: 'QR' }); } catch { return null; } },
      normal: root.PNL.normalTable ? () => root.PNL.normalTable.rows() : null,
    });
    function message(text, cls) {
      const box = $('exPreview');
      clear(box);
      box.appendChild(h('p', { class: cls, role: 'status' }, [text]));
    }
    /** Sin documento a la vista: «Imprimir» espera y no hay línea de estado. */
    function idle() {
      current = null; sheets = 0;
      if ($('exPrint')) $('exPrint').disabled = true;
      if ($('exStatus')) $('exStatus').textContent = '';
    }
    /** La escala de las hojas para caber en la columna (las hojas miden lo que miden en papel). */
    function fit() {
      const box = $('exPreview');
      const paper = box && box.querySelector('.xm-paper');
      if (!paper) return;
      const s = Math.min(1, Math.max(0.2, (box.clientWidth - 24) / paper.offsetWidth));
      box.style.setProperty('--xm-s', s.toFixed(4));
      fxPlace();
    }
    // F5d (T008, P5): «Exportar» en cada red del documento, como se ve (el enunciado en blanco; la solución y la rúbrica,
    // resueltas). El botón va en la caja de la hoja, sobre la esquina de la red, y no dentro de la hoja reducida (su menú
    // saldría diminuto); el SVG en texto de la red se pone fuera de la vista para exportarlo. No se imprime.
    root.PNL.figLoad = () => loader.need(['fx']) || Promise.resolve();
    function fxNets(d) {
      const blank = state.dv === 's';
      [...$('exPreview').querySelectorAll('.xm-fig[data-net]')].forEach((fig) => {
        const box = fig.closest('.xm-pagebox');
        const holder = h('span', { class: 'fx-holder xm-fx' });
        const kind = fig.getAttribute('data-net');
        const el = () => {
          const b64 = fig.querySelector('img').src.split(',')[1];
          const text = new root.TextDecoder().decode(Uint8Array.from(root.atob(b64), (c) => c.charCodeAt(0)));
          const sv = doc.importNode(new root.DOMParser().parseFromString(text, 'image/svg+xml').documentElement, true);
          root.PNL.figExport.offscreen().appendChild(sv);
          return sv;
        };
        // La red de «Desfases» lleva la semilla de su tabla y el nombre de la parte (si no, se descargaría con el mismo nombre
        // y el mismo título que la ROY del proyecto común; F5k, revisión M2).
        const lag = fig.hasAttribute('data-lag') && d.meta.lag;
        const project = lag ? `s${d.meta.lag.seed}${d.meta.letter}-${t('exam.part.lag').toLowerCase()}` : `${d.meta.sdUsed == null ? d.meta.example : `s${d.meta.sdUsed}`}${d.meta.letter}`;
        if (!root.PNL.figButton(holder, { kind, project, title: `${t(kind === 'pert' ? 'view.graphAoa' : 'view.graphAon')} · ${lag ? `${t('exam.part.lag')} · ` : ''}${footOf(lag ? Object.assign({}, d.meta, { sdUsed: d.meta.lag.seed, example: null }) : d.meta, state.dv, t, true)}`,
          lang: state.lang, states: [blank ? 'blank' : 'solved'], note: 'exam', ctx: 'exam', blank: el, solved: el })) return;
        holder.fxFig = fig;
        box.appendChild(holder);
      });
      fxPlace();
    }
    function fxPlace() {
      for (const holder of $('exPreview').querySelectorAll('.xm-fx')) {
        const b = holder.parentNode.getBoundingClientRect(); const f = holder.fxFig.getBoundingClientRect();
        holder.style.top = `${Math.round(f.top - b.top)}px`;
        holder.style.right = `${Math.round(b.right - f.right)}px`;
      }
    }
    /** El documento k (en caché por modelo, idioma, notación, puntos, extras y apartados). */
    function docOf(k, o) {
      const dk = JSON.stringify([search.key, k, state.lang, state.nota, o.scale, o.points, o.extras, E.check(o).items]);   // F6p: con la escala
      let d = docs.get(dk);
      if (!d) { d = E.document(search.models[k], o, docCtx(state.lang, state.nota, root.PNL)); docs.set(dk, d); }
      return d;
    }
    function pending() {
      idle();
      if (!pendingSince) pendingSince = now();
      const box = $('exPreview');
      clear(box);
      const show = () => { if (pendingSince && $('exPreview') === box && !box.firstChild) message(t('exam.page.searching'), 'xm-searching'); };
      if (now() - pendingSince >= 300) show(); else root.setTimeout(show, 300 - (now() - pendingSince));
    }
    function draw() {
      const k = state.mi;
      const model = search.models[k];
      if (!model) { pending(); return; }
      pendingSince = 0;
      if (!model.ok) { idle(); message(t('exam.page.noProject', { n: E.TRIES_EXAM }), 'xm-warn'); return; }
      const d = docOf(k, optsNow());
      if (!d.ok) { idle(); clear($('exPreview')); return; }
      current = { k, d };
      sheets = EV.pages($('exPreview'), viewBlocks(d, state.dv, state, t), Object.assign(viewCtx(), { paper: state.pp, foot: footOf(d.meta, state.dv, t) }));
      fit();
      fxNets(d);
      $('exPrint').disabled = false;
      $('exStatus').textContent = statusOf(statusModel(model, d), sheets, state.pp, t);
    }

    // ---------- «Imprimir todos los enunciados» (T012, AC14) ----------
    const printWait = () => t('exam.page.printWait', { k: Math.min(search.models.length, state.em), n: state.em });
    function startPrintAll() {
      printJob = { gen: search.gen };
      $('exPrintAll').disabled = true;
      $('exPrintStatus').textContent = printWait();
      printAllWhenReady();
    }
    function printAllWhenReady() {
      if (!printJob) return;
      if (printJob.gen !== search.gen) { endPrintAll(); return; }
      if ($('exPrintStatus')) $('exPrintStatus').textContent = printWait();
      if (search.models.some((m) => !m.ok)) { endPrintAll(); return; }
      if (search.models.length < state.em) return;
      const out = $('exPrintOut');
      clear(out);
      const o = optsNow();
      for (let k = 0; k < state.em; k++) {
        const d = docOf(k, o);
        const tmp = h('div', {}, []);
        EV.pages(tmp, viewBlocks(d, 's', state, t), Object.assign(viewCtx(), { paper: state.pp, foot: footOf(d.meta, 's', t) }));
        while (tmp.firstChild) out.appendChild(tmp.firstChild);
      }
      printJob = null;
      if ($('exPrintStatus')) $('exPrintStatus').textContent = '';
      if ($('exPrintAll')) $('exPrintAll').disabled = !okNow();
      doc.documentElement.classList.add('xm-print-all');
      root.print();
    }
    /** Después de imprimir (o si se cancela): la página vuelve a ser la de antes. */
    function endPrintAll() {
      printJob = null;
      doc.documentElement.classList.remove('xm-print-all');
      clear($('exPrintOut'));
      if ($('exPrintStatus')) $('exPrintStatus').textContent = '';
      if ($('exPrintAll')) $('exPrintAll').disabled = !okNow();
    }
    /** Las opciones ya no son las de la búsqueda (no valen o faltan familias): se abandona, sin dibujar nada (I-F4). */
    function stop() {
      if (search.key == null) return;
      search.gen++;
      Object.assign(search, { key: null, o: null, models: [], job: null });
      docs.clear();
    }
    function pump() {
      if (search.running) return;
      search.running = true;
      const gen = search.gen;
      const tick = () => {
        if (gen !== search.gen) { search.running = false; pump(); return; }
        if (!search.o) { search.running = false; return; }
        const fail = search.models.some((m) => !m.ok);
        if (search.models.length >= state.em || fail) { search.running = false; return; }
        const k = search.models.length;
        if (!search.job) {
          search.job = E.start(search.o, k, docCtx(state.lang, state.nota, root.PNL), search.models.map((m) => JSON.stringify(m.base.rows)));
          search.searches++;
        }
        const t0 = now();
        while (!E.step(search.job, 1) && now() - t0 < 40);
        if (search.job.done) {
          const m = Object.assign({ letter: LETTERS[k] }, E.result(search.job));
          search.job = null;
          search.models.push(m);
          if (k === state.mi || !m.ok) draw();
          printAllWhenReady();
        }
        root.setTimeout(tick, 0);
      };
      root.setTimeout(tick, 0);
    }
    function preview() {
      const o = optsNow();
      if (isOwn() && !ownReady()) { stop(); pending(); return; }
      const c0 = E.check(o);
      if (!c0.ok) {
        stop(); idle(); pendingSince = 0; clear($('exPreview')); if (printJob) endPrintAll();
        // F5g: con la tabla propia vacía o con errores, la vista previa dice por qué (AC4).
        const er = c0.errors.find((e) => e.key === 'own');
        if (er) message(t(er.params.empty || root.PNL.examOwnPage.untouched(ownRows(state.et)) ? 'exam.page.own.empty' : 'exam.page.own.invalid'), 'xm-hint xm-own-msg');
        return;
      }
      // Las familias de las partes marcadas, antes de buscar.
      const p = loader.need(familiesOf(state.ep, state.ee));
      if (p) { if (searchKey(o) !== search.key) stop(); pending(); p.then(() => { if (loader.ready(familiesOf(state.ep, state.ee))) preview(); }, () => {}); return; }
      const key = searchKey(o);
      if (key !== search.key) {
        search.gen++;
        Object.assign(search, { key, o, models: [], job: null });
        docs.clear();
        if (printJob) endPrintAll();
      }
      draw();
      pump();
    }

    read();
    writeHash();
    render();
    root.addEventListener('afterprint', () => { if (doc.documentElement.classList.contains('xm-print-all')) endPrintAll(); });
    root.addEventListener('resize', fit);
    $('selLang').addEventListener('change', (e) => set({ lang: e.target.value }));
    $('selNota').addEventListener('change', (e) => set({ nota: e.target.value }));
    root.addEventListener('hashchange', () => {
      if (root.location.hash === encode(state, { seed: true })) return;
      fromLink = true;
      if (editor) editor.reset();
      read();
      writeHash();
      render();
    });
    api.state = () => ({
      state: clone(state), hash: root.location.hash, opts: optsNow(), families: familiesOf(state.ep, state.ee), ready: loader.ready(familiesOf(state.ep, state.ee)),
      models: search.models.map((m) => ({ letter: m.letter, ok: m.ok, sdUsed: m.sdUsed, tries: m.tries })), searches: search.searches,
      pending: !current, ownReady: isOwn() && ownReady(), reasons: isOwn() ? ownReasons() : null, doc: current && { k: current.k, meta: current.d.meta, values: current.d.values, points: current.d.points, link: current.d.link, lagLink: current.d.lagLink || null }, sheets: current ? sheets : 0,
    });
  }

  const api = { legacyLink, KEYS, DEFAULTS, HEADER_MAX, GROUPS, headerLength, clipText, decode, load, encode, optsOf, familiesOf, backHref, docCtx, searchKey, viewBlocks, pageCss, footOf, statusOf, statusModel, withExample,
    withOwn, ownStatic, ownRows, whyKey };
  root.PNL = root.PNL || {};
  root.PNL.examApp = api;
  if (isNode) module.exports = api;
  else if (root.document && root.document.getElementById('exView')) boot();
})(typeof globalThis !== 'undefined' ? globalThis : this);
