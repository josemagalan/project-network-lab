/*
 * xch — el intercambio con MS Project y ProjectLibre en la página (spec f5f-intercambio; plan P5; tableros 164–167, aprobados
 * el 1-12-2026). Grupo xc, bajo demanda: lo carga dom.xchTools al pulsar «Exportar…» o al elegir un archivo. El XML lo
 * escriben y lo leen core/mspdi y core/xml; aquí, el panel de exportar, la lectura del archivo (en el navegador, sin subir
 * nada), la confirmación en línea antes de reemplazar una tabla propia con datos y la caja de lo abierto o del error.
 *
 * El hueco (slot) de cada vista lleva su spec (dom.xchTools) y tres partes, en este orden: el panel, la confirmación y el
 * aviso. El aviso de lo abierto se guarda aquí (una sola vez para toda la página) con la vista de destino y la tabla que
 * dejó: cuando la tabla cambia (se edita, se cambia de proyecto o se abre otro archivo), se quita (pregunta 3 del tablero
 * 166). No va a la dirección.
 */
(function (root) {
  'use strict';

  const G = root.PNL;
  const { h, clear } = G.dom;
  const M = G.mspdi;
  const X = G.xml;
  const T = (lang, k, p) => G.i18n.t(lang, `xch.${k}`, p);

  let notice = null;   // { kind: 'ok'|'error', view, from, file, n, warnings, code, sig }

  /** El lunes siguiente a hoy (spec, punto 6; si hoy es lunes, el de la semana que viene), en la hora local. */
  function nextMonday(now) {
    const d = new Date(now || Date.now());
    d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // La tabla propia de cada vista, para saber si se edita (el aviso se quita) y si tiene datos (se confirma).
  const ownRows = (view, s) => (view === 'work' ? s.t : view === 'gpr' ? s.qt : s.wt);
  const sigOf = (view, s) => JSON.stringify(view === 'work' ? [s.v, s.t, s.mode] : view === 'gpr' ? [s.v, s.qe, s.qt] : [s.v, s.we, s.wt, s.wr, s.wm]);
  const hasData = (view, s) => {
    const rows = ownRows(view, s);
    return !!rows && rows.some((r) => Object.values(r || {}).some((x) => String(x == null ? '' : x).trim()));
  };

  function part(slot, name) {
    const order = ['panel', 'confirm', 'notice'];
    let el = slot.querySelector(`:scope > [data-part="${name}"]`);
    if (el) return el;
    el = h('div', { 'data-part': name });
    const next = order.slice(order.indexOf(name) + 1).map((n) => slot.querySelector(`:scope > [data-part="${n}"]`)).find(Boolean);
    slot.insertBefore(el, next || null);
    return el;
  }
  const exportBtnOf = (slot) => root.document.getElementById(`${slot.xchSpec.view}XchExport`);

  function download(name, text) {
    const blob = new root.Blob([text], { type: 'application/xml;charset=utf-8' });
    const url = root.URL.createObjectURL(blob);
    const a = root.document.createElement('a');
    a.href = url; a.download = name; a.hidden = true;
    root.document.body.appendChild(a);
    a.click();
    a.remove();
    root.setTimeout(() => root.URL.revokeObjectURL(url), 1000);
  }

  // ---------- Exportar ----------

  /** El archivo de la vista: el texto MSPDI y su nombre (null si la tabla no se puede exportar). */
  function build(spec, start, target) {
    const lang = spec.lang();
    const src = spec.source();
    if (!src || src.reason) return null;
    const title = src.example ? src.example.title : T(lang, 'ownTitle');
    const from = spec.view === 'work' ? M.fromWork : spec.view === 'gpr' ? M.fromGpr : M.fromRes;
    const text = M.write(from(src.project, title, lang), { start, lang, target });
    return { text, name: `${src.example ? src.example.id : T(lang, 'file.own')}-${T(lang, `file.${spec.view}`)}.xml` };
  }

  function closePanel(slot) {
    const p = slot.querySelector(':scope > [data-part="panel"]');
    if (p) p.remove();
    const btn = exportBtnOf(slot);
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function panel(slot, btn) {
    const spec = slot.xchSpec; const v = spec.view; const lang = spec.lang();
    if (btn.disabled) return;
    const box = part(slot, 'panel');
    clear(box);
    const start = h('input', { type: 'date', id: `${v}XchStart`, value: nextMonday(), required: true, 'aria-describedby': `${v}XchStartHint` });
    const err = h('p', { class: 'xch-err', id: `${v}XchStartErr`, role: 'status', hidden: true });
    const radio = (id, value, checked) => h('label', {}, [h('input', { type: 'radio', name: `${v}XchTarget`, id, value, checked }), ' ', T(lang, value)]);
    const kids = [
      h('label', { class: 'xch-start' }, [T(lang, 'start'), ' ', start]),
      h('p', { class: 'muted small', id: `${v}XchStartHint` }, [T(lang, 'startHint')]),
    ];
    if (v === 'gpr') {
      kids.push(h('fieldset', { class: 'xch-target', 'aria-describedby': `${v}XchTargetHint` }, [h('legend', {}, [T(lang, 'target')]),
        radio(`${v}XchMsp`, 'msp', true), radio(`${v}XchPl`, 'pl', false)]));
      kids.push(h('p', { class: 'muted small', id: `${v}XchTargetHint` }, [T(lang, 'targetHint')]));
    }
    const done = () => { closePanel(slot); btn.focus(); };
    kids.push(h('div', { class: 'xch-row' }, [
      h('button', { type: 'button', class: 'ghost', id: `${v}XchGo`, onclick: () => {
        // Los años que admite MS Project (revisión F7): un año de dos cifras deja el campo en 0026.
        const y = /^(\d{4})-\d{2}-\d{2}$/.exec(start.value);
        let out = null;
        try {
          const pl = root.document.getElementById(`${v}XchPl`);
          if (y && +y[1] >= 1984 && +y[1] <= 2149) out = build(spec, start.value, pl && pl.checked ? 'pl' : 'msp');
        } catch { out = null; }
        if (!out) { err.hidden = false; err.textContent = T(lang, 'badStart'); start.focus(); return; }
        download(out.name, out.text);
        done();
      } }, [T(lang, 'download')]),
      h('button', { type: 'button', class: 'ghost', id: `${v}XchCancel`, onclick: done }, [T(lang, 'cancel')]),
    ]));
    kids.push(err);
    kids.push(h('p', { class: 'muted small' }, [T(lang, 'exportHint')]));
    box.appendChild(h('div', { class: 'xch-panel', id: `${v}XchPanel`, role: 'group', 'aria-label': T(lang, 'panel') }, kids));
    btn.setAttribute('aria-expanded', 'true');
    start.focus();
  }

  // ---------- Abrir ----------

  function showError(slot, file, code, ids) {
    const spec = slot.xchSpec;
    notice = { kind: 'error', view: spec.view, file, code, ids: ids || [], sig: sigOf(spec.view, spec.state()) };
    paint(slot);
  }

  /** Lee el archivo elegido y lo abre en su vista, con la confirmación si reemplaza una tabla propia con datos. */
  function open(file, slot, openBtn) {
    const spec = slot.xchSpec; const lang = spec.lang();
    notice = null;
    paint(slot);
    const c = slot.querySelector(':scope > [data-part="confirm"]');
    if (c) c.remove();
    if (file.size > X.MAX_SIZE) { showError(slot, file.name, 'tooBig'); return Promise.resolve(); }
    return file.text().then((text) => {
      const r = M.read(text, { lang });
      if (!r.ok) { showError(slot, file.name, r.error, r.ids); return; }
      const apply = () => {
        notice = { kind: 'ok', view: r.view, from: spec.view, file: file.name, n: r.rows.length, warnings: r.warnings, sig: null, focus: true };
        spec.dispatch({ type: 'xmlOpen', view: r.view, rows: r.rows, res: r.res, mode: r.mode }, { push: true });
      };
      if (!hasData(r.view, spec.state())) { apply(); return; }
      const box = part(slot, 'confirm');
      clear(box);
      const v = spec.view;
      const yes = h('button', { type: 'button', class: 'ghost', id: `${v}XchYes`, onclick: () => { box.remove(); apply(); } }, [T(lang, 'confirmYes')]);
      box.appendChild(h('div', { class: 'banner xch-confirm', id: `${v}XchConfirm`, role: 'alertdialog', 'aria-labelledby': `${v}XchConfirmText` }, [
        h('span', { id: `${v}XchConfirmText` }, [T(lang, 'confirm', { file: file.name, view: T(lang, `view.${r.view}`), viewOf: T(lang, `viewOf.${r.view}`) })]),
        yes,
        h('button', { type: 'button', class: 'ghost', id: `${v}XchNo`, onclick: () => { box.remove(); openBtn.focus(); } }, [T(lang, 'confirmNo')]),
      ]));
      yes.focus();
    }, () => showError(slot, file.name, 'readFail'));
  }

  // ---------- La caja de lo abierto o del error ----------

  function warnLine(lang, w, view) {
    const items = w.ids.concat(w.names || []);
    const list = items.length ? `: ${items.join(', ')}` : '';
    const key = w.code === 'rounded' && view === 'rs' ? 'roundedRs' : w.code;
    return T(lang, `warn.${key}`, { list, ids: w.ids.join(', '), names: (w.names || []).join(', ') });
  }

  function paint(slot) {
    const spec = slot.xchSpec; const v = spec.view; const lang = spec.lang();
    const box = part(slot, 'notice');
    if (!notice || notice.view !== v) { clear(box); box.xchNotice = null; return; }
    // F6e (revisión, F11): en el taller el intercambio va en «Más opciones»; con un aviso, el pliegue se abre.
    const fold = slot.closest ? slot.closest('details') : null;
    if (fold && !fold.open) fold.open = true;
    if (box.xchNotice === notice && box.xchLang === lang) return;
    clear(box);
    box.xchNotice = notice; box.xchLang = lang;
    if (notice.kind === 'error') {
      box.appendChild(h('p', { class: 'xch-err', id: `${v}XchError`, role: 'status' }, [`${T(lang, 'notOpened', { file: notice.file })} ${T(lang, `err.${notice.code}`, { ids: (notice.ids || []).join(', ') })}`]));
      return;
    }
    const head = [h('strong', {}, [T(lang, notice.n === 1 ? 'openedOne' : 'opened', { file: notice.file, n: notice.n, view: T(lang, `view.${v}`) })])];
    if (notice.from !== v) head.push(' ', T(lang, `why.${v}`));
    const kids = [h('div', {}, head)];
    if (notice.warnings.length) {
      kids.push(h('div', {}, [T(lang, 'changed')]));
      kids.push(h('ul', {}, notice.warnings.map((w) => h('li', {}, [warnLine(lang, w, v)]))));
    }
    const el = h('div', { class: 'banner xch-notice', id: `${v}XchNotice`, role: 'status', tabindex: '-1' }, kids);
    box.appendChild(el);
    if (notice.focus) { notice.focus = false; root.setTimeout(() => { if (el.isConnected) el.focus(); }, 0); }
  }

  /** Tras pintar o cambiar la tabla: el aviso de lo abierto se queda mientras la tabla sea la que dejó; el panel se cierra si ya no se puede exportar. */
  function refresh(slot, btn) {
    const spec = slot.xchSpec; const v = spec.view; const s = spec.state();
    if (notice && notice.view === v) {
      if (notice.sig == null && s.v === v) notice.sig = sigOf(v, s);
      if (notice.sig != null && notice.sig !== sigOf(v, s)) notice = null;
    }
    paint(slot);
    if (btn && btn.disabled) closePanel(slot);
  }

  const api = { nextMonday, panel, closePanel, open, refresh, build };
  root.PNL = root.PNL || {};
  root.PNL.xch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
