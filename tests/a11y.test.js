'use strict';
// Accesibilidad estática (T023, AC14, principio 23): contraste de los tokens en los dos temas,
// ningún HTML inyectado, SVG con nombre accesible o decorativos, controles con nombre y foco visible.
// La comprobación dinámica (axe-core en cada vista) va en las pruebas de navegador (T024).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// F3e (T013, P2): la página propia del exportador.
// F6e (T1): y la del profesorado.
const PAGES = ['index.html', 'cpm.html', 'moodle.html', 'profesorado.html'];

// --- Contraste WCAG 2.x -------------------------------------------------------------------------

function tokens(file) {
  const css = read(file);
  const darkAt = css.indexOf('@media (prefers-color-scheme: dark)');
  assert.ok(darkAt > 0, `${file}: falta el tema oscuro`);
  const grab = (s) => Object.fromEntries([...s.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2].toLowerCase()]));
  const light = grab(css.slice(css.indexOf(':root {'), darkAt));
  const dark = grab(css.slice(darkAt, css.indexOf('\n}\n', darkAt)));
  return { light, dark };
}
const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// Pares que de verdad aparecen en la hoja: [primer plano, fondo]. Texto: 4,5:1 (1.4.3).
// No texto (bordes de controles, aristas y cajas de la red, barras del Gantt, foco): 3:1 (1.4.11).
const PAIRS = {
  'css/styles.css': {
    text: [
      ...['bg', 'card', 'soft', 'accent-soft', 'accent-mid', 'warn-soft', 'critical-soft', 'ok-soft'].map((b) => ['ink', b]),
      ['muted', 'bg'], ['muted', 'card'], ['muted', 'soft'], ['muted', 'accent-soft'],
      ['accent', 'bg'], ['accent', 'card'], ['accent', 'accent-soft'],
      ['accent-ink', 'accent'],
      ['critical-text', 'bg'], ['critical-text', 'card'],
      ['ok', 'card'],
    ],
    ui: [
      ['focus', 'bg'], ['focus', 'card'],
      ['edge', 'bg'], ['edge', 'card'],
      ['accent', 'card'], ['critical', 'card'], ['critical', 'bg'], ['ok', 'card'],
      ['warn-line', 'card'], ['muted', 'card'],
    ],
  },
  'css/portal.css': {
    text: [
      ...['bg', 'card', 'band', 'tint'].flatMap((b) => [['ink', b], ['soft-ink', b], ['muted', b], ['accent', b]]),
      ['accent-hover', 'bg'], ['accent-hover', 'card'],
      ['accent-ink', 'accent'], ['accent-ink', 'accent-hover'],
      ['amber-text', 'bg'], ['amber-text', 'card'],
      ['critical-text', 'bg'], ['critical-text', 'card'],
      ['ok', 'ok-soft'], ['bg', 'ink'],
    ],
    ui: [
      ['accent', 'bg'], ['accent', 'card'],
      ['edge', 'bg'], ['edge', 'card'],
      ['critical', 'card'], ['critical', 'bg'],
    ],
  },
};

for (const [file, pairs] of Object.entries(PAIRS)) {
  test(`${file}: el tema oscuro redefine todos los colores del claro`, () => {
    const { light, dark } = tokens(file);
    assert.deepEqual(Object.keys(dark).sort(), Object.keys(light).sort());
  });

  for (const [kind, min] of [['text', 4.5], ['ui', 3]]) {
    test(`${file}: contraste ${kind === 'text' ? 'de texto ≥ 4,5:1' : 'de elementos gráficos ≥ 3:1'} en los dos temas`, () => {
      const t = tokens(file);
      const fails = [];
      for (const theme of ['light', 'dark']) {
        for (const [fg, bg] of pairs[kind]) {
          assert.ok(t[theme][fg] && t[theme][bg], `${file} ${theme}: falta --${fg} o --${bg}`);
          const r = contrast(t[theme][fg], t[theme][bg]);
          if (r < min) fails.push(`${theme} --${fg} sobre --${bg}: ${r.toFixed(2)}`);
        }
      }
      assert.deepEqual(fails, []);
    });
  }
}

test('la fórmula de contraste da los valores de referencia de WCAG', () => {
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.equal(contrast('#ffffff', '#ffffff'), 1);
  assert.equal(contrast('#767676', '#ffffff').toFixed(2), '4.54');
});

// --- Ningún HTML inyectado (principio 22) -------------------------------------------------------

function ownFiles(dir, re, out = []) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) ownFiles(rel, re, out);
    else if (re.test(e.name)) out.push(rel);
  }
  return out;
}
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');

test('ningún script propio inyecta HTML: ni innerHTML, ni outerHTML, ni insertAdjacentHTML, ni document.write, ni .html() de D3', () => {
  const sinks = /\.(innerHTML|outerHTML)\b|insertAdjacentHTML|document\.write|createContextualFragment|\.html\(/;
  const files = ownFiles('js', /\.js$/);
  assert.ok(files.length > 20);
  const hits = [];
  for (const f of files) {
    stripComments(read(f)).split('\n').forEach((line, i) => { if (sinks.test(line)) hits.push(`${f}:${i + 1}`); });
  }
  for (const page of PAGES) if (/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?(innerHTML|document\.write)/.test(read(page))) hits.push(page);
  assert.deepEqual(hits, []);
});

test('las páginas no cargan scripts en línea ni manejadores en atributos', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.doesNotMatch(html, /\son[a-z]+="/, `${page}: manejador en atributo`);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>\s*\S/, `${page}: script en línea`);
  }
});

// --- SVG: nombre accesible o decorativo (1.1.1) --------------------------------------------------

test('cada SVG de las páginas es decorativo (aria-hidden, suyo o del contenedor) o una imagen con nombre (role="img" y aria-label)', () => {
  for (const page of PAGES) {
    const html = read(page);
    for (const m of html.matchAll(/<svg\b[^>]*>/g)) {
      const tag = m[0];
      const parent = html.slice(0, m.index).match(/<[a-z][^>]*>\s*$/);
      const hidden = /aria-hidden="true"/.test(tag) || (parent && /aria-hidden="true"/.test(parent[0]));
      const named = /role="img"/.test(tag) && /aria-label="[^"]+"/.test(tag);
      assert.ok(hidden || named, `${page}: ${tag}`);
    }
  }
});

test('cada SVG que dibujan las vistas lleva role="img" y aria-label traducido', () => {
  const views = ownFiles('js', /\.js$/).filter((f) => /append\(['"]svg['"]\)/.test(read(f)));
  assert.ok(views.length >= 2, 'se esperaban al menos la red y el Gantt');
  for (const f of views) {
    const src = read(f);
    for (const m of src.matchAll(/append\(['"]svg['"]\)/g)) {
      const stmt = src.slice(m.index, src.indexOf(';\n', m.index));
      assert.match(stmt, /\.attr\('role', 'img'\)/, `${f}: falta role="img"`);
      assert.match(stmt, /\.attr\('aria-label', [^)]*i18n\.t\(/, `${f}: falta un aria-label traducido`);
    }
  }
});

// --- Estructura y controles con nombre (1.3.1, 2.4.1, 3.1.1, 4.1.2) -----------------------------

test('cada página declara el idioma y tiene un enlace para saltar a un destino que existe', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.match(html, /<html lang="(es|en)">/, page);
    const skip = html.match(/<a class="skip(?:-link)?" href="#([^"]+)"/);
    assert.ok(skip, `${page}: falta el enlace para saltar`);
    assert.match(html, new RegExp(`id="${skip[1]}"`), `${page}: #${skip[1]} no existe`);
  }
});

test('cada página tiene un solo <h1> y los encabezados no se saltan niveles (axe: page-has-heading-one, heading-order)', () => {
  for (const page of PAGES) {
    const levels = [...read(page).matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    assert.equal(levels.filter((l) => l === 1).length, 1, `${page}: debe tener exactamente un <h1>`);
    assert.equal(levels[0], 1, `${page}: el primer encabezado debe ser <h1>`);
    levels.forEach((l, i) => {
      if (i) assert.ok(l <= levels[i - 1] + 1, `${page}: salta de <h${levels[i - 1]}> a <h${l}> (encabezado n.º ${i + 1})`);
    });
  }
});

test('cada imagen tiene texto alternativo y cada botón y control de formulario tiene nombre', () => {
  for (const page of PAGES) {
    const html = read(page);
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) assert.match(tag, /\balt="[^"]*"/, `${page}: ${tag}`);
    for (const m of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      const name = /aria-label="[^"]+"|data-i18n(?:-label)?="[^"]+"/.test(m[1]) || m[2].replace(/<[^>]+>/g, '').trim();
      // Los botones vacíos reciben su texto desde i18n al arrancar; deben llevar id para que app.js los rellene.
      assert.ok(name || /\bid="[^"]+"/.test(m[1]), `${page}: botón sin nombre ${m[0].slice(0, 80)}`);
    }
    for (const m of html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
      const before = html.slice(0, m.index);
      const insideLabel = before.lastIndexOf('<label') > before.lastIndexOf('</label>');
      const id = (m[2].match(/\bid="([^"]+)"/) || [])[1];
      const labelled = /aria-label(?:ledby)?="[^"]+"/.test(m[2]) || (id && html.includes(`for="${id}"`));
      assert.ok(insideLabel || labelled, `${page}: control sin etiqueta ${m[0]}`);
    }
  }
});

// --- Foco visible (2.4.7, 2.4.11) --------------------------------------------------------------

for (const file of Object.keys(PAIRS)) {
  test(`${file}: el foco se ve siempre (contorno de 2 px o más) y nada lo quita`, () => {
    const css = read(file);
    const rule = css.match(/:focus-visible\s*\{([^}]*)\}/);
    assert.ok(rule, 'falta la regla :focus-visible');
    const width = rule[1].match(/outline:\s*(\d+(?:\.\d+)?)px\s+solid\s+var\(--([a-z-]+)\)/);
    assert.ok(width && Number(width[1]) >= 2, 'el contorno debe medir 2 px o más');
    assert.ok(PAIRS[file].ui.some(([fg]) => fg === width[2]), `--${width[2]} debe estar en la lista de contraste de 3:1`);
    assert.doesNotMatch(css, /outline:\s*(none|0)\b/, 'ninguna regla puede quitar el contorno');
  });
}

// F3e (T017): las reglas del exportador pasaron de styles.css a moodle.css, con los mismos tokens.
for (const [file, min] of [['css/styles.css', 4], ['css/moodle.css', 2]]) {
  test(`${file}: el borde de cada campo de texto y desplegable usa un token con 3:1 (1.4.11)`, () => {
    const css = read(file);
    const ok = new Set(PAIRS['css/styles.css'].ui.map(([fg]) => fg));
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
      .filter(([, sel, body]) => /(^|[\s,.])(input|select|textarea)\b/.test(sel) && !/checkbox/.test(sel) && /border(-color)?:/.test(body));
    assert.ok(rules.length >= min, `${rules.length} reglas`);
    for (const [, sel, body] of rules) {
      const token = body.match(/border(?:-color)?:[^;]*var\(--([a-z-]+)\)/);
      assert.ok(token && ok.has(token[1]), `${sel.trim()}: --${token && token[1]} no llega a 3:1`);
    }
  });
}

// F4a (T009): la hoja de «Duraciones inciertas» se carga aparte y solo usa los tokens de styles.css; las curvas, las líneas
// y los bordes que llevan información usan tokens con 3:1 sobre la tarjeta (1.4.11), y nada quita el contorno del foco.
test('css/unc.css: sin colores propios; trazos y bordes con tokens de 3:1; el foco no se quita', () => {
  const css = read('css/unc.css');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/, 'sin colores fuera de los tokens');
  assert.doesNotMatch(css, /outline:\s*(none|0)\b/);
  const ok = new Set([...PAIRS['css/styles.css'].ui.map(([fg]) => fg), ...PAIRS['css/styles.css'].text.map(([fg]) => fg)]);
  const used = [...css.matchAll(/(?:stroke|border(?:-top|-color)?|color):[^;]*var\(--([a-z-]+)\)/g)].map((m) => m[1]);
  assert.ok(used.length >= 8);
  // --card (separación entre barras del histograma) y --line (borde de una tarjeta, como en styles.css) no llevan información.
  assert.deepEqual([...new Set(used)].filter((tok) => !ok.has(tok) && tok !== 'card' && tok !== 'line'), []);
});

// F3d (T015): las hojas de construir y del detective (build.css y det.css) solo usan los tokens de styles.css (con --select y
// --select-soft, que styles.css define aparte, para la red PERT de la F2a). En los dibujos, el contorno del foco se quita solo
// en los elementos pulsables del SVG, y el mismo archivo los marca con el trazo de --focus (3 px o más) al enfocarlos con el
// teclado. Los textos sobre fondo de color (insignias numeradas) y los trazos que llevan información, con su contraste.
function selectTokens() {
  const css = read('css/styles.css');
  const light = css.match(/:root \{ --select: (#[0-9a-f]{6}); --select-soft: (#[0-9a-f]{6}); \}/);
  const dark = css.match(/:root\[data-theme="dark"\] \{ --select: (#[0-9a-f]{6}); --select-soft: (#[0-9a-f]{6}); \}/);
  assert.ok(light && dark, 'styles.css define --select y --select-soft en los dos temas');
  return { light: { select: light[1], 'select-soft': light[2] }, dark: { select: dark[1], 'select-soft': dark[2] } };
}

for (const file of ['css/build.css', 'css/det.css']) {
  test(`${file}: sin colores propios; el foco del dibujo, con el trazo de --focus; insignias y trazos con contraste`, () => {
    const css = read(file);
    assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/, 'sin colores fuera de los tokens');
    // Cada regla que quita el contorno es la de los elementos pulsables de un SVG, y su trazo de foco está en el mismo archivo.
    const off = [...css.matchAll(/([^{}]+)\{[^}]*outline:\s*(?:none|0)\b[^}]*\}/g)].map((m) => m[1].trim());
    assert.ok(off.length >= 1);
    for (const sel of off) {
      const box = sel.match(/^(\.[a-z-]+) \[role="button"\]:focus$/);
      assert.ok(box, `${file}: «${sel}» quita el contorno fuera de un dibujo`);
      const ring = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, s, body]) => s.includes(box[1]) && s.includes(':focus-visible') && /stroke:\s*var\(--focus\)/.test(body));
      assert.ok(ring.length >= 1, `${file}: ${box[1]} sin trazo de foco`);
      for (const [, , body] of ring) assert.ok(Number((body.match(/stroke-width:\s*([\d.]+)/) || [])[1]) >= 3, `${file}: trazo de foco de menos de 3`);
    }
    const all = (theme) => Object.assign({}, tokens('css/styles.css')[theme], selectTokens()[theme]);
    const ok = new Set([...PAIRS['css/styles.css'].ui.map(([fg]) => fg), ...PAIRS['css/styles.css'].text.map(([fg]) => fg), 'select']);
    const used = [...css.matchAll(/(?:stroke|border(?:-left|-color)?|[^-]color):[^;]*var\(--([a-z-]+)\)/g)].map((m) => m[1]);
    assert.ok(used.length >= 8);
    // --card (texto de las insignias, que se mide abajo) y --line (borde de una tarjeta) no llevan información sobre la tarjeta.
    assert.deepEqual([...new Set(used)].filter((tok) => !ok.has(tok) && tok !== 'card' && tok !== 'line'), []);
    const fails = [];
    for (const theme of ['light', 'dark']) {
      const t = all(theme);
      // Texto de 11 px en negrita: 4,5:1. Trazos: 3:1 sobre la tarjeta y sobre el relleno de lo seleccionado.
      for (const [fg, bg, min] of [['card', 'select', 4.5], ['card', 'critical', 4.5], ['ink', 'select-soft', 4.5], ['select', 'card', 3], ['select', 'select-soft', 3], ['focus', 'select-soft', 3]]) {
        const r = contrast(t[fg], t[bg]);
        if (r < min) fails.push(`${theme} --${fg} sobre --${bg}: ${r.toFixed(2)}`);
      }
    }
    assert.deepEqual(fails, []);
  });
}

// F3e (T018): las hojas de TCL, Montecarlo, «Aprende más» de «Ejercicios» y moodle.html (prob.css, mc.css, learn-ex.css y
// moodle.css) solo usan los tokens de styles.css; nada quita el contorno del foco; los colores de texto y de los trazos y
// bordes que llevan información, con su contraste sobre el fondo en que salen, en los dos temas. La única excepción: el fondo
// blanco de las imágenes de las preguntas en moodle.html, que se dibujan para Moodle sobre blanco (como en el banco).
const F3E_SHEETS = {
  'css/prob.css': { text: [['ok', 'card'], ['critical', 'card'], ['accent', 'card'], ['muted', 'card'], ['accent-ink', 'accent'], ['ink', 'accent-mid']], ui: [['accent', 'accent-mid'], ['accent', 'card']] },
  'css/mc.css': { text: [['ok', 'card'], ['critical-text', 'critical-soft'], ['accent', 'card'], ['accent-ink', 'accent'], ['muted', 'card'], ['ink', 'card'], ['ink', 'warn-soft']], ui: [['ok', 'card'], ['critical', 'critical-soft'], ['accent', 'card']] },
  'css/learn-ex.css': { text: [['accent', 'card'], ['accent-ink', 'accent']], ui: [['accent', 'card']] },
  'css/moodle.css': { text: [['ink', 'card'], ['muted', 'card'], ['accent', 'card'], ['ink', 'accent-soft'], ['ink', 'soft'], ['muted', 'soft']], ui: [['edge', 'card']] },
};
for (const [file, pairs] of Object.entries(F3E_SHEETS)) {
  test(`${file}: sin colores propios; el foco no se quita; textos con 4,5:1 y trazos con 3:1 en los dos temas`, () => {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    const own = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, , body]) => /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(body)).map(([, sel, body]) => `${sel.trim()} { ${body.trim()} }`);
    assert.deepEqual(own, file === 'css/moodle.css' ? ['.mq-img img { display: block; max-width: 100%; height: auto; background: #fff; border: 1px solid var(--line); border-radius: 6px; }'] : [], 'sin colores fuera de los tokens');
    assert.doesNotMatch(css, /outline:\s*(none|0)\b/, 'ninguna regla quita el contorno del foco');
    // Los tokens de los textos, trazos y bordes, de las listas medidas (--line: el borde de una tarjeta, sin información).
    const ok = new Set([...PAIRS['css/styles.css'].ui.map(([fg]) => fg), ...PAIRS['css/styles.css'].text.map(([fg]) => fg), 'line']);
    const used = [...css.matchAll(/(?:stroke|outline|border(?:-[a-z]+)?|(?:^|[\s;{])color):[^;]*var\(--([a-z-]+)\)/g)].map((m) => m[1]);
    assert.ok(used.length >= 3, `${used.length} usos`);
    assert.deepEqual([...new Set(used)].filter((tok) => !ok.has(tok)), []);
    const fails = [];
    for (const theme of ['light', 'dark']) {
      const t = tokens('css/styles.css')[theme];
      for (const [kind, min] of [['text', 4.5], ['ui', 3]]) {
        for (const [fg, bg] of pairs[kind]) {
          assert.ok(t[fg] && t[bg], `${theme}: --${fg} o --${bg}`);
          const r = contrast(t[fg], t[bg]);
          if (r < min) fails.push(`${theme} --${fg} sobre --${bg}: ${r.toFixed(2)}`);
        }
      }
    }
    assert.deepEqual(fails, []);
  });
}

// F5c (T015): la hoja de recursos (rs.css) solo usa los tokens de styles.css (y --select, el naranja de la cadena crítica y del
// instante del paso a paso). El contorno del foco se quita solo en las barras del Gantt, que se marcan con el trazo de --focus
// (3 px o más) al enfocarlas. Los textos de la vista (motivos, avisos, corrección, usos dentro de las barras) y los trazos que
// llevan información (disponible, cadena, instante, mejor regla), con su contraste en los dos temas.
test('css/rs.css: sin colores propios; el foco de las barras con el trazo de --focus; textos con 4,5:1 y trazos con 3:1 en los dos temas', () => {
  const css = read('css/rs.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/, 'sin colores fuera de los tokens');
  const off = [...css.matchAll(/([^{}]+)\{[^}]*outline:\s*(?:none|0)\b[^}]*\}/g)].map((m) => m[1].trim());
  assert.deepEqual(off, ['.rsg-bar:focus']);
  const ring = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, sel, body]) => sel.includes('.rsg-bar:focus-visible') && /stroke:\s*var\(--focus\)/.test(body));
  assert.equal(ring.length, 1);
  assert.ok(Number((ring[0][2].match(/stroke-width:\s*([\d.]+)/) || [])[1]) >= 3);
  const ok = new Set([...PAIRS['css/styles.css'].ui.map(([fg]) => fg), ...PAIRS['css/styles.css'].text.map(([fg]) => fg), 'select', 'line', 'warn']);
  const used = [...css.matchAll(/(?:stroke|outline|border(?:-[a-z]+)?|(?:^|[\s;{])color|fill):[^;]*var\(--([a-z-]+)\)/g)].map((m) => m[1]);
  assert.ok(used.length >= 20, `${used.length} usos`);
  // Rellenos (barras y columnas del perfil, con su texto encima) y fondos suaves de las notas, aparte: se miden abajo.
  // F5e: --warn-soft rellena los colchones, sin texto encima (su nombre va a la derecha, en --ink sobre --card); su borde es
  // --warn-line (3:1, medido abajo).
  const fills = new Set(['accent', 'critical', 'select', 'card', 'muted', 'ink', 'accent-ink', 'critical-text', 'warn-soft']);
  assert.deepEqual([...new Set(used)].filter((tok) => !ok.has(tok) && !fills.has(tok)), []);
  const fails = [];
  for (const theme of ['light', 'dark']) {
    const t = Object.assign({}, tokens('css/styles.css')[theme], selectTokens()[theme]);
    const text = [['ok', 'card'], ['ok', 'soft'], ['critical-text', 'soft'], ['critical-text', 'card'], ['critical-text', 'critical-soft'], ['warn', 'card'], ['ink', 'accent-soft'],
      ['accent-ink', 'accent'], ['accent-ink', 'select'], ['accent-ink', 'critical'], ['muted', 'card'], ['ink', 'ok-soft'], ['ink', 'warn-soft'], ['ink', 'soft'], ['accent', 'card'], ['ink', 'card']];
    const ui = [['accent', 'card'], ['critical', 'card'], ['select', 'card'], ['focus', 'card'], ['muted', 'card'], ['ok', 'card'], ['warn-line', 'card']];
    for (const [pairs, min] of [[text, 4.5], [ui, 3]]) {
      for (const [fg, bg] of pairs) {
        assert.ok(t[fg] && t[bg], `${theme}: --${fg} o --${bg}`);
        const r = contrast(t[fg], t[bg]);
        if (r < min) fails.push(`${theme} --${fg} sobre --${bg}: ${r.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(fails, []);
});
