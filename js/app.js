/*
 * app — controlador de la página: estado (store) ↔ URL viva (urlstate), cálculo (core) y vistas.
 * Cada cambio pasa por dispatch(): reduce el estado, recalcula si cambian los datos, reescribe el
 * #hash y vuelve a pintar. Las vistas solo leen la Solution y el paso actual (plan f1-cpm-roy §2).
 * Para las pruebas de navegador expone PNL.app.state(), PNL.app.step() y PNL.app.go(n).
 * F2a: con graph=aoa se reproduce la traza de la red PERT (core/aoa) en lugar de la de ROY (plan f2a §2 y §4),
 * con el contador de ficticias (reglas frente al mínimo de core/mindummy) y, con min=1, la red mínima al lado.
 * F2b: con view=cmp, el comparador de métodos (core/compare y compare-view) ocupa el panel principal, en dos
 * tiempos: primero las tarjetas de los métodos visibles y, cuando termina la búsqueda del mínimo, las cifras.
 * F2b: con m=prog, el reproductor recorre la traza del dibujo progresivo (core/aoamethods) en lugar de la de las
 * reglas: solo lo dibujado hasta el paso, sin contador ni lado a lado, y con su predicción (T019).
 * F2b: con view=reto, el reto de ficticias (js/reto y views/reto-table) ocupa el panel principal; la red del alumno
 * vive en sn (URL) y el último diagnóstico, solo en la página (T021).
 * F2c: con v=m0, M0 (js/m0) ocupa la página: texto, tabla, matriz, validación y corrección (T016). Todavía sin pestaña
 * en la barra (P9): solo se llega escribiendo la URL. La URL se escribe con encodeSafe: si no cabe, se avisa.
 * F2c: con v=m0&mm=route, el reproductor recorre la ruta paso a paso (statement.route), con su predicción (T018).
 * F3a: con v=ex, «Ejercicios» (js/ex) ocupa la página: generador, tabla dada, red sin cifras y tabla de respuestas (T011).
 *   Todavía sin pestaña (P9). Los scripts de M0 y de «Ejercicios» se cargan al entrar en su vista (P10, puerta T001):
 *   antes de decodificar la URL se mira v en el enlace y, si hace falta, se cargan antes de arrancar.
 * F5a: con v=gpr, «Precedencias generalizadas» (js/gpr, grupo gr) ocupa la página: tabla y red ROY con las relaciones
 *   (T010). La pestaña se publica en la barra en T015 (GPR_PUBLIC, P9).
 */
(function () {
  'use strict';

  const G = window.PNL;
  const { i18n: I, urlstate: U, store: S, project: P, cpm: C, matrix: MX, examples: EX, narrate: NR,
    layout: L, predict: PR, aoa: A, aoaLayout: AL, mindummy: MD, dom } = G;
  // F4b (plan P4): el comparador y el reto se cargan bajo demanda (grupo cr); se leen de G al usarlos.
  const CM = { run: (...a) => G.compare.run(...a), combine: (...a) => G.compare.combine(...a), get METHODS() { return G.compare.METHODS; } };
  const RT = { start: (...a) => G.reto.start(...a), fromUrl: (...a) => G.reto.fromUrl(...a), check: (...a) => G.reto.check(...a), apply: (...a) => G.reto.apply(...a) };
  const { h, clear } = dom;
  const $ = (id) => document.getElementById(id);

  let state;
  let model;
  // D3: tries (0 o 1) y diag (casilla → código de predict.diagnose) para el segundo intento de las pasadas; focus, a dónde
  // va el foco al rehacer el panel ('field', 'check' o 'show').
  let pred = { step: -1, answers: new Map(), result: null, done: false, tries: 0, diag: null };
  let timer = null;
  let tableOpen = false;
  let showComputed = true;
  let ganttLate = false;
  let whatIfOpen = false;
  let lastAnnounced = '';
  let editor;
  let selected = null;     // actividad o ficticia seleccionada (sin URL; se borra al cambiar de tabla)
  let precHover = null;    // D1 (T004): la fila de la tabla con el ratón o el foco en el paso 2 de la ruta ROY (sin URL)
  let minCache = { key: null, res: null, lay: null };   // mínimo de ficticias de la estructura actual
  let cmpCache = { key: null, cards: new Map() };        // tarjetas del comparador de la estructura actual
  let reto = null;          // { key, st }: la red del alumno (st de js/reto) de la estructura actual
  let retoSol = null;       // método cuya red se enseña con «Ver una solución» (null: ninguna)
  let retoMethod = 'rules'; // el último elegido
  let rnKey = null;         // estructura de la última tabla válida con la red ROY del reto (dispatch, R2-F1)
  let m0 = null;            // controlador de M0 (F2c)
  let exc = null;           // controlador de «Ejercicios» (F3a)
  let uncc = null;          // controlador de «Duraciones inciertas» (F4a)
  const UNC_PUBLIC = true;  // F4a: la pestaña se publica en T013
  let gprc = null;          // controlador de «Precedencias generalizadas» (F5a)
  let ctc = null;           // controlador de coste–tiempo (F5b)
  let rsc = null;           // controlador de recursos (F5c)
  const GPR_PUBLIC = true; // F5a (P9): publicada en T015

  // ---------- Carga bajo demanda (F3a, P10) ----------
  // Los scripts que solo usan M0 y «Ejercicios» no van en cpm.html: se añaden con <script> (también en file://) al
  // entrar en su vista. async = false los ejecuta en orden; la promesa se cumple con el último.
  const PC = ['js/core/threept.js', 'js/core/tcl.js', 'js/core/probgen.js', 'js/core/probgrade.js'];
  const LAZY = {
    // F3c (plan P12): M0 lleva el índice de títulos; el texto de los once enunciados (st) y el generador (sg) van aparte.
    m0: ['js/core/precheck.js', 'js/core/statement.js', 'js/core/statements-index.js', 'js/views/prec-matrix.js', 'js/views/statement-view.js', 'js/m0.js'],
    st: ['js/core/statements.js'],
    sg: ['js/core/contexts.js', 'js/core/stmtgen.js'],
    ex: ['js/core/grade.js', 'js/views/answer-table.js', 'js/ex.js'],
    // F4a (plan P3): «Duraciones inciertas», con su núcleo (tres tiempos, simulación, TCL y ejemplos), textos y vista.
    // Con su hoja de estilos: M0 ya roza el presupuesto de 1 MB y no debe pagarla.
    // F4a (decisión del autor, 2026-11-13): «Aprende más» (learn.js, 57 KB) se carga al abrir el diálogo, en todas las vistas.
    lr: ['js/learn.js'],
    // F4a (T012): «Aprende más» de M5 y M6, aparte de la pestaña (la reserva de la puerta T001).
    ul: ['js/learn-unc.js'],
    // F5a (T014): «Aprende más» de «Precedencias generalizadas», al abrirlo.
    gl: ['js/learn-gpr.js'],
    // F5b (T014): «Aprende más» de coste–tiempo, al abrirlo.
    cl: ['js/learn-ct.js'],
    // F4b (plan P4, T012): «Aprende más» de M7, aparte de M5 y M6 y de la vista de M7 (grupo u7).
    l7: ['js/learn-m7.js'],
    // F4b (plan P4, T002): el comparador, el reto y el dibujo progresivo de la F2b, solo con view=cmp, view=reto o m=prog
    // (la carga común baja unos 88 KiB y deja sitio a M7).
    cr: ['js/core/aoacheck.js', 'js/core/aoamethods.js', 'js/core/compare.js', 'js/compare-view.js', 'js/reto.js', 'js/views/reto-canvas.js', 'js/views/reto-table.js'],
    // F3d (plan P1, T008): construir la ROY en «Ejercicios» (xk=roy), con su núcleo, sus textos, sus vistas y su hoja.
    xb: ['css/build.css', 'js/core/roycheck.js', 'js/i18n-build.js', 'js/ex-build.js'],
    // F3e (P1, T012): la reserva de la F3d, el lienzo y la tabla de la ROY, solo con xk=roy y el reto ROY.
    xr: ['js/views/roy-canvas.js', 'js/views/roy-table.js'],
    // F3d (plan P1, T011): el detective (xk=det), con aoacheck y roycheck para confirmar los errores sembrados (H1), sus
    // textos (i18n-det, aparte de los de construir), su vista y su hoja.
    dt: ['css/det.css', 'js/core/aoacheck.js', 'js/core/roycheck.js', 'js/core/detective.js', 'js/i18n-det.js', 'js/views/det-view.js', 'js/ex-det.js'],
    // F3e (P1): TCL (xk=tcl) y Montecarlo (xk=mc; «Leer», también mxr; las otras, mxh).
    pb: ['css/prob.css', ...PC, 'js/i18n-prob.js', 'js/views/normal-table.js', 'js/ex-prob.js'],
    mx: ['css/mc.css', ...PC, 'js/core/sim.js', 'js/core/mc.js', 'js/i18n-mc.js', 'js/ex-mc.js'],
    mxr: ['js/views/chart-svg.js', 'js/ex-mc-read.js'],
    mxh: ['js/ex-mc-hand.js'],
    // F5h (plan P5 y P8): «Desfases» (xk=lag), con core/gpr, su generador y su corrección, las piezas de la red ROY con
    // relaciones (views/gpr-net, sin la pestaña entera), sus textos, su controlador y su hoja.
    xg: ['css/xgp.css', 'js/core/gpr.js', 'js/core/gprgen.js', 'js/core/gprgrade.js', 'js/views/gpr-net.js', 'js/i18n-xgp.js', 'js/ex-gpr.js'],
    un: ['css/unc.css', 'js/core/threept.js', 'js/core/sim.js', 'js/core/tcl.js', 'js/core/stochex.js', 'js/i18n-unc.js', 'js/views/dist-chart.js', 'js/unc.js'],
    // F4b (plan P4, T010): M7, solo con um=m7 y siempre después de un (usa su núcleo y su vista).
    u7: ['css/m7.css', 'js/core/mc.js', 'js/i18n-m7.js', 'js/views/mc-charts.js', 'js/m7.js'],
    // F4b (T011, reserva de T001): «Réplica a réplica» y «Convergencia», solo con uy=rep o uy=conv, después de u7.
    u7r: ['js/m7-rep.js'],
    // F4b (T012, reserva 2 de T001): la vista de M5 y M6, aparte de unc.js, para no cargarla con um=m7; después de un.
    u56: ['js/unc-m56.js'],
    // F5a (plan §4, T010): «Precedencias generalizadas», con su núcleo, sus ejemplos, sus textos, su vista y su hoja; solo con
    // v=gpr (core/aoa ya está en la carga común).
    gr: ['css/gpr.css', 'js/core/gpr.js', 'js/core/gprpert.js', 'js/core/gprex.js', 'js/i18n-gpr.js', 'js/views/gpr-gantt.js', 'js/views/gpr-net.js', 'js/gpr.js'],
    // F5b (plan §4): v=ct, coste–tiempo, con su núcleo (símplex, compresión y ejemplos), textos, controlador y hoja.
    ct: ['css/ct.css', 'js/core/lp.js', 'js/core/crash.js', 'js/core/crashex.js', 'js/i18n-ct.js', 'js/views/ct-chart.js', 'js/ct.js'],
    // F5c (plan §4): v=rs, recursos, con su núcleo (nivelación, esquemas y búsquedas exactas) y ejemplos, textos, controlador y hoja.
    rs: ['css/rs.css', 'js/core/resource.js', 'js/core/buffers.js', 'js/core/resex.js', 'js/i18n-rs.js', 'js/views/rs-gantt.js', 'js/rs.js'],
    // F5c (T013): «Aprende más» de recursos, al abrirlo.
    rl: ['js/learn-rs.js'],
    // F5d (P8, T005): exportar una figura, al abrir el menú «Exportar».
    fx: ['css/fx.css', 'js/i18n-fx.js', 'js/views/fig-tikz.js', 'js/fig-export.js'],
    // F5f (T005, P9): el intercambio con MS Project y ProjectLibre, al pulsar «Exportar…» o al elegir un archivo.
    xc: ['js/core/xml.js', 'js/core/mspdi.js', 'js/i18n-xch.js', 'js/xch.js'],
  };
  const READY = { m0: () => !!G.m0, ex: () => !!G.ex, st: () => !!G.statements, sg: () => !!G.stmtgen, un: () => !!G.unc, u7: () => !!G.m7, u7r: () => !!G.m7rep, u56: () => !!G.uncM56, cr: () => !!G.retoTable, xb: () => !!G.exBuild, dt: () => !!G.exDet, pb: () => !!G.exProb, xg: () => !!G.exGpr && !!G.gprNet && !!G.i18nXgp, mx: () => !!G.exMc, mxr: () => !!G.exMcRead, mxh: () => !!G.exMcHand, xr: () => !!G.royTable, lr: () => !!G.learn, ul: () => !!G.learnUnc, l7: () => !!G.learnM7, gr: () => !!G.gprTab, gl: () => !!G.learnGpr, ct: () => !!G.ctTab, cl: () => !!G.learnCt, rs: () => !!G.rsTab, rl: () => !!G.learnRs, fx: () => !!G.figExport && !!G.figTikz && !!G.i18nFx, xc: () => !!G.xch && !!G.mspdi && !!G.i18nXch };
  // Un grupo que falló (un script que no llegó o que no dejó su global) no está listo hasta que se vuelva a cargar entero:
  // sus scripts pueden haberse quedado con dependencias sin definir (revisión de la F4b, I-F3 e I-F5).
  const broken = new Set();
  // F3e (P8, T012): «Aprende más» de «Ejercicios», con la sección del tipo (lxcalc… = learn-ex y learn-ex-calc…).
  for (const k of ['calc', 'roy', 'pert', 'det', 'tcl', 'mc', 'lag']) { LAZY[`lx${k}`] = ['css/learn-ex.css', 'js/learn-ex.js', `js/learn-ex-${k}.js`]; READY[`lx${k}`] = () => !!G.learnEx && !!G.learnEx.s[k]; }
  for (const g of Object.keys(READY)) { const f = READY[g]; READY[g] = () => !broken.has(g) && f(); }
  const loading = {};
  function need(group) {
    if (!group || READY[group]()) return Promise.resolve();
    if (!loading[group]) {
      const retry = broken.has(group);
      // Una hoja de estilos del grupo (F4a) se pide a la vez; la vista se pinta cuando han llegado los scripts y ella.
      const sheets = LAZY[group].filter((src) => src.endsWith('.css') && !document.querySelector(`link[href="${src}"]`)).map((src) => new Promise((resolve, reject) => {
        const el = document.createElement('link');
        el.rel = 'stylesheet'; el.href = src;
        el.onload = () => resolve();
        el.onerror = () => { el.remove(); reject(new Error(src)); };
        document.head.appendChild(el);
      }));
      const scripts = new Promise((resolve, reject) => {
        // Un script que ya cargó otro grupo (core/grade lo usan «Ejercicios» y Moodle) no se vuelve a pedir.
        const have = new Set([...document.scripts].map((x) => x.getAttribute('src')));
        const files = LAZY[group].filter((src, i, all) => !src.endsWith('.css') && (retry || !have.has(src) || i === all.length - 1));
        files.forEach((src, i) => {
          const el = document.createElement('script');
          el.src = src; el.async = false;
          if (i === files.length - 1) { el.onload = () => resolve(); }
          // Un script que no carga se quita, para que el reintento lo vuelva a pedir (revisión de la F4b, I-F3).
          el.onerror = () => { el.remove(); reject(new Error(src)); };
          document.body.appendChild(el);
        });
      });
      // Si los scripts llegan pero el grupo no queda listo (un proxy o una caché que devuelve otra cosa), es un fallo: si no,
      // dispatch y render se llamarían a sí mismos sin fin (revisión de la F4b, I-F5).
      loading[group] = Promise.all([scripts, ...sheets]).then(() => {
        broken.delete(group);
        if (!READY[group]()) throw new Error(`group ${group}`);
        // El aviso se va solo cuando no queda ningún grupo roto (revisión de la F4b, ronda 2, F9).
        if (!broken.size) $('loadFailed').hidden = true;
        ensureControllers();
      }).catch((err) => { delete loading[group]; broken.add(group); $('loadFailed').hidden = false; throw err; });
    }
    return loading[group];
  }
  // F5d (T005): el botón «Exportar» (dom.figButton) carga fx.
  G.figLoad = () => need('fx');
  // F5f (T005): los botones del intercambio (dom.xchTools) cargan xc.
  G.xchLoad = () => need('xc');
  // F4b (T002): el grupo cr hace falta con la red PERT en el comparador, en el reto o en el dibujo progresivo.
  // Solo en la ruta y el taller, como groupsOf: un enlace de otra vista con graph=aoa&view=cmp no lo carga (revisión de la
  // F4b, I-F4: con M7 pasaba de 1 MB).
  // F3d (T010, H1): construir la PERT en «Ejercicios» usa el reto (cr), además de ex y xb.
  const needsCr = (s) => ((!s.v || s.v === 'route' || s.v === 'work') && s.graph === 'aoa' && (s.view === 'cmp' || s.view === 'reto' || s.m === 'prog')) || (s.v === 'ex' && s.xk === 'pert');
  // F3d (T009, H6): el reto ROY es la red ROY con view=reto, en la ruta o el taller.
  const royRetoOf = (s) => (!s.v || s.v === 'route' || s.v === 'work') && s.graph !== 'aoa' && s.view === 'reto';
  // F3d (T008 y T009, H1): construir la ROY en «Ejercicios» y el reto ROY necesitan el grupo xb.
  const needsXb = (s) => (s.v === 'ex' && (s.xk === 'roy' || s.xk === 'pert')) || royRetoOf(s);
  const needsXr = (s) => (s.v === 'ex' && s.xk === 'roy') || royRetoOf(s);
  // F3d (T011, H1): el detective necesita el grupo dt.
  const needsDt = (s) => s.v === 'ex' && s.xk === 'det';
  // F4b (T010): M7 necesita su grupo (u7) además del de la pestaña (un), en ese orden.
  const needsU7 = (s) => s.v === 'unc' && s.um === 'm7';
  const needsU7r = (s) => needsU7(s) && (s.uy === 'rep' || s.uy === 'conv');
  // F4b (T012): M5 y M6 necesitan su vista (u56), que con um=m7 no se carga.
  const needsU56 = (s) => s.v === 'unc' && s.um !== 'm7';
  const missingU7 = (s) => (needsU7(s) && (!READY.u7() || (needsU7r(s) && !READY.u7r()))) || (needsU56(s) && !READY.u56());
  const needU7 = (s) => need('un').then(() => (needsU7(s) ? need('u7').then(() => (needsU7r(s) ? need('u7r') : null)) : need('u56')));
  const groupOf = (v) => (v === 'm0' || v === 'ex' ? v : v === 'unc' ? 'un' : v === 'gpr' ? 'gr' : v === 'ct' ? 'ct' : v === 'rs' ? 'rs' : null);
  // Grupos que pide un enlace (F3c, P5 y P12): M0 con el texto de su enunciado (st) o con el generador (sg).
  function groupsOf(hash) {
    const q = new URLSearchParams(String(hash || '').replace(/^#/, ''));
    const v = q.get('v');
    // Con st=own también se pide statements.js: un enunciado propio dañado o sin paquete pasa a Electrona (ej5), que sí lo
    // necesita (revisión de la F3c, F1).
    if (v === 'm0') { const st = q.get('st'); return ['m0', st === 'gen' ? 'sg' : 'st']; }
    // F3d (H1): el tipo de ejercicio; xt=1 solo pide el generador de enunciados con el cálculo.
    // F3e: Montecarlo pide mxh solo con mv=disc o mv=rep; con mv=read o sin mv, mxr (revisión de T021, I-F5).
    if (v === 'ex') { const xk = q.get('xk') || 'calc'; return ['ex'].concat(xk === 'roy' ? ['xb', 'xr'] : xk === 'pert' ? ['xb', 'cr'] : xk === 'det' ? ['dt'] : xk === 'tcl' ? ['pb'] : xk === 'lag' ? ['xg'] : xk === 'mc' ? ['mx', ['disc', 'rep'].includes(q.get('mv')) ? 'mxh' : 'mxr'] : [], xk === 'calc' && q.get('xt') === '1' ? ['sg'] : []); }
    if ((!v || v === 'route' || v === 'work') && needsCr({ graph: q.get('graph'), view: q.get('view'), m: q.get('m') })) return ['cr'];
    if (royRetoOf({ v, graph: q.get('graph'), view: q.get('view') })) return ['xb', 'xr'];
    if (v === 'unc' && q.get('um') === 'm7') return ['un', 'u7'].concat(['rep', 'conv'].includes(q.get('uy')) ? ['u7r'] : []);
    if (v === 'unc') return ['un', 'u56'];
    return [groupOf(v)];
  }
  const needAll = (groups) => Promise.all(groups.filter(Boolean).map((g) => need(g)));
  // Un grupo que no carga ya lo dice el aviso «loadFailed»; las promesas que esperaban se quedan sin hacer nada.
  const noop = () => {};

  const lang = () => state.lang || 'es';
  const t = (k, p) => I.t(lang(), k, p);
  const numFmt = (v) => NR.fmt(lang(), v);
  const nameOf = (r) => (r.name && typeof r.name === 'object' ? r.name[lang()] : (r.name || ''));

  // ---------- Modelo ----------

  function compute() {
    // M0 (F2c): el enunciado y la tabla del alumno; sin traza que reproducir en practicar.
    if (state.v === 'm0') { model = Object.assign(G.m0.model(state, lang()), { m0: true }); return; }
    // «Ejercicios» (F3a): la tabla generada, su solución y lo escrito; sin traza que reproducir.
    if (state.v === 'ex') { model = Object.assign(G.ex.model(state, lang()), { exm: true }); return; }
    // «Duraciones inciertas» (F4a): su proyecto, medias y varianzas y, con «uw», la traza del paso a paso (T011).
    if (state.v === 'unc') { model = Object.assign(G.unc.model(state, lang()), { uncm: true }); model.trace = G.unc.trace(state, model); return; }
    // «Precedencias generalizadas» (F5a): su tabla (un ejemplo o la propia), lo leído, la solución y la traza (T011).
    if (state.v === 'gpr') { model = Object.assign(G.gprTab.model(state, lang()), { gprm: true }); return; }
    // Coste–tiempo (F5b): su tabla (un ejemplo o la propia), lo leído y los costes del proyecto (T010).
    if (state.v === 'ct') { model = Object.assign(G.ctTab.model(state, lang()), { ctm: true }); model.trace = G.ctTab.trace(model); return; }
    // Recursos (F5c): su tabla (un ejemplo o la propia), el modo, los recursos y lo leído (T009).
    // Recursos (F5c): la traza de Burgess o del esquema de la regla, para el paso a paso (T012).
    if (state.v === 'rs') { model = Object.assign(G.rsTab.model(state, lang()), { rsm: true }); model.trace = G.rsTab.trace(model); return; }
    let rows; let mode; let name; let unit = ''; let structureOnly = false;
    // En la ruta, una tabla sin filas con datos no tiene nada que recorrer: se usa el ejemplo (revisión, ronda 2, H3).
    const hasRows = state.t && state.t.some((r) => [r.id, r.duration, r.links].some((v) => String(v == null ? '' : v).trim()));
    if (state.t && (hasRows || state.v === 'work')) {
      rows = state.t; mode = state.mode; name = t('nav.work');
      // Sin ninguna duración, la tabla del taller es solo de estructura, como los ejercicios 1–3 (T022).
      structureOnly = P.blankDurations(rows);
    } else {
      const ex = EX.get(state.ex) || EX.get('ej6');
      structureOnly = !!ex.structureOnly;
      rows = ex.rows.map((r) => Object.assign({}, r, { name: nameOf(r) }));
      mode = ex.mode; name = ex.title[lang()]; unit = ex.unit[lang()];
    }
    const { project, report } = P.parse(rows, mode, { structureOnly });
    // Un ejemplo abierto en el Taller se muestra en la forma elegida (predecesoras o posteriores).
    if (!state.t && state.v === 'work' && project && state.mode !== mode) { rows = P.toRows(project, state.mode); mode = state.mode; }
    model = { rows, mode, name, unit, project: null, base: null, report, solution: null, matrix: null, lay: null,
      net: null, aoaLay: null, succs: null, structureOnly };
    if (!project) return;
    if (structureOnly) { model.project = project; computePert(); return; }
    model.base = C.solve(project);
    let proj = project;
    if (state.wi) {
      const wi = new Map(state.wi);
      proj = Object.assign({}, project, { activities: project.activities.map((a) => (wi.has(a.id) ? Object.assign({}, a, { d: wi.get(a.id) }) : a)) });
    }
    model.project = proj;
    model.solution = proj === project ? model.base : C.solve(proj);
    model.matrix = MX.build(model.solution, proj);
    model.lay = L.layout(model.solution, proj);
    computePert();
  }

  // La red PERT de la misma tabla (con las duraciones de «¿Y si…?»): cuesta milisegundos, se calcula siempre.
  function computePert() {
    model.net = A.build(model.project, { solution: model.solution });
    model.aoaLay = AL.layout(model.net);
    model.succs = A._reduce(model.project).direct;
    // Dibujo progresivo (F2b, T019): su red final, con su traza, colocada una vez; los pasos enseñan una parte.
    // F4b (T002, analyze A1): se construye al pedirla (progNet), porque necesita core/aoamethods, del grupo cr.
    model.progNet = null;
    model.progLay = null;
  }
  function progNet() {
    if (!model.progNet) { model.progNet = A.build(model.project, { method: 'prog' }); model.progLay = AL.layout(model.progNet); }
    return model.progNet;
  }

  const pert = () => state.graph === 'aoa';
  const prog = () => pert() && state.m === 'prog';
  // Una tabla solo de estructura no tiene red ROY: se pasa a la red PERT, desde su primer paso (T022), y sin
  // la vista lado a lado ni la matriz, que necesitan la red ROY (revisión de cierre, F2).
  function fitGraph() {
    if (model.m0 || model.exm || model.uncm || !model.structureOnly || !model.project) return;
    const view = state.view === 'matrix' || state.view === 'side' ? 'net' : state.view;
    if (pert() && view === state.view) return;
    state = Object.assign({}, state, { graph: 'aoa', view, step: pert() ? state.step : 0 });
  }
  // La traza que se reproduce: la de la red PERT con graph=aoa y la de ROY en otro caso.
  function trace() {
    if (!model) return null;
    if (model.m0) return state.mm === 'route' ? model.route : null;
    if (model.uncm) return model.trace || null;
    if (model.exm) return null;
    // «Precedencias generalizadas» (F5a, T011): su traza; el paso 0 es la tabla y el paso a paso va del 1 en adelante.
    if (model.gprm) return model.trace || null;
    if (model.ctm) return model.trace || null;
    if (model.rsm) return model.trace || null;
    if (pert()) return model.net ? (prog() ? progNet().trace : model.net.trace) : null;
    return model.solution ? model.solution.trace : null;
  }
  const total = () => { const tr = trace(); return tr ? tr.length : 1; };

  // Si el estado no cabe en el enlace (encodeSafe, F2c), la URL se queda como estaba y se avisa (también en el reto).
  function writeHash(push) {
    const { hash } = U.encodeSafe(state);
    $('urlTooLong').hidden = !!hash;
    if (!hash || location.hash === hash) return;
    if (push) history.pushState(null, '', hash); else history.replaceState(null, '', hash);
  }

  function resetPred() { pred = { step: state.step, answers: new Map(), result: null, done: false, tries: 0, diag: null }; }

  // Entrada a M0 desde la barra o el taller (T020): practicar con el enunciado de antes, o Electrona, y la tabla vacía.
  const m0Entry = () => (state.v === 'm0' ? Object.assign({}, state, { mm: 'practice', step: 0 }) : S.reduce(state, { type: 'm0', st: state.st, mm: 'practice' }, 1));
  // Entrada a «Ejercicios» desde la barra (F3a, T017): el ejercicio de antes (semilla y parámetros) sin respuestas, o uno
  // nuevo con una semilla de la interfaz, elegida una vez para que el enlace de la pestaña no cambie en cada repintado.
  let tabSeed = null;
  const exEntry = () => (state.v === 'ex' ? state : S.reduce(state, { type: 'ex', sd: state.sd || (tabSeed = tabSeed || newSeed()) }, 1));
  // Entrada a «Duraciones inciertas»: lo que hubiera (apartado, proyecto, tabla propia); por defecto, M5 con Mecánicas (D2).
  const uncEntry = () => Object.assign({}, state, { v: 'unc', step: 0 });
  // D2 (plan d2-continuidad-mecanicas, P4; tablero 152, A): en el último paso de la ruta guiada del Ejercicio 6 (ROY y
  // PERT), un recuadro que lleva a M5 con Mecánicas (el ejemplo de partida), en el mismo idioma. Solo con el Ejercicio 6:
  // «el mismo taller». Solo al final de la ruta (Gantt en la ROY, camino crítico en la PERT), no al terminar el dibujo
  // progresivo. El enlace abre M5 «limpio», como la portada (solo el idioma y los ajustes): no arrastra el plazo, las
  // distribuciones ni el caso de una visita anterior con otro proyecto (revisión de D2, C-F1). Desde la ruta PERT, la red de
  // M5 sale en PERT (ronda 2, N1).
  function renderNextUnc(last, kind) {
    const old = $('nextUnc');
    if (old) old.remove();
    // F6c (E3): al final de la ruta ROY, el tramo «Tras M4» (los tiempos en la red PERT del mismo proyecto); al numerar los
    // sucesos de la PERT, el fin de M2 con sus dos salidas.
    for (const id of ['nextPert', 'endM2', 'progAlt']) { const o = $(id); if (o) o.remove(); }
    const routeOn = (!state.v || state.v === 'route') && state.view === 'net';
    const royOn = (!state.v || state.v === 'route') && (state.view === 'net' || state.view === 'matrix');   // revisión F8
    if (royOn && last && state.graph !== 'aoa' && (kind === 'gantt' || kind === 'critical') && model.solution) {
      $('formula').after(h('div', { class: 'next-unc', id: 'nextPert' }, [
        h('p', { class: 'next-unc-title' }, [t('next.pertTitle')]),
        h('p', { class: 'small' }, [t('next.pertText')]),
        h('a', { href: itHref('pt') }, [t('next.pertLink')])]));
    }
    const tr = trace();
    // Sin duraciones (ejemplos solo de estructura) no hay tiempos a los que volver: sin el recuadro (revisión F3).
    if (routeOn && state.graph === 'aoa' && model.solution && tr && (kind === 'number' || kind === 'progEnd') && !predicting(tr[state.step])) {
      const times = itHref('pt');   // los tiempos de los sucesos, en la ruta con las reglas (el progresivo acaba al numerar)
      // Debajo del reproductor: no empuja la explicación ni la red (la ruta cabe en 1280×720).
      document.querySelector('#side .card.player').after(h('div', { class: 'next-unc end-m2', id: 'endM2' }, [
        h('p', { class: 'next-unc-title' }, [t('endM2.title')]),
        h('p', { class: 'small' }, [t('endM2.text')]),
        h('p', { class: 'end-m2-links' }, [h('a', { href: itHref('m3') }, [t('endM2.m3')]), h('a', { href: times }, [t('endM2.times')])])]));
    }
    // F6f (A3): al numerar los sucesos con las reglas, la otra forma de dibujarla (el dibujo actividad a actividad, paso 0).
    if (routeOn && state.graph === 'aoa' && !prog() && tr && kind === 'number' && !predicting(tr[state.step])) {
      const href = U.encode(Object.assign({}, U.defaults(), { v: 'route', ex: state.ex, t: state.t, mode: state.mode, graph: 'aoa', m: 'prog', step: 0,
        lang: lang(), nota: state.nota, box: state.box, pred: state.pred }));
      // Revisión F6: debajo de la red, en una sola tarjeta compacta (en el panel de la explicación no cabía en 1280×720 con el
      // contador de ficticias de algunos ejemplos, y debajo del reproductor quedaba fuera de la pantalla).
      const card = h('div', { class: 'next-unc prog-alt', id: 'progAlt' }, [h('p', {}, [
        h('strong', {}, [t('pertNarr.progCardTitle')]), ' ', t('pertNarr.progCardText'), ' ', h('a', { href }, [t('pertNarr.progCardLink')])])]);
      $('floatEx').after(card);
    }
    if (!(last && (kind === 'gantt' || kind === 'critical') && state.v === 'route' && state.ex === 'ej6' && !state.t)) return;
    const href = U.encode(Object.assign(U.defaults(), { v: 'unc', lang: state.lang, nota: state.nota, box: state.box, graph: state.graph }));
    const box = h('div', { class: 'next-unc', id: 'nextUnc' }, [
      h('p', { class: 'next-unc-title' }, [t('next.title')]),
      h('p', { class: 'small' }, [t('next.text')]),
      h('a', { href }, [t('next.link')])]);
    ($('nextPert') || $('formula')).after(box);
  }
  function toUnc() {
    stopPlay();
    if (state.v === 'unc') return;
    if (!READY.un()) { need('un').then(toUnc, noop); return; }
    dispatch({ type: 'unc' }, { push: true });
    window.scrollTo(0, 0);
  }
  // Entrada a «Precedencias generalizadas»: lo que hubiera (ejemplo o tabla propia); por defecto, el primer ejemplo.
  const gprEntry = () => Object.assign({}, state, { v: 'gpr', step: 0 });
  // F5b (P14, T015): la pestaña «Extensiones» abre la extensión en la que se estaba (o «Desfases»); el selector de su barra
  // cambia de una a otra conservando el taller, y deja el foco en el botón elegido. fid: el id del botón que se enfoca.
  function toGpr(fid) {
    stopPlay();
    if (state.v === 'gpr') return;
    if (!READY.gr()) { need('gr').then(() => toGpr(fid), noop); return; }
    dispatch({ type: 'gpr' }, { push: true });
    if (typeof fid === 'string' && $(fid)) $(fid).focus(); else window.scrollTo(0, 0);
  }
  // Las dos vistas guardan su barra al ocultarse, así que los ids llevan el prefijo de la vista (gprExtCt, ctExtGpr…); al cambiar,
  // el foco va al botón de la extensión elegida en la barra de la vista nueva.
  // F5c (P13): con una tercera opción, «Recursos», que hasta T014 solo sale en su propia vista (abierta por enlace).
  function extSwitch(current) {
    const cap = (k) => k[0].toUpperCase() + k.slice(1);
    const pick = (k, go) => h('button', { type: 'button', id: `${current}Ext${cap(k)}`, 'aria-pressed': String(current === k),
      onclick: () => { if (current !== k) go(`${k}Ext${cap(k)}`); } }, [t(`nav.ext.${k}`)]);
    return h('div', { class: 'seg ext-switch', role: 'group', 'aria-label': t('nav.ext.label') },
      [pick('gpr', toGpr), pick('ct', toCt), pick('rs', toRs)]);   // F5c (T014, P13): la tercera opción, publicada
  }
  // Entrada a coste–tiempo (F5b): lo que hubiera (ejemplo o tabla propia), conservando el taller para «Partir del taller».
  const ctEntry = () => Object.assign({}, state, { v: 'ct', step: 0 });
  function toCt(fid) {
    stopPlay();
    if (state.v === 'ct') return;
    if (!READY.ct()) { need('ct').then(() => toCt(fid), noop); return; }
    dispatch({ type: 'ct' }, { push: true });
    if (typeof fid === 'string' && $(fid)) $(fid).focus(); else window.scrollTo(0, 0);
  }
  // Entrada a recursos (F5c): lo que hubiera (ejemplo o tabla propia), conservando el taller para «Partir del taller».
  const rsEntry = () => Object.assign({}, state, { v: 'rs', step: 0 });
  function toRs(fid) {
    stopPlay();
    if (state.v === 'rs') return;
    if (!READY.rs()) { need('rs').then(() => toRs(fid), noop); return; }
    dispatch({ type: 'rs' }, { push: true });
    if (typeof fid === 'string' && $(fid)) $(fid).focus(); else window.scrollTo(0, 0);
  }
  function toEx() {
    stopPlay();
    if (state.v === 'ex') return;
    if (!READY.ex()) { need('ex').then(toEx, noop); return; }
    dispatch({ type: 'ex', sd: exEntry().sd });
    window.scrollTo(0, 0);
  }
  function toM0() {
    stopPlay();
    // La acción m0 sin paquete propio pasa a ej5: con st=own también hace falta statements.js (revisión de la F3c, F2).
    // Con READY y no con el global: un grupo que falló a medias se vuelve a pedir entero (revisión de la F4b, ronda 2, F2).
    if (!READY.m0() || !READY[state.st === 'gen' ? 'sg' : 'st']()) { needAll(['m0', state.st === 'gen' ? 'sg' : 'st']).then(toM0, noop); return; }
    // Ya en M0: de la ruta paso a paso vuelve a practicar sin perder la tabla.
    if (state.v === 'm0') { if (state.mm !== 'practice') { dispatch({ type: 'set', key: 'mm', value: 'practice' }); dispatch({ type: 'first' }); } return; }
    dispatch({ type: 'm0', st: state.st, mm: 'practice' });
    window.scrollTo(0, 0);
  }

  function dispatch(action, opts) {
    const before = state;
    const next = S.reduce(state, action, total());
    // F4b (T002): el comparador, el reto y el dibujo progresivo esperan a su grupo (cr) antes de cambiar nada.
    if (needsCr(next) && !READY.cr()) { need('cr').then(() => dispatch(action, opts), noop); return; }
    if (needsXb(next) && !READY.xb()) { need('xb').then(() => dispatch(action, opts), noop); return; }
    if (needsXr(next) && !READY.xr()) { need('xr').then(() => dispatch(action, opts), noop); return; }
    if (needsDt(next) && !READY.dt()) { need('dt').then(() => dispatch(action, opts), noop); return; }
    if (missingU7(next)) { needU7(next).then(() => dispatch(action, opts), noop); return; }
    // F5f (T005): abrir un .xml desde otra vista lleva a las precedencias generalizadas o a los recursos; su grupo, antes.
    const gx = ['gpr', 'ct', 'rs'].includes(next.v) ? groupOf(next.v) : null;
    if (gx && !READY[gx]()) { need(gx).then(() => dispatch(action, opts), noop); return; }
    state = next;
    // F3d (revisión de T018, I-F9, decisión del autor): en el reto ROY, cambiar la tabla sin cambiar su estructura (una
    // duración o un nombre) conserva la red del alumno; con otra estructura se borra, como antes. Mientras la tabla no es
    // válida (una celda a medio escribir), la red se guarda con la estructura de la última tabla válida (ronda 2, R2-F1).
    const keepRn = action.type === 'table' && before.rn ? (model && model.project ? structKey(model.project) : rnKey) : null;
    const dataChanged = ['t', 'ex', 'mode', 'wi', 'lang', 'v', 'st', 'own', 'mk', 'sd', 'lv', 'gp', 'ask', 'xm', 'ans', 'xd', 'gv', 'cx', 'sv', 'xt', 'xk', 'dg', 'dk', 'um', 'ue', 'ut', 'ua', 'uc', 'ux', 'ud', 'up', 'uw', 'us', 'ug', 'uf', 'uq', 'ur', 'uv', 'uo', 'uy', 'ui', 'uz', 'uh', 'qe', 'qt', 'qw', 'ke', 'kt', 'kc', 'we', 'wt', 'wr', 'wm', 'wk', 'wc', 'ws', 'wp', 'wq', 'wb', 'wf', 'wn'].some((k) => JSON.stringify(before[k]) !== JSON.stringify(state[k]));
    if (dataChanged) { compute(); fitGraph(); if (['t', 'ex', 'mode'].some((k) => JSON.stringify(before[k]) !== JSON.stringify(state[k]))) selected = null; }
    if (keepRn && !(model && model.project)) { rnKey = keepRn; state = Object.assign({}, state, { rn: before.rn }); }
    else if (keepRn && structKey(model.project) === keepRn) state = Object.assign({}, state, { rn: before.rn });
    const traceChanged = before.graph !== state.graph || before.m !== state.m || before.mm !== state.mm;
    if (dataChanged || traceChanged) state = S.reduce(state, { type: 'go', n: state.step }, total());
    if (before.step !== state.step || dataChanged || traceChanged) resetPred();
    if (!(opts && opts.noHash)) writeHash(before.v !== state.v || !!(opts && opts.push));
    const fullEditor = before.v !== state.v || before.lang !== state.lang || before.mode !== state.mode
      || (dataChanged && !(opts && opts.fromEditor));
    render(Object.assign({ fullEditor }, opts));
  }

  // ---------- Paso actual ----------

  function revealedMap(trace, k, hideCurrent) {
    const m = new Map();
    for (let i = 0; i <= k && i < trace.length; i++) {
      if (i === k && hideCurrent) break;
      for (const rv of trace[i].reveals) m.set(PR.key(rv), rv.value);
    }
    return m;
  }

  function predicting(step) {
    return !!state.pred && PR.hasPrediction(step) && !(pred.step === state.step && pred.done);
  }

  // Con la predicción activa, el resumen del taller calla la duración hasta que se revela EF del fin (revisión, H5).
  function durationHidden() {
    const tr = trace();
    if (!state.pred || !tr || !model.solution || prog()) return false;
    const k = Math.min(state.step, tr.length - 1);
    const rev = revealedMap(tr, k, predicting(tr[k]));
    if (pert()) return !rev.has(`${model.net.events.find((e) => e.kind === 'end').n}.TE`);
    return !rev.has(`${C.END}.EF`);
  }

  // ---------- Render ----------

  function renderTexts() {
    document.documentElement.lang = lang();
    document.title = t('app.docTitle');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-label]').forEach((el) => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-label'))); });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.setAttribute('title', t(el.getAttribute('data-i18n-title'))); });
    // F6b (D8): los enlaces del pie a las herramientas del profesorado, con el idioma y la notación (siempre, como los de vuelta).
    const notaQ = `&nota=${state.nota}`;
    // F6e (T1): «Para el profesorado» lleva a la página de las diez cosas, en el idioma del laboratorio.
    if ($('footTeach')) $('footTeach').href = `profesorado.html?lang=${lang()}`;
    if ($('footMoodle')) $('footMoodle').href = `moodle.html#v=moodle&lang=${lang()}${notaQ}`;
    if ($('footExam')) $('footExam').href = `examen.html#lang=${lang()}${notaQ}`;
    $('selLang').value = lang();
    $('selNota').value = state.nota;
    $('selBox').value = state.box;
    $('navM0').setAttribute('aria-current', state.v === 'm0' ? 'page' : 'false');
    $('navRoute').setAttribute('aria-current', state.v === 'route' ? 'page' : 'false');
    $('navWork').setAttribute('aria-current', state.v === 'work' ? 'page' : 'false');
    $('navEx').setAttribute('aria-current', state.v === 'ex' ? 'page' : 'false');
    $('navUnc').setAttribute('aria-current', state.v === 'unc' ? 'page' : 'false');
    // F4a: la pestaña se ve al publicarse (T013); hasta entonces solo se llega por enlace.
    $('navUnc').hidden = !UNC_PUBLIC;
    $('navUnc').href = U.encode(uncEntry());
    // «Extensiones» (F5b, P14): «Desfases» y coste–tiempo comparten pestaña; el selector va en la barra de cada una.
    $('navGpr').setAttribute('aria-current', ['gpr', 'ct', 'rs'].includes(state.v) ? 'page' : 'false');
    $('navGpr').hidden = !GPR_PUBLIC;
    $('navGpr').href = U.encode(state.v === 'ct' ? ctEntry() : state.v === 'rs' ? rsEntry() : gprEntry());
    $('navM0').href = U.encode(m0Entry());
    $('navRoute').href = U.encode(Object.assign({}, state, { v: 'route', t: null, ex: state.ex || 'ej6', step: 0, wi: null }));
    $('navWork').href = U.encode(Object.assign({}, state, { v: 'work', step: 0 }));
    $('navEx').href = U.encode(exEntry());
    $('brandLink').href = `index.html?lang=${lang()}`;
  }

  // ---------- F6c (E4): la barra de itinerario ----------

  // Los tramos de la ruta bajo la barra de progreso: ROY, M1 · M3 · M4; PERT, M2 · Tras M4. Solo en la ruta guiada.
  function renderTramos(tr, k, isPert) {
    let box = $('tramos');
    if (!box) { box = h('div', { class: 'tramos', id: 'tramos', 'aria-hidden': 'true' }); document.querySelector('.player .bar').after(box); }
    clear(box);
    const route = (!state.v || state.v === 'route') && (state.view === 'net' || state.view === 'matrix');
    box.hidden = !route;
    if (!route) return;
    let parts;
    if (isPert) {
      const num = tr.findIndex((x) => x.kind === (prog() ? 'progEnd' : 'number'));
      parts = [['M2', 0, num], [t('it.pertTimesShort'), num + 1, tr.length - 1]];
    } else {
      const f = tr.findIndex((x) => x.kind === 'forward'); const fl = tr.findIndex((x) => x.kind === 'float');
      parts = [['M1', 0, f - 1], ['M3', f, fl - 1], ['M4', fl, tr.length - 1]];
    }
    for (const [label, a, z] of parts.filter((p) => p[1] >= 0 && p[2] >= p[1])) {
      box.appendChild(h('span', { class: k >= a && k <= z ? 'on' : null, style: `flex: ${z - a + 1} 1 0` }, [label]));
    }
  }

  // Orden: M0 → M1 → M2 → M3 → M4 → (Tras M4) → M5 → M6 → M7; desde M4, el siguiente es M5 (el tramo «Tras M4» se ofrece aparte).
  const IT_NEXT = { m0: 'm1', m1: 'm2', m2: 'm3', m3: 'm4', m4: 'm5', pt: 'm5', m5: 'm6', m6: 'm7' };
  const IT_PREV = { m1: 'm0', m2: 'm1', m3: 'm2', m4: 'm3', pt: 'm4', m5: 'm4', m6: 'm5', m7: 'm6' };
  // El módulo de la vista: M0, los tramos de la ruta (M1, M3 y M4 en la ROY; M2 y «Tras M4» en la PERT) y M5–M7.
  function moduleOf() {
    if (state.v === 'm0') return 'm0';
    if (state.v === 'unc') return ['m5', 'm6', 'm7'].includes(state.um) ? state.um : null;
    if (state.v && state.v !== 'route') return null;
    if (!model || !model.project) return null;
    if (state.graph === 'aoa') {
      if (state.view === 'cmp' || state.view === 'reto') return 'm2';
      if (state.view === 'side') return null;
      const tr = trace(); if (!tr || !tr.length) return null;
      const num = tr.findIndex((x) => x.kind === (prog() ? 'progEnd' : 'number'));
      return num >= 0 && state.step > num ? 'pt' : 'm2';
    }
    if (state.view !== 'net' && state.view !== 'matrix') return null;
    const tr = trace(); if (!tr || !tr.length) return null;
    const kind = tr[Math.min(state.step, tr.length - 1)].kind;
    return ['table', 'level', 'build'].includes(kind) ? 'm1' : ['forward', 'backward'].includes(kind) ? 'm3' : 'm4';
  }
  // Primer paso de cada tramo de la ruta ROY (con la traza del proyecto) y de la PERT (las reglas dan 7 pasos antes de los
  // sucesos desde la F6f).
  function itHref(m) {
    const portal = { m0: 'v=m0&st=ej5&mm=route', m1: 'v=route&ex=ej6&step=1', m2: 'v=route&ex=ej6&step=0&graph=aoa', m3: 'v=route&ex=ej6&step=7',
      m4: 'v=route&ex=ej6&step=31', pt: 'v=route&ex=ej6&step=7&graph=aoa&rl=2', m5: 'v=unc&um=m5', m6: 'v=unc&um=m6', m7: 'v=unc&um=m7' };
    const inRoute = (!state.v || state.v === 'route') && model && model.solution && ['m1', 'm2', 'm3', 'm4', 'pt'].includes(m);
    if (!inRoute) {
      const q = new URLSearchParams(portal[m]);
      q.set('lang', lang()); q.set('nota', state.nota);
      return U.encode(Object.assign({}, U.decode(`#${q.toString()}`).state));
    }
    const rt = model.solution.trace;
    const first = (k) => Math.max(0, rt.findIndex((x) => x.kind === k));
    // F6f (A4): «Tras M4» empieza en el primer tiempo de suceso de la red PERT (7 con las reglas: dos pasos para colocar).
    const ptStep = model.net && model.net.trace ? Math.max(0, model.net.trace.findIndex((x) => x.kind === 'eventForward')) : 7;
    const step = { m1: first('level') || 1, m2: 0, m3: first('forward'), m4: first('float'), pt: ptStep }[m];
    return U.encode(Object.assign({}, U.defaults(), { v: 'route', ex: state.ex, t: state.t, mode: state.mode, graph: m === 'm2' || m === 'pt' ? 'aoa' : 'aon',
      step, lang: lang(), nota: state.nota, box: state.box, pred: state.pred, wi: state.wi }));
  }
  // ---------- F6e (D6): proyectar ----------
  // La ruta guiada (red ROY o PERT, vista «Red») y M0 en «Ruta paso a paso». No va en el enlace: es una forma de ver.
  let projecting = false;
  let projKey = '';
  // Revisión F9: solo sale por fullscreenchange la pantalla completa de esta entrada (exitFullscreen es asíncrono y el
  // cambio de una salida anterior puede llegar después de entrar otra vez).
  let projFs = false;
  const projKeyOf = () => `${state.v}|${state.view}|${state.graph}|${state.mm}`;
  const projOk = () => (state.v === 'route' && state.view === 'net') || (state.v === 'm0' && state.mm === 'route');
  const projBtn = () => (state.v === 'm0' ? document.getElementById('m0Project') : $('btnProject'));
  const projNext = () => (state.v === 'm0' ? document.querySelector('.m0-player .player-buttons button:last-child') : $('btnNext'));
  function enterProject() {
    if (projecting || !projOk()) return;
    projecting = true;
    projFs = false;
    projKey = projKeyOf();
    document.body.classList.add('projecting');
    const el = document.documentElement;
    // Sin pantalla completa (el navegador no la da o no la deja), el modo funciona igual dentro de la ventana.
    if (el.requestFullscreen && !document.fullscreenElement) { try { el.requestFullscreen().catch(noop); } catch { /* sin pantalla completa */ } }
    render();
    $('live').textContent = t('proj.live'); lastAnnounced = t('proj.live');
    // El foco, en «Siguiente»; si está desactivado (se predice), en la primera casilla de la predicción o en «Reproducir».
    const next = projNext();
    const box = state.v === 'm0' ? document.querySelector('.m0-predict') : $('predictBox');
    const first = box && !box.hidden ? box.querySelector('input:not([disabled]), button:not([disabled])') : null;
    const target = next && !next.disabled ? next : first || (state.v === 'm0' ? document.querySelector('.m0-player .primary') : $('btnPlay'));
    // Ronda 2 (F5): en pantallas estrechas el modo se desplaza: el foco lleva «Siguiente» a la vista.
    if (target) target.focus();
  }
  function exitProject(opts) {
    if (!projecting) return;
    projecting = false;
    document.body.classList.remove('projecting', 'pj-gantt');
    if (document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen().catch(noop); } catch { /* ya fuera */ } }
    if (opts && opts.silent) return;
    render();
    const b = projBtn();
    if (b && !b.hidden) b.focus({ preventScroll: true });
  }
  function renderProject() {
    // Fuera de las vistas que se proyectan (un enlace, otra pestaña), se sale sin más.
    // Otra vista, otra red u otro modo de M0 (un enlace, «Atrás»), también.
    if (projecting && (!projOk() || projKeyOf() !== projKey)) exitProject({ silent: true });
    const route = state.v === 'route' && state.view === 'net';
    $('btnProject').hidden = !route || projecting;
    $('btnProjExit').hidden = !projecting || state.v === 'm0';
    // El título de la página va en la cabecera, que se oculta: al proyectar, uno solo para los lectores de pantalla (se crea
    // y se quita aquí, para que la página tenga siempre un único <h1>).
    let pjTitle = document.getElementById('pjTitle');
    if (projecting && !pjTitle) { pjTitle = h('h1', { id: 'pjTitle', class: 'sr-only' }); $('main').prepend(pjTitle); }
    if (pjTitle) { if (projecting) pjTitle.textContent = t('app.title'); else pjTitle.remove(); }
    // Revisión (security, 1): la franja se desplaza si no cabe; con el teclado se llega a ella (axe, scrollable-region-focusable).
    if (projecting && state.v !== 'm0') $('side').setAttribute('tabindex', '0'); else $('side').removeAttribute('tabindex');
  }

  let navFocus = false;
  function renderItinerary() {
    const bar = $('itBar');
    if (!bar) return;
    const m = moduleOf();
    bar.hidden = !m;
    document.querySelector('.site-head').classList.toggle('with-it', !!m);
    clear(bar);
    if (!m) return;
    const T = (x) => (x === 'pt' ? t('it.pertTimes') : `${x.toUpperCase()} · ${t(`it.titles.${x}`)}`);
    const short = (x) => (x === 'pt' ? t('it.pertTimesShort') : x.toUpperCase());
    const link = (x, dir) => h('a', { href: itHref(x), class: `it-${dir}`, title: T(x), 'aria-label': t(`it.${dir}`, { m: T(x) }) },
      [dir === 'prev' ? `← ${short(x)}` : `${short(x)} →`]);
    bar.appendChild(h('ol', {}, [
      IT_PREV[m] ? h('li', {}, [link(IT_PREV[m], 'prev')]) : null,
      h('li', { class: 'it-cur', 'aria-current': 'step', title: T(m) }, [h('span', { class: 'it-num' }, [short(m)]), ' ', m === 'pt' ? t('it.pertTimes').replace(/^[^·]*·\s*/, '') : t(`it.titles.${m}`)]),
      IT_NEXT[m] ? h('li', {}, [link(IT_NEXT[m], 'next')]) : null,
      h('li', { class: 'it-home' }, [h('a', { href: `index.html?lang=${lang()}` }, [t('it.home')])])]));
  }

  function render(opts) {
    // F4b (T002): red de seguridad; dispatch y los enlaces ya piden el grupo cr antes de llegar aquí.
    if (needsCr(state) && !READY.cr()) { need('cr').then(() => render(opts), noop); return; }
    if (needsXb(state) && !READY.xb()) { need('xb').then(() => render(opts), noop); return; }
    if (needsXr(state) && !READY.xr()) { need('xr').then(() => render(opts), noop); return; }
    if (needsDt(state) && !READY.dt()) { need('dt').then(() => render(opts), noop); return; }
    if (missingU7(state)) { needU7(state).then(() => { compute(); render(opts); }, noop); return; }
    renderTexts();
    notaNoticeRender();
    renderProject();
    renderItinerary();
    // F3d (T009): el reto ROY se vacía al salir (un solo lienzo con sus ids).
    $('royRetoBad').hidden = true;
    if (!royRetoOf(state)) leaveRoyReto();
    const m0On = state.v === 'm0';
    const exOn = state.v === 'ex';
    $('m0View').hidden = !m0On;
    $('exView').hidden = !exOn;
    const uncOn = state.v === 'unc';
    $('uncView').hidden = !uncOn;
    if (!uncOn && uncc) uncc.leave();
    const gprOn = state.v === 'gpr';
    $('gprView').hidden = !gprOn;
    if (!gprOn && gprc) gprc.leave();
    const ctOn = state.v === 'ct';
    $('ctView').hidden = !ctOn;
    if (!ctOn && ctc) ctc.leave();
    const rsOn = state.v === 'rs';
    $('rsView').hidden = !rsOn;
    if (!rsOn && rsc) rsc.leave();
    if (m0On) { $('workshop').hidden = true; $('stage').hidden = true; m0.render(model, opts); return; }
    if (exOn) { $('workshop').hidden = true; $('stage').hidden = true; exc.render(model, opts); return; }
    if (uncOn) { $('workshop').hidden = true; $('stage').hidden = true; uncc.render(model, opts); return; }
    if (gprOn) { $('workshop').hidden = true; $('stage').hidden = true; gprc.render(model, opts); return; }
    if (ctOn) { $('workshop').hidden = true; $('stage').hidden = true; ctc.render(model, opts); return; }
    if (rsOn) { $('workshop').hidden = true; $('stage').hidden = true; rsc.render(model, opts); return; }
    const work = state.v === 'work';
    $('workshop').hidden = !work;
    if (work) editor.render(Object.assign({}, model, { showComputed, numFmt, hideDuration: durationHidden() }), !!(opts && opts.fullEditor));
    const sol = model.solution;
    const tr = trace();
    $('stage').hidden = !tr;
    // F3d (T009, AC12): con errores en la tabla, el reto ROY no se abre (mensajes del taller y este aviso).
    if (!tr && royRetoOf(state)) { leaveRoyReto(); $('royRetoBad').textContent = t('xb.reto.bad'); $('royRetoBad').hidden = false; }
    if (!tr) return;

    const isPert = pert();
    // F2b: el comparador y el reto sustituyen a la red y al panel del paso; sus botones están junto a «Red» y
    // «Lado a lado» (T024 y T026).
    const cmpOn = isPert && state.view === 'cmp';
    const retoOn = isPert && state.view === 'reto';
    const royRetoOn = !isPert && state.view === 'reto';
    // F3d (publicado en T014): junto a «Red» y «Matriz», solo con la red ROY.
    $('btnRetoRoy').hidden = isPert;
    $('btnRetoRoy').setAttribute('aria-pressed', String(royRetoOn));
    $('royRetoView').hidden = !royRetoOn;
    $('btnCmp').hidden = !isPert;
    $('btnCmp').setAttribute('aria-pressed', String(cmpOn));
    $('btnReto').hidden = !isPert;
    $('btnReto').setAttribute('aria-pressed', String(retoOn));
    $('cmpView').hidden = !cmpOn;
    $('retoView').hidden = !retoOn;
    const ownView = cmpOn || retoOn || royRetoOn;
    $('side').hidden = ownView;
    for (const id of ['netView', 'selInfo', 'altTable', 'resultsView', 'ganttView', 'matrixView', 'floatEx']) if (ownView) $(id).hidden = true;
    $('boxHint').parentNode.hidden = ownView;
    if (ownView) fxBtn('net');
    if (cmpOn) { $('methodLine').hidden = true; renderCompare(); return; }
    if (retoOn) { $('methodLine').hidden = true; renderReto(); return; }
    if (royRetoOn) { $('methodLine').hidden = true; renderRoyReto(); return; }
    $('netView').hidden = false;
    const k = Math.min(state.step, tr.length - 1);
    const step = tr[k];
    const hide = predicting(step);
    const revealed = revealedMap(tr, k, hide);
    const critIdx = tr.findIndex((s) => s.kind === 'critical');
    // F6f (B4): mientras se predice el camino crítico, no se pinta.
    const criticalOn = critIdx >= 0 && k >= critIdx && !(hide && k === critIdx);
    const ctx = { project: model.project, solution: sol, lay: model.lay, matrix: model.matrix, step, stepIndex: k, revealed,
      box: state.box, lang: lang(), nota: state.nota, criticalOn, numFmt, name: model.name, unit: model.unit, hide, net: model.net };
    const progOn = prog();
    if (progOn) ctx.net = progNet();
    // F6c (E2): en un paso de nivel, la red solo con el inicio y los niveles ya vistos (el del paso, si no se predice).
    if (!isPert && step.kind === 'level') {
      const lv = sol.levels;
      ctx.only = new Set([G.topo.START, ...model.project.activities.map((a) => a.id).filter((id) => lv.get(id) < step.level || (!hide && lv.get(id) === step.level))]);
      // Revisión F10: una actividad seleccionada que aún no está dibujada deja de estar seleccionada.
      if (selected && lv.has(selected) && !ctx.only.has(selected)) selected = null;
    }

    $('btnAon').setAttribute('aria-pressed', String(!isPert));
    $('btnAoa').setAttribute('aria-pressed', String(isPert));
    $('btnAon').disabled = !sol;
    // Contador de ficticias (AC9): mientras se predicen las reglas no da números, para no adelantar la respuesta.
    // En el progresivo no hay paso «colocar»: la red se dibuja desde el primer paso de actividad.
    const placeIdx = isPert ? tr.findIndex((s) => s.kind === (progOn ? 'progAct' : 'placeEvents')) : -1;
    const countHidden = isPert && !!state.pred && k < placeIdx;
    const count = renderCounter(isPert && !progOn, countHidden);
    // Con min=1 y una red con menos ficticias que las reglas, las dos se ven juntas (y no la ROY de al lado).
    const minOn = !!(count && count.extra && state.min);
    // Lado a lado solo en PERT y con duraciones: los ejemplos solo de estructura no tienen red ROY.
    const side = isPert && state.view === 'side' && !!sol && !minOn && !progOn;
    $('btnNet').setAttribute('aria-pressed', String(!minOn && (state.view === 'net' || (state.view === 'side' && !side))));
    $('btnMatrix').setAttribute('aria-pressed', String(state.view === 'matrix'));
    $('btnMatrix').hidden = isPert;
    $('btnSide').hidden = !isPert || progOn;
    renderMethodLine(progOn);
    $('btnSide').disabled = !sol;
    $('btnSide').setAttribute('aria-pressed', String(side));
    $('stage').classList.toggle('wide', side || minOn);
    // Lado a lado ocupa todo el ancho: el panel del paso pasa debajo de las redes y antes de la tabla
    // de resultados, para que la explicación y los controles sigan junto a ellas (el orden del DOM es
    // el orden de lectura y de tabulación).
    const sideEl = $('side');
    // Dentro de la sección principal deja de ser un punto de referencia (complementary) propio.
    const wide = side || minOn;
    if (wide && sideEl.parentNode !== $('panelMain')) { $('panelMain').insertBefore(sideEl, $('altTable')); sideEl.setAttribute('role', 'none'); }
    else if (!wide && sideEl.parentNode !== $('stage')) { $('stage').appendChild(sideEl); sideEl.removeAttribute('role'); }
    $('unitLine').textContent = t('view.unitLine', { name: model.name, n: model.project.activities.length, unit: model.unit || '—' });
    $('netView').hidden = state.view === 'matrix';
    $('matrixView').hidden = state.view !== 'matrix';

    const pctx = isPert ? pertCtx(ctx, tr, k) : null;
    const numIdx = tr.findIndex((s) => s.kind === (progOn ? 'progEnd' : 'number'));
    const selInfo = NR.selection(selected, Object.assign({}, ctx, { numbered: !isPert || k >= numIdx }));
    const royCtx = (c) => Object.assign({}, c, { selected, selPrecs: selInfo ? selInfo.precs : [], onSelect: toggleSel });
    // F5d (T006, P1): el botón «Exportar» de la red, o uno en cada red de «Lado a lado»; sin figura, sin botón.
    const head = $('panelMain').querySelector('.panel-head');
    if (!fxHolder('net').isConnected) head.querySelector('.row-wrap').appendChild(fxHolder('net'));
    const svgIn = (el) => () => el.querySelector('svg.net');
    // D1: la tabla de precedencias en los pasos 1 (sola) y 2 (junto a la red) de la ruta guiada ROY; no en el taller (P1).
    const precOn = !isPert && state.v === 'route' && state.view === 'net' && ['table', 'level', 'build'].includes(step.kind);
    if (!precOn || step.kind === 'table') precHover = null;
    $('boxHint').parentNode.hidden = ownView || (precOn && step.kind === 'table');
    if (isPert && minOn) {
      minCompare(pctx, count);
      $('boxHint').textContent = t('view.pertHint');
      fxBtn('net');
    } else if (isPert) {
      const holder = side ? sideBySide() : $('netView');
      if (progOn && k < placeIdx) G.pertView.predTable(holder, pctx);
      else if (k < placeIdx) { G.pertView.succTable(holder, pctx); if (step.rule && !side) ruleDummyList(holder, step, ctx, hide); } else G.pertView.render(holder, pctx);
      const setHint = !progOn && !side && (step.kind === 'placeEvents' || step.kind === 'placeActs');
      const floatHint = !progOn && !side && (step.kind === 'floats' || step.kind === 'critical');
      // Revisión F9: en las holguras y el camino crítico, «Pulsa una actividad…» se añade a la explicación de la red.
      $('boxHint').textContent = progOn ? t('cmp.progHint') : setHint ? t('view.succSetHint') : `${t(side ? 'view.sideHint' : (k < placeIdx ? 'view.succHint' : 'view.pertHint'))}${floatHint ? ` ${t('view.floatHint')}` : ''}`;
      const pertFx = k < placeIdx ? null : 'pert';
      fxBtn(side ? 'sp' : 'net', pertFx, svgIn(holder), (c) => G.pertView.render(c, Object.assign({}, pctx, FX_BLANK)));
      if (side) {
        fxBtn('net');
        const rc = royCtx(sideRoyCtx(ctx, tr, k));
        G.royView.render($('royHolder'), rc);
        fxBtn('sr', 'roy', svgIn($('royHolder')), (c) => G.royView.render(c, Object.assign({}, rc, FX_BLANK)));
      }
    } else if (precOn && step.kind === 'table') {
      // D1 (T003): el paso 1 de la ruta ROY es la tabla de precedencias, sin la red (ni «Exportar», ni «Ver como tabla»).
      precStep();
      fxBtn('net');
    } else {
      if (precOn) precBuild(royCtx(ctx)); else if (state.view === 'net') G.royView.render($('netView'), royCtx(ctx)); else G.matrixView.render($('matrixView'), ctx);
      // F6f (B2): en las holguras, el camino crítico y el Gantt, pulsar una actividad da sus cálculos.
      const floatHint = state.view === 'net' && ['float', 'critical', 'gantt'].includes(step.kind);
      $('boxHint').textContent = state.view === 'matrix' ? t('view.matrixHint') : `${precOn ? `${t('prec.hover')} ` : ''}${NR.relabel(t(`view.boxHint${state.box}`), state.nota)}${floatHint ? ` ${t('view.floatHint')}` : ''}`;
      fxBtn('net', state.view === 'net' ? 'roy' : null, svgIn($('netView')), (c) => G.royView.render(c, Object.assign({}, ctx, FX_BLANK)));
    }

    // F6f (B2, C2): con holguras ya reveladas, la tarjeta de la actividad elegida lleva su cálculo.
    const selFloats = selected && !progOn ? NR.floatBreakdown(selected, ctx, revealed) : [];
    const selShown = selFloats.length ? Object.assign({ title: selected, text: '', learn: null }, selInfo || {}, { floats: selFloats, floatsHead: t('sel.floatsHead', { act: selected }) }) : selInfo;
    renderSelInfo((isPert && k < placeIdx && !minOn) || (precOn && step.kind === 'table') ? null : selShown);

    const lateSteps = ['float', 'floats', 'critical', 'gantt'].includes(step.kind);
    // En PERT la tabla de arcos es la alternativa en texto de la red: se ofrece en todos los pasos desde «colocar».
    // F6f (revisión, F5): en «Colocar los sucesos» aún no hay actividades ni números: sin la tabla de arcos.
    const tableOk = isPert ? (progOn ? step.kind === 'progEnd' : k > placeIdx) : !lateSteps && !(precOn && step.kind === 'table');
    $('btnTable').hidden = !tableOk;
    $('btnTable').textContent = tableOpen ? t('view.hideTable') : t('view.asTable');
    $('btnTable').setAttribute('aria-expanded', String(tableOpen));
    $('altTable').hidden = !tableOpen || !tableOk;
    if (tableOpen && tableOk) { if (isPert) G.pertView.arcTable($('altTable'), pctx); else G.results.table($('altTable'), Object.assign({}, ctx, { predCol: true })); }
    $('resultsView').hidden = !lateSteps;
    if (lateSteps) {
      // En PERT, las holguras y el camino crítico son los de ROY (spec, Behaviour): se muestran con su traza completa.
      // F6f (C1): mientras se predicen las holguras de la PERT, la tabla no las adelanta (llega hasta los tiempos tardíos).
      const royUpto = isPert && hide && step.kind === 'floats' ? sol.trace.findIndex((x) => x.kind === 'float') - 1 : sol.trace.length - 1;
      // F6f (B1, B2): las filas del ejemplo, resaltadas, y cada fila elegible.
      const exActs = step.examples ? step.examples.map((e) => e.act) : step.example ? [step.example] : [];
      const rctx = Object.assign({}, ctx, isPert ? { revealed: revealedMap(sol.trace, royUpto, false) } : {}, { examples: exActs, selected, onSelect: toggleSel });
      const rv = clear($('resultsView'));
      const tb = h('div', { class: 'scroll-box', tabindex: '0' });
      rv.appendChild(tb);
      G.results.table(tb, rctx);
      if (criticalOn) { const pv = h('div', { class: 'paths-box' }); rv.appendChild(pv); G.results.paths(pv, rctx); }
    }
    $('ganttView').hidden = step.kind !== 'gantt';
    // F6g (G6): en el paso del Gantt, el Gantt va justo debajo de la red y la tabla de resultados después; en los demás
    // pasos, el orden de siempre (la tabla y luego el Gantt).
    const rvEl = $('resultsView'); const gvEl = $('ganttView');
    if (step.kind === 'gantt' && rvEl.nextElementSibling === gvEl) rvEl.before(gvEl);
    else if (step.kind !== 'gantt' && gvEl.nextElementSibling === rvEl) gvEl.before(rvEl);
    // F6e (revisión F3 y ronda 2, N1): al proyectar, en el paso del Gantt se ve el Gantt en el lugar de la red.
    document.body.classList.toggle('pj-gantt', projecting && step.kind === 'gantt');
    if (step.kind === 'gantt') {
      const gv = clear($('ganttView'));
      gv.appendChild(h('p', { class: 'row-wrap small' }, [h('strong', {}, [t(ganttLate ? 'results.late' : 'results.early')]),
        h('button', { type: 'button', class: 'ghost push', onclick: () => { ganttLate = !ganttLate; render(); } }, [t(ganttLate ? 'results.early' : 'results.late')]), fxHolder('gantt')]));
      const holder = h('div');
      gv.appendChild(holder);
      const gctx = Object.assign({}, ctx, { late: ganttLate });
      G.gantt.render(holder, gctx);
      fxBtn('gantt', 'gantt', () => holder.querySelector('svg'), (c) => G.gantt.render(c, Object.assign({}, gctx, { blank: true })));
    }

    const n = NR.narrate(step, ctx);
    $('stepTitle').textContent = n.title;
    $('stepText').textContent = n.text;
    const f = clear($('formula'));
    // Cada línea se parte solo en los signos «=», para que la fórmula no se corte a mitad de una expresión.
    // En el dibujo progresivo las líneas son frases (por qué cada precedente termina allí o lleva ficticia), no fórmulas.
    const prose = /^prog/.test(step.kind);
    f.classList.toggle('prose', prose);
    if (!hide && prose) n.lines.forEach((line) => f.appendChild(h('p', {}, [line])));
    else if (!hide) {
      n.lines.forEach((line) => {
        const parts = line.split(' = ');
        // F6b (T5): un tramo que no cabe se parte solo tras «, », «+ » o «− » (trozos .ch); el « = » va con lo de delante.
        const chunks = (x) => x.match(/[^,+−]*(?:[,+−] |$)|[^]+$/g).filter(Boolean);
        f.appendChild(h('div', {}, parts.map((p, i) => h('span', { class: 'seg' },
          chunks(i < parts.length - 1 ? `${p} = ` : p).map((c) => h('span', { class: 'ch' }, [c]))))));
      });
    }
    // F6f (B1, C1): los ejemplos con números, debajo de la red (a todo el ancho, cada línea entera) y, al proyectar, en la
    // franja, dentro de la fórmula (el CSS enseña uno u otro). La línea se parte solo en los «=», y debajo, lo que significa.
    const exBlock = () => h('div', { class: 'float-ex-body' }, [h('p', { class: 'ex-head' }, [n.exHead]), ...(n.examples || []).flatMap((e) => [
      h('div', { class: 'ex-line' }, e.line.split(' = ').map((p, i, a) => h('span', { class: 'fseg' }, [i < a.length - 1 ? `${p} = ` : p]))),
      e.note ? h('p', { class: 'ex-note' }, [e.note]) : null])]);
    const fx = clear($('floatEx'));
    fx.hidden = hide || !n.exHead;
    if (!hide && n.exHead) { fx.appendChild(exBlock()); f.appendChild(h('div', { class: 'float-ex' }, [exBlock()])); }
    // Si alguna línea no cabe, la fórmula se desplaza en horizontal: entonces también se alcanza con el teclado
    // (WCAG 2.1.1; axe, scrollable-region-focusable). Pasa con las cuatro holguras de la red PERT (T023).
    if (f.scrollWidth > f.clientWidth + 1) {
      f.setAttribute('tabindex', '0'); f.setAttribute('role', 'region'); f.setAttribute('aria-label', t('view.formula'));
    } else { f.removeAttribute('tabindex'); f.removeAttribute('role'); f.removeAttribute('aria-label'); }
    renderNextUnc(k === tr.length - 1 && !hide, step.kind);
    renderPredict(step, hide);
    $('btnWhatIf').hidden = !sol;
    renderWhatIf();
    $('chkPredict').checked = !!state.pred;

    $('stepCounter').textContent = t('player.counter', { i: k + 1, n: tr.length });
    const phase = PHASE[step.kind];
    if (phase) {
      const same = tr.filter((s) => s.kind === step.kind);
      $('phaseCounter').textContent = t('player.phase', { phase: t(`phase.${phase}`), i: same.indexOf(step) + 1, n: same.length });
    } else $('phaseCounter').textContent = '';
    $('barFill').style.width = `${Math.round(((k + 1) / tr.length) * 100)}%`;
    renderTramos(tr, k, isPert);
    $('btnPrev').disabled = k === 0;
    $('btnFirst').disabled = k === 0;
    $('btnNext').disabled = k >= tr.length - 1 || hide;
    $('btnPlay').textContent = timer ? '⏸' : '▶';
    $('btnPlay').setAttribute('aria-label', t(timer ? 'player.pause' : 'player.play'));
    renderLegend(isPert, minOn && count.emph.length > 0);

    // Ronda 2 de la revisión de D3 (N3): tras el primer fallo, la región viva (que no se rehace) anuncia el resumen y el
    // aviso del intento; el role=status del panel se crea de nuevo en cada render y no todos los lectores lo leen.
    const sum = hide && pred.result ? PR.summary(pred.result) : null;
    const announce = sum ? `${t(sum.ok === 1 ? 'predict.summaryOne' : 'predict.summary', sum)}. ${t('predict.retry')}`
      : `${n.title}. ${hide ? t('predict.hidden') : n.text}`;
    if (announce !== lastAnnounced) { $('live').textContent = announce; lastAnnounced = announce; }
  }

  const PHASE = { level: 'level', forward: 'forward', backward: 'backward', float: 'float', eventForward: 'forward', eventBackward: 'backward', progAct: 'prog' };

  // Contexto de views/pert-view: el de ROY más la colocación, la numeración, las duraciones y la selección.
  function pertCtx(ctx, tr, k) {
    const c = Object.assign({}, ctx, {
      lay: model.aoaLay, numbered: k >= tr.findIndex((s) => s.kind === 'number'), succs: model.succs, selected,
      durations: Object.fromEntries(model.project.activities.map((a) => [a.id, a.d])),
      onSelect: toggleSel,
    });
    if (prog()) return Object.assign(c, progView(tr, k, ctx.hide));
    // F6f (A2): hasta numerar, cada suceso con su conjunto; en «Colocar los sucesos», solo los sucesos y las ficticias de
    // las reglas (resaltadas), con la colocación de la red final.
    const placeK = tr.findIndex((s) => s.kind === 'placeEvents');
    if (!c.numbered && k >= placeK) c.setLabel = (ev) => NR.eventSet(lang(), ev, model.net);
    if (tr[k] && tr[k].kind === 'placeEvents') {
      Object.assign(c, { visible: new Set(model.net.dummies.map((d) => d.name)), allEvents: true, emph: model.net.dummies.map((d) => d.name) });
    }
    // Revisión F5: antes de numerar, la etiqueta de la figura dice lo dibujado, con los conjuntos de los sucesos.
    if (c.setLabel) {
      const sets = model.net.events.map((ev) => c.setLabel(ev)).filter(Boolean);
      c.ariaLabel = t('pert.netLabelSets', { name: model.name, e: model.net.events.length, sets: I.list(lang(), sets),
        n: tr[k].kind === 'placeEvents' ? 0 : model.net.arcs.length, f: model.net.dummies.length });
    }
    return c;
  }

  // Dibujo progresivo (F2b, T019): lo dibujado hasta el paso k con la colocación de la red final. Mientras se
  // predice, sin la actividad del paso; después, con ella y sus ficticias resaltadas (AC8).
  function progView(tr, k, hide) {
    const net = progNet();
    const step = tr[k];
    const upto = hide ? k - 1 : k;
    const acts = new Set(tr.slice(0, upto + 1).filter((s) => s.kind === 'progAct').map((s) => s.act));
    const dums = new Set(tr.slice(0, upto + 1).flatMap((s) => (s.prog ? s.prog.dummies : [])));
    const done = step.kind === 'progUnique' || step.kind === 'progEnd';
    const visible = done ? null : new Set([...acts, ...dums]);
    const emph = hide || !step.prog ? [] : [step.act, ...step.prog.dummies].filter(Boolean);
    return { net, lay: model.progLay, visible, emph, numbered: step.kind === 'progEnd', act: step.act,
      name: `${model.name} · ${t('cmp.names.prog')}` };
  }

  // F6f (A1): debajo de la tabla de posteriores, las ficticias de la regla del paso con su origen y su destino (al predecir,
  // no); las de las reglas anteriores siguen, atenuadas y con el nombre de su regla.
  function ruleDummyList(holder, step, ctx, hide) {
    const items = NR.ruleDummies(step, ctx).filter((x) => !(hide && x.current));
    if (!items.length) return;
    const cur = items.filter((x) => x.current);
    const prev = items.filter((x) => !x.current);
    const ruleOf = (name) => t(`pert.rule.${model.net.dummies.find((d) => d.name === name).rule}`);
    holder.appendChild(h('div', { class: 'rule-dummies' }, [
      cur.length ? h('p', { class: 'eyebrow' }, [t('pertNarr.ruleDummiesHead')]) : null,
      cur.length ? h('ul', {}, cur.map((x) => h('li', {}, [x.text]))) : null,
      prev.length ? h('ul', { class: 'prev' }, prev.map((x) => h('li', {}, [`${ruleOf(x.name)} · ${x.text}`]))) : null]));
  }

  // Línea del método en el reproductor (solo con m=prog): de dónde viene la red y cómo volver.
  function renderMethodLine(on) {
    const box = clear($('methodLine'));
    box.hidden = !on;
    if (!on) return;
    box.appendChild(h('strong', {}, [t('cmp.progLine')]));
    box.appendChild(h('button', { type: 'button', class: 'linklike', onclick: () => { stopPlay(); dispatch({ type: 'set', key: 'm', value: 'rules' }); } }, [t('cmp.progBackRules')]));
    box.appendChild(h('button', { type: 'button', class: 'linklike', onclick: () => { stopPlay(); dispatch({ type: 'set', key: 'm', value: 'rules' }); dispatch({ type: 'set', key: 'view', value: 'cmp' }); } }, [t('cmp.progBackCmp')]));
  }

  // ---------- Selección compartida y lado a lado (F2a, AC6 y AC7) ----------

  // Revisión F7 (F6f): si se eligió con un botón de fila, el foco vuelve a ese botón tras repintar.
  function toggleSel(x) {
    const a = document.activeElement;
    const back = a && a.getAttribute && a.getAttribute('data-sel');
    selected = selected === x ? null : x;
    render();
    if (back) { const b = [...document.querySelectorAll('[data-sel]')].find((el) => el.getAttribute('data-sel') === back); if (b) b.focus(); }
  }

  // F5d (T006, P1): «Exportar» de una figura del taller o la ruta guiada (k: dónde va; sin kind, se quita). «En blanco» es
  // la misma figura sin cifras, sin camino crítico ni marcas del paso, dibujada fuera de la vista; «resuelta», la de pantalla.
  const FX_BLANK = { revealed: new Map(), criticalOn: false, step: null, hide: false, selected: null, selPrecs: [], onSelect: null, edgeMarks: null, marked: null, emph: null, blank: true };
  const fxHold = {};
  const fxHolder = (k) => fxHold[k] || (fxHold[k] = h('span', { class: k === 'gantt' ? 'fx-holder' : 'fx-holder push' }));
  function fxBtn(k, kind, svgOf, draw) {
    if (!kind) return G.figButton(fxHolder(k), null);
    const route = state.v !== 'work';
    return G.figButton(fxHolder(k), { kind, project: state.ex || null, title: `${t(kind === 'gantt' ? 'steps.gantt' : kind === 'pert' ? 'view.graphAoa' : 'view.graphAon')} · ${model.name}`,
      lang: lang(), states: ['blank', 'solved'], note: route ? 'route' : null, ctx: route ? 'route' : 'work',
      solved: svgOf, blank: () => { const c = G.figExport.offscreen(); draw(c); return c.querySelector('svg'); } });
  }

  // D1 (T003, T004): la tabla de precedencias de la ruta guiada ROY (views/prec-table). Paso 1: la tabla y, a su lado, qué
  // dice cada fila y, si la tabla viene dada por posteriores, el aviso. Paso 2: la tabla (sin nombres) a la izquierda de la
  // red; la actividad resaltada es la pulsada en la red, si no la de la fila con el ratón o el foco, y si no la de entrada
  // (P5), con la selección de la red: su caja y sus flechas entrantes (P2).
  const PT = () => G.precTable;
  function precStep() {
    const aside = [h('p', { class: 'small' }, [t('prec.read')])];
    const sample = PT().succSample(model.rows, model.mode);
    if (sample) aside.push(h('p', { class: 'muted small', id: 'precNote' }, [t('prec.succNote', { sample })]));
    const tb = h('div', { class: 'prec-table' });
    clear($('netView')).appendChild(h('div', { class: 'prec-wrap prec-step' }, [tb, h('div', { class: 'prec-aside' }, aside)]));
    PT().render(tb, { project: model.project, lang: lang(), t, caption: t('prec.caption', { name: model.name }), names: PT().hasNames(model.project), numFmt });
  }
  function precBuild(rc) {
    const acts = new Set(model.project.activities.map((a) => a.id));
    // Revisión F4: al proyectar, la tabla se desplaza en su caja si no cabe: con foco, para el teclado.
    const tb = h('div', { class: 'prec-table', tabindex: projecting ? '0' : null });
    // La red se desplaza en su caja cuando no cabe: con foco y nombre, como las demás cajas que se desplazan.
    const net = h('div', { class: 'prec-net scroll-box', tabindex: '0', role: 'region', 'aria-label': t('view.graphAon') });
    clear($('netView')).appendChild(h('div', { class: 'prec-wrap' }, [tb, net]));
    const draw = () => {
      // F6c (E2): en un paso de nivel no hay fila por defecto: se resaltan las del nivel (si no se predice).
      const lvl = rc.step && rc.step.kind === 'level' ? rc.step : null;
      const hl = selected && acts.has(selected) ? selected : precHover || (lvl ? null : PT().defaultRow(model.project));
      // Sin predecesoras, la flecha que llega desde Inicio.
      const ps = hl ? model.project.preds[hl] || [] : [];
      const preds = hl ? (ps.length ? ps : [G.topo.START]).map((p) => [p, hl]) : [];
      G.royView.render(net, Object.assign({}, rc, { selected: hl, selPrecs: preds }));
      tb.querySelectorAll('tr[data-act]').forEach((tr) => {
        tr.classList.toggle('sel', tr.dataset.act === hl);
        tr.classList.toggle('lvl', !!lvl && !rc.hide && lvl.acts.includes(tr.dataset.act));
      });
    };
    PT().render(tb, { project: model.project, lang: lang(), t, caption: t('prec.caption', { name: model.name }), names: false, numFmt,
      onRow: (id) => { if (precHover === id) return; precHover = id; draw(); } });
    draw();
  }

  // Dos columnas dentro de #netView: la red PERT (devuelve su contenedor) y la ROY (#royHolder).
  function sideBySide() {
    const nd = model.net.dummies.length;
    const count = t(nd === 0 ? 'view.dummiesNone' : nd === 1 ? 'view.dummiesOne' : 'view.dummiesN', { n: nd });
    const pertBox = h('div', { class: 'scroll-box', tabindex: '0', role: 'region', 'aria-label': t('view.graphAoa') });
    const royBox = h('div', { class: 'scroll-box', tabindex: '0', role: 'region', 'aria-label': t('view.graphAon'), id: 'royHolder' });
    clear($('netView')).appendChild(h('div', { class: 'side-by-side' }, [
      h('section', {}, [h('div', { class: 'row-wrap' }, [h('h2', {}, [`${t('view.graphAoa')} · ${count}`]), fxHolder('sp')]), pertBox]),
      h('section', {}, [h('div', { class: 'row-wrap' }, [h('h2', {}, [`${t('view.graphAon')} · ${t('view.dummiesNone')}`]), fxHolder('sr')]), royBox]),
    ]));
    return pertBox;
  }

  // La red ROY de al lado enseña el resultado final; mientras se predice, sin valores hasta que la
  // red PERT haya revelado todos los tiempos (paso de holguras), para no adelantar la respuesta.
  function sideRoyCtx(ctx, tr, k) {
    const sol = model.solution;
    const floatsIdx = tr.findIndex((s) => s.kind === 'floats');
    const quiet = !!state.pred && k < floatsIdx;
    return Object.assign({}, ctx, { step: null, hide: false, fit: true, criticalOn: !quiet,
      revealed: quiet ? new Map() : revealedMap(sol.trace, sol.trace.length - 1, false) });
  }

  // ---------- Contador de ficticias y red mínima (F2a, AC9 y AC16) ----------

  // El mínimo solo depende de la estructura (no de las duraciones de «¿Y si…?»). Se calcula después de pintar:
  // el contador dice «calculando…» y cambiar de paso no espera a la búsqueda. Devuelve null mientras tanto.
  function minResult() {
    const project = model.project;
    const key = JSON.stringify(project.activities.map((a) => [a.id, project.succs[a.id]]));
    if (minCache.key === key) return minCache.res;
    minCache = { key, res: null, lay: null };
    setTimeout(() => {
      if (minCache.key !== key) return;
      const res = MD.solve(project);
      minCache = { key, res, lay: AL.layout(res.net) };
      render();
    }, 0);
    return null;
  }

  // Pinta #dummyCounter y devuelve los textos de narrate.dummyCount (null si no se muestra).
  function renderCounter(isPert, hidden) {
    const box = clear($('dummyCounter'));
    box.hidden = !(isPert && model.net);
    if (box.hidden) return null;
    const rules = model.net.dummies.length;
    const res = hidden ? null : minResult();
    const c = NR.dummyCount(hidden ? null : Object.assign({ rules }, res), { lang: lang(), succs: model.succs, hidden });
    const numeric = /^(\d+|\?)$/.test(c.min);
    box.appendChild(h('p', { class: 'count-line' }, [
      h('span', { class: 'eyebrow' }, [c.label]),
      h('span', {}, [h('strong', {}, [c.rules]), ` ${t('count.rules')}`]),
      h('span', {}, numeric ? [h('strong', {}, [c.min]), ` ${t('count.min')}`] : [`${t('count.min')}: `, h('strong', {}, [c.min])]),
    ]));
    if (c.note) box.appendChild(h('p', { class: 'muted small' }, [c.note]));
    const learn = h('button', { type: 'button', class: 'ghost', onclick: () => openLearn({ topic: 'minDummies' }) }, [t('learn.button')]);
    if (c.title) {
      box.appendChild(h('p', { class: 'count-title' }, [h('strong', {}, [c.title])]));
      box.appendChild(h('p', {}, [c.text]));
      box.appendChild(h('div', { class: 'row-wrap' }, [
        h('button', { type: 'button', class: 'ghost', id: 'btnMin', 'aria-pressed': String(!!state.min), onclick: toggleMin }, [c.show]),
        h('button', { type: 'button', class: 'ghost', onclick: openCompare }, [t('count.compare')]),
        learn]));
    } else if (res && !res.exact) box.appendChild(h('div', { class: 'row-wrap' }, [learn]));
    return c;
  }

  // Abre el comparador (T024) o el reto (T026): deja la red mínima al lado y el dibujo progresivo.
  function openView(view) {
    stopPlay();
    if (state.min) dispatch({ type: 'set', key: 'min', value: 0 });
    if (state.m !== 'rules') dispatch({ type: 'set', key: 'm', value: 'rules' });
    dispatch({ type: 'set', key: 'view', value: view });
  }
  const openCompare = () => openView('cmp');

  function toggleMin() {
    stopPlay();
    if (!state.min && state.view === 'side') dispatch({ type: 'set', key: 'view', value: 'net' });
    dispatch({ type: 'set', key: 'min', value: state.min ? 0 : 1 });
  }

  // Las dos redes juntas en #netView: la de las reglas en el paso actual (numerada) y la mínima, con las
  // ficticias que aprovechan precedencias implícitas destacadas y la explicación debajo.
  function minCompare(pctx, c) {
    const res = minCache.res;
    const n = (v) => t(v === 0 ? 'view.dummiesNone' : v === 1 ? 'view.dummiesOne' : 'view.dummiesN', { n: v });
    const rulesBox = h('div', { class: 'scroll-box', tabindex: '0', role: 'region', 'aria-label': t('count.rulesNet') });
    const minBox = h('div', { class: 'scroll-box', tabindex: '0', role: 'region', 'aria-label': c.netTitle });
    const nv = clear($('netView'));
    nv.appendChild(h('div', { class: 'side-by-side' }, [
      h('section', {}, [h('h2', {}, [`${t('count.rulesNet')} · ${n(model.net.dummies.length)}`]), rulesBox]),
      h('section', { class: 'min-net' }, [h('h2', {}, [`${c.netTitle} · ${n(res.value)}`]), minBox]),
    ]));
    nv.appendChild(h('p', { class: 'small count-explain' }, [c.explain]));
    G.pertView.render(rulesBox, Object.assign({}, pctx, { numbered: true }));
    G.pertView.render(minBox, { net: res.net, lay: minCache.lay, revealed: new Map(), step: null, lang: lang(), nota: state.nota,
      numFmt, name: `${model.name} · ${c.netTitle}`, criticalOn: false, numbered: true, emph: c.emph, idPrefix: 'pnl-pm' });
  }

  // ---------- Comparador de métodos (F2b, T017) ----------

  // Tarjetas de los métodos pedidos, guardadas por estructura: cambiar de idioma o de métodos visibles no recalcula.
  function cmpCards(project, methods) {
    const key = JSON.stringify(project.activities.map((a) => [a.id, project.succs[a.id]]));
    if (cmpCache.key !== key) cmpCache = { key, cards: new Map() };
    const missing = methods.filter((m) => m !== 'min' && !cmpCache.cards.has(m));
    if (missing.length) for (const c of CM.run(project, { methods: missing }).cards) cmpCache.cards.set(c.method, c);
    return methods.map((m) => (m === 'min' ? CM.run(project, { methods: ['min'] }).cards[0] : cmpCache.cards.get(m)));
  }

  function renderCompare() {
    const project = model.project;
    const want = CM.METHODS.filter((m) => state.ms.includes(m) || (state.pair && state.pair.includes(m)));
    const res = minResult();
    // Con el mínimo como intervalo, V se corrige con todos los métodos (criterio 19), no solo con los visibles.
    const methods = res && !res.exact ? CM.METHODS : want;
    let cmp = { project, cards: cmpCards(project, methods), min: null };
    if (res) cmp = CM.combine(cmp, res);
    $('boxHint').textContent = '';
    G.compareView.render($('cmpView'), {
      cmp, project, lang: lang(), nota: state.nota, numFmt, name: model.name, ms: state.ms, pair: state.pair,
      // F6g (G7): el caso tipo, con diferencias entre los métodos (salvo si ya es el que se compara).
      // (Revisión F2: con los métodos por defecto, con los que el caso tipo sí difiere.)
      tipoHref: state.ex === 'tipo' && !state.t ? null : U.encode(Object.assign({}, U.defaults(), { v: 'route', ex: 'tipo', graph: 'aoa', view: 'cmp', step: 0,
        lang: lang(), nota: state.nota, box: state.box })),
      onMethods: (ms) => dispatch({ type: 'methods', value: ms }),
      onPair: (pair) => dispatch({ type: 'pair', value: pair }),
      onLearn: (m) => openMethodLearn(m),
      onLearnTopic: (topic) => openLearn(topic),
      // «Ver paso a paso» del dibujo progresivo: el reproductor con su traza, desde el principio (T019).
      onStep: () => { dispatch({ type: 'set', key: 'view', value: 'net' }); dispatch({ type: 'set', key: 'm', value: 'prog' }); dispatch({ type: 'first' }); },
    });
    $('stage').classList.add('wide');
    $('unitLine').textContent = t('view.unitLine', { name: model.name, n: project.activities.length, unit: model.unit || '—' });
    $('btnNet').setAttribute('aria-pressed', 'false');
    $('btnSide').setAttribute('aria-pressed', 'false');
    $('btnSide').hidden = false;
    $('btnSide').disabled = !model.solution;
    $('btnMatrix').hidden = true;
    $('btnAon').setAttribute('aria-pressed', 'false');
    $('btnAoa').setAttribute('aria-pressed', 'true');
    $('btnAon').disabled = !model.solution;
  }

  // ---------- Reto de ficticias (F2b, T021) ----------

  const structKey = (project) => JSON.stringify(project.activities.map((a) => [a.id, project.succs[a.id]]));
  const isStart = (net) => !net.events.length && !net.dummies.length && net.arcs.every((a) => a.from === null && a.to === null);

  // El mínimo con el que se compara la red del alumno: el combinado del comparador (criterio 19), o null mientras se calcula.
  function combinedMin(project) {
    const res = minResult();
    if (!res) return null;
    return CM.combine({ project, cards: cmpCards(project, res.exact ? [] : CM.METHODS), min: null }, res).min;
  }

  // La red del alumno sale de la URL (sn) ajustada a la tabla; si el ajuste la cambia, la URL se corrige.
  function retoState(project) {
    const key = structKey(project);
    const want = JSON.stringify(state.sn || RT.start(project).net);
    if (!reto || reto.key !== key || JSON.stringify(reto.st.net) !== want) {
      if (reto && reto.key !== key) retoSol = null;
      reto = { key, st: RT.fromUrl(project, state.sn) };
      const sn = isStart(reto.st.net) ? null : reto.st.net;
      if (JSON.stringify(sn) !== JSON.stringify(state.sn)) { state = Object.assign({}, state, { sn }); writeHash(false); }
    }
    return reto.st;
  }

  function retoSolution(project, m) {
    if (m === 'min') {
      const min = combinedMin(project);
      return min ? { method: m, net: min.net, dummies: min.net.dummies.length, events: min.net.events.length } : { method: m, net: null };
    }
    const c = cmpCards(project, [m])[0];
    return { method: m, net: c.net, dummies: c.dummies, events: c.events };
  }

  function renderReto() {
    const project = model.project;
    // F3d (T010): un solo reto en la página (ids y marcadores): el de «Ejercicios» se vacía.
    const exBody = document.querySelector('#exView .xb-body');
    if (exBody) clear(exBody);
    let st = retoState(project);
    // Si se comprobó mientras se calculaba el mínimo, al tenerlo se completa la comparación.
    if (st.result && !st.result.min) {
      const min = combinedMin(project);
      if (min) { st = RT.check(st, project, min); reto.st = st; }
    }
    G.retoTable.render($('retoView'), {
      reto: st, project, lang: lang(), nota: state.nota, numFmt, name: model.name, methods: CM.METHODS,
      solution: retoSol ? retoSolution(project, retoSol) : null, solutionMethod: retoMethod,
      onOp: (op) => {
        const next = RT.apply(reto.st, op);
        if (next === reto.st) return false;
        reto.st = next;
        dispatch({ type: 'sn', value: isStart(next.net) ? null : next.net });
        return true;
      },
      onCheck: () => { reto.st = RT.check(reto.st, project, combinedMin(project)); render(); },
      onSolution: (m) => { retoSol = m; if (m) retoMethod = m; render(); },
      onRepaint: () => render(), live: $('retoLive'),
    });
    $('stage').classList.add('wide');
    $('unitLine').textContent = t('view.unitLine', { name: model.name, n: project.activities.length, unit: model.unit || '—' });
    $('btnNet').setAttribute('aria-pressed', 'false');
    $('btnSide').setAttribute('aria-pressed', 'false');
    $('btnSide').hidden = false;
    $('btnSide').disabled = !model.solution;
    $('btnMatrix').hidden = true;
    $('btnAon').setAttribute('aria-pressed', 'false');
    $('btnAoa').setAttribute('aria-pressed', 'true');
    $('btnAon').disabled = !model.solution;
  }

  // F3d (T009, AC12; tablero 88): el reto ROY del taller, con el controlador de ex-build (grupo xb), sin nota.
  let royW = null;
  function renderRoyReto() {
    if (!royW) royW = G.exBuild.workshop({ state: () => state, lang, dispatch, numFmt, announce: (x) => { if (x !== lastAnnounced) { $('live').textContent = x; lastAnnounced = x; } } });
    royW.draw($('royRetoView'), model.project, structKey(model.project));
    $('stage').classList.add('wide');
    $('unitLine').textContent = t('view.unitLine', { name: model.name, n: model.project.activities.length, unit: model.unit || '—' });
    for (const [id, on] of [['btnNet', 0], ['btnMatrix', 0], ['btnAon', 1], ['btnAoa', 0]]) $(id).setAttribute('aria-pressed', String(!!on));
    $('btnMatrix').hidden = false;
    $('btnSide').hidden = true;
    $('btnAon').disabled = false;
  }
  const leaveRoyReto = () => { if (royW) royW.leave($('royRetoView')); };

  // F6n: la línea «En el libro: …» de cada «Aprende más» (dom.bookLine, con core/booklinks).
  const bookLine = (key) => G.dom.bookLine(key, lang());
  function addBook(body, key) { const p = bookLine(key); if (p) body.appendChild(p); }

  // «Aprende más» de un método (AC17): qué hace, qué garantiza, cómo lo aplica el laboratorio y sus referencias.
  function openMethodLearn(m) {
    if (!READY.lr()) { need('lr').then(() => openMethodLearn(m), noop); return; }
    const LR = G.learn;
    const L = LR.methods[m];
    const body = clear($('learnBody'));
    $('learnTitle').textContent = L.title[lang()];
    addBook(body, `cmp-${m}`);
    L.what[lang()].forEach((p) => body.appendChild(h('p', {}, [p])));
    body.appendChild(h('h3', {}, [t('cmp.learnGuarantee')]));
    body.appendChild(h('p', {}, [L.guarantee[lang()]]));
    if (L.reading[lang()]) { body.appendChild(h('h3', {}, [t('cmp.learnReading')])); body.appendChild(h('p', {}, [L.reading[lang()]])); }
    body.appendChild(h('h3', {}, [t('learn.refs')]));
    body.appendChild(h('ul', {}, L.refs[lang()].map((r) => h('li', {}, [r]))));
    if (L.open && L.open !== state.ex) {
      const href = U.encode(Object.assign({}, state, { v: 'route', t: null, ex: L.open, step: 0, wi: null, graph: 'aoa', view: 'cmp', ms: U.METHODS.slice(), pair: null, min: 0 }));
      body.appendChild(h('p', {}, [h('a', { href, onclick: () => $('learnDialog').close() }, [t('cmp.learnOpen')])]));
    }
    const dlg = $('learnDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function renderSelInfo(info) {
    const box = clear($('selInfo'));
    box.hidden = !info;
    if (!info) return;
    box.appendChild(h('span', { class: 'tag' }, [info.title]));
    if (info.text) box.appendChild(h('p', {}, [info.text]));
    // F6f (B2, C2): las holguras ya reveladas de la actividad, cada una con su cálculo.
    if (info.floats) {
      box.appendChild(h('p', { class: 'sel-floats-head' }, [info.floatsHead]));
      box.appendChild(h('div', { class: 'formula sel-floats' }, info.floats.map((line) => h('div', {}, line.split(' = ').map((p, i, a) => h('span', { class: 'fseg' }, [i < a.length - 1 ? `${p} = ` : p]))))));
    }
    if (info.learn) box.appendChild(h('button', { type: 'button', class: 'ghost', onclick: () => openLearn(info.learn) }, [t('learn.button')]));
    box.appendChild(h('button', { type: 'button', class: 'ghost', onclick: () => toggleSel(selected) }, [t('sel.clear')]));
  }

  function predictLabel(rv) {
    if (rv.act != null) return `${I.notation(state.nota)[rv.field]}(${NR.nodeName(lang(), rv.act)})`;
    return `${rv.field === 'slack' ? t('pert.slackShort') : I.eventNotation(state.nota)[rv.field]}(${rv.event})`;
  }

  // D3 (plan P2): «Comprobar» en la ruta y el taller. En una pasada (predict.retries), el primer fallo no revela: guarda la
  // corrección y el diagnóstico y deja done en false, así que predicting() sigue ocultando caja, fórmula, resaltes y
  // duración (F7, H5). El segundo «Comprobar» revela, con los diagnósticos del segundo intento junto a la solución.
  function predCheck(step) {
    const result = PR.check(step, pred.answers);
    const retry = PR.retries(step);
    const wrong = [...result.values()].some((v) => v !== 'ok');
    const tr = trace();
    pred.step = state.step; pred.result = result;
    pred.diag = retry && wrong ? PR.diagnose(step, pred.answers, revealedMap(tr, Math.min(state.step, tr.length - 1), true)) : null;
    if (retry && wrong && !pred.tries) { pred.tries = 1; pred.focus = 'field'; } else { pred.done = true; pred.focus = 'check'; }
    render();
  }

  // F6g (G1): Intro en una casilla de número comprueba, como el botón (oninput ya guardó lo escrito).
  // (Revisión F5: un Intro mantenido no gasta el segundo intento.)
  const predEnter = (step) => (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!e.repeat) predCheck(step); } };

  // «Mostrar la solución»: revela el paso y deja como respuestas las correctas (revisión de D3, F11: un «Comprobar»
  // posterior corrige lo que se ve). El foco vuelve al botón (F10).
  function predShow(step) {
    Object.assign(pred, { step: state.step, done: true, result: null, diag: null, answers: PR.answersOf(step, numFmt), focus: 'show' });
    render();
  }

  function renderPredict(step, hide) {
    const box = clear($('predictBox'));
    const on = !!state.pred && PR.hasPrediction(step);
    box.hidden = !on;
    if (!on) return;
    if (step.rule) box.appendChild(ruleFields(step));
    if (step.kind === 'progAct') box.appendChild(progFields(step));
    if (step.kind === 'level') box.appendChild(levelFields(step));
    if (step.kind === 'critical' && step.acts) box.appendChild(critFields(step));
    const diag = pred.result && pred.diag;
    const fields = h('div', { class: diag && diag.size ? 'fields with-diag' : 'fields' });
    // F6f (B3): los textos de las holguras llevan la holgura, qué mira y las piezas de la fórmula en la notación activa.
    const N = I.notation(state.nota);
    const es = state.nota === 'es';
    const diagText = (code, rv) => NR.relabel(t(`predict.diag.${code}`, { d: numFmt(PR.stepDuration(step)),
      name: rv && rv.field ? (lang() === 'en' ? t(`floatName.${rv.field}`).toLowerCase() : t(`floatName.${rv.field}`)) : '',
      what: rv && rv.field ? t(`predict.diagWhat.${rv.field}`) : '', max: lang() === 'es' ? 'máx' : 'max',
      LFk: es ? 'fₖ*' : `${N.LF} ${lang() === 'es' ? 'de las predecesoras' : 'of the predecessors'}` }), state.nota);   // revisión F11
    // F6f (B3, C1): en las holguras, solo las casillas de las actividades del ejemplo (step.ask).
    const asked = step.ask ? step.ask.map((k) => step.reveals.find((rv) => PR.key(rv) === k)).filter(Boolean) : step.reveals;
    asked.forEach((rv, i) => {
      const key = PR.key(rv);
      const res = pred.result ? pred.result.get(key) : null;
      const shown = pred.done && !pred.result;
      const code = diag && diag.get(key);
      const dId = `predDiag${i}`;
      const input = h('input', { inputmode: 'decimal', 'aria-label': predictLabel(rv),
        value: shown ? numFmt(rv.value) : (pred.answers.get(key) || ''),
        'aria-invalid': res === 'wrong' ? 'true' : null, 'aria-describedby': code ? dId : null,
        class: res === 'ok' ? 'ok' : res === 'wrong' ? 'wrong' : '', oninput: (e) => { pred.answers.set(key, e.target.value); }, onkeydown: predEnter(step) });
      fields.appendChild(h('div', { class: 'field' }, [h('label', {}, [predictLabel(rv), input,
        res === 'ok' || res === 'wrong' ? h('span', { class: `mark ${res}` }, [res === 'ok' ? `✓ ${t('predict.ok')}` : `✗ ${t('predict.wrong')}`]) : null]),
      code ? h('p', { class: 'diag', id: dId }, [diagText(code, rv)]) : null]));
    });
    if (asked.length) box.appendChild(fields);
    box.appendChild(h('div', { class: 'row-wrap' }, [
      h('button', { type: 'button', class: 'ghost primary', onclick: () => predCheck(step) }, [t('predict.check')]),
      h('button', { type: 'button', class: 'ghost', onclick: () => predShow(step) }, [t('predict.show')]),
    ]));
    const sum = pred.result && PR.summary(pred.result);
    const again = pred.tries && !pred.done;
    if (sum) box.appendChild(h('p', { class: 'small', role: 'status' }, [t(sum.ok === 1 ? 'predict.summaryOne' : 'predict.summary', sum),
      again ? ' ' : null, again ? h('span', { class: 'retry' }, [t('predict.retry')]) : null]));
    else if (hide) box.appendChild(h('p', { class: 'muted small' }, [t('predict.hidden')]));
    // Al rehacer el panel, el foco no se pierde (revisión de D3, F4 y F10): tras el primer fallo, a la primera casilla que
    // no está bien (mal o vacía); tras revelar, al botón que se pulsó.
    if (pred.focus) {
      const target = pred.focus === 'field' ? box.querySelector('input:not(.ok)') || box.querySelector('input')
        : box.querySelectorAll('.row-wrap button')[pred.focus === 'show' ? 1 : 0];
      pred.focus = false;
      if (target) target.focus();
    }
  }

  // Paso de regla (AC8): una casilla por actividad y el número de ficticias que crea la regla.
  // Tras comprobar, cada casilla mal puesta dice si falta o sobra; «Mostrar» marca las correctas.
  function ruleFields(step) {
    const shown = pred.done && !pred.result;
    if (!pred.answers.has(PR.RULE_ACTS)) pred.answers.set(PR.RULE_ACTS, new Set());
    const chosen = pred.answers.get(PR.RULE_ACTS);
    const diff = pred.result ? PR.ruleDiff(step, pred.answers) : null;
    const res = pred.result ? pred.result.get(PR.RULE_COUNT) : null;
    const ids = model.project.activities.map((a) => a.id).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const acts = h('fieldset', { class: 'rule-acts' }, [h('legend', {}, [t('predict.ruleActs')]), ...ids.map((a) => {
      const mark = diff && (diff.missing.includes(a) ? 'missing' : diff.extra.includes(a) ? 'extra' : null);
      return h('label', { class: mark ? 'wrong' : '' }, [
        h('input', { type: 'checkbox', value: a, checked: shown ? step.rule.acts.includes(a) : chosen.has(a),
          onchange: (e) => { if (e.target.checked) chosen.add(a); else chosen.delete(a); } }),
        NR.nodeName(lang(), a),
        mark ? h('span', { class: 'mark wrong' }, [`✗ ${t(`predict.${mark}`)}`]) : null]);
    })]);
    const count = h('input', { inputmode: 'numeric', 'aria-label': t('predict.ruleCount'),
      value: shown ? String(step.rule.dummies.length) : (pred.answers.get(PR.RULE_COUNT) || ''),
      class: res === 'ok' ? 'ok' : res === 'wrong' ? 'wrong' : '', oninput: (e) => { pred.answers.set(PR.RULE_COUNT, e.target.value); }, onkeydown: predEnter(step) });
    const actsRes = pred.result ? pred.result.get(PR.RULE_ACTS) : null;
    return h('div', { class: 'rule-predict' }, [acts,
      actsRes === 'ok' ? h('p', { class: 'mark ok' }, [`✓ ${t('predict.ok')}`]) : null,
      h('label', { class: 'rule-count' }, [t('predict.ruleCount'), count,
        res === 'ok' || res === 'wrong' ? h('span', { class: `mark ${res}` }, [res === 'ok' ? `✓ ${t('predict.ok')}` : `✗ ${t('predict.wrong')}`]) : null])]);
  }

  // F6c (E2): paso de nivel. Las casillas son las actividades que aún no están dibujadas (nivel ≥ k); tras comprobar, cada
  // una mal puesta dice por qué: le falta una predecesora por dibujar, o ya tiene todas (o no tiene ninguna).
  function levelFields(step) {
    const shown = pred.done && !pred.result;
    if (!pred.answers.has(PR.LEVEL_ACTS)) pred.answers.set(PR.LEVEL_ACTS, new Set());
    const chosen = pred.answers.get(PR.LEVEL_ACTS);
    const lv = model.solution.levels;
    const preds = model.project.preds;
    const ids = model.project.activities.map((a) => a.id).filter((id) => lv.get(id) >= step.level).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const diff = pred.result && pred.result.get(PR.LEVEL_ACTS) === 'wrong' ? PR.levelDiff(step, pred.answers) : null;
    const nm = (id) => NR.nodeName(lang(), id);
    const why = [];
    if (diff) {
      for (const a of diff.missing) why.push((preds[a] || []).length ? t('predict.levelMissing', { act: nm(a), preds: I.list(lang(), preds[a].map(nm)) }) : t('predict.levelMissingFirst', { act: nm(a) }));
      for (const a of diff.extra) {
        const top = [...(preds[a] || [])].sort((x, y) => lv.get(y) - lv.get(x))[0];
        why.push(t('predict.levelEarly', { act: nm(a), pred: nm(top), k: lv.get(top) }));   // las casillas son de nivel ≥ k: lo que sobra va después
      }
    }
    const acts = h('fieldset', { class: 'rule-acts' }, [h('legend', {}, [t('predict.levelActs', { k: step.level })]), ...ids.map((a) => {
      const mark = diff && (diff.missing.includes(a) ? 'missing' : diff.extra.includes(a) ? 'extra' : null);
      return h('label', { class: mark ? 'wrong' : '' }, [
        h('input', { type: 'checkbox', value: a, checked: shown ? step.acts.includes(a) : chosen.has(a),
          onchange: (e) => { if (e.target.checked) chosen.add(a); else chosen.delete(a); } }),
        nm(a), mark ? h('span', { class: 'mark wrong' }, [`✗ ${t(`predict.${mark}`)}`]) : null]);
    })]);
    const res = pred.result ? pred.result.get(PR.LEVEL_ACTS) : null;
    return h('div', { class: 'rule-predict' }, [acts,
      res === 'ok' ? h('p', { class: 'mark ok' }, [`✓ ${t('predict.ok')}`]) : null,
      why.length ? h('ul', { class: 'small level-why' }, why.map((x) => h('li', {}, [x]))) : null]);
  }

  // F6f (B4): el camino crítico. Una casilla por actividad; tras comprobar, cada una mal puesta dice su holgura total.
  function critFields(step) {
    const shown = pred.done && !pred.result;
    if (!pred.answers.has(PR.CRIT_ACTS)) pred.answers.set(PR.CRIT_ACTS, new Set());
    const chosen = pred.answers.get(PR.CRIT_ACTS);
    const ids = model.project.activities.map((a) => a.id).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const diff = pred.result && pred.result.get(PR.CRIT_ACTS) === 'wrong' ? PR.critDiff(step, pred.answers) : null;
    const nm = (id) => NR.nodeName(lang(), id);
    const why = [];
    if (diff) {
      for (const a of diff.extra) why.push(t('predict.notCrit', { act: nm(a), v: numFmt(model.solution.floats[a].TF) }));
      for (const a of diff.missing) why.push(t('predict.missedCrit', { act: nm(a) }));
    }
    const acts = h('fieldset', { class: 'rule-acts' }, [h('legend', {}, [t('predict.critActs')]), ...ids.map((a) => {
      const mark = diff && (diff.missing.includes(a) ? 'missing' : diff.extra.includes(a) ? 'extra' : null);
      return h('label', { class: mark ? 'wrong' : '' }, [
        h('input', { type: 'checkbox', value: a, checked: shown ? step.acts.includes(a) : chosen.has(a),
          onchange: (e) => { if (e.target.checked) chosen.add(a); else chosen.delete(a); } }),
        nm(a), mark ? h('span', { class: 'mark wrong' }, [`✗ ${t(`predict.${mark}`)}`]) : null]);
    })]);
    const res = pred.result ? pred.result.get(PR.CRIT_ACTS) : null;
    return h('div', { class: 'rule-predict' }, [acts,
      res === 'ok' ? h('p', { class: 'mark ok' }, [`✓ ${t('predict.ok')}`]) : null,
      why.length ? h('ul', { class: 'small level-why' }, why.map((x) => h('li', {}, [x]))) : null]);
  }

  // Paso del dibujo progresivo (AC8): de qué suceso sale la actividad y, con varias precedentes, cuáles llevan
  // ficticia de dependencia. Tras comprobar, cada opción mal marcada dice si falta o sobra.
  function progFields(step) {
    const shown = pred.done && !pred.result;
    if (!pred.answers.has(PR.PROG_DUMMIES)) pred.answers.set(PR.PROG_DUMMIES, new Set());
    const chosen = pred.answers.get(PR.PROG_DUMMIES);
    const mark = (res) => (res === 'ok' || res === 'wrong' ? h('span', { class: `mark ${res}` }, [res === 'ok' ? `✓ ${t('predict.ok')}` : `✗ ${t('predict.wrong')}`]) : null);
    const startRes = pred.result ? pred.result.get(PR.PROG_START) : null;
    const name = `pnl-prog-start-${state.step}`;
    const start = h('fieldset', { class: 'rule-acts prog-start' }, [h('legend', {}, [t('predict.progStart', { act: step.act })]),
      ...PR.PROG_STARTS.map((v) => h('label', {}, [
        h('input', { type: 'radio', name, value: v, checked: shown ? step.prog.start === v : pred.answers.get(PR.PROG_START) === v,
          onchange: () => pred.answers.set(PR.PROG_START, v) }),
        t(`predict.progStarts.${v}`)])),
      mark(startRes)]);
    const out = h('div', { class: 'rule-predict' }, [start]);
    if (step.prog.preds.length > 1) {
      const want = step.prog.preds.filter((q) => q.how === 'dummy').map((q) => q.act);
      const diff = pred.result ? PR.progDiff(step, pred.answers) : null;
      out.appendChild(h('fieldset', { class: 'rule-acts' }, [h('legend', {}, [t('predict.progDummies')]),
        ...step.prog.preds.map((q) => {
          const m = diff && (diff.missing.includes(q.act) ? 'missing' : diff.extra.includes(q.act) ? 'extra' : null);
          return h('label', { class: m ? 'wrong' : '' }, [
            h('input', { type: 'checkbox', value: q.act, checked: shown ? want.includes(q.act) : chosen.has(q.act),
              onchange: (e) => { if (e.target.checked) chosen.add(q.act); else chosen.delete(q.act); } }),
            q.act, m ? h('span', { class: 'mark wrong' }, [`✗ ${t(`predict.${m}`)}`]) : null]);
        }),
        mark(pred.result ? pred.result.get(PR.PROG_DUMMIES) : null)]));
    }
    return out;
  }

  function renderWhatIf() {
    const box = clear($('whatIfBox'));
    box.hidden = !whatIfOpen;
    $('btnWhatIf').setAttribute('aria-expanded', String(whatIfOpen));
    if (!whatIfOpen) return;
    const acts = model.project.activities;
    const sel = h('select', {}, acts.map((a) => h('option', { value: a.id }, [a.id])));
    const inp = h('input', { type: 'number', min: '0', step: 'any', value: String(acts[0].d) });
    sel.addEventListener('change', () => { inp.value = String(acts.find((a) => a.id === sel.value).d); });
    box.appendChild(h('strong', { style: 'flex-basis:100%' }, [t('whatif.title')]));
    box.appendChild(h('label', {}, [t('whatif.activity'), sel]));
    box.appendChild(h('label', {}, [t('whatif.duration'), inp]));
    box.appendChild(h('button', { type: 'button', class: 'ghost', onclick: () => dispatch({ type: 'whatif', id: sel.value, d: inp.value === '' ? null : Number(inp.value) }) }, [t('whatif.apply')]));
    if (state.wi) {
      box.appendChild(h('button', { type: 'button', class: 'ghost', onclick: () => { for (const [id] of state.wi) dispatch({ type: 'whatif', id, d: null }); } }, [t('whatif.reset')]));
      box.appendChild(h('p', { class: 'small', style: 'flex-basis:100%;margin:0' }, [t('whatif.note', { d: numFmt(model.solution.duration), unit: NR.unitFor(lang(), model.solution.duration, model.unit), d0: numFmt(model.base.duration) })]));
    }
  }

  function renderLegend(isPert, implied) {
    const lg = clear($('legend'));
    const sw = (style, label) => h('span', {}, [h('span', { class: 'sw', style, 'aria-hidden': 'true' }), label]);
    lg.appendChild(sw('border:2.5px solid var(--accent);background:var(--accent-soft)', t('legend.active')));
    lg.appendChild(sw('height:0;border-top:3px solid var(--accent)', t('legend.chosen')));
    lg.appendChild(sw('height:0;border-top:2px dashed var(--accent)', t('legend.compared')));
    lg.appendChild(sw('border:2.5px solid var(--critical)', t('legend.critical')));
    if (isPert) {
      lg.appendChild(sw('height:0;border-top:2px dashed var(--edge)', t('legend.dummy')));
      lg.appendChild(sw('height:0;border-top:3px solid var(--select)', t('legend.rule')));
      if (implied) lg.appendChild(sw('height:0;border-top:3px dashed var(--select)', t('legend.implied')));
    }
  }

  // Con un tema (el de la regla de una ficticia seleccionada), «Aprende más» abre ese tema. Con { topic }, un
  // tema que no es de ningún paso (el del contador): su pseudocódigo es el de colocar la red.
  function openLearn(forTopic) {
    if (!READY.lr()) { need('lr').then(() => openLearn(forTopic), noop); return; }
    const LR = G.learn;
    const tr = trace();
    if (!tr) return;
    const cur = tr[Math.min(state.step, tr.length - 1)];
    const own = forTopic && typeof forTopic === 'object' ? forTopic.topic : null;
    // El tema de una regla vive en la traza PERT, también si se abre desde la red ROY.
    const kind = own ? 'placeEvents' : forTopic;   // F6f (A2): «colocar» empieza en placeEvents
    const ruleStep = typeof kind === 'string' && model.net ? model.net.trace.find((s) => s.kind === kind) : null;
    const graph = ruleStep ? 'aoa' : state.graph;
    const step = ruleStep || cur;
    const topic = own || LR.topicFor(step, state.view, graph);
    const body = clear($('learnBody'));
    $('learnTitle').textContent = own ? t('count.learnTitle')
      : NR.narrate(step, { lang: lang(), nota: state.nota, solution: model.solution, project: model.project, unit: model.unit, net: model.net }).title;
    addBook(body, topic);
    LR.topics[topic][lang()].forEach((p) => body.appendChild(h('p', {}, [p])));
    if (LR.schemes[topic]) renderScheme(body, LR.schemes[topic], topic);
    if (['table', 'build', 'succTable'].includes(topic)) { body.appendChild(h('h3', {}, [t('learn.history')])); body.appendChild(h('p', {}, [LR.history[lang()]])); }
    // F5f (T006): en el taller, con el Gantt, cómo se pasa a MS Project y ProjectLibre.
    if (topic === 'gantt' && state.v === 'work' && LR.xch) {
      const x = LR.xch[lang()];
      body.appendChild(h('h3', {}, [x.head]));
      x.paras.forEach((p) => body.appendChild(h('p', {}, [p])));
    }
    body.appendChild(h('h3', {}, [t('learn.pseudo')]));
    const on = new Set(LR.pseudoLines(step, graph));
    const code = graph === 'aoa' ? LR.pseudoPert : LR.pseudo;
    // F6c: en la ruta, solo las líneas del tramo (M1 y M3 en la ROY, M2 en la PERT); el resto, en los tramos siguientes.
    // (Revisión F6: un tema de la PERT abierto desde la ROY, o al revés, enseña su pseudocódigo entero.)
    const mod = moduleOf();
    const upto = (graph === 'aoa' ? (mod === 'm2' && LR.PSEUDO_UPTO.m2) : (['m1', 'm3'].includes(mod) && LR.PSEUDO_UPTO[mod])) || code[lang()].length;
    // F6g (G3): con las siglas de la notación elegida (las de actividad y, en la PERT, las de suceso).
    const EN = I.eventNotation(state.nota);
    const relab = (line) => NR.relabel(line, state.nota).replace(/\b(TE|TL)\b/g, (m) => EN[m]);
    body.appendChild(h('pre', { class: 'code', tabindex: '0', role: 'region', 'aria-label': t('learn.pseudo') }, code[lang()].slice(0, upto).map((line, i) => h('span', { class: on.has(i) ? 'on' : '' }, [relab(line)]))));
    if (upto < code[lang()].length) body.appendChild(h('p', { class: 'muted small' }, [t(graph === 'aoa' ? 'learn.laterPert' : mod === 'm1' ? 'learn.later' : 'learn.laterM4')]));
    body.appendChild(h('h3', {}, [t('learn.refs')]));
    body.appendChild(h('ul', {}, LR.refs[lang()].map((r) => h('li', {}, [r]))));
    const dlg = $('learnDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  // «Aprende más» de M5 y M6 (F4a, T012) y de M7 (F4b, T012): sus secciones y sus referencias, cargadas al abrirlo.
  // M7 trae su propio grupo (l7), para no cargar con M7 los textos de M5 y M6 ni al revés.
  function openUncLearn(topic) {
    const m7 = topic === 'm7';
    const LU = m7 ? G.learnM7 : G.learnUnc;
    if (!LU) { need(m7 ? 'l7' : 'ul').then(() => openUncLearn(topic), noop); return; }
    const c = LU[lang()][topic];
    const body = clear($('learnBody'));
    $('learnTitle').textContent = c.title;
    addBook(body, topic);
    for (const sec of c.sections) {
      body.appendChild(h('h3', {}, [sec.head]));
      sec.paras.forEach((p) => body.appendChild(h('p', {}, [p])));
    }
    body.appendChild(h('h3', {}, [t('learn.refs')]));
    body.appendChild(h('ul', {}, LU.refs[lang()].map((r) => h('li', {}, [r]))));
    const dlg = $('learnDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  // «Aprende más» de «Precedencias generalizadas» (F5a, T014): su grupo (gl) se carga al abrirlo.
  // «Aprende más» de coste–tiempo (F5b, T014): el mismo diálogo, con learn-ct (grupo cl).
  function openCtLearn() { openSectionsLearn('learnCt', 'cl', openCtLearn, 'ct'); }
  // «Aprende más» de recursos (F5c, T013): el mismo diálogo, con learn-rs (grupo rl).
  function openRsLearn() { openSectionsLearn('learnRs', 'rl', openRsLearn, 'rs'); }
  function openGprLearn() { openSectionsLearn('learnGpr', 'gl', openGprLearn, 'gpr'); }
  function openSectionsLearn(name, group, again, book) {
    const LG = G[name];
    if (!LG) { need(group).then(again, noop); return; }
    const c = LG[lang()];
    const body = clear($('learnBody'));
    $('learnTitle').textContent = c.title;
    addBook(body, book);
    for (const sec of c.sections) {
      body.appendChild(h('h3', {}, [sec.head]));
      sec.paras.forEach((p) => body.appendChild(h('p', {}, [p])));
    }
    // F5h (P7): una frase final, antes de las referencias (en «Desfases», que hay ejercicios con nota).
    if (c.after) body.appendChild(h('p', { id: 'learnAfter' }, [c.after]));
    body.appendChild(h('h3', {}, [t('learn.refs')]));
    body.appendChild(h('ul', {}, LG.refs[lang()].map((r) => h('li', {}, [r]))));
    const dlg = $('learnDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  // «Aprende más» de M0 (F2c, T018): precedencias inmediatas, transitivas y redundantes, depurar y leer el texto.
  function openM0Learn() { openTopicLearn('m0Narr.learnTitle', 'm0'); }
  // «Aprende más» de «Ejercicios» (F3a, T015; F3e, T012): el mismo diálogo, con la sección del tipo (learn-ex).
  function openExLearn(k) { need(`lx${k}`).then(() => G.learnEx.open(k, { need, lang: lang(), nota: state.nota, dlg: $('learnDialog'), body: clear($('learnBody')), title: $('learnTitle'), book: (x) => bookLine(`ex-${x}`) }), noop); }
  function openTopicLearn(titleKey, topic) {
    if (!READY.lr()) { need('lr').then(() => openTopicLearn(titleKey, topic), noop); return; }
    const LR = G.learn;
    const body = clear($('learnBody'));
    $('learnTitle').textContent = t(titleKey);
    addBook(body, topic);
    LR.topics[topic][lang()].forEach((p) => body.appendChild(h('p', {}, [p])));
    body.appendChild(h('h3', {}, [t('learn.refs')]));
    body.appendChild(h('ul', {}, LR.refs[lang()].map((r) => h('li', {}, [r]))));
    const dlg = $('learnDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  // Esquema de ejemplo de una regla de los conjuntos: tabla horizontal y dibujo, como en los apuntes del autor.
  function renderScheme(body, sc, key) {
    const LR = G.learn;
    const hl = new Set(sc.table.hl);
    const cell = (xs) => h('td', {}, xs.flatMap((x, i) => [i ? ', ' : null, hl.has(x) ? h('strong', { class: 'hl' }, [x]) : x]));
    const row = (key, cells, head) => h('tr', {}, [h('th', { scope: 'row' }, [t(key)]), ...cells.map((c) => (head ? h('td', {}, [h('strong', {}, [c])]) : cell(c)))]);
    const rows = [];
    if (sc.table.pre) rows.push(row('learn.schemePre', sc.table.pre.map((x) => [x])));
    rows.push(row('learn.schemeAct', sc.table.act, true));
    rows.push(row('learn.schemePost', sc.table.post));
    const pic = h('div', { class: 'scheme-pic' });
    body.appendChild(h('h3', {}, [t('learn.example')]));
    body.appendChild(h('figure', { class: 'scheme-box' }, [
      h('table', { class: 'data scheme-tab' }, [h('caption', { class: 'sr-only' }, [t('learn.schemeTable')]), h('tbody', {}, rows)]),
      pic,
      h('figcaption', { class: 'muted small' }, [LR.schemeCredit[lang()]]),
    ]));
    G.pertView.scheme(pic, sc, lang(), key);
  }

  // ---------- Reproductor y teclado ----------

  function stopPlay() { if (timer) { clearInterval(timer); timer = null; } }
  function togglePlay() {
    if (timer) { stopPlay(); render(); return; }
    timer = setInterval(() => {
      const tr = trace();
      const step = tr && tr[state.step];
      if (!step || state.step >= total() - 1 || predicting(step)) { stopPlay(); render(); return; }
      dispatch({ type: 'next' });
    }, 1800);
    render();
  }

  // Cambiar de red lleva al paso equivalente de la otra traza (plan §4).
  function switchGraph(value) {
    if (value === state.graph) return;
    const from = trace();
    const to = value === 'aoa' ? (model.net && model.net.trace) : (model.solution && model.solution.trace);
    if (!to) return;
    stopPlay();
    dispatch({ type: 'graph', value, step: from ? S.equivalentStep(from, Math.min(state.step, from.length - 1), to) : 0 });
  }

  function workRows(rows) {
    return rows.map((r) => ({ id: r.id, name: nameOf(r), duration: r.duration == null ? '' : String(r.duration), links: r.links }));
  }
  // La tabla del taller (o el ejemplo que muestra) con su forma, para las vistas sin tabla propia del taller en el modelo
  // («Duraciones inciertas»: «Partir del taller» y la pestaña «Taller»; revisión F4a, F1).
  function workSource() {
    if (state.t) return { rows: workRows(state.t), mode: state.mode };
    const ex = EX.get(state.ex) || EX.get('ej6');
    return { rows: workRows(ex.rows), mode: ex.mode };
  }

  function bind() {
    $('btnNext').addEventListener('click', () => dispatch({ type: 'next' }));
    $('btnPrev').addEventListener('click', () => dispatch({ type: 'prev' }));
    $('btnFirst').addEventListener('click', () => dispatch({ type: 'first' }));
    $('btnPlay').addEventListener('click', togglePlay);
    // «Red» y «Lado a lado» dejan la comparación con la red mínima.
    $('btnNet').addEventListener('click', () => { if (state.min) dispatch({ type: 'set', key: 'min', value: 0 }); dispatch({ type: 'set', key: 'view', value: 'net' }); });
    $('btnMatrix').addEventListener('click', () => dispatch({ type: 'set', key: 'view', value: 'matrix' }));
    $('btnRetoRoy').addEventListener('click', () => openView('reto'));
    $('btnSide').addEventListener('click', () => { if (state.min) dispatch({ type: 'set', key: 'min', value: 0 }); dispatch({ type: 'set', key: 'view', value: 'side' }); });
    $('btnCmp').addEventListener('click', openCompare);
    $('btnReto').addEventListener('click', () => openView('reto'));
    $('btnAon').addEventListener('click', () => switchGraph('aon'));
    $('btnAoa').addEventListener('click', () => switchGraph('aoa'));
    $('selLang').addEventListener('change', (e) => {
      // En M0, los subrayados pasan al otro idioma por los fragmentos del enunciado (F2c, AC17).
      if (state.v === 'm0') {
        const moved = G.m0.switchLang(state, lang(), e.target.value);
        dispatch({ type: 'set', key: 'lang', value: e.target.value }, { noHash: true });
        m0.langNotice(moved.dropped);
        dispatch({ type: 'marks', value: moved.marks }, { fullEditor: true });
        return;
      }
      dispatch({ type: 'set', key: 'lang', value: e.target.value });
    });
    $('selNota').addEventListener('change', (e) => dispatch({ type: 'set', key: 'nota', value: e.target.value }));
    if ($('notaNotice')) {
      $('notaNoticeEn').addEventListener('click', () => { notaNoticeOn = false; dispatch({ type: 'set', key: 'nota', value: 'en' }); });
      $('notaNoticeOk').addEventListener('click', () => { notaNoticeOn = false; notaNoticeRender(); });
    }
    $('selBox').addEventListener('change', (e) => dispatch({ type: 'set', key: 'box', value: e.target.value }));
    // Revisión de D3 (F11): quitar la predicción a mitad de un paso enseña su solución; ese paso queda revelado y, al volver
    // a activarla, no se puede seguir prediciendo (ni gastar el segundo intento) con la solución ya vista.
    $('chkPredict').addEventListener('change', (e) => {
      const tr = trace();
      // Como «Mostrar la solución»: las respuestas pasan a ser las correctas (ronda 2, N1).
      const st = tr && tr[state.step];
      if (!e.target.checked && st && predicting(st)) Object.assign(pred, { step: state.step, done: true, result: null, diag: null, answers: PR.answersOf(st, numFmt) });
      dispatch({ type: 'set', key: 'pred', value: e.target.checked ? 1 : 0 });
    });
    $('btnTable').addEventListener('click', () => { tableOpen = !tableOpen; render(); });
    $('btnWhatIf').addEventListener('click', () => { whatIfOpen = !whatIfOpen; render(); });
    $('btnLearn').addEventListener('click', () => (prog() ? openMethodLearn('prog') : openLearn()));
    $('btnLearnClose').addEventListener('click', () => $('learnDialog').close());
    // F2c, T020 (P10): la pestaña de M0 abre practicar con el enunciado de antes (o Electrona) y su tabla vacía.
    $('navM0').addEventListener('click', (e) => { e.preventDefault(); toM0(); });
    $('navEx').addEventListener('click', (e) => { e.preventDefault(); toEx(); });
    $('navUnc').addEventListener('click', (e) => { e.preventDefault(); toUnc(); });
    // La pestaña, pulsada desde coste–tiempo o recursos, no cambia de extensión.
    $('navGpr').addEventListener('click', (e) => { e.preventDefault(); if (state.v !== 'ct' && state.v !== 'rs') toGpr(); });
    $('navRoute').addEventListener('click', (e) => { e.preventDefault(); stopPlay(); dispatch({ type: 'example', id: state.ex || 'ej6' }, { noHash: state.v === 'm0' }); dispatch({ type: 'route' }); });
    $('navWork').addEventListener('click', (e) => { e.preventDefault(); stopPlay(); if (state.v !== 'work') dispatch(Object.assign({ type: 'work' }, model.rows ? { rows: workRows(model.rows), mode: model.mode } : workSource())); });
    // F4a (T013): el desplegable «Ajustes» se cierra con Esc (el foco vuelve a su botón) y al pulsar fuera de él.
    const settings = $('settings');
    settings.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !settings.open) return;
      e.stopPropagation();
      settings.open = false;
      settings.querySelector('summary').focus();
    });
    document.addEventListener('pointerdown', (e) => { if (settings.open && !settings.contains(e.target)) settings.open = false; });
    // F6e (D6): Esc sale del modo proyección; salir de la pantalla completa del navegador, también.
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && projecting && !$('learnDialog').open) { e.preventDefault(); exitProject(); }
    });
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement) { if (projecting) projFs = true; else if (document.exitFullscreen) document.exitFullscreen().catch(noop); return; }
      if (projecting && projFs) exitProject();
    });
    $('btnProject').addEventListener('click', () => enterProject());
    $('btnProjExit').addEventListener('click', () => exitProject());
    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      const m0Route = state.v === 'm0' && state.mm === 'route';
      // F4a (T011): el paso a paso de «Duraciones inciertas» usa el reproductor de la página con su propia botonera.
      const uncRoute = state.v === 'unc' && !!trace();
      // F5a (T011): el paso a paso de «Precedencias generalizadas» va del paso 1 en adelante (el 0 es la tabla); sin reproducir.
      const gprWalk = (state.v === 'gpr' || state.v === 'ct' || state.v === 'rs') && state.step > 0 && !!trace();
      if (['input', 'select', 'textarea'].includes(tag) || $('learnDialog').open || ($('stage').hidden && !m0Route && !uncRoute && !gprWalk) || !$('cmpView').hidden || !$('retoView').hidden || !$('royRetoView').hidden) return;
      // El texto en modo «Subrayar» y la matriz de M0 usan las flechas para moverse (F2c, plan §0).
      if (e.target.closest && e.target.closest('[data-own-keys]')) return;
      if ((tag === 'button' || tag === 'summary') && (e.key === ' ' || e.key === 'Enter')) return;   // «Ajustes» es un summary (F4a, T013)
      // F5b (T012): el paso a paso de coste–tiempo, como el de «Desfases»; se predice todo lo que lleva el paso (también en
      // los recursos, F5c T012).
      const nextOff = gprWalk ? state.step >= total() - 1 || predicting(state.v === 'gpr' ? G.gprTab.askedStep(trace()[state.step]) : trace()[state.step])
        : uncRoute ? state.step >= total() - 1 || predicting(trace()[state.step]) : $('btnNext').disabled;
      if (e.key === 'ArrowRight' && !nextOff) { e.preventDefault(); dispatch({ type: 'next' }); }
      else if (e.key === 'ArrowLeft' && !(gprWalk && state.step <= 1)) { e.preventDefault(); dispatch({ type: 'prev' }); }
      else if (e.key === 'Home') { e.preventDefault(); dispatch(gprWalk ? { type: 'go', n: 1 } : { type: 'first' }); }
      else if (e.key === ' ' && !uncRoute && !gprWalk) { e.preventDefault(); togglePlay(); }
    });
    // Revisión F9: al seguir un enlace de la barra de itinerario o de los recuadros (#endM2, #nextPert), la página se rehace;
    // el foco pasa al contenido, en lugar de quedarse en body.
    // (Ronda 2: también el de M5; y no con Ctrl, Cmd, Mayús o Alt, ni con otro botón, que abren otra pestaña.)
    document.addEventListener('click', (e) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (e.target.closest && e.target.closest('#itBar a[href^="#"], #endM2 a, #nextPert a, #nextUnc a')) navFocus = true;
    });
    window.addEventListener('hashchange', () => {
      if (toMoodle()) return;
      if (location.hash === U.encode(state)) return;
      const groups = groupsOf(location.hash).filter((g) => g && !READY[g]());
      if (groups.length) { needAll(groups).then(() => window.dispatchEvent(new Event('hashchange')), noop); return; }
      // Otro ejemplo u otra tabla: la selección era de la red anterior (revisión de cierre, F4).
      const before = state;
      load();
      if (['t', 'ex', 'mode'].some((k) => JSON.stringify(before[k]) !== JSON.stringify(state[k]))) selected = null;
      render({ fullEditor: true });
      if (navFocus) { navFocus = false; $('main').focus({ preventScroll: true }); }
    });
  }

  // F3e (T017, P2): el exportador está en moodle.html. Un enlace cpm.html#v=moodle (de antes, de un banco importado o
  // escrito a mano) lleva allí con la misma consulta y el mismo «#»; replace no deja v=moodle en el historial.
  function toMoodle() {
    if (U.decode(location.hash).state.v !== 'moodle') return false;
    location.replace(`moodle.html${location.search}${location.hash}`);
    return true;
  }

  function load() {
    const { state: s, warning } = U.decode(location.hash);
    const q = new URLSearchParams(location.search).get('lang');
    if (!s.lang) s.lang = q === 'en' || q === 'es' ? q : ((navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'es');
    U.langNota(s, location.hash);
    // F2c, T022: el enlace con la solución de un enunciado propio se abre con la tabla y los subrayados del docente.
    state = G.m0 ? G.m0.openSolution(s) : s;
    // «Ejercicios» sin semilla: la interfaz elige una (nunca el núcleo, plan §0) y se escribe con replaceState.
    // T056 (10): con la versión actual del generador, como un ejercicio nuevo del store: así el enlace copiado nada más
    // abrir ya lleva gv.
    if (state.v === 'ex' && !state.sd) state = Object.assign({}, state, { sd: newSeed(), gv: U.GEN_VERSION }, state.xk === 'lag' ? { lgv: U.LAG_GEN_VERSION } : {});
    // F3c: un enunciado al azar sin semilla también la recibe de la interfaz, con la versión actual del generador.
    if (state.v === 'm0' && state.st === 'gen' && !state.sd && G.stmtgen) {
      state = Object.assign({}, state, { sd: G.m0.genSeed(newSeed(), state.lv, state.cx), sv: G.stmtgen.VERSION });
    }
    // Y si la semilla del enlace no da enunciado, la siguiente que lo dé (spec, Behaviour; revisión de la F3c, F7).
    if (state.v === 'm0' && state.st === 'gen' && state.sd && G.stmtgen) state = G.m0.genFix(state);
    compute();
    fitGraph();
    // F6c (E2): un enlace de la ruta ROY o del taller de antes de los pasos de nivel (sin rl y con un paso ≥ 1) se lleva al
    // mismo paso de ahora, sumando los niveles de su proyecto.
    const rl = new URLSearchParams(location.hash.replace(/^#/, '')).get('rl');
    const routeLike = !state.v || state.v === 'route' || state.v === 'work';
    const old = routeLike && state.graph !== 'aoa' && state.step >= 1 && rl !== '1' && rl !== '2';
    const tr0 = old ? trace() : null;
    if (tr0) state = Object.assign({}, state, { step: state.step + tr0.filter((x) => x.kind === 'level').length });
    // F6f (A4): un enlace de la ruta PERT por reglas de antes de colocar en dos pasos (sin rl=2) con un paso ≥ 4 se lleva al
    // mismo paso de ahora: el antiguo «Colocar» (4) es «Colocar las actividades» (5), la red completa como antes.
    if (routeLike && state.graph === 'aoa' && state.m !== 'prog' && state.step >= 4 && rl !== '2') state = Object.assign({}, state, { step: state.step + 1 });
    state = S.reduce(state, { type: 'go', n: state.step }, total());
    resetPred();
    const banner = $('urlWarning');
    banner.hidden = !warning;
    if (warning) banner.textContent = I.t(state.lang, warning === 'structureOnly' ? 'app.structureOnlyWarning' : 'app.urlWarning');
    notaNoticeCheck();
  }

  // F6s (R3): la primera vez que el laboratorio abre en español sin notación en el enlace (la portada, un enlace escrito
  // a mano), un aviso dice que el libro usa la anglosajona. Se recuerda en el navegador; sin localStorage sale cada vez.
  const NOTA_KEY = 'pnl-aviso-notacion';
  let notaNoticeOn = false;
  function notaNoticeCheck() {
    if (/(^#?|&)nota=(es|en)(&|$)/.test(location.hash) || state.lang !== 'es' || state.nota !== 'es') return;
    let seen = null;
    try { seen = localStorage.getItem(NOTA_KEY); localStorage.setItem(NOTA_KEY, '1'); } catch { /* Sin almacenamiento, el aviso sale. */ }
    if (seen) return;
    notaNoticeOn = true;
    notaNoticeRender();
  }
  function notaNoticeRender() {
    const box = $('notaNotice');
    if (!box) return;
    if (notaNoticeOn && (lang() !== 'es' || state.nota !== 'es')) notaNoticeOn = false;
    box.hidden = !notaNoticeOn;
    if (!notaNoticeOn) return;
    $('notaNoticeText').textContent = t('app.notaNotice');
    $('notaNoticeEn').textContent = t('app.notaNoticeEn');
    $('notaNoticeOk').textContent = t('app.notaNoticeOk');
  }

  // Semilla nueva con crypto.getRandomValues (file:// y GitHub Pages); si faltara, con la hora (fuera del núcleo).
  function newSeed() {
    const c = window.crypto;
    if (c && c.getRandomValues) return 1 + (c.getRandomValues(new Uint32Array(1))[0] % 999999);
    return 1 + (Date.now() % 999999);
  }

  function ensureControllers() {
    if (G.m0 && !m0) createM0();
    if (G.ex && !exc) {
      exc = G.ex.create($('exView'), {
        state: () => state, lang, dispatch, newSeed, need,
        // «Ver la solución paso a paso» (AC12): la ruta (o los sucesos) con la misma tabla, con entrada en el historial.
        open: (s) => { stopPlay(); dispatch({ type: 'open', v: s.v, graph: s.graph, rows: s.rows, mode: s.mode }, { push: true }); window.scrollTo(0, 0); },
        announce: (text) => { if (text !== lastAnnounced) { $('live').textContent = text; lastAnnounced = text; } },
        learn: openExLearn,
      });
      G.ex.state = () => exc.debug();
    }
    if (G.unc && !uncc) {
      uncc = G.unc.create($('uncView'), {
        state: () => state, lang, dispatch, newSeed, need,
        // Paso a paso (T011): la predicción de la página, como en la ruta de M0.
        pred: () => pred, predicting,
        predCheck: (step) => { pred.result = PR.check(step, pred.answers); pred.step = state.step; pred.done = true; render(); },
        predShow: () => { pred.step = state.step; pred.done = true; pred.result = null; render(); },
        // «Partir del taller»: la tabla del taller (o el ejemplo que muestra) con su forma; a = m = b = la duración.
        learn: openUncLearn,
        workRows: workSource,
        announce: (text) => { if (text !== lastAnnounced) { $('live').textContent = text; lastAnnounced = text; } },
      });
      G.unc.state = () => uncc.debug();
    }
    if (G.gprTab && !gprc) {
      gprc = G.gprTab.create($('gprView'), {
        state: () => state, lang, dispatch,
        // «Partir del taller» (AC7): la tabla del taller (o el ejemplo que muestra) con su forma.
        workRows: workSource,
        // Paso a paso (T011): la predicción de la página, como en «Duraciones inciertas»; se corrige solo lo que se pregunta.
        pred: () => pred, predicting,
        predCheck: (step) => { pred.result = PR.check(step, pred.answers); pred.step = state.step; pred.done = true; render(); },
        predShow: () => { pred.step = state.step; pred.done = true; pred.result = null; render(); },
        learn: openGprLearn,
        ext: extSwitch,
        announce: (text) => { if (text !== lastAnnounced) { $('live').textContent = text; lastAnnounced = text; } },
      });
      G.gprTab.state = () => gprc.debug();
    }
    if (G.ctTab && !ctc) {
      ctc = G.ctTab.create($('ctView'), {
        state: () => state, lang, dispatch,
        // «Partir del taller» (AC9): la tabla del taller (o el ejemplo que muestra) con su forma.
        workRows: workSource,
        learn: openCtLearn,
        ext: extSwitch,
        // Paso a paso (T012): la predicción de la página, como en «Desfases».
        pred: () => pred, predicting,
        predCheck: (step) => { pred.result = PR.check(step, pred.answers); pred.step = state.step; pred.done = true; render(); },
        predShow: () => { pred.step = state.step; pred.done = true; pred.result = null; render(); },
        announce: (text) => { if (text !== lastAnnounced) { $('live').textContent = text; lastAnnounced = text; } },
      });
      G.ctTab.state = () => ctc.debug();
    }
    if (G.rsTab && !rsc) {
      rsc = G.rsTab.create($('rsView'), {
        state: () => state, lang, dispatch,
        // «Partir del taller» (AC9): la tabla del taller (o el ejemplo que muestra) con su forma.
        workRows: workSource,
        ext: extSwitch,
        learn: openRsLearn,
        // Paso a paso (T012): la predicción de la página, como en coste–tiempo.
        pred: () => pred, predicting,
        predCheck: (step) => { pred.result = PR.check(step, pred.answers); pred.step = state.step; pred.done = true; render(); },
        // Revisión F21 (F5e): «Mostrar la solución» deja las respuestas correctas, como en la ruta y el taller.
        predShow: (step) => { pred.step = state.step; pred.done = true; pred.result = null; if (step) pred.answers = PR.answersOf(step, numFmt); render(); },
        announce: (text) => { if (text !== lastAnnounced) { $('live').textContent = text; lastAnnounced = text; } },
      });
      G.rsTab.state = () => rsc.debug();
    }
  }

  function createM0() {
    m0 = G.m0.create($('m0View'), {
      state: () => state, lang, dispatch, newSeed, need,
      // La tabla depurada se abre en M1, M2 o el taller con una entrada nueva en el historial: «Atrás» vuelve a M0.
      open: (where, rows, mode) => { stopPlay(); const s = G.m0.openState(state, where, rows, mode); dispatch({ type: 'open', v: s.v, graph: s.graph, rows, mode }); window.scrollTo(0, 0); },
      // Ruta paso a paso (T018): el reproductor y la predicción son los de la página.
      pred: () => pred, predicting,
      predCheck: (step) => { pred.result = PR.check(step, pred.answers); pred.step = state.step; pred.done = true; render(); },
      predShow: () => { pred.step = state.step; pred.done = true; pred.result = null; render(); },
      togglePlay, playing: () => !!timer, stop: stopPlay,
      announce: (text) => { if (text !== lastAnnounced) { $('live').textContent = text; lastAnnounced = text; } },
      learn: openM0Learn,
      // F6e (D6): proyectar M0 en «Ruta paso a paso».
      project: () => enterProject(), unproject: () => exitProject(), projecting: () => projecting,
    });
    G.m0.state = () => m0.debug();
  }

  function init() {
    ensureControllers();
    editor = G.editor.create($('workshop'), {
      state: () => state, lang, dispatch,
      loadExample: (id) => { const ex = EX.get(id); dispatch({ type: 'work', rows: workRows(ex.rows), mode: ex.mode }); },
      switchMode: (mode) => {
        // Si la tabla es válida se convierte a la otra forma; si no, solo cambia cómo se leen las precedencias.
        const rows = model.project ? workRows(P.toRows(model.project, mode)) : state.t;
        dispatch({ type: 'work', rows, mode });
      },
      toggleComputed: (v) => { showComputed = v; render(); },
      toM0,
      // «Tabla al azar» (F3a, T013): semilla nueva de la interfaz, tabla del generador en la forma elegida y entrada en el
      // historial («Atrás» recupera la anterior). La tabla va en t, como siempre, sin semilla.
      random: (level) => {
        const rows = G.editor.randomRows(newSeed(), level, state.mode);
        dispatch({ type: 'work', rows, mode: state.mode }, { push: true });
        return rows;
      },
      goStage: (where) => {
        // «Comparar métodos» (T024) y «Reto de ficticias» (T026) se abren sobre la red PERT de la tabla.
        if (where === 'cmp' || where === 'reto') {
          if (!pert()) dispatch({ type: 'graph', value: 'aoa', step: 0 });
          openView(where);
          $('stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        const n = where === 'critical' ? trace().findIndex((s) => s.kind === 'critical') : 0;
        dispatch({ type: 'go', n });
        $('stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    });
    load();
    writeHash(false);
    bind();
    render({ fullEditor: true });
  }

  function start() {
    init();
    G.app = { state: () => Object.assign({ sel: selected }, state), step: () => { const tr = trace(); return tr ? tr[state.step] : null; }, go: (n) => dispatch({ type: 'go', n }), model: () => model,
      // Las respuestas de la predicción de la página (revisión F21 de la F5e: «Mostrar la solución» deja las correctas).
      answers: () => Object.fromEntries([...pred.answers].map(([k, v]) => [k, v instanceof Set ? [...v] : v])),
      reto: () => (reto ? { net: reto.st.net, result: reto.st.result, solution: retoSol } : null),
      royReto: () => (royW ? royW.debug($('royRetoView')) : null) };
  }
  if (!toMoodle()) needAll(groupsOf(location.hash)).then(start, start);
})();
