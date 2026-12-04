/*
 * editor — la tabla del taller (spec AC3–AC5, AC13, AC18, AC19). Cada edición se envía a app como
 * acción 'table'; app valida con core/project y actualiza la URL. Mientras se escribe no se redibuja
 * la tabla (para no perder el foco): solo los mensajes, las marcas de error y la columna calculada.
 * F2c (plan P3): la lista de M0 es esta misma tabla. Con hooks.compact se pinta sin las herramientas ni el panel
 * de mensajes del taller (M0 pone su propia validación), y ctx.deco la decora: el camino de una redundancia, el
 * recorrido de un ciclo y, tras comprobar, la correspondencia de cada fila (decorate, sin DOM). Sin deco, nada cambia.
 * F3a (T013): «Tabla al azar» con su selector de nivel pone una tabla del generador (randomRows); app elige la semilla
 * y despacha 'work' con entrada en el historial, así que «Atrás» recupera la tabla anterior. Oculto hasta publicar (P9).
 */
(function (root) {
  'use strict';

  const G = root.PNL;
  const isNode = typeof module !== 'undefined' && module.exports;
  const I = isNode ? require('./i18n.js') : root.PNL.i18n;
  const GEN = () => (isNode ? require('./core/generator.js') : root.PNL.generator);
  const PRJ = () => (isNode ? require('./core/project.js') : root.PNL.project);

  // ---------- Lógica sin DOM (tests/editor.test.js) ----------

  // Campo de la fila que señala cada código de core/project.
  const FIELD = { badDuration: 'duration', unknownRef: 'links', duplicateId: 'id', badId: 'id', reservedId: 'id', redundant: 'links' };

  const issueText = (lang, is) => I.t(lang, `issue.${is.code}`, { row: is.row == null ? '' : is.row + 1, ids: is.ids.join(', '), a: is.ids[0], b: is.ids[1] });

  // Marcas por fila: un error deja el campo inválido; una redundancia, solo en aviso.
  function marks(report) {
    return [...report.errors, ...report.warnings].filter((is) => is.row != null && FIELD[is.code])
      .map((is) => ({ row: is.row, field: FIELD[is.code], kind: is.code === 'redundant' ? 'warn' : 'invalid' }));
  }

  // Lo que dice el panel lateral: errores, avisos y, si la tabla es válida, el resumen o la invitación a empezar.
  // Con hideDuration (predicción activa y fin aún sin revelar) el resumen no da la duración (revisión, H5).
  function messages(lang, report, project, solution, numFmt, hideDuration) {
    const t = (k, p) => I.t(lang, k, p);
    const n = report.errors.length;
    const w = report.warnings.length;
    return {
      errorsHead: n ? (n === 1 ? t('work.errorsOne') : t('work.errors', { n })) : null,
      errors: report.errors.map((is) => issueText(lang, is)),
      warningsHead: w ? (w === 1 ? t('work.warningsOne') : t('work.warnings', { n: w })) : null,
      warnings: report.warnings.map((is) => issueText(lang, is)),
      // Sin ninguna duración (T022) la tabla vale para construir la red PERT, pero no hay tiempos que dar.
      ready: !n && project && solution ? (hideDuration ? t('work.readyNoDuration', { n: project.activities.length })
        : t('work.ready', { n: project.activities.length, d: numFmt(solution.duration) }))
        : (!n && project ? t('work.readyStructure', { n: project.activities.length }) : null),
      structureOnly: !n && !!project && !solution,
      empty: !n && !project ? t('work.empty') : null,
    };
  }

  // «Tabla al azar» (F3a, T012–T013): la tabla del generador para una semilla y un nivel, como filas del taller, escrita
  // con predecesoras o con posteriores según la forma elegida.
  function randomRows(seed, level, mode) {
    const L = GEN().LEVELS[level];
    if (!L) throw new Error(`nivel desconocido: ${level}`);
    const g = GEN().generate(seed, L);
    if (!g.ok) throw new Error(`sin tabla para la semilla ${seed}`);
    const rows = g.rows.map((r) => ({ id: r.id, name: '', duration: String(r.duration), links: r.links }));
    if (mode !== 'succ') return rows;
    return PRJ().toRows(PRJ().parse(rows, 'pred').project, 'succ').map((r) => ({ id: r.id, name: '', duration: String(r.duration), links: r.links }));
  }
  const randomNotice = (lang, level, n) => I.t(lang, 'work.randomNotice', { lv: I.t(lang, `work.levelName.${level}`), n });

  function create(container, hooks) {
    const { h, clear } = G.dom;
    let refs = null;
    let randLevel = 'medium';     // nivel de «Tabla al azar» (solo en la página)
    // F5f (T005): «Exportar a MS Project o ProjectLibre (.xml)» y «Abrir .xml» (dom.xchTools), con el último modelo pintado.
    let lastCtx = null; let xt = null;
    let moreOpen = false;         // F6e (E7): «Más opciones» del taller, abierto o cerrado mientras dure la página
    const xchSpec = {
      view: 'work', lang: () => hooks.lang(), state: () => hooks.state(), dispatch: (a, o) => hooks.dispatch(a, o),
      source: () => {
        const c = lastCtx;
        if (!c || !c.report) return { reason: 'empty' };
        if (c.report.errors.length) return { reason: 'errors' };
        if (!c.project) return { reason: 'empty' };
        if (c.structureOnly) return { reason: 'noDur' };
        const ex = hooks.state().ex;
        const e = ex ? G.examples.get(ex) : sameExample(c.project);
        return { project: c.project, example: e ? { id: e.id, title: e.title[hooks.lang()] } : null };
      },
    };
    // «Cargar un ejemplo» copia sus filas a la tabla: mientras la tabla sea la del ejemplo (actividades, duraciones y
    // precedencias), el archivo lleva su nombre (verificación T008, decisión del autor).
    let sameKey = null; let sameVal = null;
    const shape = (p) => JSON.stringify(p.activities.map((a) => [a.id, a.d, p.preds[a.id]]));
    function sameExample(p) {
      const key = shape(p);
      if (key !== sameKey) {
        sameKey = key;
        sameVal = G.examples.list().map((x) => G.examples.get(x.id)).find((x) => {
          const q = PRJ().parse(x.rows, x.mode).project;
          return q && shape(q) === key;
        }) || null;
      }
      return sameVal;
    }
    let randShown = null;         // { rows, level }: la tabla al azar recién puesta, para su aviso

    const t = (k, p) => G.i18n.t(hooks.lang(), k, p);

    function readRows() {
      return [...refs.tbody.querySelectorAll('tr')].map((tr) => {
        const q = (n) => tr.querySelector(`[data-f="${n}"]`).value;
        return { id: q('id'), name: q('name'), duration: q('duration'), links: q('links') };
      });
    }
    const changed = () => {
      // Al editar, la tabla deja de ser la que se puso al azar: su aviso se va.
      if (randShown) { randShown = null; const n = container.querySelector('.work-notice'); if (n) n.remove(); }
      hooks.dispatch({ type: 'table', rows: readRows() }, { fromEditor: true });
    };

    function rowEl(r) {
      const inp = (f, label, w) => h('input', { 'data-f': f, 'aria-label': label, value: r[f] == null ? '' : String(r[f]), style: w ? `max-width:${w}` : null, oninput: changed });
      return h('tr', {}, [
        h('td', {}, [inp('id', t('work.colId'), '84px')]),
        h('td', {}, [inp('name', t('work.colName'))]),
        h('td', { 'data-dur': '' }, [inp('duration', t('work.colDuration'), '96px')]),
        h('td', {}, [inp('links', t(hooks.state().mode === 'succ' ? 'work.colSucc' : 'work.colPred'))]),
        hooks.compact ? h('td', { class: 'corr', 'data-corr': '' }, ['']) : h('td', { class: 'computed', 'data-computed': '' }, ['']),
        h('td', {}, [h('button', { type: 'button', class: 'ghost', 'aria-label': t('work.remove'), onclick: (e) => { e.currentTarget.closest('tr').remove(); changed(); } }, ['×'])]),
      ]);
    }

    function full(ctx) {
      lastCtx = ctx;
      const s = hooks.state();
      const mode = s.mode;
      const exSelect = h('select', { 'aria-label': t('work.example'), onchange: (e) => { if (e.target.value) hooks.loadExample(e.target.value); } }, [
        h('option', { value: '' }, [t('work.choose')]),
        ...G.examples.list().map((ex) => h('option', { value: ex.id }, [ex.title[hooks.lang()]])),
      ]);
      const pasteArea = h('textarea', { class: 'paste', 'aria-label': t('work.paste'), placeholder: t('work.pasteHint') });
      const pasteBox = h('div', { hidden: true }, [pasteArea, h('button', { type: 'button', class: 'ghost', onclick: () => {
        const rows = G.project.parsePasted(pasteArea.value);
        if (rows.length) { hooks.dispatch({ type: 'table', rows: readRows().filter((r) => r.id || r.duration || r.links).concat(rows) }, {}); }
      } }, [t('work.pasteApply')])]);
      const radio = (value, label) => h('label', {}, [h('input', { type: 'radio', name: hooks.radioName || 'pnlMode', value, checked: mode === value,
        onchange: () => hooks.switchMode(value) }), ' ', label]);
      const showComputed = h('input', { type: 'checkbox', checked: ctx.showComputed, onchange: (e) => hooks.toggleComputed(e.target.checked) });
      const tbody = h('tbody', {}, (ctx.rows.length ? ctx.rows : [{ id: '', name: '', duration: '', links: '' }]).map(rowEl));
      const otherHead = hooks.compact ? h('th', { scope: 'col', class: 'corr', 'data-corr': '' }, [t('m0.diag.corresponds')])
        : h('th', { scope: 'col', class: 'computed', 'data-computed': '' }, [`${t(mode === 'succ' ? 'work.colPred' : 'work.colSucc')} ${t('work.computed')}`]);
      const table = h('table', { class: 'data edit-table' }, [
        h('thead', {}, [h('tr', {}, [h('th', { scope: 'col' }, [t('work.colId')]), h('th', { scope: 'col' }, [t('work.colName')]),
          h('th', { scope: 'col', 'data-dur': '' }, [t('work.colDuration')]), h('th', { scope: 'col' }, [t(mode === 'succ' ? 'work.colSucc' : 'work.colPred')]),
          otherHead, h('th', { scope: 'col' }, [h('span', { class: 'sr-only' }, [t('work.remove')])])])]),
        tbody,
      ]);
      // El evento toggle llega después: si se rehace antes, manda el pliegue que estaba (revisión F10).
      const shownMore = container.querySelector('#workMore');
      if (shownMore) moreOpen = shownMore.open;
      clear(container);
      // M0 (F2c, P3): la misma tabla, sin las herramientas ni los mensajes del taller.
      if (hooks.compact) {
        container.appendChild(h('div', { class: 'work-main compact' }, [
          h('fieldset', { class: 'mode' }, [h('legend', {}, [t('work.modeLegend')]), radio('pred', t('work.modePred')), radio('succ', t('work.modeSucc'))]),
          h('div', { class: 'scroll-box' }, [table]),
          h('button', { type: 'button', class: 'ghost', style: 'align-self:flex-start', onclick: () => { tbody.appendChild(rowEl({})); tbody.lastChild.querySelector('input').focus(); } }, [t('work.add')]),
        ]));
        refs = { tbody, side: null, table };
        partial(ctx);
        return;
      }
      const side = h('div', { class: 'work-side', 'aria-live': 'polite' });
      xt = G.dom.xchTools(xchSpec);
      // F6e (E7, tablero 187): pegar, exportar a MS Project o ProjectLibre y abrir un .xml, plegados en «Más opciones»
      // (cerrado por defecto; abierto si el cuadro de pegar lo está). Lo demás, a la vista.
      const more = h('details', { class: 'more-opts work-more', id: 'workMore', open: moreOpen || !pasteBox.hidden || null, ontoggle: (e) => { moreOpen = e.target.open; } }, [
        h('summary', {}, [t('work.more')]),
        h('div', { class: 'row-wrap' }, [
          h('button', { type: 'button', class: 'ghost', onclick: () => { pasteBox.hidden = !pasteBox.hidden; if (!pasteBox.hidden) pasteArea.focus(); } }, [t('work.paste')]),
          ...xt.buttons]),
        xt.extra,
        pasteBox,
      ]);
      container.appendChild(h('div', { class: 'work-main' }, [
        h('div', { class: 'work-tools' }, [
          h('label', { class: 'small' }, [t('work.example'), ' ', exSelect]),
          h('button', { type: 'button', class: 'ghost', onclick: () => hooks.dispatch({ type: 'table', rows: [] }, {}) }, [t('work.clear')]),
          // F2c, T020: entrada a M0 (practicar desde un enunciado), con su propia tabla; «Atrás» vuelve al taller.
          hooks.toM0 ? h('button', { type: 'button', class: 'ghost', onclick: () => hooks.toM0() }, [t('work.toM0')]) : null,
        ]),
        hooks.random ? randomGroup() : null,
        randomNoticeEl(ctx),
        more,
        h('fieldset', { class: 'mode' }, [h('legend', {}, [t('work.modeLegend')]), radio('pred', t('work.modePred')), radio('succ', t('work.modeSucc')),
          h('label', { style: 'margin-left:auto' }, [showComputed, ' ', t('work.showComputed')])]),
        h('div', { class: 'scroll-box' }, [table]),
        h('button', { type: 'button', class: 'ghost', style: 'align-self:flex-start', onclick: () => { tbody.appendChild(rowEl({})); tbody.lastChild.querySelector('input').focus(); } }, [t('work.add')]),
      ]));
      container.appendChild(side);
      refs = { tbody, side, table };
      partial(ctx);
    }

    function randomGroup() {
      const sel = h('select', { id: 'workRandLevel', onchange: (e) => { randLevel = e.target.value; } },
        ['easy', 'medium', 'hard'].map((k) => h('option', { value: k, selected: k === randLevel }, [t(`ex.levels.${k}`)])));
      const go = () => {
        const rows = hooks.random(randLevel);
        if (!rows) return;
        randShown = { rows: JSON.stringify(rows), level: randLevel, n: rows.length };
        const tools = container.querySelector('.work-random');
        const note = randomNoticeEl({ rows });
        if (tools && note && !container.querySelector('.work-notice')) tools.after(note);
        const btn = container.querySelector('#workRandom');
        if (btn) btn.focus();
      };
      return h('div', { class: 'work-random', role: 'group', 'aria-label': t('work.randomGroup'), hidden: !api.RANDOM_VISIBLE }, [
        h('button', { type: 'button', class: 'ghost', id: 'workRandom', onclick: go }, [t('work.random')]),
        h('label', { class: 'small', for: 'workRandLevel' }, [t('work.randomLevel')]), sel]);
    }
    // El aviso se ve mientras la tabla es la que se acaba de poner al azar.
    function randomNoticeEl(ctx) {
      const rows = ctx.rows.map((r) => ({ id: r.id, name: r.name || '', duration: String(r.duration), links: r.links }));
      if (!randShown || JSON.stringify(rows) !== randShown.rows) { randShown = null; return null; }
      return h('p', { class: 'banner small work-notice', role: 'status' }, [randomNotice(hooks.lang(), randShown.level, randShown.n)]);
    }

    function partial(ctx) {
      if (!refs) return;
      lastCtx = ctx;
      const { h, clear } = G.dom;
      const s = hooks.state();
      const report = ctx.report;
      const trs = [...refs.tbody.querySelectorAll('tr')];
      trs.forEach((tr) => tr.querySelectorAll('input').forEach((i) => { i.removeAttribute('aria-invalid'); i.classList.remove('warn'); }));
      // Las filas vacías no cuentan para core/project pero sí están en la tabla: el índice coincide con el de las filas.
      for (const m of marks(report)) {
        const el = trs[m.row] && trs[m.row].querySelector(`[data-f="${m.field}"]`);
        if (!el) continue;
        if (m.kind === 'warn') el.classList.add('warn'); else el.setAttribute('aria-invalid', 'true');
      }
      const other = ctx.project ? Object.fromEntries(G.project.toRows(ctx.project, s.mode === 'succ' ? 'pred' : 'succ').map((r) => [r.id, r.links])) : {};
      refs.table.querySelectorAll('[data-computed]').forEach((c) => { c.hidden = !ctx.showComputed; });
      trs.forEach((tr) => {
        const id = tr.querySelector('[data-f="id"]').value.trim().toUpperCase();
        const cc = tr.querySelector('td[data-computed]');
        if (cc) cc.textContent = other[id] || (ctx.project && other[id] === '' ? '—' : '');
      });
      if (hooks.compact) {
        // M0: decoración de las filas (camino, ciclo y, tras comprobar, correspondencia) y duraciones solo si el enunciado las tiene.
        refs.table.querySelectorAll('[data-dur]').forEach((c) => { c.hidden = !!ctx.noDuration; });
        const deco = decorate(readRows(), s.mode, ctx.deco, hooks.lang());
        refs.table.querySelectorAll('[data-corr]').forEach((c) => { c.hidden = !(ctx.deco && ctx.deco.map); });
        trs.forEach((tr, k) => {
          const d = deco[k];
          tr.className = d.tag ? `m0-${d.tag}` : '';
          const links = tr.querySelector('[data-f="links"]');
          links.classList.remove('m0-cycle', 'm0-red', 'm0-path');
          if (d.links) links.classList.add(`m0-${d.links}`);
          tr.querySelector('td[data-corr]').textContent = d.note || '';
        });
        return;
      }
      if (xt) xt.update();
      clear(refs.side);
      const msg = messages(hooks.lang(), report, ctx.project, ctx.solution, ctx.numFmt, ctx.hideDuration);
      if (msg.errorsHead) refs.side.appendChild(h('div', { class: 'issues err', role: 'alert' }, [h('strong', {}, [msg.errorsHead]),
        ...msg.errors.map((x) => h('p', {}, [x]))]));
      if (msg.warningsHead) refs.side.appendChild(h('div', { class: 'issues warn' }, [h('strong', {}, [msg.warningsHead]),
        ...msg.warnings.map((x) => h('p', {}, [x]))]));
      if (msg.ready) {
        refs.side.appendChild(h('div', { class: 'issues okbox' }, [
          h('p', {}, [msg.ready]),
          h('div', { class: 'row-wrap' }, [
            h('button', { type: 'button', class: 'ghost', onclick: () => hooks.goStage(0) }, [t('work.stepByStep')]),
            msg.structureOnly ? null : h('button', { type: 'button', class: 'ghost', onclick: () => hooks.goStage('critical') }, [t('work.results')]),
            h('button', { type: 'button', class: 'ghost', onclick: () => hooks.goStage('cmp') }, [t('work.compare')]),
            h('button', { type: 'button', class: 'ghost', onclick: () => hooks.goStage('reto') }, [t('work.reto')]),
          ]),
        ]));
      } else if (msg.empty) {
        refs.side.appendChild(h('p', { class: 'muted' }, [msg.empty]));
      }
      refs.side.appendChild(h('p', { class: 'muted small' }, [t('work.urlNote')]));
    }

    return { render: (ctx, isFull) => (isFull || !refs ? full(ctx) : partial(ctx)) };
  }

  // ---------- Ganchos de M0 (F2c, T015–T016) ----------

  const norm = (v) => String(v == null ? '' : v).trim().toUpperCase();
  const RANK = { path: 1, red: 2, cycle: 3 };

  // Decoración de cada fila: tag (cycle, path, o tras comprobar bad, warn y ok), clase del campo de precedencias
  // (cycle, red o path: cada precedencia vive en la fila de la posterior con predecesoras y en la de la precedente
  // con posteriores) y la nota de correspondencia. deco = { cycle, redundant, path: { edge, path }, map, bad, warn }.
  function decorate(rows, mode, deco, lang) {
    const d = deco || {};
    const ids = rows.map((r) => norm(r.id));
    const out = rows.map(() => ({ tag: null, links: null, note: null }));
    const mark = (p, a, cls) => {
      const k = ids.indexOf(mode === 'succ' ? p : a);
      if (k >= 0 && (RANK[cls] || 0) > (RANK[out[k].links] || 0)) out[k].links = cls;
    };
    const tagRows = (list, tag) => ids.forEach((id, k) => { if (id && list.includes(id) && !out[k].tag) out[k].tag = tag; });
    if (d.cycle && d.cycle.length) {
      d.cycle.forEach((x, i) => mark(x, d.cycle[(i + 1) % d.cycle.length], 'cycle'));
      tagRows(d.cycle, 'cycle');
    }
    for (const [p, a] of d.redundant || []) mark(p, a, 'red');
    if (d.path && d.path.path) {
      const ps = d.path.path;
      for (let i = 0; i + 1 < ps.length; i++) mark(ps[i], ps[i + 1], 'path');
      if (d.path.edge) mark(d.path.edge[0], d.path.edge[1], 'red');
      tagRows(ps, 'path');
    }
    if (d.map) {
      const bad = d.bad || [];
      const warn = d.warn || [];
      ids.forEach((id, k) => {
        if (!id) return;
        const r = d.map[id];
        out[k].note = r === undefined ? '—' : r === id ? `= ${r}` : I.t(lang, 'm0.diag.corrMark', { id: r });
        if (out[k].tag !== 'cycle') out[k].tag = bad.includes(id) ? 'bad' : warn.includes(id) ? 'warn' : 'ok';
      });
    }
    return out;
  }

  // RANDOM_VISIBLE: «Tabla al azar» se ve desde la publicación de la F3a (T017, P8).
  const api = { create, FIELD, issueText, marks, messages, decorate, randomRows, randomNotice, RANDOM_VISIBLE: true };
  root.PNL = root.PNL || {};
  root.PNL.editor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
