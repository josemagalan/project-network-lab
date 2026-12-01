'use strict';
// F5f · Intercambio con MS Project y ProjectLibre (spec f5f-intercambio; plan P3–P4, T002): la lectura de core/mspdi.
// tests/fixtures/mspdi/msp/ y pl/ guardan los seis archivos del spike tal como los guardaron Project Profesional 16.0 y
// ProjectLibre (el autor, 1-12-2026; revisados: sin autor, empresa ni rutas), más el ROSEBUD con tildes guardado por
// ProjectLibre. ProjectLibre se queda con la primera relación entre dos tareas: lo que guarda de los archivos sin hitos
// auxiliares (prueba 1 y la de tildes para MS Project) ya no lleva las FF.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../js/core/mspdi.js');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const G = require('../js/core/gpr.js');
const GX = require('../js/core/gprex.js');
const R = require('../js/core/resource.js');
const RX = require('../js/core/resex.js');

const FIX = path.join(__dirname, 'fixtures', 'mspdi');
const fixture = (dir, file) => M.read(fs.readFileSync(path.join(FIX, dir, file), 'utf8'));
const OPTS = (target, lang) => ({ start: '2026-12-07', target, lang });
const row = (id, name, duration, links) => ({ id, name, duration, links });
const RB = [row('G', 'Hardware', '6', ''), row('M', 'Software', '4', 'G'), row('L', 'Usuarios', '2', 'G CC+3, G FF'),
  row('V', 'Programacion', '6', 'M'), row('Q', 'Formacion', '8', 'L'), row('Y', 'Pruebas', '8', 'V CC+2, V FF+6'),
  row('W', 'Instalacion', '1', 'Y CC+5, Y FF, Q'), row('X', 'Arranque', '1', 'W FC+1')];
const TIPOS = [row('A', 'Comienzo', '4', ''), row('B', 'Comienzo-fin', '3', 'A CF+6'), row('C', 'Solape', '2.5', 'A FC-1'),
  row('D', 'Fin-fin', '2', 'C FF+1,5, B'), row('E', 'Hito', '0', 'D')];
const NEG = [row('A', 'Primera', '2', ''), row('B', 'Antes de A', '3', 'A CC-4'), row('C', 'Fin antes', '2', 'B FF-5'), row('D', 'Tras C', '1', 'C')];
const rsRow = (id, links, d, r1) => ({ id, name: '', links, d, r1, r2: '', r3: '' });
const MEC6 = [rsRow('A', '', '2', '1'), rsRow('B', '', '3', '2'), rsRow('C', '', '2', '3'), rsRow('D', '', '8', '3'),
  rsRow('E', 'A, B', '4', '2'), rsRow('F', 'B', '3', '1'), rsRow('G', 'B, C', '2', '1'), rsRow('H', 'E, F', '1', '1'),
  rsRow('I', 'E, F, G', '2', '1'), rsRow('J', 'I', '3', '1'), rsRow('K', 'D, H, J', '1', '3')];
const K81 = [rsRow('A', '', '3', '7'), rsRow('B', '', '2', '3'), rsRow('C', 'A', '9', '2'), rsRow('D', 'A', '5', '10'),
  rsRow('E', 'B', '3', '4'), rsRow('F', 'B', '2', '5'), rsRow('G', 'D, E', '5', '6')];

// XML pequeño para los avisos. tasks: [{ uid, name, min (duración en minutos), links: [[uid, type, lag, fmt?]], … }].
function mk(o) {
  const t = (k) => `<Task><UID>${k.uid}</UID><ID>${k.uid}</ID><Name>${k.name}</Name>${k.level != null ? `<OutlineLevel>${k.level}</OutlineLevel>` : ''}`
    + `${k.summary ? '<Summary>1</Summary>' : ''}${k.manual ? '<Manual>1</Manual>' : ''}${k.isNull ? '<IsNull>1</IsNull>' : ''}`
    + `<Duration>${k.dur || `PT${Math.floor((k.min || 0) / 60)}H${(k.min || 0) % 60}M0S`}</Duration>`
    + `${k.ct != null ? `<ConstraintType>${k.ct}</ConstraintType>` : ''}${k.cd ? `<ConstraintDate>${k.cd}</ConstraintDate>` : ''}`
    + (k.links || []).map(([u, ty, lag, fmt, cross]) => `<PredecessorLink><PredecessorUID>${u}</PredecessorUID>${ty != null ? `<Type>${ty}</Type>` : ''}`
      + `${cross ? '<CrossProject>1</CrossProject>' : ''}${lag != null ? `<LinkLag>${lag}</LinkLag>` : ''}${fmt != null ? `<LagFormat>${fmt}</LagFormat>` : ''}</PredecessorLink>`).join('')
    + '</Task>';
  const res = (o.res || []).map((r, k) => `<Resource><UID>${k + 1}</UID><Name>${r.name}</Name>${r.type != null ? `<Type>${r.type}</Type>` : ''}${r.max != null ? `<MaxUnits>${r.max}</MaxUnits>` : ''}</Resource>`).join('');
  const asg = (o.asg || []).map(([task, rs, u]) => `<Assignment><TaskUID>${task}</TaskUID><ResourceUID>${rs}</ResourceUID><Units>${u}</Units></Assignment>`).join('');
  return `<?xml version="1.0"?><Project xmlns="http://schemas.microsoft.com/project"><SaveVersion>14</SaveVersion>${o.mpd ? `<MinutesPerDay>${o.mpd}</MinutesPerDay>` : ''}`
    + `<StartDate>2026-12-07T08:00:00</StartDate><Tasks>${(o.tasks || []).map(t).join('')}</Tasks>`
    + `${res ? `<Resources><Resource><UID>0</UID><Name>null</Name></Resource>${res}</Resources>` : ''}<Assignments>${asg}</Assignments></Project>`;
}
const D = 480;   // un día de 8 h, en minutos
const codes = (r) => r.warnings.map((w) => w.code).sort();
const warnOf = (r, code) => r.warnings.find((w) => w.code === code);

test('F5f T002 · read: los archivos que guardó MS Project', () => {
  for (const f of ['f5f-prueba-1-rosebud.xml', 'f5f-prueba-1b-rosebud-hitos.xml']) {
    assert.deepEqual(fixture('msp', f), { ok: true, view: 'gpr', rows: RB, warnings: [] }, f);
  }
  assert.deepEqual(fixture('msp', 'f5f-prueba-2-tipos.xml'), { ok: true, view: 'gpr', rows: TIPOS, warnings: [] });
  assert.deepEqual(fixture('msp', 'f5f-prueba-5-negativos.xml'), { ok: true, view: 'gpr', rows: NEG, warnings: [] }, 'la restricción del inicio no avisa');
  assert.deepEqual(fixture('msp', 'f5f-prueba-3-mec6.xml'), { ok: true, view: 'rs', mode: 'lim', rows: MEC6, res: [{ name: 'Operarios', cap: '6' }], warnings: [] });
  assert.deepEqual(fixture('msp', 'f5f-prueba-4-k81.xml'), { ok: true, view: 'rs', mode: 'lev', rows: K81, res: [{ name: 'Trabajadores', cap: '' }], warnings: [] },
    'MaxUnits 37 = la suma de los usos: sin límite (P-C)');
});

test('F5f T002 · read: los archivos que guardó ProjectLibre (desfases sin LinkLag, recurso «No Asignado», calendarios de más)', () => {
  assert.deepEqual(fixture('pl', 'f5f-prueba-1b-rosebud-hitos.xml').rows, RB, 'los hitos auxiliares se deshacen');
  // Sin hitos auxiliares, ProjectLibre guardó solo la primera relación de cada pareja.
  const lost = RB.map((r) => Object.assign({}, r, { links: r.links.replace(', G FF', '').replace(', V FF+6', '').replace(', Y FF', '') }));
  assert.deepEqual(fixture('pl', 'f5f-prueba-1-rosebud.xml'), { ok: true, view: 'gpr', rows: lost, warnings: [] });
  assert.deepEqual(fixture('pl', 'f5f-prueba-2-tipos.xml').rows, TIPOS);
  assert.deepEqual(fixture('pl', 'f5f-prueba-5-negativos.xml'), { ok: true, view: 'gpr', rows: NEG, warnings: [] });
  assert.deepEqual(fixture('pl', 'f5f-prueba-3-mec6.xml'), { ok: true, view: 'rs', mode: 'lim', rows: MEC6, res: [{ name: 'Operarios', cap: '6' }], warnings: [] });
  assert.deepEqual(fixture('pl', 'f5f-prueba-4-k81.xml'), { ok: true, view: 'rs', mode: 'lev', rows: K81, res: [{ name: 'Trabajadores', cap: '' }], warnings: [] });
  const t = fixture('pl', 'f5f-t001-rosebud-tildes-msp.xml');
  assert.deepEqual(t.rows.map((r) => r.name), ['Hardware & cableado', 'Software', 'Usuarios', 'Programación', 'Formación', 'Pruebas «beta»', 'Instalación', 'Arranque']);
  assert.equal(t.rows[2].links, 'G CC+3');
});

test('F5f T002 · ida y vuelta: todos los ejemplos con duraciones, en las dos lenguas y para los dos programas', () => {
  const J = JSON.stringify;
  let n = 0;
  for (const { id } of E.list().map((e) => (typeof e === 'string' ? { id: e } : e))) {
    const ex = E.get(id);
    const p = P.parse(ex.rows, ex.mode).project;
    if (!p) continue;   // los ejemplos de solo estructura (sin duraciones) no se exportan
    for (const [target, lang] of [['msp', 'es'], ['pl', 'en']]) {
      const r = M.read(M.write(M.fromWork(p, id, lang), OPTS(target, lang)), { lang });
      assert.equal(r.view, 'work', id);
      assert.deepEqual(r.warnings, [], id);
      const q = P.parse(r.rows, r.mode).project;
      const acts = (x) => x.activities.map((a) => [a.id, typeof a.name === 'object' ? a.name[lang] : a.name, a.d]);
      assert.deepEqual(acts(q), acts(p), id);
      assert.deepEqual(q.preds, p.preds, id);
    }
    n++;
  }
  assert.ok(n >= 7, `ejemplos del taller: ${n}`);
  const sorted = (rels) => rels.map((r) => J(r)).sort();
  for (const { id } of GX.list().map((e) => (typeof e === 'string' ? { id: e } : e))) {
    const p = G.parse(GX.get(id).rows).project;
    for (const target of M.TARGETS) {
      for (const lang of ['es', 'en']) {
        const r = M.read(M.write(M.fromGpr(p, id, lang), OPTS(target, lang)), { lang });
        assert.equal(r.view, 'gpr', `${id} ${target}`);
        assert.deepEqual(r.warnings, [], `${id} ${target} ${lang}`);
        const q = G.parse(r.rows).project;
        assert.deepEqual(q.activities.map((a) => [a.id, a.d]), p.activities.map((a) => [a.id, a.d]), id);
        assert.deepEqual(sorted(q.rels), sorted(p.rels), `${id} ${target} ${lang}`);
      }
    }
  }
  assert.equal(GX.list().length, 6);
  for (const { id } of RX.list().map((e) => (typeof e === 'string' ? { id: e } : e))) {
    const ex = RX.get(id);
    for (const lang of ['es', 'en']) {
      const res = ex.res.map((x) => ({ name: x.name[lang], cap: x.cap == null ? '' : String(x.cap) }));
      const p = R.parse(ex.rows, res, ex.mode).project;
      const r = M.read(M.write(M.fromRes(p, id, lang), OPTS('msp', lang)), { lang });
      assert.equal(r.view, 'rs', id);
      assert.deepEqual(r.warnings, [], id);
      assert.equal(r.mode, res.some((x) => x.cap !== '') ? 'lim' : 'lev', `${id}: el modo sale de la disponibilidad`);
      const q = R.parse(r.rows, r.res, r.mode).project;
      const st = (x) => ({ a: x.table.map((k) => [k, x.byId[k].d, x.byId[k].r]), preds: x.preds, res: x.res });
      assert.deepEqual(st(q), st(p), `${id} ${lang}`);
    }
  }
  assert.equal(RX.list().length, 8);
});

test('F5f T002 · viewOf: taller, recursos o precedencias generalizadas (spec, objetivo 5)', () => {
  const fs0 = { type: 'FS', lag: 0 };
  assert.equal(M.viewOf([], false), 'work');
  assert.equal(M.viewOf([fs0], false), 'work');
  assert.equal(M.viewOf([fs0], true), 'rs');
  assert.equal(M.viewOf([fs0, { type: 'FS', lag: 1 }], false), 'gpr');
  assert.equal(M.viewOf([{ type: 'SS', lag: 0 }], true), 'gpr');
  // Con recursos y relaciones generalizadas: precedencias generalizadas, sin los recursos y con el aviso.
  const r = M.read(mk({ tasks: [{ uid: 1, name: 'A', min: D }, { uid: 2, name: 'B', min: D, links: [[1, 3, 0, 7]] }],
    res: [{ name: 'Op', type: 1, max: 2 }], asg: [[1, 1, 1]] }));
  assert.equal(r.view, 'gpr');
  assert.deepEqual(r.rows, [row('A', '', '1', ''), row('B', '', '1', 'A CC')]);
  assert.deepEqual(r.warnings, [{ code: 'resDropped', ids: [] }]);
  assert.equal(r.res, undefined);
});

test('F5f T002 · read: tareas de resumen, vacías y la del proyecto; relaciones con ellas', () => {
  const r = M.read(mk({ tasks: [
    { uid: 0, name: 'Proyecto', level: 0, summary: true, min: 10 * D },
    { uid: 1, name: 'Fase 1', level: 1, summary: true, min: 3 * D },
    { uid: 2, name: 'A. Uno', level: 2, min: D },
    { uid: 3, name: 'B. Dos', level: 2, min: 2 * D, links: [[2, 1, 0, 7]] },
    { uid: 4, name: '', level: 1, isNull: true },
    { uid: 5, name: 'C. Tres', level: 1, min: D, links: [[1, 1, 0, 7], [3]] },
    { uid: 6, name: 'D. Cuatro', level: 1, min: D, links: [[99, 1, 0, 7], [5, 1, 0, 7, true]] },
  ] }));
  assert.equal(r.view, 'work');
  assert.deepEqual(r.rows, [row('A', 'Uno', '1', ''), row('B', 'Dos', '2', 'A'), row('C', 'Tres', '1', 'B'), row('D', 'Cuatro', '1', '')]);
  assert.deepEqual(codes(r), ['linkDropped', 'summary']);
  assert.deepEqual(warnOf(r, 'summary'), { code: 'summary', ids: [], names: ['Fase 1'] }, 'la tarea del proyecto (UID 0) no avisa');
  assert.deepEqual(warnOf(r, 'linkDropped').ids, ['C', 'D'], 'con una de resumen, con una que no está y entre proyectos');
});

test('F5f T002 y revisión F3, F17 · read: identificadores («A. Nombre», «A» solo si todo el archivo es así), los que faltan o se repiten y los reservados', () => {
  const r = M.read(mk({ tasks: [
    { uid: 1, name: 'b. Diseño', min: D }, { uid: 2, name: 'Diseño de detalle', min: D }, { uid: 3, name: 'B. Otra', min: D },
    { uid: 4, name: 'C', min: D }, { uid: 5, name: 'FC. Tipo', min: D }, { uid: 6, name: 'A1B2C. Largo', min: D },
    { uid: 7, name: '  E.Pegado  ', min: D }, { uid: 8, name: '', min: D }, { uid: 9, name: '1.1 Excavación', min: D }, { uid: 10, name: 'Plan', min: D },
  ] }));
  // No es un archivo del portal: «C» y «Plan» son nombres; «1.1 Excavación» y «E.Pegado», sin espacio tras el punto, también.
  assert.deepEqual(r.rows.map((x) => [x.id, x.name]), [['B', 'Diseño'], ['A', 'Diseño de detalle'], ['C', 'B. Otra'], ['D', 'C'],
    ['FC', 'Tipo'], ['E', 'A1B2C. Largo'], ['F', 'E.Pegado'], ['G', ''], ['H', '1.1 Excavación'], ['I', 'Plan']]);
  assert.deepEqual(r.warnings, [{ code: 'newIds', ids: ['A', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] }]);
  // Como lo escribe el portal («A» suelto sin nombre): identificadores.
  const p = M.read(mk({ tasks: [{ uid: 1, name: 'A', min: D }, { uid: 2, name: 'B. Dos', min: D }, { uid: 3, name: 'PLAN', min: D }, { uid: 4, name: '', min: D }] }));
  assert.deepEqual(p.rows.map((x) => [x.id, x.name]), [['A', ''], ['B', 'Dos'], ['PLAN', ''], ['C', '']]);
  assert.deepEqual(p.warnings, [{ code: 'newIds', ids: ['C'] }]);
  // Los códigos de tipo, reservados solo si se abre en generalizadas (en el taller y en recursos valen).
  const tasks = (type) => [{ uid: 1, name: 'CC. x', min: D }, { uid: 2, name: 'B', min: D, links: [[1, type, 0, 7]] }];
  const g = M.read(mk({ tasks: tasks(3) }));
  assert.equal(g.view, 'gpr');
  assert.deepEqual(g.rows.map((x) => [x.id, x.name, x.links]), [['A', 'CC. x', ''], ['B', '', 'A CC']]);
  assert.deepEqual(g.warnings, [{ code: 'newIds', ids: ['A'] }]);
  const w = M.read(mk({ tasks: tasks(1) }));
  assert.equal(w.view, 'work');
  assert.deepEqual(w.rows.map((x) => [x.id, x.name, x.links]), [['CC', 'x', ''], ['B', '', 'CC']]);
  assert.deepEqual(w.warnings, []);
  // Más de 26 sin identificador: A1, B1…
  const many = M.read(mk({ tasks: Array.from({ length: 28 }, (_, i) => ({ uid: i + 1, name: `Tarea ${i + 1}`, min: D })) }));
  assert.deepEqual(many.rows.slice(24).map((x) => x.id), ['Y', 'Z', 'A1', 'B1']);
});

test('F5f T002 · read: duraciones (formatos ISO, MinutesPerDay, decimales y redondeo)', () => {
  const r = M.read(mk({ mpd: 420, tasks: [
    { uid: 1, name: 'A', dur: 'PT7H0M0S' }, { uid: 2, name: 'B', dur: 'PT10H30M0S' }, { uid: 3, name: 'C', dur: 'P1DT0H0M0S' },
    { uid: 4, name: 'D', dur: 'PT1H0M0S' }, { uid: 5, name: 'E', dur: 'raro' }, { uid: 6, name: 'F', dur: 'PT0H0M0S' },
  ] }));
  assert.deepEqual(r.rows.map((x) => x.duration), ['1', '1.5', '3.43', '0.14', '0', '0'], 'días de 7 h; P1D son 24 h');
  assert.deepEqual(r.warnings, [{ code: 'rounded', ids: ['C', 'D'] }]);
  // En recursos, enteros.
  const s = M.read(mk({ tasks: [{ uid: 1, name: 'A', min: 1.5 * D }, { uid: 2, name: 'B', min: 2 * D, links: [[1]] }],
    res: [{ name: 'Op', max: 1 }], asg: [[1, 1, 1], [2, 1, 1.4]] }));
  assert.equal(s.view, 'rs');
  assert.deepEqual(s.rows, [rsRow('A', '', '2', '1'), rsRow('B', 'A', '2', '1')]);
  assert.deepEqual(s.warnings, [{ code: 'rounded', ids: ['A', 'B'] }]);
});

test('F5f T002 · read: desfases en días, en porcentaje y transcurridos; repeticiones', () => {
  const r = M.read(mk({ tasks: [
    { uid: 1, name: 'A', min: 4 * D },
    { uid: 2, name: 'B', min: D, links: [[1, 3, 50 * 10, 19]] },        // CC+50 % de A = 2 días
    { uid: 3, name: 'C', min: D, links: [[1, 1, 1440 * 10, 8]] },       // FC + 1 día transcurrido
    { uid: 4, name: 'D', min: D, links: [[1, 1, 600 * 10, 5]] },        // FC + 10 h (de trabajo) = 1,25 días
    { uid: 5, name: 'E', min: D, links: [[1, 0, -2 * D * 10, 7], [1, 0, -2 * D * 10, 7], [2, 2, 0, 7]] },
    { uid: 6, name: 'F', min: D, links: [[5, 1, 600, 7]] },             // 1 hora: 0,125 días → 0,13, con redondeo
  ] }));
  assert.equal(r.view, 'gpr');
  assert.deepEqual(r.rows.map((x) => x.links), ['', 'A CC+2', 'A FC+1', 'A FC+1,25', 'A FF-2, B CF', 'E FC+0,13']);
  assert.deepEqual(codes(r), ['lagElapsed', 'lagPct', 'rounded']);
  assert.deepEqual(warnOf(r, 'lagPct').ids, ['B']);
  assert.deepEqual(warnOf(r, 'lagElapsed').ids, ['C']);
  assert.deepEqual(warnOf(r, 'rounded').ids, ['F']);
  const en = M.read(mk({ tasks: [{ uid: 1, name: 'A', min: D }, { uid: 2, name: 'B', min: D, links: [[1, 0, -720, 7]] }] }), { lang: 'en' });
  assert.equal(en.rows[1].links, 'A FF-0.15', 'en inglés, tipos FS/SS/FF/SF y punto decimal');
});

test('F5f T002 · read: restricciones y tareas manuales', () => {
  const r = M.read(mk({ tasks: [
    { uid: 1, name: 'A', min: D, ct: 4, cd: '2026-12-07T08:00:00' },    // no comenzar antes del inicio: la del portal
    { uid: 2, name: 'B', min: D, ct: 4, cd: '2026-12-01T08:00:00' },    // antes del inicio: no restringe
    { uid: 3, name: 'C', min: D, ct: 4, cd: '2026-12-09T08:00:00' },
    { uid: 4, name: 'D', min: D, ct: 2 },                               // debe comenzar el
    { uid: 5, name: 'E', min: D, manual: true },
    { uid: 6, name: 'F', min: D, ct: 0, cd: '1970-01-01T00:00:00' },    // como lo guarda ProjectLibre
  ] }));
  assert.deepEqual(r.warnings, [{ code: 'constraint', ids: ['C', 'D', 'E'] }]);
});

test('F5f T002 · read: recursos (trabajo, material, más de tres, sin usos, disponibilidad)', () => {
  const tasks = [{ uid: 1, name: 'A', min: D }, { uid: 2, name: 'B', min: 2 * D, links: [[1]] }];
  const r = M.read(mk({ tasks, res: [
    { name: 'Cemento', type: 0, max: 100 }, { name: 'Sin uso', type: 1, max: 1 }, { name: 'Op', type: 1, max: '2.00' },
    { name: 'Gr', max: 9 }, { name: 'Ext', type: 1, max: 1.5 }, { name: 'Cuarto', type: 1 },
  ], asg: [[1, 1, 10], [1, 3, 2], [2, 3, 1], [1, 4, 1], [2, 4, 1], [2, 5, 1], [1, 6, 1], [2, 1, 0]] }));
  assert.equal(r.view, 'rs');
  assert.equal(r.mode, 'lim');
  // Op: 2 por periodo y usos 2 + 1 = 3 → limita. Gr (sin Type: de trabajo) y Ext: disponibilidad ≥ suma → sin límite (P-C).
  assert.deepEqual(r.res, [{ name: 'Op', cap: '2' }, { name: 'Gr', cap: '' }, { name: 'Ext', cap: '' }]);
  assert.deepEqual(r.rows, [{ id: 'A', name: '', links: '', d: '1', r1: '2', r2: '1', r3: '' }, { id: 'B', name: '', links: 'A', d: '2', r1: '1', r2: '1', r3: '1' }]);
  assert.deepEqual(codes(r), ['material', 'tooManyRes']);
  assert.deepEqual(warnOf(r, 'material').names, ['Cemento']);
  assert.deepEqual(warnOf(r, 'tooManyRes').names, ['Cuarto'], '«Sin uso» no cuenta');
  // Disponibilidad con decimales que limita: se redondea, con aviso; sin MaxUnits, sin límite.
  const q = M.read(mk({ tasks, res: [{ name: 'X', max: 1.4 }, { name: 'Y' }], asg: [[1, 1, 1], [2, 1, 1], [1, 2, 3]] }));
  assert.deepEqual(q.res, [{ name: 'X', cap: '1' }, { name: 'Y', cap: '' }]);
  assert.deepEqual(q.warnings, [{ code: 'rounded', ids: [] }]);
  // Sin ninguna disponibilidad que limite: nivelación.
  assert.equal(M.read(mk({ tasks, res: [{ name: 'Y' }], asg: [[1, 1, 1]] })).mode, 'lev');
});

test('F5f T002 · read: hitos auxiliares que no encajan se quedan como tareas', () => {
  const base = [{ uid: 1, name: 'A. Uno', min: 4 * D }, { uid: 3, name: 'B. Dos', min: 3 * D, links: [[1, 0, 0, 7]] }];
  const aux = (name, into, out, min) => ({ tasks: [base[0], { uid: 2, name, min: min || 0, links: into }, Object.assign({}, base[1], { links: base[1].links.concat(out) })] });
  // El que encaja: [A CC+1 B] → B: A FF, A CC+1.
  assert.deepEqual(M.read(mk(aux('[A CC+1 B]', [[1, 3, 4800, 7]], [[2, 1, 0, 7]]))).rows.map((r) => r.links), ['', 'A FF, A CC+1']);
  assert.deepEqual(M.read(mk(aux('[A SS+1 B]', [[1, 3, 4800, 7]], [[2, 1, 0, 7]]))).rows.length, 2, 'con el tipo en inglés también');
  const kept = (o, why) => { const r = M.read(mk(o)); assert.equal(r.rows.length, 3, why); assert.deepEqual(r.warnings, [{ code: 'newIds', ids: ['C'] }], why); };
  kept(aux('[A CC+1 B]', [[1, 1, 4800, 7]], [[2, 1, 0, 7]]), 'A→M no es CC');
  kept(aux('[A CC+1 B]', [[1, 3, 4800, 7]], [[2, 0, 0, 7]]), 'M→B no es FC');
  kept(aux('[A CC+1 B]', [[1, 3, 4800, 7]], [[2, 1, 4800, 7]]), 'M→B con desfase');
  kept(aux('[A CC+1 Z]', [[1, 3, 4800, 7]], [[2, 1, 0, 7]]), 'B no es Z');
  kept(aux('[A CC+1 B]', [[1, 3, 4800, 7]], [[2, 1, 0, 7]], D), 'no es un hito');
  kept(aux('[A CC+1 B]', [[1, 3, 4800, 7], [1, 1, 0, 7]], [[2, 1, 0, 7]]), 'dos relaciones de entrada');
});

test('F5f T002 · read: errores (tamaño, XML, no es MSPDI, sin tareas, demasiadas)', () => {
  assert.deepEqual(M.read(`<Project>${' '.repeat(1024 * 1024)}</Project>`), { ok: false, error: 'tooBig' });
  for (const s of ['', '<Project>', 'hola', '<!DOCTYPE x><Project/>', null]) assert.deepEqual(M.read(s), { ok: false, error: 'badXml' }, String(s));
  assert.deepEqual(M.read('<html><body/></html>'), { ok: false, error: 'notMspdi' });
  assert.deepEqual(M.read('<Project><Foo/></Project>'), { ok: false, error: 'notMspdi' });
  assert.deepEqual(M.read(mk({ tasks: [] })), { ok: false, error: 'noTasks' });
  assert.deepEqual(M.read(mk({ tasks: [{ uid: 0, name: 'P', level: 0, summary: true }, { uid: 1, name: 'F', level: 1, summary: true }] })), { ok: false, error: 'noTasks' });
  const n = (k) => Array.from({ length: k }, (_, i) => ({ uid: i + 1, name: `T${i + 1}`, min: D }));
  assert.equal(M.read(mk({ tasks: n(30) })).ok, true);
  assert.deepEqual(M.read(mk({ tasks: n(31) })), { ok: false, error: 'tooMany' });
  // 121 relaciones: cada tarea de la 2 a la 30 depende de varias anteriores.
  const dense = n(30).map((x, i) => Object.assign(x, { links: Array.from({ length: Math.min(i, 5) }, (_, j) => [i - j]) }));
  assert.equal(dense.reduce((s, x) => s + x.links.length, 0), 135);
  assert.deepEqual(M.read(mk({ tasks: dense })), { ok: false, error: 'tooMany' });
});

// ---------- Revisión de nivel 2 (T009 → T010) ----------
const U = require('../js/core/urlstate.js');

test('F5f revisión F1 · ida y vuelta de duraciones y desfases de dos decimales sin avisos de redondeo falsos', () => {
  for (let k = 1; k <= 1000; k += 7) {
    const d = k / 100;
    const gp = G.parse([row('A', '', String(d), ''), row('B', '', '1', `A FC+${String(d).replace('.', ',')}`)]).project;
    const r = M.read(M.write(M.fromGpr(gp, 't'), { start: '2026-12-07' }));
    assert.deepEqual(r.warnings, [], `d = ${d}`);
    assert.equal(r.rows[0].duration, String(d));
  }
  // Un cambio de verdad (más de medio minuto) sí avisa.
  assert.deepEqual(M.read(mk({ tasks: [{ uid: 1, name: 'A', dur: 'PT1H0M0S' }] })).warnings, [{ code: 'rounded', ids: ['A'] }]);
});

test('F5f revisión F2, F11 · viewOf: FC con desfase negativo, FF y CF sin desfase van a generalizadas; un desfase de medio minuto, al taller', () => {
  const two = (type, lag) => M.read(mk({ tasks: [{ uid: 1, name: 'A', min: D }, { uid: 2, name: 'B', min: D, links: [[1, type, lag, 7]] }] }));
  assert.equal(M.viewOf([{ type: 'FS', lag: -1 }], false), 'gpr');
  assert.equal(M.viewOf([{ type: 'FF', lag: 0 }], false), 'gpr');
  assert.equal(M.viewOf([{ type: 'SF', lag: 0 }], true), 'gpr');
  assert.deepEqual([two(1, -4800).view, two(1, -4800).rows[1].links], ['gpr', 'A FC-1']);
  assert.deepEqual([two(0, 0).view, two(0, 0).rows[1].links], ['gpr', 'A FF']);
  assert.deepEqual([two(2, 0).view, two(2, 0).rows[1].links], ['gpr', 'A CF']);
  const half = two(1, 2);   // 0,2 minutos
  assert.deepEqual([half.view, half.rows[1].links, half.warnings], ['work', 'A', []]);
});

test('F5f revisión F4 · un .xml hostil por debajo de 1 MB se lee en menos de un segundo', () => {
  const big = (inner) => `<Project><SaveVersion>14</SaveVersion><Tasks><Task><UID>1</UID><Name>A</Name><Duration>PT8H0M0S</Duration></Task></Tasks>${inner}</Project>`;
  const cases = [
    big(`<Resources>${'<Resource/>'.repeat(45000)}</Resources><Assignments>${'<Assignment/>'.repeat(40000)}</Assignments>`),
    big(`<Resources>${Array.from({ length: 7000 }, (_, i) => `<Resource><UID>${i + 1}</UID><Type>1</Type></Resource>`).join('')}</Resources>`
      + `<Assignments>${Array.from({ length: 7000 }, (_, i) => `<Assignment><TaskUID>1</TaskUID><ResourceUID>${i + 1}</ResourceUID><Units>1</Units></Assignment>`).join('')}</Assignments>`),
    `<Project><SaveVersion>14</SaveVersion><Tasks>${Array.from({ length: 9000 }, (_, i) => `<Task><UID>${i + 1}</UID><Name>[A FF B]</Name></Task>`).join('')}</Tasks></Project>`,
  ];
  for (const x of cases) {
    assert.ok(x.length < 1024 * 1024, String(x.length));
    const t0 = Date.now();
    const r = M.read(x);
    assert.ok(Date.now() - t0 < 1000, `${Date.now() - t0} ms`);
    if (r.ok && r.res) assert.ok(r.res.length <= 3);
  }
  assert.deepEqual(M.read(cases[2]), { ok: false, error: 'tooMany' });
  // El tope exacto: 120 relaciones sí, 121 no.
  // Cada tarea depende de todas las anteriores hasta llegar a rels relaciones.
  const n = (k, rels) => { let left = rels; return Array.from({ length: k }, (_, i) => { const m = Math.min(i, left); left -= m; return { uid: i + 1, name: `T${i + 1}`, min: D, links: Array.from({ length: m }, (_, j) => [j + 1]) }; }); };
  const count = (ts) => ts.reduce((s, x) => s + x.links.length, 0);
  const t120 = n(17, 120); const t121 = n(17, 121);
  assert.equal(count(t120), 120); assert.equal(count(t121), 121);
  assert.equal(M.read(mk({ tasks: t120 })).ok, true);
  assert.deepEqual(M.read(mk({ tasks: t121 })), { ok: false, error: 'tooMany' });
});

test('F5f revisión F5 · una casilla de relaciones que no cabe no se abre (tooLong); los nombres largos se recortan con aviso; los topes son los de la tabla', () => {
  assert.deepEqual(M.LIMITS, { links: U.LIMITS.links, name: U.LIMITS.name, resName: U.RS.LIMITS.name, cap: U.RS.LIMITS.cap });
  const ts = Array.from({ length: 21 }, (_, i) => ({ uid: i + 1, name: String.fromCharCode(65 + i), min: D }));
  ts.push({ uid: 30, name: 'Z', min: D, links: ts.map((x) => [x.uid, 3, 12.25 * 4800, 7]) });
  assert.deepEqual(M.read(mk({ tasks: ts })), { ok: false, error: 'tooLong', ids: ['Z'] });
  const long = 'x'.repeat(90);
  const r = M.read(mk({ tasks: [{ uid: 1, name: `A. ${long}`, min: D }], res: [{ name: 'Operarios de mecánica', type: 1, max: 1 }], asg: [[1, 1, 1]] }));
  assert.equal(r.rows[0].name, 'x'.repeat(80));
  assert.deepEqual(r.res, [{ name: 'Operarios de mecáni', cap: '' }].map((x) => Object.assign(x, { name: 'Operarios de mecánica'.slice(0, 20) })));
  assert.deepEqual(r.warnings, [{ code: 'nameCut', ids: ['A'], names: ['Operarios de mecánica'] }]);
});

test('F5f revisión F8–F10, F12, F14, F18 · el hito auxiliar no choca con un identificador; formatos de desfase; prototipos; disponibilidad > 9999; tareas inactivas', () => {
  // F8: una actividad llamada AFFB y una segunda relación A FF B, para ProjectLibre.
  const gp = G.parse([row('A', '', '2', ''), row('B', '', '3', 'A, A FF'), row('AFFB', '', '1', 'B')]).project;
  const r8 = M.read(M.write(M.fromGpr(gp, 'x'), { start: '2026-12-07', target: 'pl' }));
  assert.deepEqual(r8.rows.map((x) => [x.id, x.links]), [['A', ''], ['B', 'A, A FF'], ['AFFB', 'B']]);
  assert.deepEqual(r8.warnings, []);
  // F9: 51 (%?) y 52 (e%?) son porcentajes.
  for (const fmt of [51, 52]) {
    const r = M.read(mk({ tasks: [{ uid: 1, name: 'A', min: 4 * D }, { uid: 2, name: 'B', min: D, links: [[1, 3, 500, fmt]] }] }));
    assert.deepEqual([r.rows[1].links, r.warnings.map((w) => w.code)], ['A CC+2', ['lagPct']], String(fmt));
  }
  // F10: un <Type> que no es 0–3, también 'constructor', es FC.
  for (const ty of ['constructor', '__proto__', 'toString', '7']) {
    const r = M.read(`<Project><SaveVersion>14</SaveVersion><Tasks><Task><UID>1</UID><Name>A</Name></Task><Task><UID>2</UID><Name>B</Name><PredecessorLink><PredecessorUID>1</PredecessorUID><Type>${ty}</Type></PredecessorLink></Task></Tasks></Project>`);
    assert.deepEqual([r.view, r.rows[1].links], ['work', 'A'], ty);
  }
  // F12 está en f5f-xml; F14: una disponibilidad de 12000 que limita se queda en 9999 (lo que admite la tabla).
  const r14 = M.read(mk({ tasks: [{ uid: 1, name: 'A', min: D }, { uid: 2, name: 'B', min: D }], res: [{ name: 'X', type: 1, max: 12000 }], asg: [[1, 1, 13000], [2, 1, 1]] }));
  assert.deepEqual(r14.res, [{ name: 'X', cap: '9999' }]);
  assert.ok(U.RS.cleanWr(r14.res), 'la tabla lo admite');
  // F18: las tareas inactivas se quitan con su aviso, y sus relaciones sin más.
  const r18 = M.read('<Project><SaveVersion>14</SaveVersion><Tasks><Task><UID>1</UID><Name>A</Name><Active>0</Active><Duration>PT16H0M0S</Duration></Task>'
    + '<Task><UID>2</UID><Name>B</Name><Duration>PT8H0M0S</Duration><PredecessorLink><PredecessorUID>1</PredecessorUID></PredecessorLink></Task></Tasks></Project>');
  assert.deepEqual(r18.rows, [{ id: 'B', name: '', duration: '1', links: '' }]);
  assert.deepEqual(r18.warnings, [{ code: 'inactive', ids: [], names: ['A'] }]);
});

test('F5f ronda 2, N1 y N2 · una casilla escrita sin espacios que cabe en la tabla vuelve (con «,»); el aviso de un desfase de un hito auxiliar va a su sucesora', () => {
  // N1: Z con 19 relaciones CC+1,25 escritas sin espacios: «ACC+1,25,BCC+1,25,…» cabe (199) y con «, » no (217).
  const ids = Array.from({ length: 19 }, (_, i) => String.fromCharCode(65 + i));
  const rows = ids.map((id) => row(id, '', '1', '')).concat([row('Z', '', '1', ids.map((id) => `${id}CC+1,25`).join(','))]);
  const gp = G.parse(rows).project;
  assert.ok(gp, 'la tabla es válida');
  const r = M.read(M.write(M.fromGpr(gp, 'z'), { start: '2026-12-07' }));
  assert.equal(r.ok, true, r.error);
  const z = r.rows[r.rows.length - 1].links;
  assert.ok(z.length <= M.LIMITS.links, String(z.length));
  assert.equal(G.parse(r.rows).project.rels.length, 19);
  // N2: el hito «[A FF+1 B]» con un desfase de 1 h (0,125 → 0,13): el aviso dice B.
  const xml = '<Project><SaveVersion>14</SaveVersion><Tasks><Task><UID>1</UID><Name>A</Name><Duration>PT16H0M0S</Duration></Task>'
    + '<Task><UID>2</UID><Name>[A FF+1 B]</Name><Duration>PT0H0M0S</Duration><PredecessorLink><PredecessorUID>1</PredecessorUID><Type>1</Type><LinkLag>600</LinkLag><LagFormat>7</LagFormat></PredecessorLink></Task>'
    + '<Task><UID>3</UID><Name>B</Name><Duration>PT8H0M0S</Duration><PredecessorLink><PredecessorUID>1</PredecessorUID><Type>1</Type></PredecessorLink>'
    + '<PredecessorLink><PredecessorUID>2</PredecessorUID><Type>0</Type><LinkLag>0</LinkLag><LagFormat>7</LagFormat></PredecessorLink></Task></Tasks></Project>';
  const r2 = M.read(xml);
  assert.deepEqual(r2.rows.map((x) => [x.id, x.links]), [['A', ''], ['B', 'A, A FF+0,13']]);
  assert.deepEqual(r2.warnings, [{ code: 'rounded', ids: ['B'] }]);
});
