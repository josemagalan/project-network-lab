/*
 * predict — corrección del modo predicción (spec AC7). check(step, answers) compara cada valor del
 * paso con lo que dice core/cpm, redondeando ambos a 2 decimales con el MISMO redondeo con que la
 * pantalla los muestra (narrate.fmt), para no rechazar el número que se ve; acepta coma o punto decimal.
 * No calcula nada por su cuenta: la solución es la de la traza.
 * En los pasos de regla de la red PERT (F2a, AC8) se corrigen dos campos: las actividades a las que
 * se aplica la regla (RULE_ACTS, un conjunto que debe ser exactamente step.rule.acts; vacío si la
 * regla no se aplica) y el número de ficticias que crea (RULE_COUNT, un entero).
 * En los pasos de actividad del dibujo progresivo (F2b, AC8): de qué suceso sale (PROG_START, uno de PROG_STARTS)
 * y, si tiene varias precedentes, cuáles necesitan una ficticia de dependencia (PROG_DUMMIES, un conjunto).
 * En los fragmentos de la ruta paso a paso de M0 (F2c, AC10), qué precedencias da (M0_GIVES, un conjunto de «A>D»,
 * «none» y «redundant»): el conjunto exacto de step.answer.edges; «ninguna» si no da; «redundante» (con o sin sus
 * precedencias) si ya las implican las que hay.
 * En el paso a paso de la F4a (P10), un valor puede llevar alternativa (rv.alt: la P, la z o el plazo «de tabla»): vale
 * cualquiera de las dos, con el mismo redondeo.
 * En «Réplica a réplica» de M7 (F4b, T011), el camino crítico de la réplica (M7_PATH): uno de los críticos (rv.ok).
 * En las precedencias generalizadas (F5a T014, A6), la clase de una actividad crítica (GPR_CLS): una de las seis de Valls y
 * Lino (GPR_CLASSES), igual que la del núcleo.
 * En la compresión coste–tiempo (F5b T012, `analyze` B3), el conjunto de actividades que se acortan en el paso (CT_SET, un
 * conjunto): vale cualquiera que corte todos los caminos críticos al coste mínimo, según core/crash.setCheck con los datos
 * del paso (rv.check). Un valor sin actividad ni suceso (ct.set, ct.cost) tiene por clave su campo.
 * En los recursos (F5c T012, P9, `analyze` C4), con los datos del paso (rv.check) y core/resource: qué actividad elige la
 * regla en el esquema serie (RS_PICK; vale una empatada, pickCheck), cuándo empieza (RS_START, un entero; en Burgess, uno
 * de los de menor suma de cuadrados, startCheck) y qué actividades empiezan en un instante del paralelo (RS_SET, un
 * conjunto; setCheck).
 * En las pasadas de la red ROY (ES, EF, LF, LS) y de la PERT (TE, TL), D3 (T001): retries(step) dice si el paso admite un
 * segundo intento, y diagnose(step, answers, prior) qué error típico explica cada número mal escrito (cap. 5 del libro,
 * «Errores frecuentes»), con los datos del paso (step.formula.terms) y lo ya revelado en los anteriores (prior).
 */
(function (root) {
  'use strict';

  // Igual que narrate.fmt, sin depender del idioma: Intl redondea sobre la representación decimal del número.
  const r2 = (x) => Number(x).toLocaleString('en-GB', { maximumFractionDigits: 2, useGrouping: false });

  function parseAnswer(v) {
    const s = String(v == null ? '' : v).trim().replace(',', '.').replace(/^[−–]/, '-'); // también con el signo menos (T056)
    if (!s) return null;
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }

  // Valores de actividad (A.ES) o de suceso de la red PERT (3.TE): ningún campo se repite entre los dos.
  const key = (rv) => (rv.act == null && rv.event == null ? rv.field : `${rv.act != null ? rv.act : rv.event}.${rv.field}`);

  const RULE_ACTS = 'rule.acts';
  const RULE_COUNT = 'rule.count';
  const PROG_START = 'prog.start';
  const PROG_DUMMIES = 'prog.dummies';
  const PROG_STARTS = ['initial', 'pred', 'existing', 'new'];
  const M0_GIVES = 'm0.gives';
  // F4b (T011): el camino crítico de una réplica de M7, elegido entre los de la lista; con empates vale cualquiera (rv.ok).
  const M7_PATH = 'm7.path';
  // F5a (T014): la clase de Valls y Lino de una actividad crítica, elegida entre las seis.
  const GPR_CLS = 'gpr.cls';
  const GPR_CLASSES = ['normal', 'reverse', 'neutral', 'bicritical', 'incNormal', 'decReverse'];
  // F5b (T012): el conjunto que se acorta en un paso de la compresión; lo corrige core/crash (grupo ct, ya cargado).
  const CT_SET = 'ct.set';
  const crash = () => root.PNL.crash || (typeof module !== 'undefined' && module.exports ? require('./core/crash.js') : null);
  // F5c (T012): las tres preguntas de los recursos; las corrige core/resource (grupo rs, ya cargado).
  const RS_PICK = 'rs.pick';
  const RS_START = 'rs.start';
  const RS_SET = 'rs.set';
  const resource = () => root.PNL.resource || (typeof module !== 'undefined' && module.exports ? require('./core/resource.js') : null);
  const byId = (a, b) => a.localeCompare(b, 'en', { numeric: true });
  // F5e (plan P7): la cadena de los colchones y la actividad de la cadena delante de la que va un colchón de alimentación.
  const BF_CHAIN = 'bf.chain';
  const BF_AT = 'bf.at';
  const topo = () => root.PNL.topo || (typeof module !== 'undefined' && module.exports ? require('./core/topo.js') : null);

  // Qué precedentes marcadas sobran y cuáles faltan respecto a las que llevan ficticia de dependencia.
  function progDiff(step, answers) {
    const given = new Set(answers.get(PROG_DUMMIES) || []);
    const want = new Set(step.prog.preds.filter((x) => x.how === 'dummy').map((x) => x.act));
    return { missing: [...want].filter((a) => !given.has(a)).sort(byId), extra: [...given].filter((a) => !want.has(a)).sort(byId) };
  }

  // F6c (E2): en un paso de nivel, qué actividades marcadas sobran y cuáles faltan respecto a las del nivel.
  const LEVEL_ACTS = 'level.acts';
  function levelDiff(step, answers) {
    const given = new Set(answers.get(LEVEL_ACTS) || []);
    const want = new Set(step.acts);
    return { missing: [...want].filter((a) => !given.has(a)).sort(byId), extra: [...given].filter((a) => !want.has(a)).sort(byId) };
  }

  // F6f (B4): en el paso del camino crítico, qué actividades marcadas sobran y cuáles faltan respecto a las críticas.
  const CRIT_ACTS = 'crit.acts';
  function critDiff(step, answers) {
    const given = new Set(answers.get(CRIT_ACTS) || []);
    const want = new Set(step.acts);
    return { missing: [...want].filter((a) => !given.has(a)).sort(byId), extra: [...given].filter((a) => !want.has(a)).sort(byId) };
  }

  // Qué actividades marcadas sobran y cuáles faltan respecto a la regla, ordenadas.
  function ruleDiff(step, answers) {
    const given = new Set(answers.get(RULE_ACTS) || []);
    const want = new Set(step.rule.acts);
    return { missing: [...want].filter((a) => !given.has(a)).sort(byId), extra: [...given].filter((a) => !want.has(a)).sort(byId) };
  }

  // Qué precedencias marcadas faltan o sobran, y si «ninguna» o «redundante» están mal puestas (o mal quitadas).
  function m0Diff(step, answers) {
    const given = new Set(answers.get(M0_GIVES) || []);
    const a = step.answer;
    const want = new Set(a.edges.map((e) => `${e[0]}>${e[1]}`));
    const edges = [...given].filter((x) => x.includes('>'));
    const red = a.kind === 'redundant';
    return {
      missing: red && !edges.length ? [] : [...want].filter((x) => !given.has(x)).sort(),
      extra: edges.filter((x) => !want.has(x)).sort(),
      none: given.has('none') !== (a.kind === 'none'),
      redundant: given.has('redundant') !== red,
    };
  }

  function check(step, answers) {
    const out = new Map();
    if (step.kind === 'm0Frag') {
      if (!step.fields) return out;
      const given = answers.get(M0_GIVES);
      if (!given || !given.size) { out.set(M0_GIVES, 'empty'); return out; }
      const d = m0Diff(step, answers);
      out.set(M0_GIVES, d.missing.length || d.extra.length || d.none || d.redundant ? 'wrong' : 'ok');
      return out;
    }
    if (step.kind === 'level') {
      const given = answers.get(LEVEL_ACTS);
      if (!given || !given.size) { out.set(LEVEL_ACTS, 'empty'); return out; }
      const d = levelDiff(step, answers);
      out.set(LEVEL_ACTS, d.missing.length || d.extra.length ? 'wrong' : 'ok');
      return out;
    }
    if (step.kind === 'critical') {
      const given = answers.get(CRIT_ACTS);
      if (!given || !given.size) { out.set(CRIT_ACTS, 'empty'); return out; }
      const d = critDiff(step, answers);
      out.set(CRIT_ACTS, d.missing.length || d.extra.length ? 'wrong' : 'ok');
      return out;
    }
    if (step.kind === 'progAct') {
      const st = answers.get(PROG_START);
      out.set(PROG_START, st == null || st === '' ? 'empty' : (st === step.prog.start ? 'ok' : 'wrong'));
      if (step.prog.preds.length > 1) {
        const d = progDiff(step, answers);
        out.set(PROG_DUMMIES, d.missing.length || d.extra.length ? 'wrong' : 'ok');
      }
      return out;
    }
    if (step.rule) {
      const d = ruleDiff(step, answers);
      out.set(RULE_ACTS, d.missing.length || d.extra.length ? 'wrong' : 'ok');
      const c = parseAnswer(answers.get(RULE_COUNT));
      out.set(RULE_COUNT, c === null ? 'empty' : (c === step.rule.dummies.length ? 'ok' : 'wrong'));
    }
    for (const rv of step.reveals) {
      // F6f (B3, C1): en las holguras solo se preguntan las actividades del ejemplo (step.ask); las demás se revelan.
      if (step.ask && !step.ask.includes(key(rv))) continue;
      if (rv.field === GPR_CLS) {
        const given = answers.get(key(rv));
        out.set(key(rv), given == null || given === '' ? 'empty' : (given === rv.value ? 'ok' : 'wrong'));
        continue;
      }
      if (rv.field === CT_SET) {
        const given = answers.get(key(rv));
        out.set(key(rv), !given || !given.size ? 'empty' : (crash().setCheck(rv.check, [...given]).ok ? 'ok' : 'wrong'));
        continue;
      }
      if (rv.field === RS_PICK) {
        const given = answers.get(key(rv));
        out.set(key(rv), given == null || given === '' ? 'empty' : (resource().pickCheck(rv.check, given).ok ? 'ok' : 'wrong'));
        continue;
      }
      if (rv.field === RS_SET) {
        const given = answers.get(key(rv));
        out.set(key(rv), !given || !given.size ? 'empty' : (resource().setCheck(rv.check, [...given]).ok ? 'ok' : 'wrong'));
        continue;
      }
      if (rv.field === RS_START) {
        const a = parseAnswer(answers.get(key(rv)));
        out.set(key(rv), a === null ? 'empty' : (Number.isInteger(a) && resource().startCheck(rv.check, a).ok ? 'ok' : 'wrong'));
        continue;
      }
      // F5e (plan P7): la cadena crítica (un conjunto: vale cualquiera de rv.ok) y delante de qué actividad va un colchón.
      if (rv.field === BF_CHAIN) {
        const given = answers.get(key(rv));
        const same = (c) => given.size === c.length && c.every((x) => given.has(x));
        out.set(key(rv), !given || !given.size ? 'empty' : (rv.ok.some(same) ? 'ok' : 'wrong'));
        continue;
      }
      if (rv.field === BF_AT) {
        const given = answers.get(key(rv));
        out.set(key(rv), given == null || given === '' ? 'empty' : (given === rv.value ? 'ok' : 'wrong'));
        continue;
      }
      if (rv.field === M7_PATH) {
        const given = answers.get(key(rv));
        out.set(key(rv), given == null || given === '' ? 'empty' : (rv.ok.includes(given) ? 'ok' : 'wrong'));
        continue;
      }
      const a = parseAnswer(answers.get(key(rv)));
      // F4a (P10): con alternativa (P, z o plazo «de tabla»), vale cualquiera de las dos.
      const hit = Number.isFinite(a) && (r2(a) === r2(rv.value) || (rv.alt != null && r2(a) === r2(rv.alt)));
      out.set(key(rv), a === null ? 'empty' : (hit ? 'ok' : 'wrong'));
    }
    return out;
  }

  // D3 (T001): las pasadas admiten un segundo intento; el resto de pasos con predicción, no.
  // F6c (E2): también los pasos de nivel (sin diagnóstico de errores típicos: la corrección ya dice el porqué).
  // F6f (B3, B4, C1): también las holguras (con diagnóstico) y el camino crítico.
  const RETRY_KINDS = ['forward', 'backward', 'eventForward', 'eventBackward', 'level', 'float', 'floats', 'critical'];
  const retries = (step) => !!step && RETRY_KINDS.includes(step.kind);

  // F6f (B3): orden de los diagnósticos de las holguras.
  // (Revisión, F4: el comienzo tardío de las sucesoras da siempre la holgura total en una red CPM: lo cubre asTF.)
  const FLOAT_DIAGS = ['asTF', 'asFF', 'negIF', 'noDur', 'offByOne'];

  // La d del paso: EF − ES hacia delante, LF − LS hacia atrás (0 en el Inicio y el Fin, y en los sucesos).
  const stepDuration = (step) => (step.reveals.length === 2 ? Math.abs(step.reveals[1].value - step.reveals[0].value) : 0);

  // Qué error típico explica cada casilla mal (plan, «Orden de los diagnósticos por casilla»): un Map casilla → código.
  // Solo las casillas «wrong» de check; el primer código que encaja manda. Nada se recalcula: los términos del paso y lo ya
  // revelado (prior: casilla → valor de los pasos anteriores, como revealedMap(tr, k, true) de app.js) bastan.
  function diagnose(step, answers, prior) {
    const out = new Map();
    if (!retries(step) || step.kind === 'level' || step.kind === 'critical') return out;
    const res = check(step, answers);
    // F6f (B3): en las holguras, los números de los errores típicos los da el núcleo (step.traps); manda el primero que encaja.
    if (step.kind === 'float' || step.kind === 'floats') {
      for (const k of step.ask || []) {
        if (res.get(k) !== 'wrong') continue;
        const x = parseAnswer(answers.get(k));
        const traps = (step.traps && step.traps[k]) || {};
        const rv = step.reveals.find((r) => key(r) === k);
        const eqx = (v) => v != null && Number.isFinite(x) && r2(x) === r2(v);
        const code = FLOAT_DIAGS.find((c) => (c === 'offByOne' ? eqx(rv.value + 1) || eqx(rv.value - 1) : eqx(traps[c])));
        if (code) out.set(k, code);
      }
      return out;
    }
    const eq = (a, b) => Number.isFinite(a) && Number.isFinite(b) && r2(a) === r2(b);
    const num = (k) => { const v = parseAnswer(answers.get(k)); return v === null ? NaN : v; };
    const terms = (step.formula && step.formula.terms) || [];
    const vals = terms.map((t) => t.value);   // con un solo término (o iguales), mín = máx = el correcto: no encaja con un número mal
    const before = (k) => (prior && prior.has(k) ? prior.get(k) : NaN);
    const off1 = (x, ok) => eq(x, ok + 1) || eq(x, ok - 1);
    const set = (k, fns) => {
      if (res.get(k) !== 'wrong') return;
      for (const [code, hit] of fns) if (hit()) { out.set(k, code); return; }
    };
    const T = topo();
    if (step.kind === 'forward' || step.kind === 'backward') {
      const fw = step.kind === 'forward';
      const [first, second] = step.reveals;            // ES y EF, o LF y LS
      const k1 = key(first); const k2 = key(second);
      const x = num(k1); const y = num(k2); const d = stepDuration(step);
      // ES de cada predecesora y LF de cada sucesora, ya revelados (el Inicio solo es predecesora de las iniciales, cuyo ES
      // escrito no puede ser 0 si está mal; el Fin se revela antes que las actividades).
      const other = terms.map((t) => before(`${t.from}.${fw ? 'ES' : 'LF'}`));
      set(k1, fw ? [
        ['min', () => eq(x, Math.min(...vals))],
        ['esOfPreds', () => other.length > 0 && eq(x, Math.max(...other))],
        ['offByOne', () => off1(x, first.value)],
      ] : [
        ['max', () => eq(x, Math.max(...vals))],
        ['lfOfSuccs', () => other.length > 0 && eq(x, Math.min(...other))],
        ['finalOwn', () => terms.length === 1 && terms[0].from === T.END && eq(x, before(`${step.act}.EF`))],
        ['offByOne', () => off1(x, first.value)],
      ]);
      set(k2, [
        [fw ? 'carriedSum' : 'carriedSub', () => eq(y, fw ? x + d : x - d)],
        ['offByOne', () => off1(y, second.value)],
        [fw ? 'sum' : 'sub', () => res.get(k1) === 'ok'],
      ]);
    } else {
      const fw = step.kind === 'eventForward';
      const rv = step.reveals[0];
      const k = key(rv); const x = num(k);
      const ends = terms.map((t) => before(`${t.from}.${rv.field}`));   // TE o TL del suceso del otro extremo
      set(k, [
        [fw ? 'min' : 'max', () => eq(x, fw ? Math.min(...vals) : Math.max(...vals))],
        [fw ? 'noDurTE' : 'noDurTL', () => ends.length > 0 && eq(x, fw ? Math.max(...ends) : Math.min(...ends))],
        ['offByOne', () => off1(x, rv.value)],
      ]);
    }
    return out;
  }

  // Las respuestas correctas de un paso, en la forma de answers (D3, revisión F11): «Mostrar la solución» las pone como
  // respuestas, así que un «Comprobar» posterior corrige lo que se ve y no lo escrito antes. fmt da el texto de un número.
  function answersOf(step, fmt) {
    const f = fmt || String;
    const out = new Map();
    if (step.rule) { out.set(RULE_ACTS, new Set(step.rule.acts)); out.set(RULE_COUNT, f(step.rule.dummies.length)); }
    if (step.kind === 'level') out.set(LEVEL_ACTS, new Set(step.acts));
    if (step.kind === 'critical' && step.acts) out.set(CRIT_ACTS, new Set(step.acts));
    if (step.kind === 'progAct') {
      out.set(PROG_START, step.prog.start);
      out.set(PROG_DUMMIES, new Set(step.prog.preds.filter((x) => x.how === 'dummy').map((x) => x.act)));
    }
    // Revisión F21 (F5e): también las respuestas que no son números: un texto tal cual y una lista como conjunto.
    for (const rv of step.reveals || []) {
      if (typeof rv.value === 'number') out.set(key(rv), f(rv.value));
      else if (Array.isArray(rv.value)) out.set(key(rv), new Set(rv.value));
      else if (typeof rv.value === 'string') out.set(key(rv), rv.value);
    }
    return out;
  }

  function summary(result) {
    const c = { ok: 0, wrong: 0, empty: 0 };
    for (const v of result.values()) c[v]++;
    return c;
  }

  // F6f (revisión, F1): un paso de holgura sin ejemplo (todas valen lo mismo que la de antes) no pregunta nada.
  const hasPrediction = (step) => !!step && !(Array.isArray(step.ask) && !step.ask.length)
    && (step.kind === 'progAct' || step.kind === 'level' || (step.kind === 'critical' && !!step.acts && step.acts.length > 0)
    || !!step.rule || (step.kind === 'm0Frag' && !!step.fields)
    || (!!step.reveals && step.reveals.length > 0));

  const api = { BF_CHAIN, BF_AT, LEVEL_ACTS, levelDiff, CRIT_ACTS, critDiff, FLOAT_DIAGS, check, summary, retries, diagnose, stepDuration, answersOf, key, parseAnswer, hasPrediction, ruleDiff, progDiff, m0Diff, M0_GIVES, M7_PATH, GPR_CLS, CT_SET, RS_PICK, RS_START, RS_SET, GPR_CLASSES, RULE_ACTS, RULE_COUNT, PROG_START, PROG_DUMMIES, PROG_STARTS };
  root.PNL = root.PNL || {};
  root.PNL.predict = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
