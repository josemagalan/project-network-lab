/*
 * i18n-examlag — los textos de la parte «Desfases» del examen imprimible (spec f5j-examen-desfases; plan P6; T005). Se
 * carga con la familia xg de examen.html (al marcar la parte) y se fusiona en dict.<lengua>.exam.lag. El nombre de la parte
 * y de sus apartados están en i18n-exam (la columna de controles los pinta antes de cargar la familia); los nombres de las
 * relaciones y de las clases, la alternativa de la red y las cabeceras comunes, en i18n-moodle (mq.lag, mq.alt, mq.col).
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const I = isNode ? require('./i18n.js') : root.PNL.i18n;
  if (isNode) require('./i18n-exam.js');

  const es = {
    data: 'Proyecto con precedencias generalizadas. Cada actividad lleva sus predecesoras con la relación y el desfase («A» sola es {fs} sin desfase; un desfase negativo es un adelanto). La red ROY lleva la relación en cada flecha.',
    ask: {
      lagTimes: 'Calcula el comienzo y el fin tempranos y tardíos de cada actividad y la duración del proyecto.',
      lagFloats: 'Calcula la holgura total y la holgura libre de cada actividad.',
      lagCrit: 'Marca en la tabla las actividades críticas y repasa sobre la red las relaciones críticas: las que unen dos actividades críticas y mandan.',
      lagCls: 'Escribe la clase de cada actividad crítica (Valls y Lino, 2001): qué le pasa a la duración del proyecto si la actividad se alarga o se acorta un poco.',
    },
    classes: 'Clases: {list}.',
    colCrit: 'Crítica',
    solIntro: 'Parte «Desfases»: tabla generada con la semilla {sd}, la misma que abre su enlace.',
    cellRel: 'la marca de la relación {rel}',
    rub: {
      lagTimes: 'Celda a celda, con error consecuente: cada comienzo temprano es el mayor de 0 y de los términos de sus relaciones con los tiempos del alumno (fin–comienzo, el fin de la predecesora más el desfase; comienzo–comienzo, su comienzo más el desfase; fin–fin y comienzo–fin, igual menos la duración de la actividad); cada fin, el comienzo más la duración; la duración del proyecto, el mayor fin temprano. Hacia atrás, igual con los tardíos.',
      lagFloats: 'Con error consecuente: la holgura total, el tardío menos el temprano del alumno; la libre, la menor entre la duración del proyecto menos el fin temprano y lo que le sobra a cada relación que sale, con sus tiempos.',
      lagCrit: 'Con error consecuente: una actividad marcada como crítica vale si la holgura total que escribió el alumno es 0; una relación repasada vale si une dos de esas actividades y manda con sus tiempos.',
      lagCritT: 'Con error consecuente: una actividad marcada como crítica vale si, con los tiempos que escribió el alumno, su comienzo tardío es igual al temprano (holgura total 0, aunque no se pida); una relación repasada vale si une dos de esas actividades y manda con sus tiempos.',
      lagCritS: 'Sin tiempos ni holguras que corregir, solo con la solución: valen las actividades y las relaciones que de verdad son críticas.',
      lagFloatsS: 'Sin los tiempos en el examen, con la solución: la holgura total y la libre de cada actividad, las de la tabla de la solución.',
      lagCritF: 'Con error consecuente: una actividad marcada como crítica vale si la holgura total que escribió el alumno es 0; una relación repasada vale si une dos de esas actividades y manda con los tiempos de la solución (el examen no pide los tiempos).',
      lagCls: 'Solo con la solución, y solo en las actividades que de verdad son críticas.',
    },
    link: 'Y la parte «Desfases», con la misma tabla, en «Ejercicios»:',
    linkOnly: 'Después del examen, repasa la parte «Desfases» en el laboratorio, con la misma tabla:',
  };
  const en = {
    data: 'Project with generalized precedences. Each activity lists its predecessors with the relationship and the lag (“A” alone is {fs} with no lag; a negative lag is a lead). The AON network shows the relationship on each arrow.',
    ask: {
      lagTimes: 'Work out the early and late start and finish of each activity and the project duration.',
      lagFloats: 'Work out the total float and the free float of each activity.',
      lagCrit: 'Mark the critical activities in the table and trace the critical relationships on the network: the ones that join two critical activities and govern.',
      lagCls: 'Write the class of each critical activity (Valls & Lino, 2001): what happens to the project duration if the activity is lengthened or shortened a little.',
    },
    classes: 'Classes: {list}.',
    colCrit: 'Critical',
    solIntro: '“Lags” part: table generated with seed {sd}, the same one its link opens.',
    cellRel: 'the mark of relationship {rel}',
    rub: {
      lagTimes: 'Cell by cell, with errors carried forward: each early start is the largest of 0 and the terms of its relationships with the student’s times (finish-to-start, the predecessor’s finish plus the lag; start-to-start, its start plus the lag; finish-to-finish and start-to-finish, the same minus the activity’s duration); each finish, the start plus the duration; the project duration, the largest early finish. Backward, the same with late times.',
      lagFloats: 'With errors carried forward: the total float, the student’s late minus early time; the free float, the smallest of the project duration minus the early finish and what each outgoing relationship leaves spare, with their times.',
      lagCrit: 'With errors carried forward: an activity marked as critical counts if the total float the student wrote is 0; a traced relationship counts if it joins two of those activities and governs with their times.',
      lagCritT: 'With errors carried forward: an activity marked as critical counts if, with the times the student wrote, its late start equals its early start (total float 0, even though it is not asked for); a traced relationship counts if it joins two of those activities and governs with their times.',
      lagCritS: 'With no times or floats to grade, only against the solution: the activities and relationships that really are critical count.',
      lagFloatsS: 'With no times in the exam, against the solution: each activity’s total and free float, the ones in the solution table.',
      lagCritF: 'With errors carried forward: an activity marked as critical counts if the total float the student wrote is 0; a traced relationship counts if it joins two of those activities and governs with the solution’s times (the exam does not ask for the times).',
      lagCls: 'Only against the solution, and only for the activities that really are critical.',
    },
    link: 'And the “Lags” part, with the same table, in “Exercises”:',
    linkOnly: 'After the exam, review the “Lags” part in the lab, with the same table:',
  };

  I.dict.es.exam.lag = es;
  I.dict.en.exam.lag = en;

  const api = { es, en };
  root.PNL = root.PNL || {};
  root.PNL.i18nExamLag = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
