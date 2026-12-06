/*
 * ex-gpr — «Desfases» en «Ejercicios» (spec f5h-ejercicios-desfases, AC1, AC5–AC10 y AC12; plan P4–P6, notas A1, A2 y
 * A4; textos aprobados en T004, reviews/f5h-textos.md; bocetos 172–175). ex.js le cede el cuerpo de la vista con xk=lag;
 * la barra (tipo, modo, semilla, nivel sin «Personalizar») sigue siendo la de ex.js.
 *
 * El ejercicio sale de core/gprgen con el nivel y la semilla; si la tabla de la semilla no sirve para su tercio, la de la
 * siguiente que sirve, y se dice (P-B). Los datos: la tabla con las relaciones escritas como en la pestaña «Desfases» y la
 * red ROY con la relación en cada flecha y sin tiempos (views/gpr-net y views/roy-view; 640 px como mínimo, deslizable en
 * su tarjeta). Lo escrito vive en la clave ga del enlace (texto tal cual; la clase, por su número en gprgrade.CLASSES; las
 * actividades y las relaciones críticas, listas). core/gprgrade corrige casilla a casilla con error consecuente. En
 * Practicar, «Comprobar» corrige cuando se quiera y la corrección vive en la página (editar la borra); en Examen no hay
 * marcas hasta «Entregar» (xd=1), y la entrega se corrige al abrir el enlace. La solución paso a paso se abre en la pestaña
 * «Desfases» con la misma tabla (v=gpr, qe=own, step=1); «Atrás» del navegador vuelve al ejercicio con lo escrito (A2).
 *
 * La parte sin DOM (levelOf, exercise, answers, setField, setCrit, setRel, setCls, grade, label, relLabel, explain,
 * explainText, levelText, movedText, gprHash y compañía) se prueba en Node (tests/f5h-ex-gpr.test.js); create() pinta la
 * vista. Para las pruebas de navegador, PNL.exGpr.state() da el ejercicio, lo escrito y la corrección.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const req = (path, name) => (isNode ? require(path) : root.PNL[name]);
  const I = req('./i18n.js', 'i18n');
  if (isNode) require('./i18n-xgp.js');
  const GG = req('./core/gprgen.js', 'gprgen');
  const GR = req('./core/gprgrade.js', 'gprgrade');
  const NET = req('./views/gpr-net.js', 'gprNet');
  const U = req('./core/urlstate.js', 'urlstate');

  const LEVELS = ['easy', 'medium', 'hard'];
  const CLS = GR.CLASSES;
  // Qué le pasa al proyecto si la actividad se alarga o se acorta un poco (Valls y Lino, 2001; tabla de ayuda de las clases).
  const EFF = { normal: ['up', 'down'], reverse: ['down', 'up'], neutral: ['same', 'same'], bicritical: ['up', 'up'], incNormal: ['up', 'same'], decReverse: ['same', 'up'] };
  const tt = (lang, k, p) => I.t(lang, k, p);
  const r2 = (x) => Math.round(x * 100) / 100;
  const same = (a, b) => Math.abs(r2(a) - r2(b)) < 1e-9;
  const isNum = (v) => typeof v === 'number' && !Number.isNaN(v);
  /** Una cifra con el separador del idioma y el signo menos tipográfico. */
  const num = (lang, x) => { const s = String(r2(x)).replace('-', '−'); return lang === 'es' ? s.replace('.', ',') : s; };

  // ---------- El ejercicio ----------

  /** El nivel: el de la barra; «Personalizar» no existe en este tipo (se usa la media). */
  const levelOf = (state) => (LEVELS.includes(state.lv) ? state.lv : 'medium');
  const cache = new Map();
  /** El ejercicio de una semilla: { ok, gen, S } (S = { gp, sol } de gprgrade.solve). */
  function exercise(state) {
    const key = `${GG.VERSION}|${levelOf(state)}|${state.sd}`;
    if (!cache.has(key)) {
      if (cache.size > 20) cache.clear();
      const gen = GG.generate(levelOf(state), state.sd);
      const S = gen.ok ? GR.solve(gen.rows) : null;
      cache.set(key, { ok: !!S, gen, S });
    }
    return cache.get(key);
  }

  /** Las letras de la notación y los códigos de las relaciones, para los textos ({es}… {ff}, {fs}, {ss}, {sf}). */
  function codes(nota) {
    const N = I.notation(nota);
    return { fs: NET.code('FS', nota), ss: NET.code('SS', nota), sf: NET.code('SF', nota), es: N.ES, ef: N.EF, ls: N.LS, lf: N.LF, tf: N.TF, ff: N.FF };
  }
  /** La relación como en la lista y en las explicaciones: «B → D CC+2» (la FC sin desfase, «A → C FC»). */
  const relLabel = (r, nota, lang) => `${r.from} → ${r.to} ${NET.relTag(r, nota, lang)}`;

  // ---------- Lo escrito (ga): siempre texto, sin interpretar ----------

  /** ga → las respuestas de gprgrade: { act, dur, crit, rels, cls }. */
  function answers(ga) {
    const a = ga || {};
    const out = { act: {}, dur: a.dur || '', crit: (a.crit || []).slice(), rels: (a.rels || []).filter((x) => /^\d+$/.test(String(x))).map(Number), cls: {} };
    for (const [k, v] of Object.entries(a)) {
      const m = /^([A-Z0-9]{1,4})\.(ES|EF|LS|LF|TF|FF|cls)$/.exec(k);
      if (!m) continue;
      if (m[2] === 'cls') { if (/^\d$/.test(v) && CLS[Number(v)]) out.cls[m[1]] = CLS[Number(v)]; } else (out.act[m[1]] = out.act[m[1]] || {})[m[2]] = v;
    }
    return out;
  }
  const done = (o) => (Object.keys(o).length ? o : null);
  function setField(ga, key, text) {
    const out = Object.assign({}, ga || {});
    const v = String(text == null ? '' : text).slice(0, U.PA.value);
    if (v) out[key] = v; else delete out[key];
    return done(out);
  }
  /** Marca o desmarca una actividad crítica (la lista va en el orden de la tabla). La clase elegida se queda guardada. */
  function setCrit(ga, ex, id, on) {
    const out = Object.assign({}, ga || {});
    const marked = new Set(out.crit || []);
    if (on) marked.add(id); else marked.delete(id);
    const list = ex.S.gp.activities.map((a) => a.id).filter((x) => marked.has(x));
    if (list.length) out.crit = list; else delete out.crit;
    return done(out);
  }
  function setRel(ga, k, on) {
    const out = Object.assign({}, ga || {});
    const marked = new Set((out.rels || []).map(Number));
    if (on) marked.add(k); else marked.delete(k);
    const list = [...marked].sort((x, y) => x - y).map(String);
    if (list.length) out.rels = list; else delete out.rels;
    return done(out);
  }
  function setCls(ga, id, cls) {
    const out = Object.assign({}, ga || {});
    const i = CLS.indexOf(cls);
    if (i >= 0) out[`${id}.cls`] = String(i); else delete out[`${id}.cls`];
    return done(out);
  }

  const grade = (ex, ga) => GR.grade(ex.S, answers(ga));
  /**
   * Las casillas vacías que dice el aviso de «Entregar» (revisión de T011, F6): sin las clases que corrige gprgrade, que solo
   * existen en las críticas de verdad (contarlas delataría cuáles son); cada actividad marcada sin clase cuenta una.
   */
  function blanks(ex, ga) {
    const a = answers(ga);
    const g = grade(ex, ga);
    return Object.keys(g.cells).filter((k) => !k.endsWith('.cls') && g.cells[k].state === 'blank').length + a.crit.filter((id) => !a.cls[id]).length;
  }

  /**
   * T056 (6): con las respuestas, «sin contestar» cuenta lo mismo que el aviso de «Entregar» (blanks): las casillas vacías
   * y las actividades marcadas sin clase. La clase de una crítica que no se marcó no tenía casilla: cuenta como mal.
   */
  function counts(g, a) {
    const c = { ok: 0, carried: 0, wrong: 0, blank: 0, invalid: 0 };
    const marked = new Set(a ? a.crit : []);
    for (const k of Object.keys(g.cells)) {
      const st = g.cells[k].state;
      if (a && st === 'blank' && k.endsWith('.cls') && !marked.has(k.slice(0, -4))) c.wrong++;
      else c[st]++;
    }
    if (a) c.blank += a.crit.filter((id) => !a.cls[id] && !g.cells[`${id}.cls`]).length;
    return c;
  }
  const scoreText = (g, lang) => tt(lang, 'ex.score', { pct: num(lang, g.score.pct), got: g.score.got, total: g.score.total });
  function countText(g, lang, a) {
    const c = counts(g, a);
    return ['wrong', 'carried', 'blank', 'invalid'].filter((k) => c[k]).map((k) => (c[k] === 1 ? tt(lang, `ex.cnt.${k}One`) : tt(lang, `ex.cnt.${k}`, { n: c[k] }))).join(' · ');
  }

  // ---------- Textos ----------

  function label(key, ex, lang, nota) {
    if (key === 'dur') return tt(lang, 'ex.lab.dur');
    const r = /^r(\d+)\.crit$/.exec(key);
    if (r) return tt(lang, 'xgp.lab.rel', { rel: relLabel(ex.S.gp.rels[Number(r[1])], nota, lang) });
    const [a, f] = key.split('.');
    if (f === 'cls') return tt(lang, 'xgp.lab.cls', { a });
    if (f === 'crit') return tt(lang, 'ex.lab.act', { f: tt(lang, 'ex.crit'), a });
    return tt(lang, 'ex.lab.act', { f: I.notation(nota)[f], a });
  }

  /** La descripción del nivel, junto al selector. */
  const levelText = (lv, lang, nota) => tt(lang, `xgp.sum.${LEVELS.includes(lv) ? lv : 'medium'}`, codes(nota));

  /** Si se usa la tabla de otra semilla (P-B): cuál; '' si es la pedida. */
  const movedText = (ex, lang) => (ex && ex.ok && ex.gen.sdUsed !== ex.gen.sd ? tt(lang, 'xgp.moved', { sd: ex.gen.sd, used: ex.gen.sdUsed }) : '');

  /** «Ver la solución paso a paso»: la pestaña «Desfases» con la misma tabla como tabla propia, en el paso 1 (A2). */
  function gprHash(ex, state) {
    const qt = ex.gen.rows.map((r) => ({ id: r.id, duration: r.duration, links: r.links, name: '' }));
    return U.encode(Object.assign(U.defaults(), { v: 'gpr', qe: 'own', qt, step: 1, lang: state.lang, nota: state.nota }));
  }

  // ---------- Explicaciones (AC7) ----------

  // Dónde empezó el error: se sigue uses hacia atrás hasta una casilla incorrecta.
  function origin(g, key, seen) {
    const s = seen || new Set();
    if (s.has(key)) return null;
    s.add(key);
    const c = g.cells[key];
    if (!c) return null;
    if (c.state === 'wrong') return key;
    for (const u of c.uses || []) { const o = origin(g, u, s); if (o) return o; }
    return null;
  }

  /**
   * La explicación de una casilla tras «Comprobar» o «Entregar», en bloques: { p } (un párrafo) y { list: [{ text, gov }] }
   * (los términos, con el que manda). [] si está bien (salvo la clase, que siempre dice qué es).
   */
  function explain(ex, ga, g, key, lang, nota) {
    const c = g.cells[key];
    if (!c) return [];
    const { gp, sol } = ex.S;
    const ans = answers(ga);
    const N = I.notation(nota);
    const C = codes(nota);
    const n = (x) => num(lang, x);
    const t = (k, p) => tt(lang, k, p);
    const d = Object.fromEntries(gp.activities.map((a) => [a.id, a.d]));
    const right = (a, f) => (f in sol.times[a] ? sol.times[a][f] : sol.floats[a][f]);
    const val = (a, f) => { const v = GR.parse((ans.act[a] || {})[f]); return isNum(v) ? v : right(a, f); };
    const T = (() => { const v = GR.parse(ans.dur); return isNum(v) ? v : sol.duration; })();
    const P = (text) => ({ p: text });
    const originOf = () => { const o = origin(g, key); return o ? t('ex.explain.origin', { lab: label(o, ex, lang, nota) }) : ''; };
    const [a, f] = key.split('.');

    // La clase: solo con la solución, también si está bien (dice qué es).
    if (f === 'cls') {
      const e = EFF[c.right];
      const p = { a, cls: t(`xgp.cls.${c.right}`), up: t(`xgp.eff.${e[0]}`), down: t(`xgp.eff.${e[1]}`) };
      if (c.state === 'wrong') return [P(t('xgp.clsX.wrong', Object.assign({ got: t(`xgp.cls.${c.value}`) }, p)))];
      if (c.state === 'blank') return [P(t(ans.crit.includes(a) ? 'xgp.clsX.blank' : 'xgp.clsX.unmarked', p))];
      return [P(t('xgp.clsX.ok', p))];
    }
    if (c.state === 'ok') return [];
    if (c.state === 'blank') return [P(t('ex.explain.blank'))];
    if (c.state === 'invalid') {
      const raw = key === 'dur' ? ans.dur : (ans.act[a] || {})[f];
      return [P(t('ex.explain.invalid', { v: String(raw == null ? '' : raw).trim() }))];
    }

    // Los términos de una relación, con los datos del alumno (las fórmulas de core/gprgrade, opción A de T004).
    const lagTxt = (r, sign) => (r.lag ? ` ${(r.lag > 0) === (sign > 0) ? '+' : '−'} ${n(Math.abs(r.lag))}` : '');
    const fromF = (r) => GR.fromEnd(r) === 'EF';
    const onF = (r) => GR.toEnd(r) === 'F';
    function relTerm(r, kind) {
      if (kind === 'ES') {
        const e = GR.fromEnd(r);
        return { expr: `${N[e]}(${r.from})${lagTxt(r, 1)}${onF(r) ? ` − d(${r.to})` : ''}`, calc: `${n(val(r.from, e))}${lagTxt(r, 1)}${onF(r) ? ` − ${n(d[r.to])}` : ''}` };
      }
      if (kind === 'LS') {
        const e = onF(r) ? 'LF' : 'LS';
        return { expr: `${N[e]}(${r.to})${lagTxt(r, -1)}${fromF(r) ? ` − d(${r.from})` : ''}`, calc: `${n(val(r.to, e))}${lagTxt(r, -1)}${fromF(r) ? ` − ${n(d[r.from])}` : ''}` };
      }
      const ej = onF(r) ? 'EF' : 'ES'; const ei = GR.fromEnd(r);
      return { expr: `${N[ej]}(${r.to}) − ${N[ei]}(${r.from})${lagTxt(r, -1)}`, calc: `${n(val(r.to, ej))} − ${n(val(r.from, ei))}${lagTxt(r, -1)}` };
    }
    // Las cifras de un término: { expr, calc } (el inicio, sin cuenta: null).
    function parts(x, kind) {
      if (x.rel !== null) return relTerm(gp.rels[x.rel], kind);
      if (kind === 'ES') return null;
      if (kind === 'LS') return { expr: `T − d(${a})`, calc: `${n(T)} − ${n(d[a])}` };
      return { expr: `T − ${N.EF}(${a})`, calc: `${n(T)} − ${n(val(a, 'EF'))}` };
    }
    // Una línea: «B → D CC+2: tᵢ(B) + 2 = 3 + 2 = 5»; sin cuenta, «C → D FC: fᵢ(C) = 8».
    function termText(x, kind) {
      const q = parts(x, kind);
      if (!q) return t('xgp.term.start');
      if (x.rel === null) return t('xgp.term.end', { expr: q.expr, calc: q.calc, v: n(x.value) });
      const rel = relLabel(gp.rels[x.rel], nota, lang);
      return q.calc === n(x.value) ? t('xgp.term.relOne', { rel, expr: q.expr, v: n(x.value) }) : t('xgp.term.rel', { rel, expr: q.expr, calc: q.calc, v: n(x.value) });
    }

    // Una relación crítica.
    const rm = /^r(\d+)\.crit$/.exec(key);
    if (rm) {
      const r = gp.rels[Number(rm[1])];
      const rel = relLabel(r, nota, lang);
      const def = P(t('xgp.rel.def', C));
      if (c.state === 'carried') return [P(t('xgp.rel.carried', { rel, origin: originOf() }))];
      const fwd = relTerm(r, 'ES');
      // Su término hacia delante con los datos del alumno (el de gprgrade).
      const x = val(r.from, GR.fromEnd(r)) + r.lag - (onF(r) ? d[r.to] : 0);
      if (c.value) {
        const bad = [r.from, r.to].find((id) => !same(val(id, 'TF'), 0));
        if (bad) return [P(t('xgp.rel.notCrit', { rel, a: bad, tf: N.TF, v: n(val(bad, 'TF')) })), def];
        return [P(t('xgp.rel.notGov', { rel, x: n(x), es: N.ES, b: r.to, y: n(val(r.to, 'ES')) })), def];
      }
      if (fwd.calc === n(x)) return [P(t('xgp.rel.unmarkedOne', { rel, expr: fwd.expr, x: n(x), es: N.ES, b: r.to })), def];
      return [P(t('xgp.rel.unmarked', { rel, expr: fwd.expr, calc: fwd.calc, x: n(x), es: N.ES, b: r.to })), def];
    }
    // Una actividad crítica (los textos de «Cálculo», con la HT del alumno).
    if (f === 'crit') {
      const v = n(val(a, 'TF'));
      if (c.state === 'carried') return [P(t('ex.explain.critCarried', { a, tf: N.TF, v }))];
      return [P(t(c.value ? 'ex.explain.critMarked' : 'ex.explain.critUnmarked', { a, tf: N.TF, v }))];
    }

    // Tiempos, holguras y la duración.
    const say = (lab, calc) => (c.state === 'carried' ? t('ex.explain.carried', { v: n(c.value), e: n(c.expect), lab, calc, origin: originOf() })
      : t('ex.explain.wrong', { v: n(c.value), e: n(c.expect), lab, calc }));
    if (c.terms) {
      const vals = c.terms.map((x) => x.value);
      const best = f === 'ES' ? Math.max(...vals) : Math.min(...vals);
      // Con un solo término, su cuenta («HL(H) = T − fᵢ(H) = 18 − 12 = 6», no «= 6 = 6»).
      const one = vals.length === 1 && parts(c.terms[0], f);
      const calc = vals.length > 1 ? `${t(f === 'ES' ? 'ex.max' : 'ex.min')}(${vals.map(n).join('; ')})` : one ? (one.calc === n(vals[0]) ? one.expr : `${one.expr} = ${one.calc}`) : n(vals[0]);
      const out = [P(say(`${N[f]}(${a})`, calc)), P(t(`xgp.terms.${f}`, Object.assign({ a }, C))),
        { list: c.terms.map((x) => ({ text: termText(x, f), gov: same(x.value, best) })) }];
      const rels = c.terms.filter((x) => x.rel !== null).map((x) => x.value);
      if (f === 'ES' && rels.length && Math.max(...rels) < 0) out.push(P(t('xgp.term.clamp')));
      return out;
    }
    if (key === 'dur') {
      const ids = gp.activities.map((x) => x.id);
      const op = t('ex.max');
      const out = [P(say('T', `${op}(${ids.map((x) => `${N.EF}(${x})`).join('; ')}) = ${op}(${ids.map((x) => n(val(x, 'EF'))).join('; ')})`)), P(t('xgp.durWhy', C))];
      if (sol.notFinal.length) out.push(P(t('xgp.durNotFinal', { a: I.list(lang, sol.notFinal) })));
      return out;
    }
    if (f === 'EF' || f === 'LF') {
      const s = f === 'EF' ? 'ES' : 'LS';
      return [P(say(`${N[f]}(${a})`, `${N[s]}(${a}) + d(${a}) = ${n(val(a, s))} + ${n(d[a])}`))];
    }
    // TF: LS − ES, o LF − EF si el valor del alumno sale solo por esa vía (gprgrade lo dice en uses).
    const [u0, u1] = c.uses.map((u) => u.split('.')[1]);
    return [P(say(`${N.TF}(${a})`, `${N[u0]}(${a}) − ${N[u1]}(${a}) = ${n(val(a, u0))} − ${n(val(a, u1))}`))];
  }

  /** La explicación en texto plano (pruebas y anuncios): los bloques, uno por línea; los términos con «· » y «← manda». */
  function explainText(ex, ga, g, key, lang, nota) {
    return explain(ex, ga, g, key, lang, nota).map((b) => (b.p != null ? b.p : b.list.map((x) => `· ${x.text}${x.gov ? ` ${tt(lang, 'xgp.term.governs')}` : ''}`).join('\n'))).join('\n');
  }

  // ---------- Vista ----------

  function create(hooks) {
    const G = root.PNL;
    const { h, clear } = G.dom;
    const AT = G.answerTable;
    const lang = () => hooks.lang();
    const t = (k, p) => I.t(lang(), k, p);
    let checked = null;        // Practicar: { key, g } de la última comprobación (solo en la página)
    let confirmOpen = false;   // Examen: confirmación de «Entregar»
    let selKey = null;         // casilla elegida (su explicación)
    let folded = false;        // la red, plegada
    let clsOpen = false;       // «Qué es cada clase», abierta
    let focusAfter = null;
    let last = null;           // { container }
    let view = null;           // lo último pintado (pruebas)
    let lay = { ex: null };

    function reset() { checked = null; confirmOpen = false; selKey = null; }
    const redraw = () => { if (last) draw(last.container); };
    const ga = () => hooks.state().ga;
    const put = (value) => hooks.dispatch({ type: 'ga', value }, { fromEx: true });
    // Repinta y deja el foco (y el cursor) donde estaba.
    function keepFocus() {
      const el0 = root.document.activeElement;
      const id = el0 && el0.id ? el0.id : null;
      const pos = el0 && typeof el0.selectionStart === 'number' ? el0.selectionStart : null;
      redraw();
      const el = id && root.document.getElementById(id);
      if (el) { el.focus({ preventScroll: true }); if (pos !== null && el.setSelectionRange) el.setSelectionRange(pos, pos); }
    }
    const actOf = (key) => (key && /^[A-Z0-9]{1,4}\.(ES|EF|LS|LF|TF|FF|crit|cls)$/.test(key) ? key.split('.')[0] : null);

    function draw(container) {
      last = { container };
      const s = hooks.state();
      const lg = lang();
      const nota = s.nota;
      const N = I.notation(nota);
      const C = codes(nota);
      clear(container);
      const ex = exercise(s);
      if (!ex.ok) {
        view = null;
        if (ex.gen.reason === 'notFound') container.appendChild(h('p', { class: 'banner', role: 'status', id: 'xgNotFound' }, [t('xgp.notFound', { n: GG.TRIES })]));
        return;
      }
      const { gp } = ex.S;
      const ans = answers(s.ga);
      const exam = s.xm === 'exam';
      const delivered = exam && !!s.xd;
      if (delivered) confirmOpen = false;
      const key = JSON.stringify(s.ga || {});
      const g = delivered ? grade(ex, s.ga) : !exam && checked && checked.key === key ? checked.g : null;
      const stale = !exam && !!checked && checked.key !== key;
      const locked = delivered;
      const st = (k) => (g && g.cells[k] ? g.cells[k].state : null);
      const selAct = actOf(selKey);
      view = { ex, ga: s.ga, ans, g, stale };

      // ---- Datos: la tabla con las relaciones ----
      const into = (id) => gp.rels.filter((r) => r.to === id).map((r) => NET.relText(r, nota, lg));
      const given = h('table', { class: 'data ex-given xg-given', id: 'xgGiven' }, [h('caption', { class: 'sr-only' }, [t('xgp.given')]),
        h('thead', {}, [h('tr', {}, [h('th', { scope: 'col' }, [t('ex.act')]), h('th', { scope: 'col', class: 'd' }, [t('ex.d')]), h('th', { scope: 'col' }, [t('xgp.col.links')])])]),
        h('tbody', {}, gp.activities.map((a) => h('tr', { 'data-act': a.id, class: selAct === a.id ? 'sel' : null }, [h('th', { scope: 'row' }, [a.id]),
          h('td', { class: 'd' }, [num(lg, a.d)]), h('td', { class: 'links' }, [into(a.id).join(', ') || '—'])])))]);
      const moved = movedText(ex, lg);
      const data = h('section', { class: 'card ex-given-card', id: 'xgData', 'aria-labelledby': 'xgDataHead' }, [
        h('div', { class: 'ex-head' }, [h('h2', { id: 'xgDataHead' }, [t('ex.given')])]),
        moved ? h('p', { class: 'banner small xg-moved', id: 'xgMoved', role: 'status' }, [moved]) : null,
        h('div', { class: 'ex-table-box', tabindex: '0', role: 'region', 'aria-label': t('xgp.given') }, [given]),
        h('p', { class: 'muted small xg-read', id: 'xgRead' }, [t('xgp.read', C)]),
        nota === 'es' ? null : h('p', { class: 'muted small xg-read', id: 'xgClash' }, [t('xgp.clash', C)])]);

      // ---- La red ROY con las relaciones, sin tiempos (640 px como mínimo, deslizable en su tarjeta) ----
      const holder = h('div', { class: 'ex-net xg-net', id: 'xgNet', tabindex: '0', hidden: folded || null });
      const netCard = h('section', { class: 'card ex-net-card', id: 'xgNetCard', 'aria-labelledby': 'xgNetHead' }, [
        h('div', { class: 'ex-head' }, [h('h2', { id: 'xgNetHead' }, [t('xgp.net')]), h('button', { type: 'button', class: 'ghost', id: 'xgFold', 'aria-expanded': String(!folded), 'aria-controls': 'xgNet',
          onclick: () => { folded = !folded; focusAfter = 'xgFold'; redraw(); } }, [folded ? t('ex.unfold') : t('ex.fold')])]),
        holder, folded ? null : h('p', { class: 'muted small', id: 'xgNetFoot' }, [`${t('xgp.noLabel', C)}. ${t('ex.royAlt')}`])]);

      // ---- Respuestas ----
      const onInput = (k, value) => { put(setField(ga(), k, value)); if (g) keepFocus(); };
      const onFocus = (k) => { selKey = k; markRows(container); drawExplain(); };
      const onEnter = (k) => { const tbl = container.querySelector('table.xg-ans'); const next = tbl && AT.below(tbl, k); if (next) next.focus(); };
      const onCrit = (a, on) => { focusAfter = AT.cellId(`${a}.crit`); selKey = `${a}.crit`; put(setCrit(ga(), ex, a, on)); redraw(); };
      const table = AT.acts({ project: { activities: gp.activities }, cols: { act: GR.FIELDS.map((f) => ({ f, label: N[f] })), crit: true }, ans: { act: ans.act, crit: ans.crit },
        grading: g, locked, sel: selAct, selKey, labelOf: (k) => label(k, ex, lg, nota), t, onInput, onFocus, onCrit, onEnter, numFmt: (v) => num(lg, v) });
      table.classList.add('xg-ans');
      table.querySelector('caption').textContent = t('xgp.caption');
      table.querySelector('thead tr').appendChild(h('th', { scope: 'col' }, [t('xgp.clsCol')]));
      for (const tr of table.querySelectorAll('tbody tr')) {
        const a = tr.getAttribute('data-act');
        const cb = tr.querySelector('input[type="checkbox"]');
        if (cb) cb.setAttribute('aria-label', t('xgp.critOf', { a }));
        const on = ans.crit.includes(a);
        const ck = `${a}.cls`;
        const c = st(ck);
        const mid = `${AT.cellId(ck)}-m`;
        const sel = h('select', { id: AT.cellId(ck), 'data-key': ck, 'aria-label': t('xgp.clsOf', { a }), disabled: !on || locked, title: on || locked ? null : t('xgp.clsOff', { a }),
          'aria-describedby': c ? mid : null, onfocus: () => onFocus(ck),
          onchange: (e) => { focusAfter = AT.cellId(ck); selKey = ck; put(setCls(ga(), a, e.target.value)); redraw(); } },
        [h('option', { value: '' }, [t('xgp.pick')])].concat(CLS.map((k) => h('option', { value: k, selected: ans.cls[a] === k }, [t(`xgp.cls.${k}`)]))));
        tr.appendChild(h('td', {}, [h('span', { class: `ex-cell xg-cls${c ? ` st-${c}` : ''}${selKey === ck ? ' sel' : ''}` }, [sel, c ? AT.mark(c, mid, t) : null])]));
      }

      const under = [];
      if (g) under.push(h('ul', { class: 'ex-legend', 'aria-label': t('ex.legend') }, ['ok', 'carried', 'wrong', 'blank', 'invalid'].map((x) => h('li', { class: `ex-chip st-${x}` }, [AT.icon(x), t(`ex.st.${x}`)]))));
      under.push(h('div', { class: 'ex-dur xg-dur' }, [h('label', { for: AT.cellId('dur') }, [t('xgp.dur')]),
        AT.cell({ key: 'dur', value: ans.dur, state: st('dur'), locked, selected: selKey === 'dur', label: t('xgp.dur'), t, onInput, onFocus, onEnter: () => {} })]));
      const relItems = gp.rels.map((r, k) => {
        const rk = `r${k}.crit`;
        const c = st(rk);
        const id = AT.cellId(rk);
        return h('li', {}, [h('label', {}, [h('span', { class: `ex-cell ex-check${c ? ` st-${c}` : ''}${selKey === rk ? ' sel' : ''}` }, [
          h('input', { type: 'checkbox', id, 'data-key': rk, checked: ans.rels.includes(k), disabled: locked, 'aria-label': t('xgp.relOf', { rel: relLabel(r, nota, lg) }),
            'aria-describedby': c ? `${id}-m` : null, onfocus: () => onFocus(rk),
            onchange: (e) => { focusAfter = id; selKey = rk; put(setRel(ga(), k, e.target.checked)); redraw(); } }),
          c ? AT.mark(c, `${id}-m`, t) : null]), h('span', { class: 'xg-rel' }, [relLabel(r, nota, lg)])])]);
      });
      under.push(h('fieldset', { class: 'xg-rels', id: 'xgRels' }, [h('legend', {}, [t('xgp.rels')]), locked ? null : h('p', { class: 'muted small' }, [t('xgp.relsHelp')]), h('ul', {}, relItems)]));
      const help = h('details', { class: 'xg-clshelp', id: 'xgClsHelp', open: clsOpen || null, ontoggle: (e) => { clsOpen = e.target.open; } }, [h('summary', {}, [t('xgp.clsHelp')]),
        h('table', { class: 'data' }, [h('thead', {}, [h('tr', {}, ['cls', 'up', 'down'].map((k) => h('th', { scope: 'col' }, [t(`xgp.clsHead.${k}`)])))]),
          h('tbody', {}, CLS.map((k) => h('tr', {}, [h('th', { scope: 'row' }, [t(`xgp.cls.${k}`)]), h('td', {}, [t(`xgp.eff.${EFF[k][0]}`)]), h('td', {}, [t(`xgp.eff.${EFF[k][1]}`)])])))])]);
      under.push(help);
      if (g) under.push(h('p', { class: 'muted small', id: 'xgClsNote' }, [t('xgp.clsX.note')]));
      if (stale) under.push(h('p', { class: 'banner small', role: 'status', id: 'xgStale' }, [t('ex.stale')]));
      if (confirmOpen && exam && !delivered) {
        under.push(h('div', { class: 'ex-confirm', role: 'alertdialog', 'aria-labelledby': 'xgConfirmText' }, [h('p', { id: 'xgConfirmText' }, [t('ex.confirm', { n: blanks(ex, ga()) })]),
          h('div', { class: 'ex-btns' }, [h('button', { type: 'button', class: 'ghost primary', id: 'xgConfirmYes', onclick: deliver }, [t('ex.confirmYes')]),
            h('button', { type: 'button', class: 'ghost', id: 'xgConfirmNo', onclick: () => { confirmOpen = false; focusAfter = 'xgDeliver'; redraw(); } }, [t('ex.confirmNo')])])]));
      }
      if (!locked && !g && !confirmOpen) under.push(h('p', { class: 'muted small', id: 'xgHelp' }, [`${t('xgp.help')} ${t('ex.enterHint')}`]));

      const actions = [];
      if (!exam) actions.push(h('button', { type: 'button', class: 'ghost primary', id: 'xgCheck', onclick: check }, [t('ex.check')]));
      if (exam && !delivered) actions.push(h('button', { type: 'button', class: 'ghost primary', id: 'xgDeliver', onclick: () => { confirmOpen = true; focusAfter = 'xgConfirmYes'; redraw(); } }, [t('ex.deliver')]));
      if (!exam || delivered) actions.push(h('a', { class: `xg-link${delivered ? ' primary' : ''}`, id: 'xgSol', href: gprHash(ex, s) }, [t('xgp.sol')]));
      if (delivered) actions.push(h('button', { type: 'button', class: 'ghost', id: 'xgAnother2', onclick: hooks.another }, [t('ex.another')]));
      if (hooks.learn) actions.push(h('button', { type: 'button', class: 'ghost', id: 'xgLearn', onclick: () => hooks.learn() }, [t('learn.button')]));

      const head = [h('h2', {}, [t('ex.answers')])];
      if (g) head.push(h('p', { class: 'ex-score', role: 'status' }, [h('strong', { id: 'xgScore' }, [scoreText(g, lg)]), ' ', h('span', { class: 'muted small', id: 'xgCount' }, [countText(g, lg, ans)])]));
      const explainBox = h('div', { class: 'ex-explain', id: 'xgExplain', 'aria-live': 'polite', hidden: true });
      const answersCard = h('section', { class: 'card ex-answers xg-answers', id: 'xgAnswers', 'aria-label': t('ex.answers') }, [
        h('div', { class: 'ex-head' }, head),
        exam ? h('p', { class: 'muted small ex-note', id: 'xgNote' }, [delivered ? t('ex.delivered') : t('ex.examNote')]) : null,
        h('div', { class: 'ex-table-box', tabindex: '0', role: 'region', 'aria-label': t('xgp.caption') }, [table]),
        h('div', { class: 'xg-under' }, under),
        h('div', { class: 'ex-btns' }, actions),
        explainBox]);

      container.appendChild(h('div', { class: 'ex-grid xg-grid' }, [h('div', { class: 'ex-left' }, [data, netCard]), answersCard]));
      if (!folded) drawNet(holder, ex, s, selAct);

      function drawExplain() {
        clear(explainBox);
        const c = g && selKey ? g.cells[selKey] : null;
        const blocks = c ? explain(ex, s.ga, g, selKey, lg, nota) : [];
        explainBox.hidden = !blocks.length;
        if (!blocks.length) return;
        explainBox.className = `ex-explain st-${c.state}`;
        explainBox.appendChild(h('strong', {}, [`${t(`ex.st.${c.state}`)} · ${label(selKey, ex, lg, nota)}`]));
        for (const b of blocks) {
          if (b.p != null) explainBox.appendChild(h('p', {}, [b.p]));
          else explainBox.appendChild(h('ul', { class: 'xg-terms' }, b.list.map((x) => h('li', { class: x.gov ? 'gov' : null }, [x.text, x.gov ? ` ${t('xgp.term.governs')}` : '']))));
        }
      }
      drawExplain();
      const want = focusAfter;
      focusAfter = null;
      if (want) { const el = root.document.getElementById(want); if (el) el.focus(); }
    }

    // Resalta la fila de la actividad elegida en las dos tablas y en la red, sin repintar (el foco sigue en su casilla).
    function markRows(container) {
      const a = actOf(selKey);
      for (const tr of container.querySelectorAll('tr[data-act]')) tr.classList.toggle('sel', tr.getAttribute('data-act') === a);
      const holder = container.querySelector('#xgNet');
      if (holder && !holder.hidden && view) drawNet(holder, view.ex, hooks.state(), a);
    }

    function drawNet(holder, ex, s, selAct) {
      const G = root.PNL;
      const { gp, sol } = ex.S;
      if (lay.ex !== ex) {
        const cp = NET.structure(gp);
        const cs = G.cpm.solve(cp);
        lay = { ex, cp, cs, roy: G.layout.layout(cs, cp) };
      }
      const lg = lang();
      const shown = { order: lay.cs.order, levels: lay.cs.levels, critical: [], times: sol.times, floats: sol.floats, duration: sol.duration };
      G.royView.render(holder, { project: lay.cp, solution: shown, lay: lay.roy, step: null, revealed: new Map(), box: '7', lang: lg, nota: s.nota, criticalOn: false,
        numFmt: (v) => num(lg, v), name: `${I.t(lg, 'ex.region')} · ${I.t(lg, 'ex.seed')} ${s.sd}`, selected: selAct, selPrecs: [], fit: true, minWidth: 640, geo: { gx: 84 },
        labels: NET.labels(gp, s.nota, lg, (type) => I.t(lg, `xgp.relName.${type}`)), critEdges: new Set(),
        onSelect: (id) => { const first = last && last.container.querySelector(`tr[data-act="${id}"] input[type="text"]`); if (first) first.focus(); } });
      const svg = holder.querySelector('svg');
      if (svg) svg.setAttribute('aria-label', I.t(lg, 'xgp.netAlt', { n: gp.activities.length, m: gp.rels.length }));
    }

    function check() {
      if (!view) return;
      // Lo escrito ahora (escribir no repinta la vista: view.ga puede ser de antes).
      const cur = ga();
      checked = { key: JSON.stringify(cur || {}), g: grade(view.ex, cur) };
      focusAfter = 'xgCheck';
      redraw();
      hooks.announce(`${scoreText(checked.g, lang())}. ${countText(checked.g, lang(), answers(cur))}`);
    }
    function deliver() {
      confirmOpen = false;
      focusAfter = 'xgSol';
      hooks.dispatch({ type: 'exDeliver' });
      if (view) { const g = grade(view.ex, ga()); hooks.announce(`${scoreText(g, lang())}. ${countText(g, lang(), answers(ga()))}`); }
    }

    function debug() {
      const s = hooks.state();
      if (!view) return { sd: s.sd, ex: null };
      return { sd: s.sd, used: view.ex.gen.sdUsed, rows: view.ex.gen.rows, ga: view.ga, grading: view.g, stale: view.stale, selKey, folded };
    }

    return { draw, reset, debug };
  }

  const api = { LEVELS, EFF, levelOf, exercise, codes, relLabel, answers, setField, setCrit, setRel, setCls, grade, blanks, counts, scoreText, countText, label, levelText, movedText,
    gprHash, origin, explain, explainText, create };
  root.PNL = root.PNL || {};
  root.PNL.exGpr = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
