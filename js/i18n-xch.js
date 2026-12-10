/*
 * i18n-xch — textos del intercambio con MS Project y ProjectLibre en español e inglés (spec f5f-intercambio; plan P7;
 * aprobados en reviews/f5f-textos-t003.md). Se carga bajo demanda con el grupo xc, al pulsar «Exportar…» o abrir un
 * archivo, y se fusiona con i18n (dict.es.xch y dict.en.xch). Los textos de los botones y de por qué no se puede exportar
 * están en los textos comunes (xch.export…), porque se pintan antes de cargar xc.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const I = isNode ? require('./i18n.js') : root.PNL.i18n;

  const es = {
    exportHint: 'Un archivo XML que abren MS Project y ProjectLibre. Se descarga en tu equipo.',
    panel: 'Exportar a MS Project o ProjectLibre',
    start: 'Fecha de inicio',
    startHint: 'El día 0 de la red. En el archivo, todos los días son laborables, de 8:00 a 17:00.',
    target: 'Para', msp: 'MS Project', pl: 'ProjectLibre',
    targetHint: 'ProjectLibre admite una sola relación entre dos actividades: la segunda va por un hito auxiliar, «[A FF B]».',
    download: 'Descargar', cancel: 'Cancelar',
    badStart: 'Escribe una fecha de inicio entre 1984 y 2149.',
    confirm: 'Abrir {file} reemplaza tu tabla propia {viewOf}. ¿Seguir?',
    confirmYes: 'Abrir y reemplazar', confirmNo: 'Cancelar',
    opened: 'Abierto {file}: {n} actividades, en {view}.',
    openedOne: 'Abierto {file}: 1 actividad, en {view}.',
    why: {
      gpr: 'Se abre en precedencias generalizadas porque tiene relaciones que no son fin–comienzo sin desfase.',
      rs: 'Se abre en recursos porque tiene recursos con usos.',
      work: 'Se abre en el taller porque todas sus relaciones son fin–comienzo sin desfase y no tiene recursos.',
    },
    view: { work: 'el taller', gpr: 'precedencias generalizadas', rs: 'recursos' },
    // Revisión del portal: «tu tabla propia del taller» (no «de el taller»); la preposición va con el nombre de la vista.
    viewOf: { work: 'del taller', gpr: 'de precedencias generalizadas', rs: 'de recursos' },
    changed: 'Lo que ha cambiado al abrir:',
    warn: {
      summary: 'Tareas de resumen descartadas (sus tareas se quedan){list}.',
      newIds: 'Sin identificador en el nombre («A. Nombre»): se han puesto {ids}.',
      rounded: 'Redondeado a dos decimales{list}.',
      roundedRs: 'Redondeado a enteros (en recursos, duraciones, usos y disponibilidad van en periodos enteros){list}.',
      constraint: 'Restricciones de fecha y programación manual descartadas{list}. El portal calcula las fechas solo con las precedencias.',
      lagPct: 'Desfases en porcentaje convertidos a días, sobre la duración de la predecesora{list}.',
      lagElapsed: 'Desfases transcurridos convertidos a días{list}.',
      linkDropped: 'Relaciones con tareas de resumen, con otros proyectos o con tareas que no están, descartadas{list}.',
      material: 'Recursos que no son de trabajo (material o coste) descartados{list}.',
      tooManyRes: 'Caben 3 recursos: descartados {names}.',
      resDropped: 'Los recursos se quedan fuera: con relaciones que no son fin–comienzo sin desfase, el proyecto se abre en precedencias generalizadas, que no tiene recursos.',
      // Revisión de nivel 2 (T009; aprobados el 1-12-2026).
      nameCut: 'Nombres recortados a lo que cabe en la tabla (80 caracteres; los de los recursos, 20){list}.',
      inactive: 'Tareas inactivas descartadas{list}.',
    },
    notOpened: 'No se ha abierto {file}.',
    err: {
      tooBig: 'Pasa de 1 MB, más de lo que ocupa un proyecto de 30 actividades.',
      badXml: 'No es un XML que se pueda leer. Los archivos .mpp (MS Project) y .pod (ProjectLibre) no se abren aquí: guárdalos desde el programa con «Guardar como» y el tipo XML.',
      notMspdi: 'Es un XML, pero no de MS Project.',
      noTasks: 'No tiene tareas.',
      tooMany: 'Tiene más de 30 actividades o más de 120 relaciones, lo más que admite la tabla.',
      readFail: 'El navegador no ha podido leerlo.',
      tooLong: 'Una actividad tiene más relaciones de las que caben en su casilla de la tabla (200 caracteres): {ids}.',
    },
    file: { own: 'mi-proyecto', work: 'taller', gpr: 'generalizadas', rs: 'recursos' },
    ownTitle: 'Mi proyecto',
  };

  const en = {
    exportHint: 'An XML file that MS Project and ProjectLibre open. It is downloaded to your computer.',
    panel: 'Export to MS Project or ProjectLibre',
    start: 'Start date',
    startHint: 'Day 0 of the network. In the file, every day is a working day, from 8:00 to 17:00.',
    target: 'For', msp: 'MS Project', pl: 'ProjectLibre',
    targetHint: 'ProjectLibre allows only one relationship between two activities: the second one goes through an auxiliary milestone, “[A FF B]”.',
    download: 'Download', cancel: 'Cancel',
    badStart: 'Write a start date between 1984 and 2149.',
    confirm: 'Opening {file} replaces your own table in {viewOf}. Continue?',
    confirmYes: 'Open and replace', confirmNo: 'Cancel',
    opened: 'Opened {file}: {n} activities, in {view}.',
    openedOne: 'Opened {file}: 1 activity, in {view}.',
    why: {
      gpr: 'It opens in generalized precedences because it has relationships other than finish–start without lag.',
      rs: 'It opens in resources because it has resources with usage.',
      work: 'It opens in the workshop because all its relationships are finish–start without lag and it has no resources.',
    },
    view: { work: 'the workshop', gpr: 'generalized precedences', rs: 'resources' },
    viewOf: { work: 'the workshop', gpr: 'generalized precedences', rs: 'resources' },
    changed: 'What changed on opening:',
    warn: {
      summary: 'Summary tasks dropped (their tasks are kept){list}.',
      newIds: 'No identifier in the name (“A. Name”): {ids} were assigned.',
      rounded: 'Rounded to two decimals{list}.',
      roundedRs: 'Rounded to whole numbers (in resources, durations, usage, and availability are whole periods){list}.',
      constraint: 'Date constraints and manual scheduling dropped{list}. The portal computes dates from the precedences only.',
      lagPct: 'Percentage lags converted to days, over the duration of the predecessor{list}.',
      lagElapsed: 'Elapsed lags converted to days{list}.',
      linkDropped: 'Relationships with summary tasks, other projects, or missing tasks dropped{list}.',
      material: 'Non-work resources (material or cost) dropped{list}.',
      tooManyRes: 'Only 3 resources fit: {names} dropped.',
      resDropped: 'Resources are left out: with relationships other than finish–start without lag, the project opens in generalized precedences, which has no resources.',
      nameCut: 'Names shortened to what fits in the table (80 characters; resource names, 20){list}.',
      inactive: 'Inactive tasks dropped{list}.',
    },
    notOpened: '{file} was not opened.',
    err: {
      tooBig: 'It is over 1 MB, more than a 30-activity project takes.',
      badXml: 'It is not a readable XML file. .mpp (MS Project) and .pod (ProjectLibre) files cannot be opened here: save them from the program with “Save as” and the XML type.',
      notMspdi: 'It is XML, but not from MS Project.',
      noTasks: 'It has no tasks.',
      tooMany: 'It has more than 30 activities or more than 120 relationships, the most the table allows.',
      readFail: 'The browser could not read it.',
      tooLong: 'An activity has more relationships than fit in its table cell (200 characters): {ids}.',
    },
    file: { own: 'my-project', work: 'workshop', gpr: 'generalized', rs: 'resources' },
    ownTitle: 'My project',
  };

  // «MS Project» y «ProjectLibre» se escriben igual en los dos idiomas.
  for (const k of ['xch.msp', 'xch.pl']) if (!I.SAME_IN_BOTH.includes(k)) I.SAME_IN_BOTH.push(k);
  I.dict.es.xch = Object.assign(I.dict.es.xch || {}, es);
  I.dict.en.xch = Object.assign(I.dict.en.xch || {}, en);

  const api = { es, en };
  root.PNL = root.PNL || {};
  root.PNL.i18nXch = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
