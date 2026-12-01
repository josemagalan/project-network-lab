'use strict';
// F5f · Intercambio con MS Project y ProjectLibre (spec f5f-intercambio; plan P2, T001): la escritura de core/mspdi.
// tests/fixtures/mspdi/spike/ guarda los seis archivos del spike (spikes/f5f-mspdi/gen.js, 30-11-2026) tal como los abrió
// el autor en Project Profesional 16.0 y en ProjectLibre, todos bien. write debe dar lo mismo, salvo tres cosas que el
// plan cambió después: el calendario con tilde («días»), el de cada recurso con el nombre del recurso (no «Recurso k»)
// y la restricción «No comenzar antes del» inicio en todas las tareas (en el spike, solo en la prueba 5).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../js/core/mspdi.js');
const X = require('../js/core/xml.js');
const P = require('../js/core/project.js');
const G = require('../js/core/gpr.js');
const GX = require('../js/core/gprex.js');
const R = require('../js/core/resource.js');
const RX = require('../js/core/resex.js');
const E = require('../js/core/examples.js');

const FIX = path.join(__dirname, 'fixtures', 'mspdi', 'spike');
const START = '2026-12-07';
const gp = (rows) => G.parse(rows).project;
const rs = (ex, lang) => R.parse(ex.rows, ex.res.map((r) => ({ name: r.name[lang || 'es'], cap: r.cap == null ? '' : String(r.cap) })), ex.mode).project;
const NAMES = { G: 'Hardware', M: 'Software', L: 'Usuarios', V: 'Programacion', Q: 'Formacion', Y: 'Pruebas', W: 'Instalacion', X: 'Arranque' };
const RB = GX.get('rb').rows.map((r) => Object.assign({}, r, { name: NAMES[r.id] }));
const row = (id, name, duration, links) => ({ id, name, duration, links });
const TIPOS = [row('A', 'Comienzo', '4', ''), row('B', 'Comienzo-fin', '3', 'A CF+6'), row('C', 'Solape', '2,5', 'A FC-1'),
  row('D', 'Fin-fin', '2', 'C FF+1,5, B'), row('E', 'Hito', '0', 'D')];
const NEG = [row('A', 'Primera', '2', ''), row('B', 'Antes de A', '3', 'A CC-4'), row('C', 'Fin antes', '2', 'B FF-5'), row('D', 'Tras C', '1', 'C')];

const doc = (s) => { const r = X.parse(s); assert.equal(r.ok, true, r.error); return r.root; };
const tasks = (root) => X.kids(X.child(root, 'Tasks'), 'Task');
const byName = (root) => Object.fromEntries(tasks(root).map((t) => [X.text(t, 'Name'), t]));
const links = (t) => X.kids(t, 'PredecessorLink').map((l) => [X.text(l, 'PredecessorUID'), X.text(l, 'Type'), X.text(l, 'LinkLag')].join(' '));

test('F5f T001 · write: los seis archivos del spike (MS Project y ProjectLibre), con los tres cambios del plan', () => {
  const cases = [
    ['f5f-prueba-1-rosebud.xml', M.fromGpr(gp(RB), 'Prueba F5f 1 - ROSEBUD (Nicholas)'), 'msp', false],
    ['f5f-prueba-1b-rosebud-hitos.xml', M.fromGpr(gp(RB), 'Prueba F5f 1b - ROSEBUD con hitos auxiliares'), 'pl', false],
    ['f5f-prueba-2-tipos.xml', M.fromGpr(gp(TIPOS), 'Prueba F5f 2 - Cuatro tipos, desfase negativo y decimales'), 'msp', false],
    ['f5f-prueba-3-mec6.xml', M.fromRes(rs(RX.get('mec6')), 'Prueba F5f 3 - Mecanicas con 6 operarios'), 'msp', false],
    ['f5f-prueba-4-k81.xml', M.fromRes(rs(RX.get('k81')), 'Prueba F5f 4 - Klastorin 8.1 (sin limite)'), 'msp', false],
    ['f5f-prueba-5-negativos.xml', M.fromGpr(gp(NEG), 'Prueba F5f 5 - Desfases negativos y no comenzar antes del inicio'), 'msp', true],
  ];
  for (const [file, src, target, constrained] of cases) {
    let want = fs.readFileSync(path.join(FIX, file), 'utf8').replace(/\r\n/g, '\n').replace('Laboratorio (7 dias, 8 h)', 'Laboratorio (7 días, 8 h)');
    want = want.replace(/<Name>Recurso (\d+)<\/Name>/g, (_, k) => `<Name>${src.res[k - 1].name}</Name>`);
    if (!constrained) {
      want = want.replace(/<ConstraintType>0<\/ConstraintType><CalendarUID>-1<\/CalendarUID>/g,
        `<ConstraintType>4</ConstraintType><CalendarUID>-1</CalendarUID><ConstraintDate>${START}T08:00:00</ConstraintDate>`);
    }
    assert.equal(M.write(src, { start: START, lang: 'es', target }), want, file);
  }
});

test('F5f T001 · write: estructura que lee el propio lector; cada tarea con RemainingDuration y la restricción', () => {
  const src = M.fromGpr(gp(TIPOS), 'Tipos');
  const root = doc(M.write(src, { start: START }));
  assert.equal(root.name, 'Project');
  assert.equal(X.text(root, 'Title'), 'Tipos');
  assert.equal(X.text(root, 'Name'), 'Tipos.xml');
  assert.equal(X.text(root, 'StartDate'), '2026-12-07T08:00:00');
  assert.equal(X.text(root, 'FinishDate'), '2026-12-14T17:00:00', 'T = 8: el 14 a las 17:00');
  assert.equal(X.text(root, 'NewTasksAreManual'), '0');
  const cal = X.kids(X.child(root, 'Calendars'), 'Calendar');
  assert.equal(cal.length, 1, 'sin recursos, solo el calendario base');
  assert.equal(X.text(cal[0], 'Name'), 'Laboratorio (7 días, 8 h)');
  assert.equal(X.kids(X.child(cal[0], 'WeekDays'), 'WeekDay').length, 7);
  const ts = tasks(root);
  assert.deepEqual(ts.map((t) => X.text(t, 'Name')), ['A. Comienzo', 'B. Comienzo-fin', 'C. Solape', 'D. Fin-fin', 'E. Hito']);
  for (const t of ts) {
    assert.equal(X.text(t, 'RemainingDuration'), X.text(t, 'Duration'));
    assert.equal(X.text(t, 'ActualDuration'), 'PT0H0M0S');
    assert.equal(X.text(t, 'ConstraintType'), '4');
    assert.equal(X.text(t, 'ConstraintDate'), '2026-12-07T08:00:00');
    assert.equal(X.text(t, 'Type'), '1', 'duración fija');
  }
  const t = byName(root);
  assert.equal(X.text(t['C. Solape'], 'Duration'), 'PT20H0M0S', '2,5 días = 20 h');
  assert.equal(X.text(t['C. Solape'], 'Start'), '2026-12-10T08:00:00');
  assert.equal(X.text(t['C. Solape'], 'Finish'), '2026-12-12T12:00:00', 'EF = 5,5: a mediodía');
  assert.deepEqual(links(t['B. Comienzo-fin']), ['1 2 28800'], 'CF+6');
  assert.deepEqual(links(t['C. Solape']), ['1 1 -4800'], 'FC−1');
  assert.deepEqual(links(t['D. Fin-fin']), ['3 0 7200', '2 1 0'], 'FF+1,5 y FC');
  assert.equal(X.text(t['E. Hito'], 'Milestone'), '1');
  assert.equal(X.text(t['E. Hito'], 'Start'), '2026-12-14T17:00:00', 'un hito con ES = 8, a las 17:00 del día 7');
  assert.equal(X.child(root, 'Resources'), null);
  assert.deepEqual(X.child(root, 'Assignments').kids, []);
});

test('F5f T001 · write: comienzos a media jornada y fechas que cruzan meses y años bisiestos', () => {
  const src = M.fromGpr(gp([row('A', '', '0,5', ''), row('B', '', '1,25', 'A'), row('C', '', '0', '')]), 'x');
  const t = byName(doc(M.write(src, { start: '2028-02-28' })));
  assert.equal(X.text(t.A, 'Start'), '2028-02-28T08:00:00');
  assert.equal(X.text(t.A, 'Finish'), '2028-02-28T12:00:00');
  assert.equal(X.text(t.B, 'Start'), '2028-02-28T13:00:00', 'ES = 0,5: tras la comida');
  assert.equal(X.text(t.B, 'Finish'), '2028-02-29T15:00:00', 'EF = 1,75: 6 h del 29');
  assert.equal(X.text(t.C, 'Start'), '2028-02-28T08:00:00', 'un hito en 0, al empezar');
  assert.equal(X.text(t.C, 'Finish'), '2028-02-28T08:00:00');
  const root = doc(M.write(M.fromGpr(gp([row('A', '', '3', '')]), 'x'), { start: '2026-12-30' }));
  assert.equal(X.text(root, 'FinishDate'), '2027-01-01T17:00:00');
});

test('F5f T001 · write: el taller (todas FC+0), sin recursos', () => {
  const ex = E.get('ej6');
  const p = P.parse(ex.rows, ex.mode).project;
  const src = M.fromWork(p, 'Taller');
  assert.equal(src.kind, 'work');
  assert.ok(src.rels.every((r) => r.type === 'FS' && r.lag === 0));
  const root = doc(M.write(src, { start: START }));
  const ts = tasks(root);
  assert.deepEqual(ts.map((t) => X.text(t, 'Name')), p.activities.map((a) => a.id), 'sin nombre, solo el identificador');
  const uid = Object.fromEntries(ts.map((t) => [X.text(t, 'Name'), X.text(t, 'UID')]));
  for (const a of p.activities) {
    assert.deepEqual(links(ts[Number(uid[a.id]) - 1]), p.preds[a.id].map((f) => `${uid[f]} 1 0`), a.id);
  }
  // Con target 'pl' no cambia nada: no hay dos relaciones entre la misma pareja.
  assert.equal(M.write(src, { start: START, target: 'pl' }), M.write(src, { start: START }));
});

test('F5f T001 · write: ProjectLibre, hitos auxiliares con el tipo en el idioma de la página', () => {
  const src = M.fromGpr(gp(RB), 'R');
  const es = tasks(doc(M.write(src, { start: START, target: 'pl' }))).map((t) => X.text(t, 'Name'));
  assert.deepEqual(es.filter((n) => n[0] === '['), ['[G FF L]', '[V FF+6 Y]', '[Y FF W]']);
  const en = doc(M.write(src, { start: START, target: 'pl', lang: 'en' }));
  assert.equal(X.text(X.child(X.child(en, 'Calendars'), 'Calendar'), 'Name'), 'Lab (7 days, 8 h)');
  // Relación SS en segundo lugar: el nombre lleva SS en inglés y CC en español.
  const ss = M.fromGpr(gp([row('A', '', '4', ''), row('B', '', '3', 'A FF, A SS+1')]), 's');
  const names = (lang) => tasks(doc(M.write(ss, { start: START, target: 'pl', lang }))).map((t) => X.text(t, 'Name'));
  assert.deepEqual(names('es'), ['A', '[A CC+1 B]', 'B']);
  assert.deepEqual(names('en'), ['A', '[A SS+1 B]', 'B']);
  // Hito auxiliar: A→M CC+1 (Type 3, 4800) y M→B FC (Type 1, 0); B conserva la FF directa.
  const t = byName(doc(M.write(ss, { start: START, target: 'pl' })));
  assert.deepEqual(links(t['[A CC+1 B]']), ['1 3 4800']);
  assert.deepEqual(links(t.B), ['1 0 0', '2 1 0']);
  assert.equal(X.text(t['[A CC+1 B]'], 'Start'), '2026-12-07T17:00:00', 'el hito en 1, a las 17:00 del día 0');
  // Desfase negativo que llevaría el hito antes del Inicio: se queda en 0.
  const neg = M.fromGpr(gp([row('A', '', '2', ''), row('B', '', '3', 'A FF, A SS-4')]), 'n');
  const tn = byName(doc(M.write(neg, { start: START, target: 'pl' })));
  assert.equal(X.text(tn['[A CC-4 B]'], 'Start'), '2026-12-07T08:00:00');
});

test('F5f T001 · write: recursos (disponibilidad, sin límite, usos 0, nombres con caracteres especiales)', () => {
  const rows = [
    { id: 'A', name: 'Uno & <dos>', d: '2', links: '', r1: '3', r2: '0', r3: '' },
    { id: 'B', name: '', d: '1', links: 'A', r1: '1', r2: '2', r3: '' },   // en recursos, duraciones enteras
    { id: 'C', name: '', d: '0', links: 'B', r1: '', r2: '', r3: '' },
  ];
  const rp = R.parse(rows, [{ name: 'Oficiales', cap: '4' }, { name: 'Peones\u0007', cap: '' }], 'lim').project;
  const src = M.fromRes(rp, 'Obra');
  assert.deepEqual(src.res, [{ name: 'Oficiales', cap: 4 }, { name: 'Peones\u0007', cap: null }]);
  const root = doc(M.write(src, { start: START }));
  const res = X.kids(X.child(root, 'Resources'), 'Resource');
  assert.deepEqual(res.map((r) => [X.text(r, 'Name'), X.text(r, 'MaxUnits'), X.text(r, 'CalendarUID'), X.text(r, 'Type')]),
    [['Oficiales', '4.00', '2', '1'], ['Peones', '2.00', '3', '1']], 'sin límite: la suma de los usos');
  const cal = X.kids(X.child(root, 'Calendars'), 'Calendar');
  assert.deepEqual(cal.map((c) => [X.text(c, 'UID'), X.text(c, 'Name'), X.text(c, 'BaseCalendarUID')]),
    [['1', 'Laboratorio (7 días, 8 h)', '-1'], ['2', 'Oficiales', '1'], ['3', 'Peones', '1']]);
  assert.equal(X.text(byName(root)['A. Uno & <dos>'], 'UID'), '1');
  const asg = X.kids(X.child(root, 'Assignments'), 'Assignment');
  assert.deepEqual(asg.map((a) => [X.text(a, 'TaskUID'), X.text(a, 'ResourceUID'), X.text(a, 'Units'), X.text(a, 'Work')]),
    [['1', '1', '3.00', 'PT48H0M0S'], ['2', '1', '1.00', 'PT8H0M0S'], ['2', '2', '2.00', 'PT16H0M0S']], 'sin el uso 0 ni el hito');
  assert.equal(X.text(asg[1], 'Start'), '2026-12-09T08:00:00');
  assert.equal(X.text(asg[1], 'Finish'), '2026-12-09T17:00:00');
});

test('F5f T001 · write: los identificadores de los nombres no se confunden con los de las tareas', () => {
  // La fuente lleva las actividades en el orden de la tabla, aunque el orden topológico sea otro.
  const src = M.fromGpr(gp([row('B', '', '1', 'A'), row('A', '', '2', '')]), 'o');
  const ts = tasks(doc(M.write(src, { start: START })));
  assert.deepEqual(ts.map((t) => X.text(t, 'Name')), ['B', 'A']);
  assert.deepEqual(links(ts[0]), ['2 1 0']);
  assert.equal(X.text(ts[0], 'Start'), '2026-12-09T08:00:00');
  // fromRes sigue la tabla, no el orden topológico de core/resource.
  const rp = R.parse([{ id: 'Z', name: '', d: '1', links: 'Y', r1: '1' }, { id: 'Y', name: '', d: '1', links: '', r1: '1' }], [{ name: 'R', cap: '' }], 'lev').project;
  assert.deepEqual(M.fromRes(rp, 'r').activities.map((a) => a.id), ['Z', 'Y']);
});

test('F5f T001 · write: errores de programación (fuente vacía, ciclo, fecha, programa)', () => {
  const src = M.fromGpr(gp(TIPOS), 't');
  assert.throws(() => M.write(null, { start: START }), /sin actividades/);
  assert.throws(() => M.write({ kind: 'gpr', activities: [], rels: [] }, { start: START }), /sin actividades/);
  assert.throws(() => M.write(Object.assign({}, src, { kind: 'otro' }), { start: START }), /sin actividades/);
  assert.throws(() => M.write(src, { start: START, target: 'gantt' }), /programa desconocido/);
  for (const start of [undefined, '', '2026-02-30', '7/12/2026', '2026-13-01']) {
    assert.throws(() => M.write(src, { start }), /fecha de inicio/, String(start));
  }
  const cyc = { kind: 'gpr', title: 'c', activities: [{ id: 'A', d: 1 }, { id: 'B', d: 1 }],
    rels: [{ from: 'A', to: 'B', type: 'FS', lag: 0 }, { from: 'B', to: 'A', type: 'SS', lag: 0 }] };
  assert.throws(() => M.write(cyc, { start: START }), /ciclo/);
});
