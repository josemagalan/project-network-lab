/*
 * core/stochex — ejemplos de la F4a (spec f4a-tres-tiempos-tcl, «Qué resultado obtiene»; plan §3).
 * Los dos primeros traen tres estimaciones por actividad (a, m, b) y sirven en M5 y M6; los dos casos del Tema 6c
 * dan la media y la varianza de cada tarea (mu, var, duraciones normales) y solo se usan en M6 (m6only).
 * expected guarda lo que la fuente da explícitamente (camino crítico de las medias y plazo); las cifras las calcula
 * core/tcl y las pruebas las comparan con las de la fuente.
 * F4b (spec f4b-montecarlo-indices; plan §2, T003): los ejemplos con tiempos discretos (disc: valores x y probabilidades
 * p, sin a, m ni b) solo se usan en M7 (m7only): el de Klastorin del Tema 6c y los cuatro de Williams (2002) que
 * comparan la criticidad con la crucialidad. Sus cifras exactas las calcula core/mc.
 * Hillier y Lieberman reutiliza los ids, las precedencias y los nombres del ejemplo `hillier` de core/examples
 * (sus medias son esas duraciones); aquí solo se añaden o, m y p de la tabla 22.4.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const examples = isNode ? require('./examples.js') : root.PNL.examples;

  const tp = (id, a, m, b, links, es, en) => ({ id, a, m, b, links, name: { es, en } });
  const nv = (id, mu, v, links, es, en) => ({ id, mu, var: v, links, name: { es, en } });
  const dv = (id, x, p, links, es, en) => ({ id, disc: { x, p }, links, name: { es: es || `Tarea ${id}`, en: en || `Task ${id}` } });
  const KD_SRC = { es: 'T. Klastorin (2004), Project Management: Tools and Trade-offs, Wiley, cap. 6, figura 6.5 (ejemplo 3 del PERT clásico); en el Tema 6c de J. M. Galán',
                   en: 'T. Klastorin (2004), Project Management: Tools and Trade-offs, Wiley, ch. 6, Fig. 6.5 (Classic PERT example 3); in Unit 6c by J. M. Galán' };
  const W_SRC = (fig) => ({ es: `T. Williams (2002), Modelling Complex Projects, Wiley, cap. 5, fig. ${fig}`,
                            en: `T. Williams (2002), Modelling Complex Projects, Wiley, ch. 5, Fig. ${fig}` });
  const W_B = () => dv('B', [0, 100], [0.99, 0.01], '');
  const williams = (id, a, es, en, fig) => ({ id, m7only: true, title: { es, en }, source: W_SRC(fig), unit: { es: 'días', en: 'days' },
    rows: [dv('A', a, [0.5, 0.5], ''), W_B()] });

  // Tabla 22.4 de Hillier y Lieberman (2015): o, m y p de cada actividad de Reliable Construction Co.
  const HL = { A: [1, 2, 3], B: [2, 3.5, 8], C: [6, 9, 18], D: [4, 5.5, 10], E: [1, 4.5, 5], F: [4, 4, 10], G: [5, 6.5, 11],
    H: [5, 8, 17], I: [3, 7.5, 9], J: [3, 9, 9], K: [4, 4, 4], L: [1, 5.5, 7], M: [1, 2, 3], N: [5, 5.5, 9] };
  const hillierRows = () => examples.get('hillier').rows.map((r) => ({ id: r.id, a: HL[r.id][0], m: HL[r.id][1], b: HL[r.id][2],
    links: r.links, name: r.name }));

  // D2 (plan d2-continuidad-mecanicas, P1): Mecánicas del Sureste (Ejercicio 6, de M1–M4) con los tres tiempos que propone el
  // libro (cap. 7, D024). La tabla es la misma, y en el mismo orden, que la tabla propia con la que el libro la abre (ut), así
  // que con la misma semilla da sus cifras. Sin nombres, como en M1–M4. De partida en M5, M6 y M7.
  const mecRow = (id, a, m, b, links) => ({ id, a, m, b, links, name: { es: '', en: '' } });
  const list = [
    {
      id: 'mec',
      title: { es: 'Mecánicas con tres tiempos', en: 'Mecánicas with three-point estimates' },
      source: { es: 'Ejercicio 6 de J. M. Galán, Gestión de Proyectos (UBU); los tres tiempos los propone el libro Proyectos a la vista (cap. 7)',
                en: 'Exercise 6 by J. M. Galán, Project Management (Universidad de Burgos); the three-point estimates are proposed in the book Projects Made Visible (Chapter 7)' },
      unit: { es: 'días', en: 'days' },
      rows: [
        mecRow('A', 1, 2, 3, ''), mecRow('B', 2, 3, 8, ''), mecRow('C', 1, 2, 9, ''), mecRow('D', 6, 8, 16, ''),
        mecRow('E', 3, 4, 5, 'A, B'), mecRow('F', 2, 3, 9, 'B'), mecRow('G', 1, 2, 3, 'B, C'), mecRow('H', 1, 1, 1, 'E, F'),
        mecRow('I', 1, 2, 6, 'E, F, G'), mecRow('J', 2, 3, 4, 'I'), mecRow('K', 1, 1, 1, 'D, H, J'),
      ],
      expected: { path: ['B', 'E', 'I', 'J', 'K'], deadline: 16 },
    },
    // F6l (revisión detallada del libro, 7-12-2026): Electrona (Ejercicio 5, de M0) con los tres tiempos que propone el libro
    // (cap. 10, D029: m = la duración del enunciado; F, de diseño nuevo, (5, 6, 18)). La tabla es la misma, y en el mismo orden, que
    // la tabla propia con la que el libro la abría (ut), así que con la misma semilla da sus cifras. Nombres de M0.
    {
      id: 'elec',
      title: { es: 'Electrona con tres tiempos', en: 'Electrona with three-point estimates' },
      source: { es: 'Ejercicio 5 de J. M. Galán, Gestión de Proyectos (UBU); los tres tiempos los propone el libro Proyectos a la vista (cap. 10)',
                en: 'Exercise 5 by J. M. Galán, Project Management (Universidad de Burgos); the three-point estimates are proposed in the book Projects Made Visible (Chapter 10)' },
      unit: { es: 'días', en: 'days' },
      rows: [
        tp('A', 2, 3, 6, '', 'Materiales de X e Y', 'Materials for X and Y'), tp('B', 1, 1, 3, '', 'Puesta a punto', 'Machinery set-up'),
        tp('C', 1, 2, 5, '', 'Materiales de Z', 'Materials for Z'), tp('D', 6, 7, 9, 'A, B', 'Fabricar Y', 'Make Y'),
        tp('E', 4, 5, 8, 'B, C', 'Fabricar Z', 'Make Z'), tp('F', 5, 6, 18, 'A, B', 'Fabricar X', 'Make X'),
        tp('G', 1, 1, 1, 'F', 'Transportar X', 'Carry X'), tp('H', 2, 2, 3, 'D, E', 'Ensamblar YZ', 'Assemble YZ'),
        tp('I', 1, 1, 1, 'H', 'Transportar YZ', 'Carry YZ'), tp('J', 2, 3, 5, 'G, I', 'Ensamblar XYZ', 'Assemble XYZ'),
        tp('K', 1, 1, 1, 'J', 'Envasar', 'Package'),
      ],
      expected: { path: ['A', 'D', 'H', 'I', 'J', 'K'], deadline: 19 },
    },
    {
      id: 'kl',
      title: { es: 'Proyecto informático de 6 tareas (Klastorin)', en: '6-task IT project (Klastorin)' },
      source: { es: 'T. Klastorin (2004), Project Management: Tools and Trade-offs, Wiley, cap. 6, figura 6.1; en el Tema 6c de J. M. Galán',
                en: 'T. Klastorin (2004), Project Management: Tools and Trade-offs, Wiley, ch. 6, Fig. 6.1; in Unit 6c by J. M. Galán' },
      unit: { es: 'semanas', en: 'weeks' },
      rows: [
        tp('A', 2, 6, 14, '', 'Análisis de requisitos', 'Requirements analysis'),
        tp('B', 4, 7, 12, 'A', 'Programación', 'Programming'),
        tp('C', 2, 8, 13, 'A', 'Compra del hardware', 'Hardware acquisition'),
        tp('D', 12, 14, 18, 'A', 'Formación de los usuarios', 'User training'),
        tp('E', 3, 5, 7, 'B, C', 'Implantación', 'Implementation'),
        tp('F', 3, 4, 7, 'E', 'Pruebas', 'Testing'),
      ],
      expected: { path: ['A', 'C', 'E', 'F'], deadline: 25 },
    },
    {
      id: 'hl',
      title: { es: 'Reliable Construction Co. con tres tiempos (Hillier y Lieberman)', en: 'Reliable Construction Co. with three-point estimates (Hillier & Lieberman)' },
      source: { es: 'F. S. Hillier y G. J. Lieberman (2015), Introduction to Operations Research, 10.ª ed., McGraw-Hill, tablas 22.4 y 22.6',
                en: 'F. S. Hillier & G. J. Lieberman (2015), Introduction to Operations Research, 10th ed., McGraw-Hill, Tables 22.4 and 22.6' },
      unit: { es: 'semanas', en: 'weeks' },
      get rows() { return hillierRows(); },
      expected: { path: ['A', 'B', 'C', 'E', 'F', 'J', 'L', 'N'], deadline: 47 },
    },
    {
      id: 'tr',
      m6only: true,
      title: { es: '¿Una sola ruta crítica? Dos rutas en paralelo (Klastorin)', en: 'A single critical path? Two parallel paths (Klastorin)' },
      source: { es: 'T. Klastorin (2004), Project Management: Tools and Trade-offs, Wiley, cap. 6, figura 6.4; en el Tema 6c de J. M. Galán',
                en: 'T. Klastorin (2004), Project Management: Tools and Trade-offs, Wiley, ch. 6, Fig. 6.4; in Unit 6c by J. M. Galán' },
      unit: { es: 'días', en: 'days' },
      rows: [
        nv('A', 4, 2, '', 'Tarea A', 'Task A'),
        nv('B', 12, 4, '', 'Tarea B', 'Task B'),
        nv('C', 10, 5, 'A', 'Tarea C', 'Task C'),
        nv('D', 3, 1, 'B', 'Tarea D', 'Task D'),
      ],
      expected: { path: ['B', 'D'], deadline: 17 },
    },
    {
      id: 'pa',
      m6only: true,
      title: { es: 'Efecto de la paralelización: dos tareas a la vez', en: 'The effect of parallel work: two tasks at once' },
      source: { es: 'Tema 6c de J. M. Galán, a partir de T. Klastorin (2004), Project Management: Tools and Trade-offs, Wiley, cap. 6, figura 6.19',
                en: 'Unit 6c by J. M. Galán, after T. Klastorin (2004), Project Management: Tools and Trade-offs, Wiley, ch. 6, Fig. 6.19' },
      unit: { es: 'días', en: 'days' },
      // La diapositiva solo da la media (30): la probabilidad de terminar en 30 no depende de la varianza.
      rows: [nv('A', 30, 4, '', 'Tarea A', 'Task A'), nv('B', 30, 4, '', 'Tarea B', 'Task B')],
      expected: { deadline: 30 },
    },
    {
      id: 'kd',
      m7only: true,
      title: { es: 'Cuatro tareas con tiempos discretos (Klastorin)', en: 'Four tasks with discrete durations (Klastorin)' },
      source: KD_SRC,
      unit: { es: 'semanas', en: 'weeks' },
      rows: [
        dv('A', [7, 8, 9], [1 / 3, 1 / 3, 1 / 3], ''),
        dv('B', [2, 12], [0.2, 0.8], ''),
        dv('C', [5, 15, 25], [0.2, 0.2, 0.6], ''),
        dv('D', [3, 12], [0.3, 0.7], 'A, B'),
      ],
      expected: { deadline: 20 },
    },
    williams('wa', [0.1, 0.2], 'Williams (a): una tarea corta frente a un riesgo raro', 'Williams (a): a short task against a rare risk', '5.17'),
    williams('wb', [10, 20], 'Williams (b): la tarea corta se alarga', 'Williams (b): the short task gets longer', '5.18'),
    williams('wc', [2, 99], 'Williams (c): la tarea corta, muy incierta', 'Williams (c): the short task, highly uncertain', '5.18'),
    {
      id: 'wd',
      m7only: true,
      title: { es: 'Williams (d): una tarea larga y fija antes de una corta', en: 'Williams (d): a long fixed task before a short one' },
      source: W_SRC('5.19'),
      unit: { es: 'días', en: 'days' },
      rows: [dv('A', [100], [1], ''), dv('B', [0.1, 0.2], [0.5, 0.5], 'A')],
    },
  ];

  const byId = Object.fromEntries(list.map((e) => [e.id, e]));
  const api = { list: () => list, get: (id) => byId[id] || null };
  root.PNL = root.PNL || {};
  root.PNL.stochex = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
