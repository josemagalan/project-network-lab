/*
 * views/net-svg — la red ROY o PERT del detective de Moodle como SVG en texto (spec f3d-construir-detectar, AC21; plan
 * P4; prototipo de T001, spikes/f3d-construir-detectar/svg-prueba.js, que UBUVirtual importa bien). Sin DOM: core/moodle
 * lo recibe inyectado (ctx.svg) y lo mete en el XML como archivo; en el navegador, la vista previa lo enseña tal cual.
 * Se coloca la red correcta (views/layout para la ROY y views/aoa-layout para la PERT de las reglas) y se dibuja la que
 * se enseña encima: un arco que no está en la correcta va recto; uno que falta no se dibuja. Colores fijos (negro sobre
 * blanco): es una imagen dentro de una pregunta. Determinista y con todo el texto escapado.
 *   render({ graph: 'aon', project, solution, roy, names: { start, end }, title, desc })
 *   render({ graph: 'aoa', base, pert, title, desc })        base: la red de las reglas; pert: la que se enseña
 * F3f (P2, T001): dx opcional en los dos, la separación entre columnas (110 px por defecto, como hasta ahora; el examen en
 * papel usa 95, el dibujo compacto). T012: maxW opcional, el ancho máximo del dibujo: si con dx pasaría de maxW, dx baja lo
 * justo (el mayor entero que cabe), nunca por debajo de DX_MIN (el examen pide 1120 px, 8 pt en la página girada de carta).
 * fitDx(m, maxW) da el dx con el que se dibuja.
 * F5i (plan P3): labels opcional en la ROY, Map('U>V' → [{ text }]) (las de views/gpr-net): la relación escrita en el tramo
 * del medio de cada flecha, sobre un fondo blanco, una debajo de otra si hay varias. Sin labels, el dibujo de siempre.
 * F5j (plan P3): labelPx opcional, la letra de esas etiquetas (11 px por defecto, la de siempre; el examen en papel usa 13
 * para no bajar de 8 pt): su caja crece en la misma proporción. stats opcional: un objeto en el que render deja, al final
 * del reparto, { touch, onBox }: las parejas de etiquetas de flechas distintas que se tocan y las que pisan una caja.
 * bold opcional en la ROY: Set('U>V') de flechas que van gruesas (las críticas de la solución; Inicio y Fin con los nombres
 * de core/topo, como views/gpr-net.critEdges).
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const L = isNode ? require('./layout.js') : root.PNL.layout;
  const AL = isNode ? require('./aoa-layout.js') : root.PNL.aoaLayout;
  const T = isNode ? require('../core/topo.js') : root.PNL.topo;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const DX = 110; const DY = 64; const PAD = 30; const BW = 26; const BH = 14; const R = 15;
  const DX_MIN = 75;
  const NEAR = 30;   // F5i: distancia de la etiqueta de una relación a la punta de su flecha
  const SLIDE = 4;   // T010 (F6): paso con el que una etiqueta que pisa algo se desliza por su flecha
  const TAG_GAP = 1; // T010 (F6): margen alrededor de cada etiqueta al buscarle sitio
  const END_GAP = 12; // T010 (F6): lo más cerca que una etiqueta queda de los extremos de su flecha
  // Ancho del dibujo sin las columnas: ROY, márgenes, una caja y 8 px; PERT, márgenes, un suceso y 2 px.
  const FIXED = { aon: PAD * 2 + 2 * BW + 8, aoa: PAD * 2 + 2 * R + 2 };
  /** El dx con el que se dibuja una red de cols columnas: m.dx (o DX) o, si pasaría de maxW, el mayor entero que cabe (≥ DX_MIN). */
  function dxOf(m, cols, maxW) {
    const dx = m.dx || DX;
    if (!maxW || cols < 2 || FIXED[m.graph === 'aoa' ? 'aoa' : 'aon'] + (cols - 1) * dx <= maxW) return dx;
    return Math.max(DX_MIN, Math.floor((maxW - FIXED[m.graph === 'aoa' ? 'aoa' : 'aon']) / (cols - 1)));
  }

  const head = (w, h, title, desc) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d">`
    + `<title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>`
    + '<defs><marker id="a" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#222"/></marker></defs>'
    + `<rect width="${w}" height="${h}" fill="#fff"/><g font-family="Liberation Sans, Arial, sans-serif" font-size="13" fill="#222">`;
  const pointsOf = (pts) => pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(' ');
  // F5j (P3): una flecha gruesa lleva debajo un trazo ancho sin punta (la punta, la de siempre).
  const line = (pts, dash, bold) => (bold ? `<polyline points="${pointsOf(pts)}" fill="none" stroke="#222" stroke-width="3.6"/>` : '')
    + `<polyline points="${pointsOf(pts)}" fill="none" stroke="#222" stroke-width="1.4"${dash ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#a)"/>`;
  // Recorta el primer y el último tramo para que la flecha empiece y acabe en el borde (caja o círculo).
  const clip = (pts, cut) => {
    const out = pts.map((p) => p.slice());
    const trim = (p, q) => { const dx = q[0] - p[0]; const dy = q[1] - p[1]; const d = Math.hypot(dx, dy) || 1; const r = cut(dx / d, dy / d); return [p[0] + dx * r / d, p[1] + dy * r / d]; };
    out[0] = trim(out[0], out[1]);
    out[out.length - 1] = trim(out[out.length - 1], out[out.length - 2]);
    return out;
  };
  const boxCut = (ux, uy) => Math.min(ux ? BW / Math.abs(ux) : Infinity, uy ? BH / Math.abs(uy) : Infinity) + 1;

  function roy(m) {
    const lay = L.layout(m.solution, m.project);
    const k = (m.labelPx || 11) / 11;   // F5j (P3): la escala de las etiquetas de las relaciones
    const minRow = Math.min(...Object.values(lay.nodes).map((n) => n.row), ...Object.values(lay.bends).flat().map((n) => n.row));
    const DXm = dxOf(m, lay.cols, m.maxW);
    const xy = (n) => [PAD + BW + 4 + n.col * DXm, PAD + BH + 2 + (n.row - minRow) * DY];
    const w = PAD * 2 + 2 * BW + 8 + (lay.cols - 1) * DXm; const h = PAD * 2 + 2 * BH + 4 + (lay.rows - 1) * DY;
    const key = (id) => (id === '_S' ? T.START : id === '_E' ? T.END : id);
    const name = (id) => (id === '_S' ? m.names.start : id === '_E' ? m.names.end : id);
    let s = head(w, h, m.title, m.desc);
    const tags = [];
    for (const a of m.roy.arcs) {
      const u = lay.nodes[key(a.from)]; const v = lay.nodes[key(a.to)];
      if (!u || !v) continue;
      const mid = (lay.bends[`${key(a.from)}>${key(a.to)}`] || []).map(xy);
      const pts = clip([xy(u), ...mid, xy(v)], boxCut);
      s += line(pts, false, !!(m.bold && m.bold.has(`${key(a.from)}>${key(a.to)}`)));
      const lab = m.labels && m.labels.get(`${a.from}>${a.to}`);
      // En el último tramo, a NEAR px de la punta: cerca de su caja, la etiqueta no cae en el cruce de dos flechas.
      if (lab && lab.length) {
        const q = pts[pts.length - 1]; const p0 = pts[pts.length - 2];
        const len = Math.hypot(q[0] - p0[0], q[1] - p0[1]) || 1; const r = Math.min(0.5, NEAR / len);
        tags.push({ x: q[0] + (p0[0] - q[0]) * r, y: q[1] + (p0[1] - q[1]) * r, lab, pts });
      }
    }
    // T010 (revisión, F6): una etiqueta que pisaría una caja u otra etiqueta ya puesta busca sitio libre y dentro de la imagen
    // sobre su propia flecha: en su sitio, un poco más arriba o más abajo (la caja sigue encima de la flecha) y, si no,
    // deslizándose a uno y otro lado (cada SLIDE px, sin llegar a END_GAP px de los extremos); si no hay sitio, se queda
    // donde estaba. Así sigue claro de qué flecha es cada relación.
    const boxes = m.roy.nodes.map((n) => lay.nodes[key(n.id)]).filter(Boolean)
      .map((n) => { const [x, y] = xy(n); return [x - BW, y - BH, x + BW, y + BH]; });
    const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const extent = (tg, x, y) => {
      const wd = Math.max(...tg.lab.map((l) => (7 * String(l.text).length + 6) * k)); const ht = 15 * k * tg.lab.length - 1;
      return [x - wd / 2 - TAG_GAP, y - ht / 2 - TAG_GAP, x + wd / 2 + TAG_GAP, y + ht / 2 + TAG_GAP];
    };
    const inside = (b) => b[0] >= -TAG_GAP && b[1] >= -TAG_GAP && b[2] <= w + TAG_GAP && b[3] <= h + TAG_GAP;
    // Los puntos de la flecha a una distancia dada de la punta, recorriendo los tramos hacia atrás.
    const along = (pts, dist) => {
      for (let i = pts.length - 1; i > 0; i--) {
        const a = pts[i]; const b = pts[i - 1]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (dist <= len) return [a[0] + (b[0] - a[0]) * (dist / (len || 1)), a[1] + (b[1] - a[1]) * (dist / (len || 1))];
        dist -= len;
      }
      return null;
    };
    const total = (pts) => pts.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    // Los sitios de una etiqueta, en orden de preferencia: el suyo y, en cada punto de la flecha, el mismo, más arriba y más abajo.
    const spots = (tg) => {
      const L = total(tg.pts); const d0 = Math.min(NEAR, L / 2);
      const off = (15 * k * tg.lab.length - 1) / 2 - 2;   // la caja, aun movida, sigue encima de su flecha
      const ds = [];
      for (let k = 1; d0 - k * SLIDE >= END_GAP || d0 + k * SLIDE <= L - END_GAP; k++) ds.push(d0 - k * SLIDE, d0 + k * SLIDE);
      const pts = [[tg.x0, tg.y0], ...ds.filter((d) => d >= END_GAP && d <= L - END_GAP).map((d) => along(tg.pts, d)).filter(Boolean)];
      return [[tg.x0, tg.y0], [tg.x0, tg.y0 - off], [tg.x0, tg.y0 + off], ...pts.slice(1).flatMap((q) => [q, [q[0], q[1] - off], [q[0], q[1] + off]])];
    };
    const ok = (tg, q, others) => { const b = extent(tg, q[0], q[1]); return inside(b) && !boxes.some((c) => hits(b, c)) && !others.some((o) => hits(b, extent(o, o.x, o.y))); };
    const done = [];
    for (const tg of tags) {
      tg.x0 = tg.x; tg.y0 = tg.y;
      const mine = spots(tg);
      let at = mine.find((q) => ok(tg, q, done));
      // Si no hay sitio y lo tapa una sola etiqueta ya puesta, se busca sitio para las dos a la vez.
      for (let k = 0; !at && k < mine.length; k++) {
        const q = mine[k];
        if (!inside(extent(tg, q[0], q[1])) || boxes.some((c) => hits(extent(tg, q[0], q[1]), c))) continue;
        const block = done.filter((o) => hits(extent(tg, q[0], q[1]), extent(o, o.x, o.y)));
        if (block.length !== 1) continue;
        const o = block[0]; const rest = done.filter((x) => x !== o);
        const mv = spots(o).find((r) => ok(o, r, rest) && !hits(extent(o, r[0], r[1]), extent(tg, q[0], q[1])));
        if (mv) { o.x = mv[0]; o.y = mv[1]; at = q; }
      }
      if (at) { tg.x = at[0]; tg.y = at[1]; }
      done.push(tg);
    }
    // F5i: las relaciones, encima de las flechas (como la pestaña «Desfases»): una caja blanca por etiqueta, centradas en el tramo.
    const drawn = [];
    for (const tg of tags) {
      const n = tg.lab.length;
      tg.lab.forEach((l, i) => {
        const wd = (7 * String(l.text).length + 6) * k; const y = tg.y + (i - (n - 1) / 2) * 15 * k;
        drawn.push({ tg, b: [tg.x - wd / 2, y - 7 * k, tg.x + wd / 2, y + 7 * k] });
        s += `<rect x="${f1(tg.x - wd / 2)}" y="${f1(y - 7 * k)}" width="${f1(wd)}" height="${f1(14 * k)}" rx="3" fill="#fff" stroke="#888" stroke-width="0.8"/>`
          + `<text x="${f1(tg.x)}" y="${f1(y + 4 * k)}" text-anchor="middle" font-size="${f1(11 * k)}" font-weight="700">${esc(l.text)}</text>`;
      });
    }
    // F5j (P3): lo que queda mal al final del reparto (el examen cambia de tabla si algo se toca).
    if (m.stats) {
      m.stats.touch = drawn.reduce((t, a, i) => t + drawn.slice(i + 1).filter((c) => c.tg !== a.tg && hits(a.b, c.b)).length, 0);
      m.stats.onBox = drawn.filter((a) => boxes.some((c) => hits(a.b, c))).length;
    }
    for (const n of m.roy.nodes) {
      const p = lay.nodes[key(n.id)];
      if (!p) continue;
      const [x, y] = xy(p);
      const term = n.id === '_S' || n.id === '_E';
      s += `<rect x="${f1(x - BW)}" y="${f1(y - BH)}" width="${2 * BW}" height="${2 * BH}" rx="4" fill="#fff" stroke="#222" stroke-width="1.4"/>`
        + `<text x="${f1(x)}" y="${f1(y + 4.5)}" text-anchor="middle"${term ? ' font-style="italic"' : ''}>${esc(name(n.id))}</text>`;
    }
    return `${s}</g></svg>`;
  }

  function pert(m) {
    const lay = AL.layout(m.base);
    const minRow = Math.min(...Object.values(lay.pos).map((n) => n.row), ...Object.values(lay.bends).flat().map((n) => n.row));
    const DXm = dxOf(m, lay.cols, m.maxW);
    const xy = (n) => [PAD + R + 1 + n.col * DXm, PAD + R + 1 + (n.row - minRow) * DY];
    const w = PAD * 2 + 2 * R + 2 + (lay.cols - 1) * DXm; const h = PAD * 2 + 2 * R + 2 + (lay.rows - 1) * DY;
    const same = (label, from, to) => [...m.base.arcs.map((a) => [a.act, a.from, a.to]), ...m.base.dummies.map((d) => [d.name, d.from, d.to])]
      .some(([l, f, t]) => l === label && f === from && t === to);
    const shown = new Set(m.pert.events.map((e) => e.n));
    let s = head(w, h, m.title, m.desc);
    // Las flechas primero y las etiquetas después, para apartar las que se tocan. Dos arcos rectos con los mismos sucesos
    // (el error pertParallel) se curvan a lados distintos, como en det-view; una etiqueta que pisaría a otra baja hasta
    // quedar libre (revisión de T018, I-F5: salían una encima de otra en una de cada cuatro imágenes).
    const list = [...m.pert.arcs.map((a) => [a.from, a.to, a.act, false]), ...m.pert.dummies.map((d) => [d.from, d.to, d.name, true])]
      .filter(([from, to]) => shown.has(from) && shown.has(to) && lay.pos[from] && lay.pos[to])
      .map(([from, to, label, dash]) => ({ from, to, label, dash, bends: same(label, from, to) ? (lay.bends[label] || []).map(xy) : [] }));
    const groups = new Map();
    for (const e of list) if (!e.bends.length) { const k = `${e.from}-${e.to}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
    const labels = [];
    for (const e of list) {
      const p0 = xy(lay.pos[e.from]); const p1 = xy(lay.pos[e.to]);
      const g = e.bends.length ? null : groups.get(`${e.from}-${e.to}`);
      let pts; let lab; let vert;
      if (g && g.length > 1) {
        const off = (g.indexOf(e) - (g.length - 1) / 2) * 24;
        const dx = p1[0] - p0[0]; const dy = p1[1] - p0[1]; const d = Math.hypot(dx, dy) || 1;
        const apex = [(p0[0] + p1[0]) / 2 - (dy / d) * off, (p0[1] + p1[1]) / 2 + (dx / d) * off];
        pts = clip([p0, apex, p1], () => R);
        vert = false;
        lab = [apex[0], apex[1] + (off < 0 ? -5 : 13)];
      } else {
        pts = clip([p0, ...e.bends, p1], () => R);
        const k = Math.floor((pts.length - 1) / 2);
        const mid = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2];
        vert = Math.abs(pts[k + 1][0] - pts[k][0]) < 4;
        lab = vert ? [mid[0] + 7, mid[1] + 4] : [mid[0], mid[1] - 5];
      }
      s += line(pts, e.dash);
      labels.push({ e, x: lab[0], y: lab[1], anchor: vert ? 'start' : 'middle' });
    }
    // Los sucesos ocupan su sitio desde el principio (se pintan encima) y la etiqueta no sale de la imagen: se prueba
    // bajarla y subirla 13 px cada vez y, si no basta, al otro lado de la flecha (a la izquierda de una vertical; a un lado
    // y otro de una horizontal) hasta quedar libre (ronda 2, R2-F7); si no hay sitio, se queda donde estaba.
    const placed = m.pert.events.filter((e) => lay.pos[e.n]).map((e) => { const [x, y] = xy(lay.pos[e.n]); return [x - R, y - R, x + R, y + R]; });
    const box = (q) => { const wd = 8 * String(q.e.label).length + 2; const x0 = q.anchor === 'start' ? q.x : q.x - wd / 2; return [x0, q.y - 11, x0 + wd, q.y + 2]; };
    const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const free = (b) => b[0] >= 0 && b[1] >= 0 && b[2] <= w && b[3] <= h && !placed.some((c) => hits(b, c));
    const DYS = [0, 13, -13, 26, -26, 39, -39, 52, -52];
    for (const q of labels) {
      const wd = 8 * String(q.e.label).length + 2;
      const sides = q.anchor === 'start' ? [-(wd + 14)] : [wd + 4, -(wd + 4)];
      const tries = [...DYS.slice(0, 3).map((dy) => [0, dy]), ...sides.flatMap((dx) => DYS.slice(0, 3).map((dy) => [dx, dy])),
        ...DYS.slice(3).map((dy) => [0, dy]), ...sides.flatMap((dx) => DYS.slice(3).map((dy) => [dx, dy]))];
      const at = tries.find(([dx, dy]) => free(box(Object.assign({}, q, { x: q.x + dx, y: q.y + dy })))) || [0, 0];
      q.x += at[0]; q.y += at[1];
      placed.push(box(q));
      s += `<text x="${f1(q.x)}" y="${f1(q.y)}" text-anchor="${q.anchor}"${q.e.dash ? ' font-style="italic"' : ''}>${esc(q.e.label)}</text>`;
    }
    for (const e of m.pert.events) {
      if (!lay.pos[e.n]) continue;
      const [x, y] = xy(lay.pos[e.n]);
      s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${R}" fill="#fff" stroke="#222" stroke-width="1.4"/><text x="${f1(x)}" y="${f1(y + 4.5)}" text-anchor="middle">${e.n}</text>`;
    }
    return `${s}</g></svg>`;
  }

  const render = (m) => (m.graph === 'aoa' ? pert(m) : roy(m));
  const fitDx = (m, maxW) => dxOf(m, m.graph === 'aoa' ? AL.layout(m.base).cols : L.layout(m.solution, m.project).cols, maxW);

  const api = { render, fitDx, DX_MIN };
  root.PNL = root.PNL || {};
  root.PNL.netSvg = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
