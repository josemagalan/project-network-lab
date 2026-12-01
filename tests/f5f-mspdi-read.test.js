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

test('F5f T002 · read: identificadores («A. Nombre», «A»), los que faltan o se repiten y los reservados', () => {
  const r = M.read(mk({ tasks: [
    { uid: 1, name: 'b. Diseño', min: D }, { uid: 2, name: 'Diseño de detalle', min: D }, { uid: 3, name: 'B. Otra', min: D },
    { uid: 4, name: 'C', min: D }, { uid: 5, name: 'FC. Tipo', min: D }, { uid: 6, name: 'A1B2C. Largo', min: D },
    { uid: 7, name: '  E.Pegado  ', min: D }, { uid: 8, name: '', min: D },
  ] }));
  assert.deepEqual(r.rows.map((x) => [x.id, x.name]), [['B', 'Diseño'], ['A', 'Diseño de detalle'], ['D', 'B. Otra'], ['C', ''],
    ['F', 'FC. Tipo'], ['G', 'A1B2C. Largo'], ['E', 'Pegado'], ['H', '']]);
  assert.deepEqual(r.warnings, [{ code: 'newIds', ids: ['A', 'D', 'F', 'G', 'H'] }]);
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
    { uid: 6, name: 'F', min: D, links: [[5, 1, 100, 7]] },             // 10 minutos: 0,02 días, con redondeo
  ] }));
  assert.equal(r.view, 'gpr');
  assert.deepEqual(r.rows.map((x) => x.links), ['', 'A CC+2', 'A FC+1', 'A FC+1,25', 'A FF-2, B CF', 'E FC+0,02']);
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
