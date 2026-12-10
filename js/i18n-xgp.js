/*
 * i18n-xgp — textos del tipo «Desfases» de «Ejercicios» en español e inglés (spec f5h-ejercicios-desfases, AC1, AC5 y
 * AC7–AC9; plan P4; aprobados por el autor en T004, reviews/f5h-textos.md). Se carga bajo demanda con el grupo xg y se
 * fusiona con i18n (dict.es.xgp y dict.en.xgp). Lo común de «Ejercicios» (nivel, semilla, modos, comprobar, entregar,
 * la nota, los estados y las explicaciones de las actividades críticas) es de ex.*; aquí, lo propio del tipo. Los
 * nombres de las clases y de las relaciones son los de la pestaña «Desfases» (gpr.*), copiados porque el grupo gr no se
 * carga. {es}, {ef}, {ls}, {lf}, {tf} y {ff} son los nombres de la notación elegida; {fs}, {ss} y {sf}, los códigos.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const I = isNode ? require('./i18n.js') : root.PNL.i18n;

  const es = {
    sum: {
      easy: '5–6 actividades · {fs} y {ss} · desfases de 0 a 5',
      medium: '7–8 actividades · {fs}, {ss}, FF y {sf} · desfases de 0 a 5',
      hard: '9–10 actividades · las cuatro relaciones · desfases de −3 a 5 · un par con dos relaciones',
    },
    moved: 'Se usa la tabla de la semilla {used}: la de la semilla {sd} no sirve para este ejercicio.',
    notFound: 'No he encontrado una tabla para este ejercicio en {n} semillas seguidas. Prueba con otra semilla u otro nivel.',
    given: 'Datos: duración de cada actividad y sus predecesoras, con la relación y el desfase',
    col: { links: 'Predecesoras y relaciones' },
    read: '«A» sola es {fs} sin desfase; «B {ss}+2», comienzo–comienzo con un desfase de 2; un desfase negativo es un adelanto.',
    clash: 'La columna {ff} de tus respuestas es la holgura libre; la relación FF va siempre junto a su predecesora («B FF»).',
    net: 'Red ROY, con la relación en cada flecha y sin tiempos',
    netAlt: 'Red ROY del ejercicio: {n} actividades y {m} relaciones, con la relación en cada flecha y sin tiempos. Su alternativa en texto es la tabla de datos.',
    noLabel: 'Sin etiqueta: {fs} sin desfase',
    caption: 'Tus respuestas: tiempos, holguras, si es crítica y su clase, una fila por actividad',
    critCol: 'Crítica', clsCol: 'Clase',
    dur: 'Duración del proyecto (T)',
    help: 'Números con coma o punto. Marca «Crítica» para elegir la clase.',
    critOf: '{a} es crítica', clsOf: 'Clase de {a}', clsOff: 'Marca {a} como crítica para elegir su clase.', pick: '— elige —',
    cls: { normal: 'normal', reverse: 'al revés', neutral: 'neutra', bicritical: 'bicrítica', incNormal: 'normal creciente', decReverse: 'al revés decreciente' },
    clsHelp: 'Qué es cada clase (Valls y Lino, 2001)',
    clsHead: { cls: 'Clase', up: 'Si se alarga un poco', down: 'Si se acorta un poco' },
    eff: { up: 'el proyecto se alarga', down: 'el proyecto se acorta', same: 'no cambia' },
    rels: 'Relaciones críticas',
    relsHelp: 'Marca las relaciones que mandan entre dos actividades críticas: son las flechas críticas de la red.',
    relOf: '{rel} es crítica',
    sol: 'Ver la solución paso a paso en «Desfases»',
    relName: { FS: 'fin–comienzo', SS: 'comienzo–comienzo', FF: 'fin–fin', SF: 'comienzo–fin' },
    lab: { rel: 'relación {rel}', cls: 'clase de {a}' },
    terms: {
      ES: '{es}({a}) es el mayor de estos términos:',
      LS: '{ls}({a}) es el menor de estos términos:',
      FF: '{ff}({a}) es el menor de estos términos: lo que le sobra a cada relación que sale y lo que queda hasta el fin del proyecto.',
    },
    term: {
      start: 'Inicio del proyecto: 0', end: 'Fin del proyecto: {expr} = {calc} = {v}', rel: '{rel}: {expr} = {calc} = {v}', relOne: '{rel}: {expr} = {v}', governs: '← manda',
      clamp: 'Las relaciones dan menos de 0, y ninguna actividad empieza antes que el proyecto: manda el inicio.',
    },
    durWhy: 'T es el mayor {ef} de todas las actividades, no solo de las finales: con {ss} o {sf}, una sucesora puede acabar antes que su predecesora.',
    durNotFinal: 'Aquí la marca {a}, que no es una actividad final.',
    rel: {
      def: 'Una relación es crítica si une dos actividades críticas y manda: su término da el {es} de la sucesora.',
      notCrit: 'Marcaste {rel}, pero con tus holguras {a} no es crítica ({tf} = {v}).',
      notGov: 'Marcaste {rel}, pero no manda: con tus datos da {x}, y tu {es}({b}) es {y}.',
      unmarked: 'No marcaste {rel}, pero une dos actividades críticas y manda: {expr} = {calc} = {x}, que es tu {es}({b}).',
      unmarkedOne: 'No marcaste {rel}, pero une dos actividades críticas y manda: {expr} = {x}, que es tu {es}({b}).',
      carried: 'Tu marca en {rel} cuadra con tus tiempos y tus holguras. No coincide con la solución porque arrastra un error anterior{origin}: no se penaliza.',
    },
    clsX: {
      ok: '{a} es {cls}: si se alarga un poco, {up}; si se acorta un poco, {down}.',
      wrong: 'Has elegido {got}, pero {a} es {cls}: si se alarga un poco, {up}; si se acorta un poco, {down}.',
      blank: 'Sin clase. {a} es {cls}: si se alarga un poco, {up}; si se acorta un poco, {down}.',
      unmarked: 'No marcaste {a} como crítica, así que su clase cuenta como sin contestar. {a} es {cls}: si se alarga un poco, {up}; si se acorta un poco, {down}.',
      note: 'La clase se juzga con la solución, no con tus datos, y solo en las actividades que son críticas de verdad.',
    },
  };

  const en = {
    sum: {
      easy: '5–6 activities · {fs} and {ss} · lags from 0 to 5',
      medium: '7–8 activities · {fs}, {ss}, FF, and {sf} · lags from 0 to 5',
      hard: '9–10 activities · all four relationships · lags from −3 to 5 · one pair with two relationships',
    },
    moved: 'The table of seed {used} is used: the one of seed {sd} does not work for this exercise.',
    notFound: 'I could not find a table for this exercise in {n} seeds in a row. Try another seed or another level.',
    given: 'Data: duration of each activity and its predecessors, with the relationship and the lag',
    col: { links: 'Predecessors and relationships' },
    read: '“A” alone is {fs} with no lag; “B {ss}+2”, start-to-start with a lag of 2; a negative lag is a lead.',
    clash: 'The {ff} column of your answers is the free float; the FF relationship always goes next to its predecessor (“B FF”).',
    net: 'AON network, with the relationship on each arrow and no times',
    netAlt: 'AON network of the exercise: {n} activities and {m} relationships, with the relationship on each arrow and no times. Its text alternative is the data table.',
    noLabel: 'No label: {fs} with no lag',
    caption: 'Your answers: times, floats, whether it is critical, and its class, one row per activity',
    critCol: 'Critical', clsCol: 'Class',
    dur: 'Project duration (T)',
    help: 'Numbers with a comma or a point. Check “Critical” to choose the class.',
    critOf: 'Activity {a} is critical', clsOf: 'Class of {a}', clsOff: 'Check {a} as critical to choose its class.', pick: '— choose —',
    cls: { normal: 'normal', reverse: 'reverse', neutral: 'neutral', bicritical: 'bicritical', incNormal: 'increasing normal', decReverse: 'decreasing reverse' },
    clsHelp: 'What each class means (Valls & Lino, 2001)',
    clsHead: { cls: 'Class', up: 'If it is lengthened a little', down: 'If it is shortened a little' },
    eff: { up: 'the project gets longer', down: 'the project gets shorter', same: 'no change' },
    rels: 'Critical relationships',
    relsHelp: 'Check the relationships that govern between two critical activities: they are the critical arrows of the network.',
    relOf: '{rel} is critical',
    sol: 'See the step-by-step solution in “Lags”',
    relName: { FS: 'finish-to-start', SS: 'start-to-start', FF: 'finish-to-finish', SF: 'start-to-finish' },
    lab: { rel: 'relationship {rel}', cls: 'class of {a}' },
    terms: {
      ES: '{es}({a}) is the largest of these terms:',
      LS: '{ls}({a}) is the smallest of these terms:',
      FF: '{ff}({a}) is the smallest of these terms: the spare in each relationship that leaves and what is left until the project end.',
    },
    term: {
      start: 'Project start: 0', end: 'Project end: {expr} = {calc} = {v}', rel: '{rel}: {expr} = {calc} = {v}', relOne: '{rel}: {expr} = {v}', governs: '← governs',
      clamp: 'The relationships give less than 0, and no activity starts before the project: the start governs.',
    },
    durWhy: 'T is the largest {ef} of all the activities, not just the final ones: with {ss} or {sf}, a successor can finish before its predecessor.',
    durNotFinal: 'Here it is set by {a}, which is not a final activity.',
    rel: {
      def: 'A relationship is critical if it joins two critical activities and governs: its term gives the {es} of the successor.',
      notCrit: 'You checked {rel}, but with your floats {a} is not critical ({tf} = {v}).',
      notGov: 'You checked {rel}, but it does not govern: with your data it gives {x}, and your {es}({b}) is {y}.',
      unmarked: 'You did not check {rel}, but it joins two critical activities and governs: {expr} = {calc} = {x}, which is your {es}({b}).',
      unmarkedOne: 'You did not check {rel}, but it joins two critical activities and governs: {expr} = {x}, which is your {es}({b}).',
      carried: 'Your check mark on {rel} fits your times and your floats. It differs from the solution because it carries forward an earlier error{origin}: not penalized.',
    },
    clsX: {
      ok: 'Activity {a} is {cls}: if it is lengthened a little, {up}; if it is shortened a little, {down}.',
      wrong: 'You chose {got}, but {a} is {cls}: if it is lengthened a little, {up}; if it is shortened a little, {down}.',
      blank: 'No class. Activity {a} is {cls}: if it is lengthened a little, {up}; if it is shortened a little, {down}.',
      unmarked: 'You did not check {a} as critical, so its class counts as not answered. Activity {a} is {cls}: if it is lengthened a little, {up}; if it is shortened a little, {down}.',
      note: 'The class is judged with the solution, not with your data, and only on the activities that really are critical.',
    },
  };

  I.dict.es.xgp = es;
  I.dict.en.xgp = en;

  const api = { es, en };
  root.PNL = root.PNL || {};
  root.PNL.i18nXgp = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
