/*
 * core/mspdi — intercambio con MS Project y ProjectLibre en XML de Microsoft Project (MSPDI; spec f5f-intercambio; plan
 * P2–P4). Lo que escribe es lo que fijó el spike (decisiones 1–10 del plan; `spikes/f5f-mspdi/gen.js`), probado en
 * Project Profesional 16.0 y ProjectLibre:
 *
 * - Un calendario base propio (UID 1): los siete días laborables, de 8:00 a 12:00 y de 13:00 a 17:00 (8 h); el día t de
 *   la red empieza a las 8:00 de la fecha de inicio + t. Cada recurso, con su calendario basado en ese.
 * - Tareas de duración fija, autoprogramadas, con RemainingDuration (= Duration) y ActualDuration 0 (sin ellas, MS
 *   Project rehace las duraciones con su calendario estándar) y «No comenzar antes del» inicio (el laboratorio no deja
 *   empezar antes del Inicio; MS Project sí, con desfases negativos).
 * - Relaciones: LinkLag en décimas de minuto, LagFormat 7 (días). Para ProjectLibre (target 'pl'), que se queda con la
 *   primera relación entre dos tareas, la segunda y siguientes van por un hito auxiliar «[A TIPO±d B]»: A→M lleva la
 *   parte de A (CC+d si empieza por C, FC+d si por F) y M→B la de B (FC si acaba en C, FF si en F).
 * - Recursos de trabajo: MaxUnits = disponibilidad, o la suma de los usos si no tiene límite; asignaciones con Units = uso.
 *
 * Fuente (src): { kind: 'work'|'gpr'|'rs', title, activities: [{ id, name, d, r? }] (en el orden de la tabla),
 * rels: [{ from, to, type: FS|SS|FF|SF, lag }], res?: [{ name, cap (null: sin límite) }] }. fromWork, fromGpr y fromRes
 * la sacan de los proyectos de core/project, core/gpr y core/resource (con lang, para los nombres de los ejemplos). Las fechas salen de los comienzos más tempranos
 * sin recursos (como core/gpr; con todas FC+0, como core/cpm).
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const X = isNode ? require('./xml.js') : root.PNL.xml;
  const T = isNode ? require('./topo.js') : root.PNL.topo;
  const { esc } = X;

  const KINDS = ['work', 'gpr', 'rs'];
  const TARGETS = ['msp', 'pl'];
  const MPD = 480;                                   // minutos por día (8 h)
  const LINK = { FF: 0, FS: 1, SF: 2, SS: 3 };       // Type de PredecessorLink
  const ES_NAME = { FS: 'FC', SS: 'CC', FF: 'FF', SF: 'CF' };
  const CAL = { es: 'Laboratorio (7 días, 8 h)', en: 'Lab (7 days, 8 h)' };
  const rnd = (x) => { const v = Math.round(x * 1e9) / 1e9; return v === 0 ? 0 : v; };   // como core/gpr
  const pad = (n) => String(n).padStart(2, '0');

  // ---------------------------------------------------------------- fuentes

  // Un nombre de los ejemplos puede venir en los dos idiomas ({ es, en }); el de una tabla propia es texto.
  const label = (v, lang) => (v && typeof v === 'object' ? v[lang] || v.es || '' : v == null ? '' : String(v));

  /** Proyecto del taller (core/project: activities en el orden de la tabla, preds) → fuente; todas las relaciones FC+0. */
  function fromWork(p, title, lang) {
    return {
      kind: 'work', title,
      activities: p.activities.map((a) => ({ id: a.id, name: label(a.name, lang), d: a.d })),
      rels: p.activities.flatMap((a) => (p.preds[a.id] || []).map((f) => ({ from: f, to: a.id, type: 'FS', lag: 0 }))),
    };
  }

  /** Proyecto de precedencias generalizadas (core/gpr: activities, rels) → fuente. */
  function fromGpr(gp, title, lang) {
    return {
      kind: 'gpr', title,
      activities: gp.activities.map((a) => ({ id: a.id, name: label(a.name, lang), d: a.d })),
      rels: gp.rels.map(({ from, to, type, lag }) => ({ from, to, type, lag })),
    };
  }

  /** Proyecto con recursos (core/resource: activities en orden topológico, table, preds, res) → fuente. */
  function fromRes(rp, title, lang) {
    const acts = rp.table.map((id) => rp.byId[id]);
    return {
      kind: 'rs', title,
      activities: acts.map((a) => ({ id: a.id, name: label(a.name, lang), d: a.d, r: a.r.slice() })),
      rels: acts.flatMap((a) => (rp.preds[a.id] || []).map((f) => ({ from: f, to: a.id, type: 'FS', lag: 0 }))),
      res: rp.res.map((x) => ({ name: label(x.name, lang), cap: x.cap == null ? null : x.cap })),
    };
  }

  // ---------------------------------------------------------------- escritura

  // Comienzos más tempranos (ES = máx(0, pesos que llegan), como core/gpr) y duración del proyecto.
  function early(src) {
    const d = Object.fromEntries(src.activities.map((a) => [a.id, a.d]));
    const preds = Object.fromEntries(src.activities.map((a) => [a.id, []]));
    const succs = Object.fromEntries(src.activities.map((a) => [a.id, []]));
    for (const r of src.rels) { preds[r.to].push(r.from); succs[r.from].push(r.to); }
    const topo = T.order({ activities: src.activities, preds, succs });
    if (topo.cycle) throw new Error('mspdi.write: el proyecto tiene un ciclo');
    const w = (r) => ({ FS: d[r.from] + r.lag, SS: r.lag, FF: d[r.from] + r.lag - d[r.to], SF: r.lag - d[r.to] })[r.type];
    const ES = {};
    for (const id of topo.order) ES[id] = Math.max(0, ...src.rels.filter((r) => r.to === id).map((r) => ES[r.from] + w(r)));
    const times = Object.fromEntries(topo.order.map((id) => [id, { ES: rnd(ES[id]), EF: rnd(ES[id] + d[id]) }]));
    return { times, T: rnd(Math.max(...topo.order.map((id) => ES[id] + d[id]))) };
  }

  // Para ProjectLibre: la segunda relación (y siguientes) entre la misma pareja, por un hito auxiliar delante de la sucesora.
  function withAux(acts, rels, times, lang) {
    const seen = new Set();
    const L = [];
    const tm = Object.assign({}, times);
    const extra = {};
    for (const r of rels) {
      const key = `${r.from}>${r.to}`;
      if (!seen.has(key)) { seen.add(key); L.push(r); continue; }
      const id = `@aux${L.length}`;   // no choca con ningún identificador (revisión F8)
      const at = Math.max(0, (r.type[0] === 'S' ? times[r.from].ES : times[r.from].EF) + r.lag);
      tm[id] = { ES: rnd(at), EF: rnd(at) };
      const type = lang === 'en' ? r.type : ES_NAME[r.type];
      const lag = r.lag ? (r.lag > 0 ? '+' : '') + r.lag : '';
      (extra[r.to] = extra[r.to] || []).push({ id, name: `[${r.from} ${type}${lag} ${r.to}]`, d: 0, aux: true });
      L.push({ from: r.from, to: id, type: r.type[0] === 'S' ? 'SS' : 'FS', lag: r.lag });
      L.push({ from: id, to: r.to, type: r.type[1] === 'S' ? 'FS' : 'FF', lag: 0 });
    }
    const A = [];
    for (const a of acts) { for (const m of extra[a.id] || []) A.push(m); A.push(a); }
    return { acts: A, rels: L, times: tm };
  }

  /**
   * Fuente → texto MSPDI. opts: { start: 'AAAA-MM-DD' (el día 0 de la red), lang: 'es'|'en', target: 'msp'|'pl' }.
   * Lanza un error si la fuente o las opciones no valen (son errores de programación: la vista solo exporta tablas sin
   * errores).
   */
  function write(src, opts) {
    const o = Object.assign({ lang: 'es', target: 'msp' }, opts);
    if (!src || !KINDS.includes(src.kind) || !src.activities || !src.activities.length) throw new Error('mspdi.write: fuente sin actividades');
    if (!TARGETS.includes(o.target)) throw new Error(`mspdi.write: programa desconocido «${o.target}»`);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(o.start || '');
    const D0 = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
    if (!m || new Date(D0).toISOString().slice(0, 10) !== o.start) throw new Error(`mspdi.write: fecha de inicio «${o.start}»`);

    const day = (k) => new Date(D0 + k * 864e5).toISOString().slice(0, 10);
    const clock = (min) => `${pad(Math.floor(min / 60))}:${pad(Math.round(min % 60))}:00`;
    // Posición x (días) → fecha y hora en la jornada 8–12 y 13–17; un fin en un día entero, a las 17:00 del día anterior.
    const at = (x, kind) => {
      let k = Math.floor(x + 1e-9);
      let mm = Math.round((x - k) * MPD);
      if (kind === 'finish' && mm === 0 && x > 0) { k -= 1; mm = MPD; }
      return `${day(k)}T${clock((kind === 'start' ? mm < 240 : mm <= 240) ? 480 + mm : 540 + mm)}`;
    };
    const dur = (d) => { const min = Math.round(d * MPD); return `PT${Math.floor(min / 60)}H${min % 60}M0S`; };
    const startOf = (a, t) => (a.d || t.ES === 0 ? at(t.ES, 'start') : at(t.ES, 'finish'));   // un hito, al final del día anterior
    const finishOf = (a, t) => (a.d ? at(t.EF, 'finish') : startOf(a, t));

    const e = early(src);
    const w = o.target === 'pl' ? withAux(src.activities, src.rels, e.times, o.lang)
      : { acts: src.activities, rels: src.rels, times: e.times };
    const uid = Object.fromEntries(w.acts.map((a, i) => [a.id, i + 1]));
    const res = src.kind === 'rs' ? src.res || [] : [];
    const start0 = at(0, 'start');

    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Project xmlns="http://schemas.microsoft.com/project">';
    x += `<SaveVersion>14</SaveVersion><Name>${esc(src.title)}.xml</Name><Title>${esc(src.title)}</Title><ScheduleFromStart>1</ScheduleFromStart>`;
    x += `<StartDate>${start0}</StartDate><FinishDate>${at(e.T, 'finish')}</FinishDate><CriticalSlackLimit>0</CriticalSlackLimit><CalendarUID>1</CalendarUID>`;
    x += '<DefaultStartTime>08:00:00</DefaultStartTime><DefaultFinishTime>17:00:00</DefaultFinishTime>';
    x += `<MinutesPerDay>${MPD}</MinutesPerDay><MinutesPerWeek>${MPD * 7}</MinutesPerWeek><DaysPerMonth>30</DaysPerMonth>`;
    x += '<DefaultTaskType>1</DefaultTaskType><DurationFormat>7</DurationFormat><WorkFormat>2</WorkFormat><NewTasksEffortDriven>0</NewTasksEffortDriven>';
    x += '<WeekStartDay>1</WeekStartDay><NewTaskStartDate>0</NewTaskStartDate><NewTasksAreManual>0</NewTasksAreManual>';

    const wd = (n) => `<WeekDay><DayType>${n}</DayType><DayWorking>1</DayWorking><WorkingTimes><WorkingTime><FromTime>08:00:00</FromTime><ToTime>12:00:00</ToTime></WorkingTime><WorkingTime><FromTime>13:00:00</FromTime><ToTime>17:00:00</ToTime></WorkingTime></WorkingTimes></WeekDay>`;
    x += `<Calendars><Calendar><UID>1</UID><Name>${esc(CAL[o.lang] || CAL.es)}</Name><IsBaseCalendar>1</IsBaseCalendar><BaseCalendarUID>-1</BaseCalendarUID><WeekDays>${[1, 2, 3, 4, 5, 6, 7].map(wd).join('')}</WeekDays></Calendar>`;
    res.forEach((r, k) => { x += `<Calendar><UID>${2 + k}</UID><Name>${esc(r.name)}</Name><IsBaseCalendar>0</IsBaseCalendar><BaseCalendarUID>1</BaseCalendarUID></Calendar>`; });
    x += '</Calendars><Tasks>';

    w.acts.forEach((a, i) => {
      const t = w.times[a.id];
      x += `<Task><UID>${i + 1}</UID><ID>${i + 1}</ID><Name>${esc(a.aux ? a.name : a.name ? `${a.id}. ${a.name}` : a.id)}</Name><Type>1</Type><IsNull>0</IsNull>`;
      x += `<OutlineNumber>${i + 1}</OutlineNumber><OutlineLevel>1</OutlineLevel><Priority>500</Priority>`;
      x += `<Start>${startOf(a, t)}</Start><Finish>${a.d ? at(t.EF, 'finish') : at(t.ES, t.ES > 0 ? 'finish' : 'start')}</Finish>`;
      x += `<Duration>${dur(a.d)}</Duration><DurationFormat>7</DurationFormat><EffortDriven>0</EffortDriven><Estimated>0</Estimated>`;
      x += `<Milestone>${a.d ? 0 : 1}</Milestone><Summary>0</Summary>`;
      x += `<ActualDuration>PT0H0M0S</ActualDuration><RemainingDuration>${dur(a.d)}</RemainingDuration>`;
      x += `<ConstraintType>4</ConstraintType><CalendarUID>-1</CalendarUID><ConstraintDate>${start0}</ConstraintDate>`;
      for (const r of w.rels.filter((q) => q.to === a.id)) {
        x += `<PredecessorLink><PredecessorUID>${uid[r.from]}</PredecessorUID><Type>${LINK[r.type]}</Type><CrossProject>0</CrossProject>`;
        x += `<LinkLag>${Math.round(r.lag * MPD * 10)}</LinkLag><LagFormat>7</LagFormat></PredecessorLink>`;
      }
      x += '</Task>';
    });
    x += '</Tasks>';

    if (res.length) {
      x += '<Resources>';
      res.forEach((r, k) => {
        const max = r.cap != null ? r.cap : src.activities.reduce((s, a) => s + ((a.r && a.r[k]) || 0), 0);
        x += `<Resource><UID>${k + 1}</UID><ID>${k + 1}</ID><Name>${esc(r.name)}</Name><Type>1</Type><IsNull>0</IsNull>`;
        x += `<MaxUnits>${max.toFixed(2)}</MaxUnits><CalendarUID>${2 + k}</CalendarUID></Resource>`;
      });
      x += '</Resources>';
    }
    x += '<Assignments>';
    let n = 0;
    if (res.length) {
      for (const a of w.acts) {
        const t = w.times[a.id];
        (a.r || []).forEach((u, k) => {
          if (!(u > 0) || k >= res.length) return;
          x += `<Assignment><UID>${++n}</UID><TaskUID>${uid[a.id]}</TaskUID><ResourceUID>${k + 1}</ResourceUID>`;
          x += `<Finish>${finishOf(a, t)}</Finish><Milestone>${a.d ? 0 : 1}</Milestone><Start>${startOf(a, t)}</Start>`;
          x += `<Units>${u.toFixed(2)}</Units><Work>${dur(a.d * u)}</Work></Assignment>`;
        });
      }
    }
    x += '</Assignments>';
    return x + '</Project>\n';
  }

  // ---------------------------------------------------------------- lectura

  const MAX_ACTS = 30;                               // como la tabla propia (project.MAX_ACTIVITIES)
  const MAX_RELS = 120;                              // como core/gpr
  const MAX_RES = 3;                                 // como core/resource
  // Lo que cabe en las casillas de la tabla propia (urlstate.LIMITS y urlstate.RS; tests/f5f-mspdi-read.test.js lo comprueba).
  const LINKS_MAX = 200; const NAME_MAX = 80; const RES_NAME_MAX = 20; const CAP_MAX = 9999;
  const ID_RE = /^[A-Z0-9]{1,4}$/;
  // «A. Nombre» (con espacio tras el punto) y, si todo el archivo es así, «A» suelto (lo que escribe el portal; revisión
  // F17: «1.1 Excavación» o «Plan» no son identificadores).
  const DOTTED = /^([A-Za-z0-9]{1,4})\.\s+(\S[\s\S]*)$/;
  const BARE = /^[A-Za-z0-9]{1,4}$/;
  const RESERVED = new Set(['INI', 'FIN', 'END', 'PRIN', 'START']);
  const TYPE_CODES = new Set(['FS', 'SS', 'FF', 'SF', 'FC', 'CC', 'CF']);   // reservados solo en generalizadas (revisión F3)
  const TYPE_OF = { 0: 'FF', 1: 'FS', 2: 'SF', 3: 'SS' };
  const CODE = { FS: 'FS', SS: 'SS', FF: 'FF', SF: 'SF', FC: 'FS', CC: 'SS', CF: 'SF' };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const AUX_RE = /^\[([A-Za-z0-9]{1,4}) (FS|SS|FF|SF|FC|CC|CF)(?:[+\-−]\d+(?:[.,]\d+)?)? ([A-Za-z0-9]{1,4})\]$/;
  // Formatos de LagFormat (MSPDI): 19 %, 20 e%, 51 %?, 52 e%? (LinkLag = % × 10); los «e» y los «?» transcurridos, en
  // décimas de minuto de reloj (revisión F9). Los demás, en décimas de minuto de trabajo.
  const LAG_PCT = new Set([19, 20, 51, 52]);
  const LAG_ELAPSED = new Set([4, 6, 8, 10, 12, 36, 38, 40, 42, 44]);
  const round2 = (x) => Math.round(x * 100) / 100;
  const num = (s, def) => { const v = s == null || s === '' ? NaN : Number(s); return Number.isFinite(v) ? v : def; };

  // Duración ISO de MSPDI (PT8H0M0S, P1DT2H…) → minutos; null si no se entiende.
  function minutes(s) {
    const m = /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(s || '');
    if (!m || s === 'P' || s === 'PT') return null;
    const [d, h, mi, se] = m.slice(1).map((x) => (x ? Number(x) : 0));
    return d * 24 * 60 + h * 60 + mi + se / 60;
  }

  // Letras para las tareas sin identificador: A…Z, A1…Z1, A2…; sin repetir las que ya están ni las reservadas.
  function* freshIds(used, reserved) {
    for (let k = 0; ; k++) {
      for (let c = 0; c < 26; c++) {
        const id = String.fromCharCode(65 + c) + (k ? String(k) : '');
        if (!used.has(id) && !reserved(id)) yield id;
      }
    }
  }

  const linkText = (r, lang) => {
    if (r.type === 'FS' && r.lag === 0) return r.from;
    const type = lang === 'es' ? ES_NAME[r.type] : r.type;
    if (r.lag === 0) return `${r.from} ${type}`;
    const lag = String(Math.abs(r.lag));
    return `${r.from} ${type}${r.lag < 0 ? '-' : '+'}${lang === 'es' ? lag.replace('.', ',') : lag}`;
  };

  /**
   * La vista en la que se abre lo importado (spec, objetivo 5): solo fin–comienzo sin desfase → el taller ('work'), o
   * recursos ('rs') si hay recursos; cualquier otra relación o desfase → precedencias generalizadas ('gpr'), y los
   * recursos se quedan fuera.
   */
  function viewOf(rels, hasRes) {
    if (rels.some((r) => r.type !== 'FS' || Math.abs(r.lag) > 1e-9)) return 'gpr';
    return hasRes ? 'rs' : 'work';
  }

  /**
   * Texto de un .xml → { ok: true, view: 'work'|'gpr'|'rs', mode, rows, res?, warnings } o { ok: false, error, ids? }.
   * opts: { lang } (cómo se escriben los tipos en las filas de precedencias generalizadas). Las filas son las de la tabla
   * propia de la vista (las valida el parse de la vista: ciclos, límites de duraciones y usos). Errores: tooBig, badXml,
   * notMspdi, noTasks, tooMany, tooLong (con ids: la casilla de relaciones no cabe). Avisos ({ code, ids, names? }, uno por
   * clase): summary, inactive, newIds, rounded, nameCut, constraint, lagPct, lagElapsed, linkDropped, material,
   * tooManyRes, resDropped. Todo es lineal en el tamaño del archivo (revisión F4): índices por tarea y por recurso, y los
   * topes de cantidad antes de recorrer las relaciones.
   */
  function read(text, opts) {
    const lang = (opts && opts.lang) || 'es';
    const px = X.parse(text);
    if (!px.ok) return { ok: false, error: px.error === 'tooBig' ? 'tooBig' : 'badXml' };
    const root = px.root;
    const tasksEl = X.child(root, 'Tasks');
    if (root.name !== 'Project' || (!tasksEl && !X.child(root, 'SaveVersion') && !X.child(root, 'Calendars'))) return { ok: false, error: 'notMspdi' };
    const t = X.text;
    const mpd = num(t(root, 'MinutesPerDay'), MPD) || MPD;
    const tol = 0.5 / mpd + 1e-9;   // medio minuto: la precisión con la que el archivo guarda duraciones y desfases (revisión F1)
    const pStart = t(root, 'StartDate') || '';
    const warn = new Map();
    // Aviso de una clase: who es una tarea (su identificador se pone al final) o un identificador; name, un nombre.
    const note = (code, who, name) => {
      if (!warn.has(code)) warn.set(code, { code, ids: new Set(), names: new Set() });
      const w = warn.get(code);
      if (who != null) w.ids.add(who);
      if (name != null) w.names.add(name);
    };

    // Tareas: fuera la del proyecto (UID 0 o nivel 0), las vacías, las de resumen y las inactivas (con aviso).
    const all = X.kids(tasksEl, 'Task').map((el) => ({ el, uid: t(el, 'UID'), name: t(el, 'Name') || '' }));
    const byUid = new Map(all.map((x) => [x.uid, x]));
    const gone = new Set();    // de resumen: sus relaciones se avisan
    const quiet = new Set();   // la del proyecto, las vacías y las inactivas: sus relaciones se quitan sin más
    const tasks = [];
    for (const x of all) {
      if (x.uid === '0' || t(x.el, 'OutlineLevel') === '0' || t(x.el, 'IsNull') === '1') { quiet.add(x.uid); continue; }
      if (t(x.el, 'Summary') === '1') { gone.add(x.uid); note('summary', null, x.name); continue; }
      if (t(x.el, 'Active') === '0') { quiet.add(x.uid); note('inactive', null, x.name); continue; }
      tasks.push(x);
    }
    if (!tasks.length) return { ok: false, error: 'noTasks' };
    // Cada hito auxiliar quita una tarea y une dos relaciones en una: más de esto no puede quedar dentro de los topes.
    if (tasks.length > MAX_ACTS + MAX_RELS) return { ok: false, error: 'tooMany' };
    const linksOf = new Map(tasks.map((x) => [x, X.kids(x.el, 'PredecessorLink')]));
    if ([...linksOf.values()].reduce((s, l) => s + l.length, 0) > 2 * MAX_RELS + MAX_ACTS) return { ok: false, error: 'tooMany' };

    // Relaciones, con el tipo y el desfase en días (a dos decimales, salvo la diferencia de medio minuto del archivo).
    for (const x of tasks) { const m = minutes(t(x.el, 'Duration')); x.d = m == null ? 0 : m / mpd; }
    const lagFix = (v, x) => { const r = round2(v); if (Math.abs(r - v) > tol) note('rounded', x); return r === 0 ? 0 : r; };
    let rels = [];
    for (const x of tasks) {
      for (const l of linksOf.get(x)) {
        const fromUid = t(l, 'PredecessorUID');
        if (quiet.has(fromUid)) continue;
        const from = byUid.get(fromUid);
        if (!from || gone.has(fromUid) || t(l, 'CrossProject') === '1') { note('linkDropped', x); continue; }
        const tt = t(l, 'Type') == null ? '1' : t(l, 'Type');
        const type = own(TYPE_OF, tt) ? TYPE_OF[tt] : 'FS';
        const raw = num(t(l, 'LinkLag'), 0);
        const fmt = num(t(l, 'LagFormat'), 7);
        let lag;
        if (LAG_PCT.has(fmt)) { lag = (raw / 10 / 100) * from.d; note('lagPct', x); }
        else if (LAG_ELAPSED.has(fmt)) { lag = raw / 10 / 1440; note('lagElapsed', x); }
        else lag = raw / 10 / mpd;
        rels.push({ from, to: x, type, lag: lagFix(lag, x) });
      }
    }

    // Hitos auxiliares «[A TIPO±d B]» (los escribe el portal para ProjectLibre): si encajan, una relación directa A→B.
    const nameId = (x) => { const s = x.name.trim(); const m = DOTTED.exec(s); return m ? m[1].toUpperCase() : BARE.test(s) ? s.toUpperCase() : null; };
    const into = new Map(); const out = new Map();
    for (const r of rels) { (into.get(r.to) || into.set(r.to, []).get(r.to)).push(r); (out.get(r.from) || out.set(r.from, []).get(r.from)).push(r); }
    const aux = new Set(); const dropped = new Set(); const replaced = new Map(); const auxTo = new Map();
    for (const x of tasks) {
      const m = AUX_RE.exec(x.name.trim());
      if (!m || Math.abs(x.d) > tol) continue;
      const i = into.get(x) || []; const o = out.get(x) || [];
      if (i.length !== 1 || o.length !== 1) continue;
      const [a, b] = [i[0].from, o[0].to];
      const type = CODE[m[2]];
      const okA = !aux.has(a) && nameId(a) === m[1].toUpperCase() && i[0].type === (type[0] === 'S' ? 'SS' : 'FS');
      const okB = !aux.has(b) && nameId(b) === m[3].toUpperCase() && o[0].type === (type[1] === 'S' ? 'FS' : 'FF') && o[0].lag === 0;
      if (!okA || !okB) continue;
      aux.add(x);
      dropped.add(i[0]);
      replaced.set(o[0], { from: a, to: b, type, lag: i[0].lag });
      auxTo.set(x, b);   // un aviso del desfase que pasaba por el hito, a la sucesora (revisión N2)
    }
    rels = rels.filter((r) => !dropped.has(r)).map((r) => replaced.get(r) || r);
    const acts = tasks.filter((x) => !aux.has(x));
    if (acts.length > MAX_ACTS || rels.length > MAX_RELS) return { ok: false, error: 'tooMany' };

    // Recursos de trabajo (Type 1) con algún uso en las actividades; los demás, con aviso. Un índice por recurso.
    const actByUid = new Map(acts.map((x) => [x.uid, x]));
    const byRes = new Map();
    for (const a of X.kids(X.child(root, 'Assignments'), 'Assignment')) {
      const ta = actByUid.get(t(a, 'TaskUID'));
      const u = num(t(a, 'Units'), 0);
      if (!ta || !(u > 0)) continue;
      const rid = t(a, 'ResourceUID');
      if (!byRes.has(rid)) byRes.set(rid, new Map());
      const m = byRes.get(rid);
      m.set(ta, (m.get(ta) || 0) + u);
    }
    const resList = [];
    for (const r of X.kids(X.child(root, 'Resources'), 'Resource')) {
      const uid = t(r, 'UID');
      if (uid === '0' || t(r, 'IsNull') === '1' || !byRes.has(uid)) continue;
      if ((t(r, 'Type') || '1') !== '1') { note('material', null, t(r, 'Name') || ''); continue; }
      if (resList.length >= MAX_RES) { note('tooManyRes', null, t(r, 'Name') || ''); continue; }
      resList.push({ name: (t(r, 'Name') || '').trim(), max: num(t(r, 'MaxUnits'), Infinity), uses: byRes.get(uid) });
      byRes.delete(uid);   // un UID repetido no cuenta dos veces
    }

    // La vista, con los desfases ya redondeados (revisión F11).
    const view = viewOf(rels, resList.length > 0);
    if (view === 'gpr' && resList.length) note('resDropped', null, null);
    const res = view === 'rs' ? resList : [];

    // Identificadores: «A. Nombre»; «A» suelto si todo el archivo es así; los que faltan o se repiten, letras en orden
    // (aviso newIds). Los códigos de tipo (CC, FF…) solo están reservados en generalizadas (revisión F3).
    const reserved = (id) => RESERVED.has(id) || (view === 'gpr' && TYPE_CODES.has(id));
    const portal = acts.every((x) => { const s = x.name.trim(); return !s || BARE.test(s) || DOTTED.test(s); });
    const used = new Set();
    for (const x of acts) {
      const s = x.name.trim();
      const m = DOTTED.exec(s);
      const id = m ? m[1].toUpperCase() : portal && BARE.test(s) ? s.toUpperCase() : null;
      if (id && ID_RE.test(id) && !reserved(id) && !used.has(id)) { x.id = id; x.label = m ? m[2].trim() : ''; used.add(id); }
    }
    const gen = freshIds(used, reserved);
    for (const x of acts) if (!x.id) { x.id = gen.next().value; x.label = x.name.trim(); used.add(x.id); note('newIds', x.id); }
    for (const x of acts) if (x.label.length > NAME_MAX) { x.label = x.label.slice(0, NAME_MAX); note('nameCut', x); }

    // Restricciones y tareas manuales (la de no comenzar antes del inicio del proyecto no cuenta).
    for (const x of acts) {
      const ct = num(t(x.el, 'ConstraintType'), 0);
      const cd = t(x.el, 'ConstraintDate') || '';
      const harmless = ct === 0 || (ct === 4 && (!cd || !pStart || cd <= pStart));
      if (!harmless || t(x.el, 'Manual') === '1') note('constraint', x);
    }

    // Duraciones: dos decimales; en recursos, enteros (aviso rounded si cambian más que la precisión del archivo).
    for (const x of acts) {
      const v = Math.max(0, x.d);
      const r = view === 'rs' ? Math.round(v) : round2(v);
      if (Math.abs(r - v) > tol) note('rounded', x);
      x.d = r === 0 ? 0 : r;
    }
    // Una relación repetida (mismo par y tipo) se queda una vez.
    const seen = new Set();
    const relsOut = rels.map((r) => ({ from: r.from.id, to: r.to.id, type: r.type, lag: r.lag }))
      .filter((r) => { const k = `${r.from}>${r.to}>${r.type}`; if (seen.has(k)) return false; seen.add(k); return true; });
    // Las relaciones de una fila, con «, »; si así no caben en la casilla, con «,» (revisión N1: lo que el alumno pudo escribir).
    const linksTo = (x, fmt) => {
      const parts = relsOut.filter((r) => r.to === x.id).map(fmt);
      const wide = parts.join(', ');
      return wide.length > LINKS_MAX ? parts.join(',') : wide;
    };

    const order = new Map(acts.map((x, i) => [x.id, i]));
    const warnings = () => [...warn.values()].map((w) => {
      const ids = [...new Set([...w.ids].map((v) => (typeof v === 'string' ? v : (auxTo.get(v) || v).id)).filter(Boolean))]
        .sort((a, b) => order.get(a) - order.get(b));
      return Object.assign({ code: w.code, ids }, w.names.size ? { names: [...w.names] } : {});
    });
    // La casilla de relaciones tiene que caber en la tabla: si no, no se abre (revisión F5; recortarla perdería relaciones).
    const fmt = view === 'gpr' ? (r) => linkText(r, lang) : (r) => r.from;
    const long = acts.filter((x) => linksTo(x, fmt).length > LINKS_MAX).map((x) => x.id);
    if (long.length) return { ok: false, error: 'tooLong', ids: long };

    if (view === 'work') {
      const rows = acts.map((x) => ({ id: x.id, name: x.label, duration: String(x.d), links: linksTo(x, fmt) }));
      return { ok: true, view, mode: 'pred', rows, warnings: warnings() };
    }
    if (view === 'gpr') {
      const rows = acts.map((x) => ({ id: x.id, name: x.label, duration: String(x.d), links: linksTo(x, fmt) }));
      return { ok: true, view, rows, warnings: warnings() };
    }
    // Recursos: usos enteros; disponibilidad ≥ suma de los usos = sin límite (P-C); como mucho 9999; nombres de 20.
    const uses = res.map((r) => {
      const u = new Map();
      for (const [x, v] of r.uses) { const w = Math.round(v); if (Math.abs(w - v) > 1e-6) note('rounded', x); u.set(x.id, w); }
      return u;
    });
    const resOut = res.map((r, k) => {
      let name = r.name;
      if (name.length > RES_NAME_MAX) { name = name.slice(0, RES_NAME_MAX); note('nameCut', null, r.name); }
      const sum = [...uses[k].values()].reduce((s, v) => s + v, 0);
      if (!(r.max < sum - 1e-9)) return { name, cap: '' };
      const cap = Math.min(CAP_MAX, Math.max(1, Math.round(r.max)));
      if (Math.abs(cap - r.max) > 1e-6) note('rounded', null);
      return { name, cap: String(cap) };
    });
    const rows = acts.map((x) => {
      const row = { id: x.id, name: x.label, links: linksTo(x, fmt), d: String(x.d) };
      ['r1', 'r2', 'r3'].forEach((f, k) => { row[f] = k < res.length && uses[k].has(x.id) ? String(uses[k].get(x.id)) : ''; });
      return row;
    });
    return { ok: true, view, mode: resOut.some((r) => r.cap !== '') ? 'lim' : 'lev', rows, res: resOut, warnings: warnings() };
  }

  const api = { KINDS, TARGETS, MPD, MAX_ACTS, MAX_RELS, fromWork, fromGpr, fromRes, write, viewOf, read, LIMITS: { links: LINKS_MAX, name: NAME_MAX, resName: RES_NAME_MAX, cap: CAP_MAX } };
  root.PNL = root.PNL || {};
  root.PNL.mspdi = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
