/*
 * exam-own — el editor de la tabla propia de examen.html (spec f5g-tabla-examen, AC1, AC4, AC9–AC13; plan P7; T007;
 * tableros 168–171). Llega con la familia xo al elegir «Tabla propia» en «Proyecto». «Tu tabla»: actividad, duración,
 * predecesoras, a, m y b (con a, m y b la duración se apaga y sale tₑ), «Quitar» por fila y, en una fila de botones,
 * «+ Añadir actividad», «Pegar desde una hoja de cálculo» y «Desde un enlace del laboratorio» (abren su panel debajo, uno
 * cada vez) y «Abrir .xml de MS Project o ProjectLibre». Los errores, por fila (casillas con aria-invalid y la lista
 * debajo). Cargar un enlace o un archivo con la tabla con datos pide confirmación en línea (role="alertdialog", como la
 * F5f); lo cargado deja una caja (role="status") con lo que se ha quitado, y lo que no se carga, la razón (role="alert");
 * la caja se va al editar la tabla, cambiar de proyecto o cargar otra. Teclear no rehace la tabla: cada tecla pasa a la
 * página (onRows con typed) y aquí solo se marcan los errores y tₑ. Todo con textContent (lo pegado y lo importado, texto).
 * La parte sin DOM (blank, untouched, fieldsOf, errorLines, loadError, warnLines, relList, clip) se prueba en Node.
 * create(hooks) → { el, sync(), mark(), reset() }; hooks = { t, num, lang(), nota(), rows(), onRows(rows, { typed }), need(fams) }.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const EO = () => (isNode ? require('./core/examown.js') : root.PNL.examown);

  const COLS = ['id', 'duration', 'links', 'a', 'm', 'b'];
  const AMB = ['a', 'm', 'b'];
  const str = (v) => (v == null ? '' : String(v));
  const emptyRow = (id) => ({ id: id || '', duration: '', links: '', a: '', m: '', b: '' });
  const blank = (r) => COLS.every((f) => !str(r && r[f]).trim());
  /** Sin nada escrito salvo los identificadores (la fila «A» del principio): sin errores a la vista. */
  const untouched = (rows) => (rows || []).every((r) => COLS.every((f) => f === 'id' || !str(r && r[f]).trim()));
  const hasAmb = (rows) => (rows || []).some((r) => AMB.some((f) => str(r && r[f]).trim()));
  const numOf = (v) => { const s = str(v).trim().replace(',', '.'); return /^\d{1,2}(\.\d{1,2})?$/.test(s) ? Number(s) : NaN; };
  /** Las casillas que señala un error de la tabla. */
  function fieldsOf(e, row) {
    switch (e.code) {
      case 'badDuration': return ['duration'];
      case 'ambPartial': return AMB.filter((f) => !str(row && row[f]).trim());
      case 'badAmb': return AMB.filter((f) => Number.isNaN(numOf(row && row[f])));
      case 'ambOrder': { const [a, m, b] = AMB.map((f) => numOf(row[f])); return a > m ? (m > b ? AMB : ['a', 'm']) : ['m', 'b']; }
      case 'unknownRef': case 'selfRef': case 'cycle': return ['links'];
      case 'tooMany': return [];
      default: return ['id'];
    }
  }
  const lower = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
  /** Las líneas de los errores de la tabla: los de estructura, con los textos del taller; los propios, «Fila n · id: …». */
  function errorLines(parsed, rows, t) {
    return parsed.errors.map((e) => {
      const ids = (e.ids || []).join(', ');
      const own = ['badDuration', 'ambPartial', 'badAmb', 'ambOrder', 'tooMany'].includes(e.code);
      if (!own) return t(`issue.${e.code}`, { row: e.row == null ? '' : e.row + 1, ids, a: (e.ids || [])[0], b: (e.ids || [])[1] });
      const text = t(`exam.page.own.err.${e.code}`);
      if (e.row == null) return text;
      const id = str(rows[e.row] && rows[e.row].id).trim().toUpperCase();
      return t(id ? 'exam.page.own.rowErr' : 'exam.page.own.rowErrNoId', { row: e.row + 1, id, text: lower(text) });
    });
  }
  const REL = { en: { FS: 'FS', SS: 'SS', FF: 'FF', SF: 'SF' }, es: { FS: 'FC', SS: 'CC', FF: 'FF', SF: 'CF' } };
  /** «A → B (SF +6), C → D (FF +1,5)»: los códigos de la notación elegida y el desfase con su signo si no es 0. */
  function relList(rels, nota, num) {
    return rels.map((x) => {
      const lag = Math.abs(x.lag) > 1e-9 ? ` ${x.lag > 0 ? '+' : '−'}${num(Math.round(Math.abs(x.lag) * 100) / 100)}` : '';
      return `${x.from} → ${x.to} (${(REL[nota] || REL.en)[x.type]}${lag})`;
    }).join(', ');
  }
  /** Lo que no se ha cargado: [primera línea en negrita o null, razón]. */
  function loadError(r, file, t, nota, num) {
    if (r.error === 'xml') return [t('xch.notOpened', { file }), t(`xch.err.${r.xml}`, { ids: (r.ids || []).join(', ') })];
    const why = r.error === 'rels' ? t('exam.page.own.load.rels', { list: relList(r.rels, nota, num) }) : t(`exam.page.own.load.${r.error}`);
    return file != null ? [t('xch.notOpened', { file }), why] : [null, why];
  }
  /** Los avisos de lo cargado (los del .xml, con los textos de la F5f). */
  function warnLines(warnings, t) {
    return (warnings || []).map((w) => {
      if (w.code !== 'xml') return t(`exam.page.own.warn.${w.code}`);
      const ids = w.ids || [];
      return t(`xch.warn.${w.xml}`, { list: ids.length ? `: ${ids.join(', ')}` : '', ids: ids.join(', '), names: '' });
    });
  }
  /** Lo pegado o cargado, a la medida de la tabla: 16 filas y los topes de las casillas. → { rows, cut } */
  function clip(rows) {
    const E = EO();
    const used = (rows || []).filter((r) => !blank(r));
    const out = used.slice(0, E.MAX_ROWS).map((r) => Object.fromEntries(COLS.map((f) => [f, str(r[f]).slice(0, E.FIELD_MAX[f])])));
    return { rows: out, cut: used.length - out.length };
  }

  function create(hooks) {
    const { h, clear } = root.PNL.dom;
    const t = (k, p) => hooks.t(k, p);
    // Sin nombre (no es una región aparte): la región con nombre es la de la tabla, «Tu tabla» (axe: landmark-unique).
    const el = h('section', { class: 'xo', id: 'exOwnBox' }, []);
    let panel = null;           // 'paste' | 'link' | null
    // La caja y la confirmación guardan cómo se escriben, no el texto: cambian con el idioma y la notación (revisión F17).
    let notice = null;          // () => { kind: 'ok' | 'err', title, lines }
    let confirm = null;         // { what: () => texto, run, back }
    let linkText = '';
    let built = null;           // lo que se dibujó: idioma, notación, filas y modo
    const rows = () => { const r = hooks.rows(); return r && r.length ? r : [emptyRow('A')]; };
    const sig = () => JSON.stringify([hooks.lang(), hooks.nota(), rows().length, hasAmb(rows()), panel, !!notice, notice && notice().title, !!confirm]);
    const focus = (id) => root.setTimeout(() => { const x = root.document.getElementById(id); if (x) x.focus(); }, 0);

    /** Las filas tal como están escritas en la tabla. */
    function readRows() {
      return [...el.querySelectorAll('#exOwn tbody tr')].map((tr) => {
        const r = emptyRow();
        for (const inp of tr.querySelectorAll('input[data-f]')) r[inp.getAttribute('data-f')] = inp.value;
        return r;
      });
    }
    /** Filas nuevas (añadir, quitar, pegar, cargar): la página las guarda y se rehace la tabla. */
    function commit(next, keep) {
      if (!keep) notice = null;
      hooks.onRows(next.length ? next : [emptyRow('A')], { typed: false });
    }
    function typed() {
      const before = hasAmb(rows());
      if (notice) { notice = null; paintNotice(); }
      const next = readRows();
      hooks.onRows(next, { typed: true });
      if (hasAmb(next) !== before) build(); else mark();
    }

    function cellInput(i, f, r, amb) {
      const label = t(`exam.page.own.col.${f}`);
      return h('input', {
        id: `exOwn-${i}-${f}`, 'data-f': f, value: str(r[f]), autocomplete: 'off', spellcheck: 'false',
        inputmode: f === 'id' || f === 'links' ? null : (f === 'duration' ? 'numeric' : 'decimal'),
        maxlength: String(EO().FIELD_MAX[f]), disabled: f === 'duration' && amb,
        'aria-label': t('exam.page.own.cell', { col: label, n: i + 1 }), 'aria-invalid': 'false', oninput: typed,
      });
    }
    function table() {
      const rs = rows(); const amb = hasAmb(rs);
      const head = h('tr', {}, COLS.concat(['te']).map((f) => h('th', { scope: 'col' }, [t(`exam.page.own.col.${f}`)]))
        .concat([h('th', { scope: 'col' }, [h('span', { class: 'sr-only' }, [t('exam.page.own.remove', { id: '' }).trim()])])]));
      const body = rs.map((r, i) => h('tr', { 'data-row': String(i) }, COLS.map((f) => h('td', {}, [cellInput(i, f, r, amb)]))
        .concat([h('td', { class: 'num', 'data-out': 'te' }, ['—']), h('td', {}, [h('button', {
          type: 'button', class: 'ghost small-btn', id: `exOwnDel-${i}`, 'aria-label': t('exam.page.own.remove', { id: str(r.id).trim().toUpperCase() || String(i + 1) }),
          onclick: () => { const now = readRows().filter((_, j) => j !== i); commit(now); focus(now.length ? `exOwnDel-${Math.max(0, i - 1)}` : 'exOwnAdd'); },
        }, ['×'])])])));
      return h('div', { class: 'xo-scroll', tabindex: '0', role: 'region', 'aria-label': t('exam.page.own.title') },
        [h('table', { class: 'data xo-table', id: 'exOwn' }, [h('thead', {}, [head]), h('tbody', {}, body)])]);
    }
    function toggle(k) { panel = panel === k ? null : k; confirm = null; build(); focus(panel ? (k === 'paste' ? 'exOwnPasteText' : 'exOwnLinkText') : `exOwn-${k}Btn`); }
    function tools() {
      const tb = (id, key, k, onclick) => h('button', { type: 'button', class: 'ghost', id, 'aria-expanded': k ? String(panel === k) : null, 'aria-controls': k && panel === k ? 'exOwnPanel' : null, onclick }, [t(`exam.page.own.${key}`)]);
      const file = h('input', { type: 'file', id: 'exOwnFile', accept: '.xml,application/xml,text/xml', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true',
        onchange: (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) openFile(f); } });
      const tools = h('div', { class: 'xo-tools' }, [
        tb('exOwnAdd', 'add', null, () => { const now = readRows(); if (now.length >= EO().MAX_ROWS) return; commit(now.concat([emptyRow()])); focus(`exOwn-${now.length}-id`); }),
        tb('exOwn-pasteBtn', 'paste', 'paste', () => toggle('paste')),
        tb('exOwn-linkBtn', 'link', 'link', () => toggle('link')),
        tb('exOwnXml', 'xml', null, () => file.click()), file]);
      // Como mucho 16 filas (revisión F3): con 16, «+ Añadir actividad» se apaga.
      if (rows().length >= EO().MAX_ROWS) tools.querySelector('#exOwnAdd').disabled = true;
      return tools;
    }
    function panelEl() {
      if (panel === 'paste') {
        const area = h('textarea', { id: 'exOwnPasteText', rows: '4', 'aria-describedby': 'exOwnPasteHint', 'aria-label': t('exam.page.own.paste') });
        return h('div', { class: 'xo-panel', id: 'exOwnPanel' }, [h('p', { class: 'xm-hint', id: 'exOwnPasteHint' }, [t('exam.page.own.pasteHint')]), area,
          h('div', {}, [h('button', { type: 'button', class: 'ghost', id: 'exOwnPasteApply', onclick: () => {
            // «Añadir» añade las filas pegadas detrás de las que ya hay, como en el taller; la tabla del principio (solo
            // la fila «A», sin nada escrito) se sustituye (revisión del cap. 18).
            const pasted = (EO().pasteRows(area.value) || []).filter((r) => !blank(r));
            if (!pasted.length) return;
            const now = readRows();
            const kept = untouched(now) ? [] : now.filter((r) => !blank(r));
            const c = clip(kept.concat(pasted));
            panel = null;
            notice = c.cut ? () => ({ kind: 'ok', title: null, lines: [t('exam.page.own.clipped', { n: c.cut })] }) : null;
            commit(c.rows, true);
            focus(`exOwn-${Math.min(kept.length, c.rows.length - 1)}-id`);
          } }, [t('exam.page.own.pasteApply')])])]);
      }
      if (panel === 'link') {
        const input = h('input', { type: 'text', id: 'exOwnLinkText', value: linkText, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'exOwnLinkHint', 'aria-label': t('exam.page.own.link'),
          oninput: (e) => { linkText = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); loadLink(); } } });
        return h('div', { class: 'xo-panel', id: 'exOwnPanel' }, [h('p', { class: 'xm-hint', id: 'exOwnLinkHint' }, [t('exam.page.own.linkHint')]),
          h('div', { class: 'xo-go' }, [input, h('button', { type: 'button', class: 'ghost', id: 'exOwnLinkLoad', onclick: loadLink }, [t('exam.page.own.linkLoad')])])]);
      }
      return null;
    }
    // ---------- traer de fuera ----------
    /** Con la tabla con datos, la confirmación en línea; si no, se carga ya. */
    function ask(what, run, back) {
      // what: () => el texto de lo que se carga, en el idioma de ahora.
      if (untouched(rows())) { run(); return; }
      confirm = { what, run, back };
      build();
      focus('exOwnYes');
    }
    function loaded(r, from, file) {
      const c = clip(r.rows);
      const n = c.rows.length;
      notice = () => {
        const lines = warnLines(r.warnings, t);
        if (c.cut) lines.push(t('exam.page.own.clipped', { n: c.cut }));
        return { kind: 'ok', title: t(n === 1 ? 'exam.page.own.loadedOne' : 'exam.page.own.loaded', { from: t(`exam.page.own.from.${from}`, { file }), n }), lines };
      };
      panel = null; confirm = null;
      commit(c.rows, true);
    }
    function failed(r, file) {
      notice = () => { const [title, why] = loadError(r, file, t, hooks.nota(), hooks.num); return { kind: 'err', title, lines: [why] }; };
      confirm = null;
      build();
    }
    function loadLink() {
      const text = linkText;
      if (!text.trim()) return;
      const go = () => {
        const r = EO().fromLink(text);
        if (!r.ok) { failed(r, null); focus('exOwnLinkText'); return; }
        ask(() => t('exam.page.own.what.link'), () => { loaded(r, 'link'); focus('exOwn-0-id'); }, 'exOwnLinkLoad');
      };
      const p = hooks.need(['xl']);
      if (p) p.then(go, () => {}); else go();
    }
    function openFile(f) {
      const go = () => {
        if (f.size > root.PNL.xml.MAX_SIZE) { failed({ error: 'xml', xml: 'tooBig' }, f.name); focus('exOwnXml'); return; }
        f.text().then((text) => {
          const r = EO().fromXml(text, { lang: hooks.lang() });
          if (!r.ok) { failed(r, f.name); focus('exOwnXml'); return; }
          ask(() => t('exam.page.own.what.file', { file: f.name }), () => { loaded(r, 'file', f.name); focus('exOwn-0-id'); }, 'exOwnXml');
        }, () => { failed({ error: 'xml', xml: 'readFail' }, f.name); focus('exOwnXml'); });
      };
      const p = hooks.need(['xm']);
      if (p) p.then(go, () => {}); else go();
    }
    function confirmEl() {
      if (!confirm) return null;
      const c = confirm;
      return h('div', { class: 'banner xo-confirm', id: 'exOwnConfirm', role: 'alertdialog', 'aria-labelledby': 'exOwnConfirmText' }, [
        h('span', { id: 'exOwnConfirmText' }, [t('exam.page.own.confirm', { what: c.what() })]),
        h('button', { type: 'button', class: 'ghost', id: 'exOwnYes', onclick: () => { confirm = null; c.run(); } }, [t('exam.page.own.confirmYes')]),
        h('button', { type: 'button', class: 'ghost', id: 'exOwnNo', onclick: () => { confirm = null; build(); focus(c.back); } }, [t('exam.page.own.confirmNo')])]);
    }
    const noticeBox = h('div', { id: 'exOwnNotice' }, []);
    function paintNotice() {
      clear(noticeBox);
      if (!notice) return;
      const n = notice();
      if (n.kind === 'err') {
        noticeBox.appendChild(h('div', { class: 'xo-err', role: 'alert' }, [n.title ? h('strong', {}, [n.title]) : null, ...n.lines.map((x) => h('p', {}, [x]))]));
        return;
      }
      noticeBox.appendChild(h('div', { class: 'xo-note', role: 'status' }, [n.title ? h('strong', {}, [n.title]) : null,
        n.lines.length ? (n.title ? h('ul', {}, n.lines.map((x) => h('li', {}, [x]))) : h('p', {}, [n.lines.join(' ')])) : null]));
    }
    const errBox = h('ul', { class: 'xo-errs', id: 'exOwnErrors', role: 'status', hidden: true }, []);

    // ---------- dibujar y marcar ----------
    function build() {
      const focused = root.document.activeElement && el.contains(root.document.activeElement) ? root.document.activeElement.id : null;
      clear(el);
      el.appendChild(h('h2', { id: 'exOwnHead' }, [t('exam.page.own.title')]));
      el.appendChild(h('p', { class: 'xm-hint' }, [t('exam.page.own.hint')]));
      el.appendChild(table());
      el.appendChild(errBox);
      el.appendChild(tools());
      const pe = panelEl(); if (pe) el.appendChild(pe);
      const ce = confirmEl(); if (ce) el.appendChild(ce);
      el.appendChild(noticeBox);
      paintNotice();
      built = sig();
      mark();
      if (focused && root.document.getElementById(focused)) root.document.getElementById(focused).focus();
    }
    /** Los errores por fila (casillas y lista) y la columna tₑ, sin rehacer la tabla. */
    function mark() {
      const rs = readRows();
      const parsed = EO().parse(rs);
      const quiet = untouched(rs) || parsed.empty;
      const bad = new Map();
      if (!quiet) for (const e of parsed.errors) if (e.row != null) bad.set(e.row, (bad.get(e.row) || []).concat(fieldsOf(e, rs[e.row])));
      if (!quiet) for (const e of parsed.errors.filter((x) => x.code === 'cycle')) rs.forEach((r, i) => { if ((e.ids || []).includes(str(r.id).trim().toUpperCase())) bad.set(i, (bad.get(i) || []).concat(['links'])); });
      const te = parsed.ok && parsed.amb ? Object.fromEntries(parsed.acts.map((a) => [a.id, a.d])) : {};
      for (const tr of el.querySelectorAll('#exOwn tbody tr')) {
        const i = Number(tr.getAttribute('data-row'));
        tr.classList.toggle('bad', bad.has(i));
        for (const inp of tr.querySelectorAll('input[data-f]')) inp.setAttribute('aria-invalid', String((bad.get(i) || []).includes(inp.getAttribute('data-f'))));
        const id = str(rs[i] && rs[i].id).trim().toUpperCase();
        tr.querySelector('td[data-out="te"]').textContent = te[id] != null ? hooks.num(te[id]) : '—';
      }
      clear(errBox);
      const lines = quiet ? [] : errorLines(parsed, rs, t);
      for (const x of lines) errBox.appendChild(h('li', {}, [x]));
      errBox.hidden = !lines.length;
    }
    /** Al volver a dibujar la página: se rehace solo si ha cambiado lo que se ve (idioma, notación, filas o modo). */
    function sync() {
      const rs = rows();
      const shown = readRows();
      if (built !== sig() || JSON.stringify(shown) !== JSON.stringify(rs.map((r) => Object.assign(emptyRow(), r)))) build();
    }
    /** Al cambiar de proyecto: fuera la caja, el panel y la confirmación. */
    function reset() { notice = null; panel = null; confirm = null; built = null; }
    build();
    return { el, sync, mark, reset };
  }

  const api = { COLS, emptyRow, blank, untouched, hasAmb, fieldsOf, errorLines, relList, loadError, warnLines, clip, create };
  root.PNL = root.PNL || {};
  root.PNL.examOwnPage = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
