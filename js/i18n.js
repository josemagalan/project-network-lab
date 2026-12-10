/*
 * Textos de la interfaz en español e inglés y etiquetas de las dos notaciones.
 * t(lang, 'grupo.clave', params) sustituye {param}; una clave inexistente se devuelve tal cual.
 * Todo texto visible sale de aquí (constitución, principio 11): la prueba tests/i18n.test.js exige
 * las mismas claves en ES y EN. Funciona en el navegador (window.PNL.i18n) y en Node.
 *
 * F5j (plan P-A, T002): aquí quedan solo los textos comunes a todas las páginas (cabecera, controles, vistas, errores
 * de la tabla y el intercambio .xml); los de las vistas del laboratorio están en i18n-lab.js, que solo carga cpm.html
 * (en Node, este archivo lo carga al final, así que todo sigue a mano).
 */
(function (root) {
  'use strict';

  const languages = ['es', 'en'];

  const NOTATION = {
    en: { ES: 'ES', EF: 'EF', LS: 'LS', LF: 'LF', TF: 'TF', FF: 'FF', IF: 'IF', SF: 'SF' },
    es: { ES: 'tᵢ', EF: 'fᵢ', LS: 'tᵢ*', LF: 'fᵢ*', TF: 'HT', FF: 'HL', IF: 'HI', SF: 'HS' },
  };
  // Tiempos de los sucesos de la red PERT (F2a): TE y TL, o tᵢ y tᵢ* como en el Tema 6a.
  const EVENT_NOTATION = { en: { TE: 'TE', TL: 'TL' }, es: { TE: 'tᵢ', TL: 'tᵢ*' } };

  const dict = {
    es: {
      app: {
        title: 'Laboratorio de redes de proyectos', subtitle: 'PERT · CPM · ROY', docTitle: 'Laboratorio de redes de proyectos · PERT · CPM · ROY',
        noscript: 'Esta herramienta necesita JavaScript para funcionar.', skip: 'Saltar al contenido',
        urlWarning: 'El enlace estaba incompleto o dañado: se ha abierto lo que se ha podido recuperar.',
        structureOnlyWarning: 'Este ejemplo solo tiene precedencias, sin duraciones: se abre en la red PERT, donde se recorre su construcción.',
        // F6s (R3): la primera vez que el laboratorio abre en español con la notación de los apuntes.
        notaNotice: 'El laboratorio abre con la notación de muchos apuntes en español (tᵢ, fᵢ, tᵢ*, fᵢ*). El libro «Proyectos a la vista» usa la anglosajona (ES, EF, LS, LF), la de la guía del PMI y la de casi todos los programas. Se cambia en Ajustes → Notación.',
        notaNoticeEn: 'Usar la anglosajona', notaNoticeOk: 'Seguir con esta',
        footer: 'Código con licencia MIT · contenido docente CC BY 4.0 · Universidad de Burgos, Universidad de Salamanca y Universidad Politécnica de Madrid',
        // F6b (D8): el pie del laboratorio lleva a las herramientas del profesorado.
        footerTeach: 'Para el profesorado', footerMoodle: 'bancos de Moodle', footerExam: 'examen imprimible',
      },
      ctl: {
        lang: 'Idioma', nota: 'Notación', notaEn: 'ES · EF · LS · LF', notaEs: 'tᵢ · fᵢ · tᵢ* · fᵢ*',
        box: 'Caja', box4: '4 campos', box7: '7 campos', boxc: 'Compacta',
        settings: 'Ajustes',
        export: 'Exportar',
      },
      view: {
        graphLabel: 'Tipo de red', graphAon: 'Red ROY', graphAoa: 'Red PERT',
        graphAonTitle: 'Actividades en los nodos (AON)', graphAoaTitle: 'Actividades en las flechas (AOA)',
        side: 'Lado a lado', cmp: 'Comparar métodos', reto: 'Reto de ficticias', sideHint: 'Pulsa una actividad o una ficticia para verla en las dos redes.',
        formula: 'Fórmula', dummiesN: '{n} ficticias', dummiesOne: '1 ficticia', dummiesNone: 'sin ficticias',
        pertHint: 'Cada círculo es un suceso con su número; a su lado, el tiempo temprano y el tardío. Las flechas discontinuas son ficticias.',
        succHint: 'Las reglas de los conjuntos se aplican sobre esta tabla; la última columna dice qué papel tiene cada actividad en la regla del paso.',
        // F6f (A2, B2).
        succSetHint: 'Hasta numerarlos, cada suceso se nombra por su conjunto de posteriores.',
        floatHint: 'Pulsa una actividad para ver sus cálculos.',
        label: 'Vista', net: 'Red', matrix: 'Matriz', asTable: 'Ver como tabla', hideTable: 'Ocultar la tabla',
        matrixHint: 'Fila: actividad · columna: su predecesora · celda: duración de la predecesora',
        matrixCorner: 'Actividad (fila) / predecesora (columna)',
        boxHint7: 'Caja: ES · d · EF arriba, actividad en medio, LS · TF · LF abajo.',
        boxHint4: 'Caja: actividad arriba, ES a la izquierda, LS a la derecha y duración abajo.',
        boxHintc: 'Sobre cada nodo: ES / duración / LS.',
        netLabel: 'Red ROY de {name}: {n} actividades', unitLine: '{name} · {n} actividades · {unit}',
      },
      issue: {
        cycle: 'Hay un ciclo: {ids}. Una actividad no puede acabar dependiendo de sí misma.',
        unknownRef: 'Fila {row}: «{ids}» no es una actividad de la tabla.',
        duplicateId: 'Fila {row}: el identificador {ids} está repetido.',
        badDuration: 'Fila {row} · {ids}: la duración debe ser un número mayor o igual que 0.',
        badId: 'Fila {row}: el identificador debe tener de 1 a 4 letras o cifras.',
        reservedId: 'Fila {row}: {ids} está reservado para los nodos de inicio y fin.',
        tooMany: 'Como máximo 30 actividades.',
        redundant: 'Fila {row} · {a} → {b} sobra: {a} ya precede a {b} por otro camino. No cambia los resultados.',
      },
    },
    en: {
      app: {
        title: 'Project Network Lab', subtitle: 'PERT · CPM', docTitle: 'Project Network Lab · PERT · CPM',
        noscript: 'This tool needs JavaScript to work.', skip: 'Skip to content',
        urlWarning: 'The link was incomplete or damaged: what could be recovered has been opened.',
        structureOnlyWarning: 'This example only has precedences, no durations: it opens in the activity-on-arrow network, where you can follow its construction.',
        notaNotice: 'The lab opens with the notation of many Spanish course notes (tᵢ, fᵢ, tᵢ*, fᵢ*). The book uses the English one (ES, EF, LS, LF), that of the PMI guide and of nearly every program. Change it in Settings → Notation.',
        notaNoticeEn: 'Use ES, EF, LS, LF', notaNoticeOk: 'Keep this one',
        footer: 'Code under the MIT license · teaching content CC BY 4.0 · Universidad de Burgos, Universidad de Salamanca, and Universidad Politécnica de Madrid',
        footerTeach: 'For teachers', footerMoodle: 'Moodle question banks', footerExam: 'printable exam',
      },
      ctl: {
        lang: 'Language', nota: 'Notation', notaEn: 'ES · EF · LS · LF', notaEs: 'tᵢ · fᵢ · tᵢ* · fᵢ*',
        box: 'Node box', box4: '4 fields', box7: '7 fields', boxc: 'Compact',
        settings: 'Settings',
        export: 'Export',
      },
      view: {
        graphLabel: 'Network type', graphAon: 'AON', graphAoa: 'AOA',
        graphAonTitle: 'Activity on node (ROY in Spanish textbooks)', graphAoaTitle: 'Activity on arrow (PERT network in older books)',
        side: 'Side by side', cmp: 'Compare methods', reto: 'Dummy challenge', sideHint: 'Click an activity or a dummy to see it in both networks.',
        formula: 'Formula', dummiesN: '{n} dummies', dummiesOne: '1 dummy', dummiesNone: 'no dummies',
        pertHint: 'Each circle is an event with its number; next to it, its early and late times. Dashed arrows are dummies.',
        succHint: 'The set rules are applied to this table; the last column says what role each activity plays in this step’s rule.',
        succSetHint: 'Until they are numbered, each event is named by its set of successors.',
        floatHint: 'Select an activity to see its calculations.',
        label: 'View', net: 'Network', matrix: 'Matrix', asTable: 'Show as a table', hideTable: 'Hide the table',
        matrixHint: 'Row: activity · column: its predecessor · cell: duration of the predecessor',
        matrixCorner: 'Activity (row) / predecessor (column)',
        boxHint7: 'Box: ES · d · EF on top, activity in the middle, LS · TF · LF at the bottom.',
        boxHint4: 'Box: activity on top, ES on the left, LS on the right, and duration at the bottom.',
        boxHintc: 'Above each node: ES / duration / LS.',
        netLabel: 'Activity-on-node network of {name}: {n} activities', unitLine: '{name} · {n} activities · {unit}',
      },
      issue: {
        cycle: 'There is a cycle: {ids}. An activity cannot end up depending on itself.',
        unknownRef: 'Row {row}: “{ids}” is not an activity in the table.',
        duplicateId: 'Row {row}: the identifier {ids} is repeated.',
        badDuration: 'Row {row} · {ids}: the duration must be a number of 0 or more.',
        badId: 'Row {row}: the identifier must have 1 to 4 letters or digits.',
        reservedId: 'Row {row}: {ids} is reserved for the start and end nodes.',
        tooMany: 'At most 30 activities.',
        redundant: 'Row {row} · {a} → {b} is redundant: activity {a} already precedes {b} through another path. It does not change the results.',
      },
    },
  };

  // Cadenas que coinciden a propósito en los dos idiomas (siglas, fórmulas, «Gantt» y los métodos con nombre de autor).
  // ---------- F2c · M0, del enunciado a la tabla (practicar, T016) ----------
  dict.es.app.urlTooLong = 'La tabla ya no cabe en el enlace: la dirección de la página no recoge los últimos cambios. Acorta los nombres o quita filas para poder compartirla.';
  dict.en.app.urlTooLong = 'The table no longer fits in the link: the page address does not keep your latest changes. Shorten the names or remove rows to be able to share it.';
  // F4b (revisión, I-F3 e I-F5): una parte que se carga al abrirla no llegó.
  // F5f (T005; textos aprobados en T003): los botones del intercambio con MS Project y ProjectLibre y por qué no se puede
  // exportar, que se pintan antes de cargar el grupo xc; el resto, en i18n-xch.
  dict.es.xch = { export: 'Exportar a MS Project o ProjectLibre (.xml)', open: 'Abrir .xml',
    disabled: 'Corrige los errores de la tabla para poder exportarla.', disabledEmpty: 'La tabla está vacía.',
    disabledNoDur: 'Escribe todas las duraciones para poder exportar.' };
  dict.en.xch = { export: 'Export to MS Project or ProjectLibre (.xml)', open: 'Open .xml',
    disabled: 'Fix the errors in the table to export it.', disabledEmpty: 'The table is empty.',
    disabledNoDur: 'Write all the durations to export.' };
  dict.es.app.loadFailed = 'No se pudo cargar esta parte del laboratorio. Comprueba la conexión y vuelve a intentarlo.';
  dict.en.app.loadFailed = 'This part of the lab could not be loaded. Check your connection and try again.';

  dict.es.view.retoRoy = 'Reto ROY';
  dict.en.view.retoRoy = 'AON challenge';

  const SAME_IN_BOTH = ['ctl.notaEn', 'ctl.notaEs', 'formula.TF', 'formulaEs.TF', 'results.ganttTitle', 'cmp.names.kim', 'cmp.names.spinrad', 'cmp.selDummy', 'm0.diag.errorsOne',
    'unc.legend.pert', 'unc.cmp.pert', 'unc.legend.tri', 'unc.cmp.tri', 'unc.exam.tie', 'unc.sim.colNormal', 'ex.kind.det', 'mq.stage.detective', 'results.pred',
    'ex.sum.errOne',   // T056 (9): «1 error» en el resumen del detective
    'exam.ex.ej6'];   // R4a: «Mecánicas del Sureste», nombre propio, ya sin «(Ejercicio 6)»

  function lookup(lang, key) {
    const table = dict[lang] || dict.es;
    const v = key.split('.').reduce((a, p) => (a && Object.prototype.hasOwnProperty.call(a, p) ? a[p] : undefined), table);
    return typeof v === 'string' ? v : undefined;
  }

  function t(lang, key, params) {
    let s = lookup(lang, key);
    if (s === undefined) return key;
    if (params) s = s.replace(/\{(\w+)\}/g, (m, p) => (params[p] == null ? m : String(params[p])));
    return s;
  }

  function list(lang, items) {
    const xs = items.map(String);
    if (xs.length <= 1) return xs.join('');
    const last = xs[xs.length - 1];
    // F6r: «e» ante el sonido /i/ (I, Hi…), como el filtro del libro; no ante diptongo (hie-, io-…) ni ante la sigla HI.
    const e = /^[Hh]?[IiÍí](?![aeoáéóAEOÁÉÓ])/.test(last) && !/^H[IÍ](?![a-záéíóúñ])/.test(last);
    const and = lang === 'en' ? (xs.length > 2 ? ', and ' : ' and ') : e ? ' e ' : ' y ';
    return xs.slice(0, -1).join(', ') + and + last;
  }

  const notation = (nota) => Object.assign({}, NOTATION[nota] || NOTATION.en);
  const eventNotation = (nota) => Object.assign({}, EVENT_NOTATION[nota] || EVENT_NOTATION.en);

  const api = { languages, dict, SAME_IN_BOTH, t, list, notation, eventNotation };
  root.PNL = root.PNL || {};
  root.PNL.i18n = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    // F5j (P-A): en Node, también los textos del laboratorio (en el navegador los carga cpm.html con su propio script).
    require('./i18n-lab.js');
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
