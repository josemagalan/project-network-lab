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
      const id = `${r.from}${r.type}${r.to}`;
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
  const ID_RE = /^[A-Z0-9]{1,4}$/;
  const NAME_ID = /^([A-Za-z0-9]{1,4})(?:\.\s*([\s\S]*))?$/;   // «A. Nombre» o «A»
  const RESERVED = new Set(['INI', 'FIN', 'END', 'PRIN', 'START', 'FS', 'SS', 'FF', 'SF', 'FC', 'CC', 'CF']);
  const TYPE_OF = { 0: 'FF', 1: 'FS', 2: 'SF', 3: 'SS' };
  const CODE = { FS: 'FS', SS: 'SS', FF: 'FF', SF: 'SF', FC: 'FS', CC: 'SS', CF: 'SF' };
  const AUX_RE = /^\[([A-Za-z0-9]{1,4}) (FS|SS|FF|SF|FC|CC|CF)(?:[+\-−]\d+(?:[.,]\d+)?)? ([A-Za-z0-9]{1,4})\]$/;
  const LAG_PCT = new Set([19, 20]);                 // desfase en porcentaje de la predecesora (LinkLag = % × 10)
  const LAG_ELAPSED = new Set([4, 6, 8, 10, 12, 20, 36, 38, 40, 42, 44, 48, 52]);   // formatos «transcurridos» (e)
  const round2 = (x) => Math.round(x * 100) / 100;
  const num = (s, def) => { const v = s == null || s === '' ? NaN : Number(s); return Number.isFinite(v) ? v : def; };

  // Duración ISO de MSPDI (PT8H0M0S, P1DT2H…) → minutos; null si no se entiende.
  function minutes(s) {
    const m = /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(s || '');
    if (!m || s === 'P' || s === 'PT') return null;
    const [d, h, mi, se] = m.slice(1).map((x) => (x ? Number(x) : 0));
    return d * 24 * 60 + h * 60 + mi + se / 60;
  }

  // Letras para las tareas sin identificador: A…Z, A1…Z1, A2…; sin repetir las que ya están.
  function* freshIds(used) {
    for (let k = 0; ; k++) {
      for (let c = 0; c < 26; c++) {
        const id = String.fromCharCode(65 + c) + (k ? String(k) : '');
        if (!used.has(id) && !RESERVED.has(id)) yield id;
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
   * Texto de un .xml → { ok: true, view: 'work'|'gpr'|'rs', mode, rows, res?, warnings } o { ok: false, error }.
   * opts: { lang } (cómo se escriben los tipos en las filas de precedencias generalizadas). Las filas son las de la tabla
   * propia de la vista (las valida el parse de la vista: ciclos, límites de duraciones y usos). Errores: tooBig, badXml,
   * notMspdi, noTasks, tooMany. Avisos ({ code, ids, names? }, uno por clase): summary, newIds, rounded, constraint,
   * lagPct, lagElapsed, linkDropped, material, tooManyRes, resDropped.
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
    const pStart = t(root, 'StartDate') || '';
    const warn = {};
    // Aviso de una clase: who es una tarea (su identificador se pone al final) o un identificador; name, un nombre.
    const note = (code, who, name) => {
      const w = (warn[code] = warn[code] || { code, ids: [] });
      if (who != null && !w.ids.includes(who)) w.ids.push(who);
      if (name != null && !(w.names = w.names || []).includes(name)) w.names.push(name);
    };

    // Tareas: fuera la del proyecto (UID 0 o nivel 0), las vacías y las de resumen (con aviso).
    const all = X.kids(tasksEl, 'Task').map((el) => ({ el, uid: t(el, 'UID'), name: t(el, 'Name') || '' }));
    const byUid = new Map(all.map((x) => [x.uid, x]));
    const summary = new Set();
    const tasks = [];
    for (const x of all) {
      if (x.uid === '0' || t(x.el, 'OutlineLevel') === '0' || t(x.el, 'IsNull') === '1') { summary.add(x.uid); continue; }
      if (t(x.el, 'Summary') === '1') { summary.add(x.uid); note('summary', null, x.name); continue; }
      tasks.push(x);
    }
    if (!tasks.length) return { ok: false, error: 'noTasks' };

    // Relaciones, con el tipo y el desfase en días.
    const dOf = (x) => {
      const m = minutes(t(x.el, 'Duration'));
      return m == null ? 0 : m / mpd;
    };
    for (const x of tasks) x.d = dOf(x);
    const rels = [];
    for (const x of tasks) {
      for (const l of X.kids(x.el, 'PredecessorLink')) {
        const from = byUid.get(t(l, 'PredecessorUID'));
        if (!from || summary.has(from.uid) || t(l, 'CrossProject') === '1') { note('linkDropped', x); continue; }
        const type = TYPE_OF[t(l, 'Type') == null ? 1 : t(l, 'Type')] || 'FS';
        const raw = num(t(l, 'LinkLag'), 0);
        const fmt = num(t(l, 'LagFormat'), 7);
        let lag;
        if (LAG_PCT.has(fmt)) { lag = (raw / 10 / 100) * from.d; note('lagPct', x); }
        else if (LAG_ELAPSED.has(fmt)) { lag = raw / 10 / 1440; note('lagElapsed', x); }
        else lag = raw / 10 / mpd;
        rels.push({ from, to: x, type, lag });
      }
    }

    // Hitos auxiliares «[A TIPO±d B]» (los escribe el portal para ProjectLibre): si encajan, una relación directa A→B.
    const idOfName = (x) => { const m = NAME_ID.exec(x.name.trim()); return m ? m[1].toUpperCase() : null; };
    const aux = new Set();
    for (const x of tasks) {
      const m = AUX_RE.exec(x.name.trim());
      if (!m || x.d !== 0) continue;
      const into = rels.filter((r) => r.to === x);
      const out = rels.filter((r) => r.from === x);
      if (into.length !== 1 || out.length !== 1) continue;
      const [a, b] = [into[0].from, out[0].to];
      const type = CODE[m[2]];
      const okA = idOfName(a) === m[1].toUpperCase() && into[0].type === (type[0] === 'S' ? 'SS' : 'FS');
      const okB = idOfName(b) === m[3].toUpperCase() && out[0].type === (type[1] === 'S' ? 'FS' : 'FF') && Math.abs(out[0].lag) < 1e-9;
      if (!okA || !okB || aux.has(a) || aux.has(b)) continue;
      aux.add(x);
      const k = rels.indexOf(out[0]);
      rels.splice(k, 1, { from: a, to: b, type, lag: into[0].lag });
      rels.splice(rels.indexOf(into[0]), 1);
    }
    const acts = tasks.filter((x) => !aux.has(x));
    const keptRels = rels.filter((r) => !aux.has(r.from) && !aux.has(r.to));
    if (acts.length > MAX_ACTS || keptRels.length > MAX_RELS) return { ok: false, error: 'tooMany' };

    // Identificadores: «A. Nombre» o «A»; los que faltan o se repiten, letras en orden (aviso newIds).
    const used = new Set();
    for (const x of acts) {
      const m = NAME_ID.exec(x.name.trim());
      const id = m && m[1].toUpperCase();
      if (id && ID_RE.test(id) && !RESERVED.has(id) && !used.has(id)) { x.id = id; x.label = (m[2] || '').trim(); used.add(id); }
    }
    const gen = freshIds(used);
    for (const x of acts) if (!x.id) { x.id = gen.next().value; x.label = x.name.trim(); used.add(x.id); note('newIds', x.id); }

    // Restricciones y tareas manuales (la de no comenzar antes del inicio del proyecto no cuenta).
    for (const x of acts) {
      const ct = num(t(x.el, 'ConstraintType'), 0);
      const cd = t(x.el, 'ConstraintDate') || '';
      const harmless = ct === 0 || (ct === 4 && (!cd || !pStart || cd <= pStart));
      if (!harmless || t(x.el, 'Manual') === '1') note('constraint', x);
    }

    // Recursos de trabajo (Type 1) con algún uso en las actividades; los demás, con aviso.
    const resEls = X.kids(X.child(root, 'Resources'), 'Resource').filter((r) => t(r, 'UID') !== '0' && t(r, 'IsNull') !== '1');
    const asg = X.kids(X.child(root, 'Assignments'), 'Assignment');
    const actByUid = new Map(acts.map((x) => [x.uid, x]));
    const resList = [];
    for (const r of resEls) {
      const uid = t(r, 'UID');
      const mine = asg.filter((a) => t(a, 'ResourceUID') === uid && actByUid.has(t(a, 'TaskUID')) && num(t(a, 'Units'), 0) > 0);
      if (!mine.length) continue;
      if ((t(r, 'Type') || '1') !== '1') { note('material', null, t(r, 'Name') || ''); continue; }
      resList.push({ name: t(r, 'Name') || '', max: num(t(r, 'MaxUnits'), Infinity), asg: mine });
    }
    for (const r of resList.slice(MAX_RES)) note('tooManyRes', null, r.name);
    const res = resList.slice(0, MAX_RES);

    const view = viewOf(keptRels, res.length > 0);
    if (view === 'gpr' && res.length) note('resDropped', null, null);

    // Duraciones y desfases: dos decimales; en recursos, enteros (aviso rounded).
    const fix = (v, x) => {
      const r = view === 'rs' ? Math.round(v) : round2(v);
      if (Math.abs(r - v) > 1e-6) note('rounded', x);
      return r === 0 ? 0 : r;
    };
    for (const x of acts) x.d = Math.max(0, fix(x.d, x));
    const R = keptRels.map((r) => ({ from: r.from.id, to: r.to.id, type: r.type, lag: fix(r.lag, r.to) }));
    // Una relación repetida (mismo par y tipo) se queda una vez.
    const seen = new Set();
    const relsOut = R.filter((r) => { const k = `${r.from}>${r.to}>${r.type}`; if (seen.has(k)) return false; seen.add(k); return true; });

    const order = new Map(acts.map((x, i) => [x.id, i]));
    const warnings = () => Object.values(warn).map((w) => {
      const ids = [...new Set(w.ids.map((v) => (typeof v === 'string' ? v : v.id)).filter(Boolean))]
        .sort((a, b) => order.get(a) - order.get(b));
      return Object.assign({ code: w.code, ids }, w.names ? { names: w.names } : {});
    });
    if (view === 'work') {
      const rows = acts.map((x) => ({ id: x.id, name: x.label, duration: String(x.d),
        links: relsOut.filter((r) => r.to === x.id).map((r) => r.from).join(', ') }));
      return { ok: true, view, mode: 'pred', rows, warnings: warnings() };
    }
    if (view === 'gpr') {
      const rows = acts.map((x) => ({ id: x.id, name: x.label, duration: String(x.d),
        links: relsOut.filter((r) => r.to === x.id).map((r) => linkText(r, lang)).join(', ') }));
      return { ok: true, view, rows, warnings: warnings() };
    }
    // Recursos: usos enteros; disponibilidad ≥ suma de los usos = sin límite (P-C).
    const uses = res.map((r) => {
      const u = new Map();
      for (const a of r.asg) {
        const x = actByUid.get(t(a, 'TaskUID'));
        u.set(x.id, (u.get(x.id) || 0) + num(t(a, 'Units'), 0));
      }
      for (const [id, v] of u) { const w = Math.round(v); if (Math.abs(w - v) > 1e-6) note('rounded', id); u.set(id, w); }
      return u;
    });
    const resOut = res.map((r, k) => {
      const sum = [...uses[k].values()].reduce((s, v) => s + v, 0);
      if (!(r.max < sum - 1e-9)) return { name: r.name, cap: '' };
      const cap = Math.max(1, Math.round(r.max));
      if (Math.abs(cap - r.max) > 1e-6) note('rounded', null);
      return { name: r.name, cap: String(cap) };
    });
    const rows = acts.map((x) => {
      const row = { id: x.id, name: x.label, links: relsOut.filter((r) => r.to === x.id).map((r) => r.from).join(', '), d: String(x.d) };
      ['r1', 'r2', 'r3'].forEach((f, k) => { row[f] = k < res.length && uses[k].has(x.id) ? String(uses[k].get(x.id)) : ''; });
      return row;
    });
    return { ok: true, view, mode: resOut.some((r) => r.cap !== '') ? 'lim' : 'lev', rows, res: resOut, warnings: warnings() };
  }

  const api = { KINDS, TARGETS, MPD, MAX_ACTS, MAX_RELS, fromWork, fromGpr, fromRes, write, viewOf, read };
  root.PNL = root.PNL || {};
  root.PNL.mspdi = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
