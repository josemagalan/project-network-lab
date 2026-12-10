/*
 * learn-ex-lag — la sección «Desfases» de «Aprende más» de «Ejercicios» (spec f5h-ejercicios-desfases, plan P7; textos
 * aprobados en T004, reviews/f5h-textos.md, §5). {es}, {ef}, {ls}, {lf}, {tf}, {ff} y {fs}, {ss}, {sf} son los nombres y
 * los códigos de la notación elegida: los pone learn-ex al pintar. Grupo lxlag.
 */
(function (root) {
  'use strict';

  const LX = typeof module !== 'undefined' && module.exports ? require('./learn-ex.js') : root.PNL.learnEx;
  LX.s.lag = {
    es: { title: 'Desfases', blocks: [
      'Cada actividad trae su duración y sus predecesoras con el tipo de relación (fin–comienzo, comienzo–comienzo, fin–fin o comienzo–fin) y el desfase. Hacia delante, el comienzo temprano de una actividad es el mayor de 0 y de los términos de las relaciones que llegan; hacia atrás, el comienzo tardío es el menor de T − d y de los términos de las que salen. La duración del proyecto es el mayor fin temprano de todas las actividades: con relaciones comienzo–comienzo o comienzo–fin, puede marcarla una que no es final. En fácil hay {fs} y {ss}; en media, las cuatro; en difícil, además, adelantos, un par de actividades con dos relaciones y, a veces, la duración marcada por una actividad no final o una crítica de clase poco frecuente.',
      ['h', 'Cómo se corrige'],
      'Casilla a casilla, como en «Cálculo»: una casilla es correcta si coincide con la solución, y correcta con error consecuente si no coincide pero está bien hecha con lo que escribiste antes; un error cuenta una vez.',
      ['table', ['Casilla', 'Se juzga con', 'Error consecuente'], [
        ['{es}', 'el mayor de 0 y los términos de las relaciones que llegan, con tus tiempos', 'sí'],
        ['{ef} y {lf}', '{es} + d y {ls} + d', 'sí'],
        ['Duración del proyecto', 'tu mayor {ef}', 'sí'],
        ['{ls}', 'el menor de T − d y los términos de las relaciones que salen, con tus tiempos', 'sí'],
        ['{tf}', '{ls} − {es} (o {lf} − {ef})', 'sí'],
        ['{ff}', 'el menor de T − {ef} y lo que le sobra a cada relación que sale', 'sí'],
        ['Actividad crítica', 'tu {tf}: crítica si es 0', 'sí'],
        ['Relación crítica', 'une dos críticas (con tus {tf}) y manda con tus tiempos', 'sí'],
        ['Clase', 'la solución, solo en las actividades críticas de verdad', 'no'],
      ]],
      'Los términos de cada relación están en la tabla de la pestaña «Desfases» («Aprende más»). La clase (Valls y Lino, 2001) dice qué le pasa a la duración del proyecto si la actividad se alarga o se acorta un poco: con estas relaciones, alargar una crítica puede acortar el proyecto.',
      ['links', [['Desfases · paso a paso', { v: 'gpr', step: 1 }]]],
    ] },
    en: { title: 'Lags', blocks: [
      'Each activity comes with its duration and its predecessors, with the type of relationship (finish-to-start, start-to-start, finish-to-finish, or start-to-finish) and the lag. Forward, the early start of an activity is the largest of 0 and the terms of the relationships that arrive; backward, the late start is the smallest of T − d and the terms of the ones that leave. The project duration is the largest early finish of all the activities: with start-to-start or start-to-finish relationships, it can be set by one that is not final. Easy has {fs} and {ss}; medium, all four; hard, also leads, a pair of activities with two relationships and, sometimes, the duration set by a non-final activity or a critical activity of a rare class.',
      ['h', 'How it is graded'],
      'Cell by cell, as in “Calculation”: a cell is correct if it matches the solution, and correct with an error carried forward if it does not match but follows from what you wrote before; an error counts once.',
      ['table', ['Cell', 'Judged with', 'Error carried forward'], [
        ['{es}', 'the largest of 0 and the terms of the relationships that arrive, with your times', 'yes'],
        ['{ef} and {lf}', '{es} + d and {ls} + d', 'yes'],
        ['Project duration', 'your largest {ef}', 'yes'],
        ['{ls}', 'the smallest of T − d and the terms of the relationships that leave, with your times', 'yes'],
        ['{tf}', '{ls} − {es} (or {lf} − {ef})', 'yes'],
        ['{ff}', 'the smallest of T − {ef} and the spare in each relationship that leaves', 'yes'],
        ['Critical activity', 'your {tf}: critical if it is 0', 'yes'],
        ['Critical relationship', 'joins two critical activities (with your {tf}) and governs with your times', 'yes'],
        ['Class', 'the solution, only on the activities that really are critical', 'no'],
      ]],
      'The terms of each relationship are in the table of the “Lags” tab (“Learn more”). The class (Valls & Lino, 2001) says what happens to the project duration if the activity is lengthened or shortened a little: with these relationships, lengthening a critical activity can shorten the project.',
      ['links', [['Lags · step by step', { v: 'gpr', step: 1 }]]],
    ] },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
