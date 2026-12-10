/*
 * i18n-moodle — textos del banco de Moodle (preguntas del XML), en español e inglés (spec f3b-moodle; plan P5). Lo
 * cargan moodle.html y examen.html y se fusiona con i18n (dict.es.mq y dict.en.mq), así que cpm.html no paga estos
 * bytes. tr(lang) da la función de textos que recibe core/moodle. La cabecera de las dos páginas (mq.app) va aquí; los
 * de la página del exportador (mq.page), en i18n-mqpage, que solo carga moodle.html (F5i: el examen no los usa).
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const I = isNode ? require('./i18n.js') : root.PNL.i18n;

  const es = {
    // ---------- Preguntas (XML) ----------
    root: 'Redes de proyectos',
    stage: {
      early: '1 · Tiempos tempranos', late: '2 · Tiempos tardíos', floats: '3 · Holguras', critAct: '4a · Actividades críticas',
      critPath: '4b · Caminos críticos', evEarly: '5 · Sucesos: tiempos tempranos', evLate: '6 · Sucesos: tiempos tardíos y holguras',
      stmt: '0 · Enunciado → tabla',
      minDummy: '7 · Mínimo de ficticias', succ: '8 · Sucesores de cada suceso', immPred: '9 · Precedencias inmediatas', detective: '10 · Detective',
    },
    level: { easy: 'Fácil', medium: 'Media', hard: 'Difícil' },
    stem: {
      early: 'Con esta tabla de precedencias, calcula el comienzo temprano y el fin temprano de cada actividad y la duración del proyecto.',
      late: 'Con esta tabla y sus tiempos tempranos (la duración del proyecto es {dur}), calcula el comienzo tardío y el fin tardío de cada actividad.',
      floats: 'Con esta tabla y sus tiempos, calcula la holgura total, la libre y la independiente de cada actividad.',
      floatsSf: 'Con esta tabla y sus tiempos, calcula la holgura total, la libre, la independiente y la de seguridad de cada actividad.',
      critAct: 'Con esta tabla y sus tiempos (la duración del proyecto es {dur}), marca las actividades críticas. Cada crítica marcada suma y cada actividad no crítica marcada resta.',
      critPath: 'Con esta tabla y sus tiempos (la duración del proyecto es {dur}), marca todos los caminos críticos.',
      evEarly: 'Esta es la red PERT del proyecto (actividades en los arcos), dada por sus arcos; las ficticias duran 0. Calcula el tiempo temprano de cada suceso.',
      evLate: 'Esta es la red PERT del proyecto, dada por sus arcos, con el tiempo temprano de cada suceso. Calcula el tiempo tardío y la holgura de cada suceso.',
      stmt: 'Lee el enunciado y marca las predecesoras inmediatas de cada actividad (o «ninguna» si no tiene). Una precedencia que ya se deduce de otras (redundante) no suma ni resta; una que el enunciado no da, resta.',
      minDummy: 'Con esta tabla de precedencias, ¿cuántas ficticias tiene la red PERT con el menor número de ficticias? Puedes construirla en el laboratorio con el enlace de debajo.',
      succ: 'Esta es la red PERT de la tabla construida con las reglas de los conjuntos (como en M2): cada suceso, con su número y lo que llega a él. Marca lo que sale de cada suceso (actividades y ficticias). Cada casilla bien marcada suma y cada una mal marcada resta.',
      immPred: 'Esta tabla repite algunas precedencias que otras ya implican (redundantes). Para cada actividad, marca solo sus predecesoras inmediatas. Marcar una redundante resta.',
      detAon: 'Esta es la tabla de precedencias. La red ROY que sigue (como imagen y como tabla) tiene un error. ¿Cuál?',
      detAoa: 'Esta es la tabla de precedencias. La red PERT de las reglas que sigue (como imagen y como tabla, con los sucesos numerados como en M2) tiene un error. ¿Cuál?',
    },
    col: {
      act: 'Actividad', dur: 'Duración', preds: 'Predecesoras', crit: '¿Es crítica?', arc: 'Arco', from: 'Suceso de origen',
      to: 'Suceso de destino', event: 'Suceso', slack: 'Holgura', name: 'Nombre', immPreds: 'Predecesoras inmediatas',
      arrives: 'Llega', leaves: 'Sale', node: 'Nodo', netPreds: 'Predecesoras en la red',
    },
    projectDur: 'Duración del proyecto:',
    none: '—',
    noneOpt: 'ninguna',
    dummy: '{name} (ficticia)',
    yes: 'Sí', no: 'No',
    sol: { title: 'Solución', critical: 'Actividades críticas: {acts}.', paths: 'Caminos críticos: {paths} (duración {dur}).',
      minDummy: 'La red PERT mínima tiene {n} ficticias.', minDummyOne: 'La red PERT mínima tiene 1 ficticia.', minDummyNone: 'La red PERT de esta tabla no necesita ninguna ficticia.',
      added: 'Precedencias redundantes añadidas: {list}.', det: 'El error: {text}' },
    fb: { pathCrit: 'Es un camino crítico.', pathNot: 'No es crítico: dura {len}.', detOk: 'Ese es el error.', detNo: 'No: eso está bien en la red.' },
    link: { ex: 'Abrir este ejercicio en el laboratorio', step: 'Ver la solución paso a paso', stmt: 'Abrir este enunciado en el laboratorio', stmtRoute: 'Ver la ruta paso a paso del enunciado',
      buildExam: 'Abrir este ejercicio en el laboratorio (modo Examen)', min: 'Ver la red con el mínimo de ficticias',
      work: 'Abrir esta tabla en el taller (avisa de las redundantes)', net: 'Ver la red correcta paso a paso' },
    // F3d (T012): etapas 7 a 10.
    dummiesLabel: 'Ficticias:', start: 'Inicio', end: 'Fin',
    netTitle: 'La misma red como tabla:', valuesTitle: 'Tiempos que se dan en la red:', critMarked: 'Actividades marcadas como críticas: {acts}.',
    alt: {
      aon: 'Red ROY con un error, de {n} nodos (con Inicio y Fin) y {m} arcos. La misma red está en la tabla que sigue a la imagen.',
      aoa: 'Red PERT con un error, de {n} sucesos, {m} actividades y {k} ficticias. La misma red está en la tabla que sigue a la imagen.',
    },
    opt: {
      royMissing: 'Falta el arco {a} → {b}.', royFalse: 'Sobra el arco {a} → {b}: la tabla no pone {a} antes que {b}.',
      royInverted: 'El arco {a} → {b} va al revés.', royCycle: 'El arco {a} → {b} cierra un ciclo.',
      pertFalseDummy: 'Sobra la ficticia del suceso {a} al {b}.', pertMissingDummy: 'Falta una ficticia del suceso {a} al {b}.',
      pertInvertedDummy: 'La ficticia del suceso {a} al {b} va al revés.', pertParallel: '{a} y {b} van del mismo suceso al mismo suceso: falta una ficticia.',
      calcES: 'El {f} de {a} está mal calculado.', calcLF: 'El {f} de {a} está mal calculado.', calcFloat: 'La holgura total ({f}) de {a} está mal calculada.',
      calcCrit: 'La marca de crítica de {a} está mal.', calcTE: 'El {f} del suceso {a} está mal calculado.', calcTL: 'El {f} del suceso {a} está mal calculado.',
      calcSlack: 'La holgura del suceso {a} está mal calculada.',
    },
    // F3e (T013, plan P2; tableros 100 y 105): la cabecera de moodle.html (el título es page.title).
    app: {
      docTitle: 'Bancos de preguntas para Moodle · Laboratorio de redes de proyectos',
      sub: 'Laboratorio de redes de proyectos · PERT · CPM · ROY',
      back: 'Volver al laboratorio', backShort: 'Al laboratorio',
      langEs: 'Español', langEn: 'English',
      notaEn: 'Anglosajona (ES, EF, TF…)', notaEs: 'Española (tᵢ, fᵢ, HT…)',
    },
  };

  const en = {
    root: 'Project networks',
    stage: {
      early: '1 · Early times', late: '2 · Late times', floats: '3 · Floats', critAct: '4a · Critical activities',
      critPath: '4b · Critical paths', evEarly: '5 · Events: early times', evLate: '6 · Events: late times and slack',
      stmt: '0 · Statement → table',
      minDummy: '7 · Fewest dummies', succ: '8 · What leaves each event', immPred: '9 · Immediate predecessors', detective: '10 · Detective',
    },
    level: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
    stem: {
      early: 'With this precedence table, compute the early start and the early finish of each activity and the project duration.',
      late: 'With this table and its early times (the project duration is {dur}), compute the late start and the late finish of each activity.',
      floats: 'With this table and its times, compute the total, free, and independent float of each activity.',
      floatsSf: 'With this table and its times, compute the total, free, independent, and safety float of each activity.',
      critAct: 'With this table and its times (the project duration is {dur}), check the critical activities. Each critical activity checked adds points and each non-critical one checked takes them away.',
      critPath: 'With this table and its times (the project duration is {dur}), check all the critical paths.',
      evEarly: 'This is the AOA network of the project (activities on the arcs), given by its arcs; dummies last 0. Compute the earliest time of each event.',
      evLate: 'This is the AOA network of the project, given by its arcs, with the earliest time of each event. Compute the latest time and the slack of each event.',
      stmt: 'Read the statement and check the immediate predecessors of each activity (or “none” if it has none). A precedence that already follows from others (redundant) neither adds nor subtracts; one that the statement does not give subtracts.',
      minDummy: 'For this precedence table, how many dummies does the AOA network with the fewest dummies have? You can build it in the lab with the link below.',
      succ: 'This is the AOA network of the table built with the rules of the sets (as in M2): each event, with its number and what arrives at it. Check what leaves each event (activities and dummies). Each right box adds and each wrong one subtracts.',
      immPred: 'This table repeats some precedences that others already imply (redundant ones). For each activity, check only its immediate predecessors. Checking a redundant one subtracts.',
      detAon: 'This is the precedence table. The AON network below (as an image and as a table) has one error. Which one?',
      detAoa: 'This is the precedence table. The AOA network of the rules below (as an image and as a table, with the events numbered as in M2) has one error. Which one?',
    },
    col: {
      act: 'Activity', dur: 'Duration', preds: 'Predecessors', crit: 'Critical?', arc: 'Arc', from: 'Start event',
      to: 'End event', event: 'Event', slack: 'Slack', name: 'Name', immPreds: 'Immediate predecessors',
      arrives: 'Arrives', leaves: 'Leaves', node: 'Node', netPreds: 'Predecessors in the network',
    },
    projectDur: 'Project duration:',
    none: '—',
    noneOpt: 'none',
    dummy: '{name} (dummy)',
    yes: 'Yes', no: 'No',
    sol: { title: 'Solution', critical: 'Critical activities: {acts}.', paths: 'Critical paths: {paths} (duration {dur}).',
      minDummy: 'The minimum AOA network has {n} dummies.', minDummyOne: 'The minimum AOA network has 1 dummy.', minDummyNone: 'The AOA network of this table needs no dummies.',
      added: 'Redundant precedences added: {list}.', det: 'The error: {text}' },
    fb: { pathCrit: 'It is a critical path.', pathNot: 'It is not critical: it lasts {len}.', detOk: 'That is the error.', detNo: 'No: that is right in the network.' },
    link: { ex: 'Open this exercise in the lab', step: 'See the step-by-step solution', stmt: 'Open this statement in the lab', stmtRoute: 'See the step-by-step route of the statement',
      buildExam: 'Open this exercise in the lab (Exam mode)', min: 'See the network with the fewest dummies',
      work: 'Open this table in the workshop (it flags the redundant ones)', net: 'See the correct network step by step' },
    dummiesLabel: 'Dummies:', start: 'Start', end: 'End',
    netTitle: 'The same network as a table:', valuesTitle: 'Times given in the network:', critMarked: 'Activities marked as critical: {acts}.',
    alt: {
      aon: 'AON network with one error, with {n} nodes (including Start and End) and {m} arcs. The same network is in the table after the image.',
      aoa: 'AOA network with one error, with {n} events, {m} activities, and {k} dummies. The same network is in the table after the image.',
    },
    opt: {
      royMissing: 'The arc {a} → {b} is missing.', royFalse: 'The arc {a} → {b} is false: the table does not put {a} before {b}.',
      royInverted: 'The arc {a} → {b} is reversed.', royCycle: 'The arc {a} → {b} closes a cycle.',
      pertFalseDummy: 'The dummy from event {a} to {b} should not be there.', pertMissingDummy: 'A dummy from event {a} to {b} is missing.',
      pertInvertedDummy: 'The dummy from event {a} to {b} is reversed.', pertParallel: 'Activities {a} and {b} go from the same event to the same event: a dummy is missing.',
      calcES: 'The {f} of {a} is wrongly computed.', calcLF: 'The {f} of {a} is wrongly computed.', calcFloat: 'The total float ({f}) of {a} is wrongly computed.',
      calcCrit: 'The critical mark of {a} is wrong.', calcTE: 'The {f} of event {a} is wrongly computed.', calcTL: 'The {f} of event {a} is wrongly computed.',
      calcSlack: 'The slack of event {a} is wrongly computed.',
    },
    app: {
      docTitle: 'Question banks for Moodle · Project Network Lab',
      sub: 'Project Network Lab · PERT · CPM',
      back: 'Back to the lab', backShort: 'To the lab',
      langEs: 'Español', langEn: 'English',
      notaEn: 'English (ES, EF, TF…)', notaEs: 'Spanish (tᵢ, fᵢ, HT…)',
    },
  };

  // F3e (T014; plan P9, bloque 3): los textos de las preguntas de las etapas 11 a 17. Se añaden a los de arriba.
  const es3 = {
    stage: {
      tclMoments: '11 · Medias y varianzas', tclPath: '12 · Camino crítico de las medias', tclProb: '13 · Probabilidad de un plazo',
      tclRoute: '14 · La otra ruta', mcRead: '15 · Leer una simulación', mcDisc: '16 · Discretas a mano', mcRep: '17 · Réplicas a mano',
    },
    stem: {
      tclMoments: 'Cada actividad tiene tres estimaciones de su duración, en semanas: optimista (a), más probable (m) y pesimista (b). Con las fórmulas del PERT, tₑ = (a + 4m + b) / 6 y σ² = ((b − a) / 6)². Calcula la media y la varianza de cada actividad, con dos decimales.',
      tclPath: 'Estas son la media (tₑ) y la varianza (σ²) de la duración de cada actividad, en semanas. Elige el camino crítico de las medias (si dos caminos empatan en media, el de mayor varianza) y calcula la media (μ) y la varianza (σ²) de la duración del proyecto, con dos decimales.',
      tclProb: 'En un proyecto con duraciones beta-PERT (en semanas), el camino crítico de las medias es {path}, con media μ = {mu} y varianza σ² = {var}. Con la aproximación normal (TCL) y la tabla de la normal:',
      tclRoute: 'Estas son la media (tₑ) y la varianza (σ²) de cada actividad, en semanas. El camino crítico de las medias es {path}, con μ = {mu} y σ² = {var}; con la tabla de la normal, P(T ≤ {T}) = {p}. La ruta {route} no comparte actividades con él, así que las dos duraciones son independientes. Con la aproximación normal (TCL) y la tabla:',
      mcRead: 'Una simulación de Montecarlo del proyecto (beta-PERT en todas las actividades, 10 000 réplicas) da estos gráficos. Lee en ellos:',
      mcDisc: 'Las actividades {list} tienen duración discreta: cada valor con su probabilidad, independiente de las demás. El resto tiene duración fija. Duraciones en semanas; plazo: {T} semanas. Responde con tres decimales.',
      mcRep: 'Cada fila de la segunda tabla es una réplica de Montecarlo, con la duración sorteada de cada actividad (en semanas). Escribe la duración del proyecto en cada réplica. Después estima, con tres decimales (por ejemplo, 3/8 = 0,375), la probabilidad de acabar en {T} semanas o menos y la criticidad de cada actividad (una actividad es crítica en una réplica si su holgura es 0; los empates cuentan).',
    },
    col: { durP: 'Duración (probabilidad)', run: 'Réplica', cls: 'Duración (de – a)', cum: 'Frecuencia acumulada', critIdx: 'Criticidad', crucIdx: 'Crucialidad', prob: 'Probabilidad' },
    ask: {
      path: 'Camino crítico de las medias:', mu: 'Media del proyecto, μ:', var: 'Varianza del proyecto, σ²:',
      z: 'z del plazo de {T} semanas:', p: 'P(T ≤ {T}):', zp: 'z para una probabilidad del {pct} %:', Tp: 'Plazo con esa probabilidad (semanas):',
      rMu: 'Media de la ruta {route}:', rVar: 'Varianza de la ruta:', rZ: 'z de la ruta para el plazo de {T} semanas:',
      rP: 'Probabilidad de que la ruta acabe en {T} semanas o menos:', both: 'Probabilidad de que las dos acaben en {T} semanas o menos:',
      pct: 'Percentil {p} de la duración del proyecto (semanas):', crit: 'Índice de criticidad de {a}:', mean: 'Duración media del proyecto, E[T]:',
    },
    mcq: {
      mostCrit: '¿Qué actividad es crítica en más réplicas?',
      mostCruc: '¿Qué actividad influye más en la duración del proyecto (la de más crucialidad)?',
      critLowCruc: '¿Qué actividad es crítica a menudo pero influye poco en la duración?',
      normal: 'La normal del TCL (con el camino crítico de las medias) da P(T ≤ {T}) = {pn}. Frente a la de la simulación, esa probabilidad es:',
      promise: '¿Qué plazo prometerías para cumplirlo con un 90 % de probabilidad?',
      optimistic: 'Optimista: da más probabilidad; olvida los caminos que se funden', pessimistic: 'Pesimista: da menos probabilidad', exact: 'Casi igual',
    },
    chart: {
      dist: 'Duración del proyecto en 10 000 réplicas', distDesc: 'Histograma (arriba) y función de distribución (abajo), con el plazo marcado. Sus datos están debajo, en «Los gráficos como tabla».',
      idx: 'Índices de criticidad y crucialidad', idxDesc: 'Tornado por actividad: criticidad a la izquierda y crucialidad a la derecha. Sus datos están debajo, en «Los gráficos como tabla».',
      deadline: 'Plazo = {d}', x: 'Duración del proyecto (semanas)', hist: 'Histograma', cdf: 'Función de distribución', crit: 'Criticidad', cruc: 'Crucialidad',
    },
    fold: { asTable: 'Los gráficos como tabla' },
    sol: {
      tclPath: 'Camino crítico de las medias: {path}, con μ = {mu} y σ² = {var} (se acepta ±0,01 por actividad sumada).',
      tclTie: 'Otro camino tiene la misma media: vale el de mayor varianza.',
      tclProb: 'σ = √{var} = {sd}; z = ({T} − {mu}) / {sd} = {z}; la tabla da Φ({z}) = {p} (la exacta, {pe}).',
      tclProbQ: 'Para el {pct} %, z = {zp} (interpolada, {zpe}) y el plazo es μ + zσ = {Tp} semanas.',
      tcl95: 'Con el 95 % valen z = 1,64, 1,645 o 1,65 (las tablas impresas difieren), cada una con su plazo.',
      tclRoute: 'Ruta {route}: μ = {mu}, σ² = {var} y σ = {sd}; z = ({T} − {mu}) / {sd} = {z}; la tabla da {p} (la exacta, {pe}).',
      tclBoth: 'Las dos rutas son independientes: P = {pc} × {pr} = {both}. Con solo el camino crítico se diría {pc}: la otra ruta baja la probabilidad de cumplir el plazo.',
      mcRead: 'Percentil {p}: {v} semanas (se acepta ± una clase del histograma, {w}). P(T ≤ {T}) = {pT} y la criticidad de {a} es {c} (se acepta ±0,05).',
      mcq: {
        mostCrit: 'La más crítica es {r}: su barra de criticidad es la más larga ({c}); la siguiente es la de {n2} ({c2}).',
        mostCruc: 'La que más influye es {r}: su barra de crucialidad es la más larga ({c}); la siguiente es la de {n2} ({c2}).',
        critLowCruc: 'Es {r}: es crítica a menudo (criticidad {c}), pero su crucialidad es baja ({u}): su duración varía poco o casi no mueve la del proyecto.',
        optimistic: 'La respuesta es «{o}»: la normal del TCL da P(T ≤ {T}) = {pn} y la simulación, {ps}. La normal solo mira el camino crítico de las medias; los caminos que se funden con él alargan el proyecto.',
        pessimistic: 'La respuesta es «{o}»: la normal del TCL da P(T ≤ {T}) = {pn} y la simulación, {ps}.',
        promise: 'La respuesta es {r}: para cumplir el plazo con un 90 % de probabilidad se promete el percentil 90 de la simulación, donde la función de distribución llega a 0,9.',
      },
      mcDiscDist: 'Distribución de la duración del proyecto (las combinaciones con la misma T suman su probabilidad):',
      mcDisc: 'E[T] = {mean} y P(T ≤ {T}) = {pT}.',
      crit: 'Criticidad (los empates cuentan): {list}.',
      mcRepT: 'Duración del proyecto en cada réplica: {list}.',
      mcRep: '{k} de {n} réplicas acaban en {T} semanas o menos: P ≈ {k}/{n} = {p}.',
    },
    link: { m6: 'Ver la solución en M6', m7: 'Ver la solución en M7' },
    and: '{a} y {b}',
    // F3e (T015; plan §0 y P7; análisis H4; tablero 101): las series encadenadas, un cloze con un solo proyecto.
    series: {
      cat: 'Series', name: 'Serie', part: 'Parte {name}',
      intro: 'Todas las partes de esta pregunta son sobre el mismo proyecto. Una parte no da los resultados de las anteriores: sigue con los tuyos.',
      table: 'Esta es su tabla de precedencias, con la duración de cada actividad:',
      tableTcl: 'Esta es su tabla de precedencias, con tres estimaciones de la duración de cada actividad, en semanas: optimista (a), más probable (m) y pesimista (b).',
      stmt: 'Este es su enunciado:',
      ab: 'Las duraciones del enunciado son las más probables (m). Esta tabla da la optimista (a) y la pesimista (b) de cada actividad, en semanas:',
      means: 'En las partes de tiempos, holguras, caminos y sucesos, las duraciones son las medias de la beta-PERT, tₑ = (a + 4m + b) / 6, con dos decimales.',
      withMeans: 'Con las medias tₑ como duraciones (dos decimales):',
      ask: {
        early: 'Comienzo temprano y fin temprano de cada actividad, y duración del proyecto:',
        late: 'Comienzo tardío y fin tardío de cada actividad:',
        floats: 'Holgura total, libre e independiente de cada actividad:',
        floatsSf: 'Holgura total, libre, independiente y de seguridad de cada actividad:',
        critAct: 'Marca las actividades críticas: cada no crítica marcada resta.',
        critPath: 'Marca todos los caminos críticos. Cada uno bien marcado suma y cada uno mal marcado resta:',
        evNet: 'Esta es la red PERT del proyecto (actividades en los arcos), dada por sus arcos; las ficticias duran 0.',
        evSucc: 'Usa la red PERT de la parte 8, con sus sucesos numerados como allí; las ficticias duran 0.',
        evEarly: 'Tiempo temprano de cada suceso:',
        evLate: 'Tiempo tardío y holgura de cada suceso:',
        minDummy: '¿Cuántas ficticias tiene la red PERT con el menor número de ficticias?',
        tclMoments: 'Media (tₑ) y varianza (σ²) de cada actividad, con dos decimales: tₑ = (a + 4m + b) / 6 y σ² = ((b − a) / 6)².',
        tclPath: 'Elige el camino crítico de las medias (si dos caminos empatan en media, el de mayor varianza) y calcula la media (μ) y la varianza (σ²) de la duración del proyecto, con dos decimales:',
        tclProb: 'Con la aproximación normal (TCL) del camino crítico de las medias y la tabla de la normal:',
        tclRoute: 'La ruta {route} no comparte actividades con el camino crítico de las medias, así que las dos duraciones son independientes. Con la aproximación normal (TCL) y la tabla:',
      },
      solNote: 'Un solo proyecto en todas las partes; una parte no da los resultados de la anterior.',
      solMeans: 'Los tiempos, las holguras y los sucesos van con las medias a dos decimales; con las medias exactas también se aceptan (±0,01).',
      solTcl: 'En las partes del TCL se aceptan también z, P y el plazo calculados con μ y σ² sumadas con las medias ya redondeadas.',
    },
  };
  const en3 = {
    stage: {
      tclMoments: '11 · Means and variances', tclPath: '12 · Critical path of the means', tclProb: '13 · Probability of a deadline',
      tclRoute: '14 · The other path', mcRead: '15 · Read a simulation', mcDisc: '16 · Discrete by hand', mcRep: '17 · Replications by hand',
    },
    stem: {
      tclMoments: 'Each activity has three estimates of its duration, in weeks: optimistic (a), most likely (m), and pessimistic (b). With the PERT formulas, tₑ = (a + 4m + b) / 6 and σ² = ((b − a) / 6)². Work out the mean and the variance of each activity, to two decimals.',
      tclPath: 'These are the mean (tₑ) and the variance (σ²) of the duration of each activity, in weeks. Choose the critical path of the means (if two paths tie on the mean, the one with the larger variance) and work out the mean (μ) and the variance (σ²) of the project duration, to two decimals.',
      tclProb: 'In a project with beta-PERT durations (in weeks), the critical path of the means is {path}, with mean μ = {mu} and variance σ² = {var}. With the normal approximation (CLT) and the normal table:',
      tclRoute: 'These are the mean (tₑ) and the variance (σ²) of each activity, in weeks. The critical path of the means is {path}, with μ = {mu} and σ² = {var}; with the normal table, P(T ≤ {T}) = {p}. The route {route} shares no activities with it, so the two durations are independent. With the normal approximation (CLT) and the table:',
      mcRead: 'A Monte Carlo simulation of the project (beta-PERT on every activity, 10,000 replications) gives these charts. Read on them:',
      mcDisc: 'Activities {list} have discrete durations: each value with its probability, independent of the others. The rest have fixed durations. Durations in weeks; deadline: {T} weeks. Answer to three decimals.',
      mcRep: 'Each row of the second table is a Monte Carlo replication, with the sampled duration of each activity (in weeks). Write the project duration in each replication. Then estimate, to three decimals (for example, 3/8 = 0.375), the probability of finishing in {T} weeks or less and the criticality of each activity (an activity is critical in a replication if its float is 0; ties count).',
    },
    col: { durP: 'Duration (probability)', run: 'Replication', cls: 'Duration (from – to)', cum: 'Cumulative frequency', critIdx: 'Criticality', crucIdx: 'Cruciality', prob: 'Probability' },
    ask: {
      path: 'Critical path of the means:', mu: 'Project mean, μ:', var: 'Project variance, σ²:',
      z: 'z for the deadline of {T} weeks:', p: 'P(T ≤ {T}):', zp: 'z for a probability of {pct}%:', Tp: 'Deadline with that probability (weeks):',
      rMu: 'Mean of the path {route}:', rVar: 'Variance of the path:', rZ: 'z of the path for the deadline of {T} weeks:',
      rP: 'Probability that the path finishes in {T} weeks or less:', both: 'Probability that both finish in {T} weeks or less:',
      pct: '{p}th percentile of the project duration (weeks):', crit: 'Criticality index of {a}:', mean: 'Mean project duration, E[T]:',
    },
    mcq: {
      mostCrit: 'Which activity is critical in the most replications?',
      mostCruc: 'Which activity has the most influence on the project duration (the highest cruciality)?',
      critLowCruc: 'Which activity is often critical but has little influence on the duration?',
      normal: 'The CLT normal (with the critical path of the means) gives P(T ≤ {T}) = {pn}. Compared with the simulation, that probability is:',
      promise: 'Which deadline would you promise so as to meet it with 90% probability?',
      optimistic: 'Optimistic: higher probability; it ignores merging paths', pessimistic: 'Pessimistic: lower probability', exact: 'About the same',
    },
    chart: {
      dist: 'Project duration in 10,000 replications', distDesc: 'Histogram (top) and distribution function (bottom), with the deadline marked. Their data are below, under “The charts as a table”.',
      idx: 'Criticality and cruciality indices', idxDesc: 'Tornado by activity: criticality on the left and cruciality on the right. Its data are below, under “The charts as a table”.',
      deadline: 'Deadline = {d}', x: 'Project duration (weeks)', hist: 'Histogram', cdf: 'Distribution function', crit: 'Criticality', cruc: 'Cruciality',
    },
    fold: { asTable: 'The charts as a table' },
    sol: {
      tclPath: 'Critical path of the means: {path}, with μ = {mu} and σ² = {var} (±0.01 per activity added is accepted).',
      tclTie: 'Another path has the same mean: the one with the larger variance counts.',
      tclProb: 'σ = √{var} = {sd}; z = ({T} − {mu}) / {sd} = {z}; the table gives Φ({z}) = {p} (the exact one, {pe}).',
      tclProbQ: 'For {pct}%, z = {zp} (interpolated, {zpe}) and the deadline is μ + zσ = {Tp} weeks.',
      tcl95: 'With 95%, z = 1.64, 1.645 or 1.65 are accepted (printed tables differ), each with its deadline.',
      tclRoute: 'Route {route}: μ = {mu}, σ² = {var}, and σ = {sd}; z = ({T} − {mu}) / {sd} = {z}; the table gives {p} (the exact one, {pe}).',
      tclBoth: 'The two paths are independent: P = {pc} × {pr} = {both}. With the critical path alone one would say {pc}: the other path lowers the probability of meeting the deadline.',
      mcRead: '{p}th percentile: {v} weeks (± one histogram class, {w}, is accepted). P(T ≤ {T}) = {pT} and the criticality of {a} is {c} (±0.05 is accepted).',
      mcq: {
        mostCrit: 'The most critical is {r}: its criticality bar is the longest ({c}); the next one is {n2} ({c2}).',
        mostCruc: 'The most influential is {r}: its cruciality bar is the longest ({c}); the next one is {n2} ({c2}).',
        critLowCruc: 'It is {r}: it is often critical (criticality {c}), but its cruciality is low ({u}): its duration varies little or hardly moves the project duration.',
        optimistic: 'The answer is “{o}”: the CLT normal gives P(T ≤ {T}) = {pn} and the simulation, {ps}. The normal only looks at the critical path of the means; the paths that merge with it make the project longer.',
        pessimistic: 'The answer is “{o}”: the CLT normal gives P(T ≤ {T}) = {pn} and the simulation, {ps}.',
        promise: 'The answer is {r}: for a 90% probability of meeting it you promise the 90th percentile of the simulation, where the distribution function reaches 0.9.',
      },
      mcDiscDist: 'Distribution of the project duration (the combinations with the same T add up their probabilities):',
      mcDisc: 'E[T] = {mean} and P(T ≤ {T}) = {pT}.',
      crit: 'Criticality (ties count): {list}.',
      mcRepT: 'Project duration in each replication: {list}.',
      mcRep: '{k} of {n} replications finish in {T} weeks or less: P ≈ {k}/{n} = {p}.',
    },
    link: { m6: 'See the solution in M6', m7: 'See the solution in M7' },
    and: '{a} and {b}',
    series: {
      cat: 'Series', name: 'Series', part: 'Part {name}',
      intro: 'Every part of this question is about the same project. A part does not give the results of the previous ones: carry on with yours.',
      table: 'This is its precedence table, with the duration of each activity:',
      tableTcl: 'This is its precedence table, with three estimates of the duration of each activity, in weeks: optimistic (a), most likely (m), and pessimistic (b).',
      stmt: 'This is its statement:',
      ab: 'The durations in the statement are the most likely ones (m). This table gives the optimistic (a) and the pessimistic (b) duration of each activity, in weeks:',
      means: 'In the parts on times, floats, paths, and events, the durations are the beta-PERT means, tₑ = (a + 4m + b) / 6, to two decimals.',
      withMeans: 'With the means tₑ as durations (two decimals):',
      ask: {
        early: 'Early start and early finish of each activity, and project duration:',
        late: 'Late start and late finish of each activity:',
        floats: 'Total, free, and independent float of each activity:',
        floatsSf: 'Total, free, independent, and safety float of each activity:',
        critAct: 'Check the critical activities: each non-critical one checked takes points away.',
        critPath: 'Check all the critical paths. Each right box adds and each wrong one subtracts:',
        evNet: 'This is the AOA network of the project (activities on the arcs), given by its arcs; dummies last 0.',
        evSucc: 'Use the AOA network of part 8, with its events numbered as there; dummies last 0.',
        evEarly: 'Earliest time of each event:',
        evLate: 'Latest time and slack of each event:',
        minDummy: 'How many dummies does the AOA network with the fewest dummies have?',
        tclMoments: 'Mean (tₑ) and variance (σ²) of each activity, to two decimals: tₑ = (a + 4m + b) / 6 and σ² = ((b − a) / 6)².',
        tclPath: 'Choose the critical path of the means (if two paths tie on the mean, the one with the larger variance) and work out the mean (μ) and the variance (σ²) of the project duration, to two decimals:',
        tclProb: 'With the normal approximation (CLT) of the critical path of the means and the normal table:',
        tclRoute: 'The route {route} shares no activities with the critical path of the means, so the two durations are independent. With the normal approximation (CLT) and the table:',
      },
      solNote: 'One project for every part; a part does not give the results of the previous one.',
      solMeans: 'Times, floats, and events use the means to two decimals; with the exact means they are also accepted (±0.01).',
      solTcl: 'In the CLT parts, z, P, and the deadline worked out with μ and σ² added from the rounded means are also accepted.',
    },
  };
  // Une los textos del bloque 3 con los de arriba, sin pisar ninguno.
  const merge = (to, from) => {
    for (const [k, v] of Object.entries(from)) {
      if (v && typeof v === 'object') merge(to[k] || (to[k] = {}), v);
      else if (k in to) throw new Error(`i18n-moodle: ${k} repetida`);
      else to[k] = v;
    }
  };
  // F5i (T004; spec f5i-moodle-desfases; plan P4, notas A1 y A3): las etapas 18 a 22, las de precedencias generalizadas.
  // {fs}, {ss} y {sf} son los códigos de la notación elegida (FC, CC y CF o FS, SS y SF).
  const es5 = {
    stage: { lagEarly: '18 · Desfases: tiempos tempranos', lagLate: '19 · Desfases: tiempos tardíos', lagFloats: '20 · Desfases: holguras',
      lagCrit: '21 · Desfases: actividades y relaciones críticas', lagClass: '22 · Desfases: clase de cada crítica' },
    stem: {
      lagEarly: 'Cada actividad lleva sus predecesoras con la relación y el desfase («A» sola es {fs} sin desfase; un desfase negativo es un adelanto). Con la tabla y su red ROY, calcula el comienzo temprano y el fin temprano de cada actividad y la duración del proyecto.',
      lagLate: 'Con esta tabla, su red y sus tiempos tempranos (la duración del proyecto es {dur}), calcula el comienzo tardío y el fin tardío de cada actividad.',
      lagFloats: 'Con esta tabla, su red y sus tiempos (la duración del proyecto es {dur}), calcula la holgura total y la holgura libre de cada actividad.',
      lagCrit: 'Con esta tabla, su red y sus tiempos (la duración del proyecto es {dur}), marca las actividades críticas y las relaciones críticas: las que unen dos actividades críticas y mandan.',
      lagClass: 'Con esta tabla y su red, y sabiendo cuáles son las actividades y las relaciones críticas (la duración del proyecto es {dur}), elige la clase de cada actividad crítica (Valls y Lino, 2001): qué le pasa a la duración del proyecto si la actividad se alarga o se acorta un poco.',
    },
    col: { lagLinks: 'Predecesoras y relaciones', lagCls: 'Clase', lagUp: 'Si se alarga un poco', lagDown: 'Si se acorta un poco' },
    lag: {
      critActs: 'Actividades críticas:', critRels: 'Relaciones críticas:',
      given: 'Actividades críticas: {acts}. Relaciones críticas: {rels}.',
      cls: { normal: 'normal', reverse: 'al revés', neutral: 'neutra', bicritical: 'bicrítica', incNormal: 'normal creciente', decReverse: 'al revés decreciente' },
      eff: { up: 'el proyecto se alarga', down: 'el proyecto se acorta', same: 'no cambia' },
      relName: { FS: 'fin–comienzo', SS: 'comienzo–comienzo', FF: 'fin–fin', SF: 'comienzo–fin' },
    },
    alt: { lagNet: 'Red ROY del proyecto: {n} actividades y {m} relaciones, con la relación en cada flecha. Su alternativa en texto es la tabla de datos.' },
    link: { lagEx: 'Abrir este ejercicio en «Ejercicios» (Desfases)', lagStep: 'Ver la solución paso a paso en «Desfases»' },
  };
  const en5 = {
    stage: { lagEarly: '18 · Lags: early times', lagLate: '19 · Lags: late times', lagFloats: '20 · Lags: floats',
      lagCrit: '21 · Lags: critical activities and relationships', lagClass: '22 · Lags: class of each critical activity' },
    stem: {
      lagEarly: 'Each activity lists its predecessors with the relationship and the lag (“A” alone is {fs} with no lag; a negative lag is a lead). With the table and its AON network, work out the early start and early finish of each activity and the project duration.',
      lagLate: 'With this table, its network and its early times (the project duration is {dur}), work out the late start and late finish of each activity.',
      lagFloats: 'With this table, its network and its times (the project duration is {dur}), work out the total float and the free float of each activity.',
      lagCrit: 'With this table, its network and its times (the project duration is {dur}), check the critical activities and the critical relationships: the ones that join two critical activities and govern.',
      lagClass: 'With this table and its network, and knowing the critical activities and relationships (the project duration is {dur}), choose the class of each critical activity (Valls & Lino, 2001): what happens to the project duration if the activity is lengthened or shortened a little.',
    },
    col: { lagLinks: 'Predecessors and relationships', lagCls: 'Class', lagUp: 'If it is lengthened a little', lagDown: 'If it is shortened a little' },
    lag: {
      critActs: 'Critical activities:', critRels: 'Critical relationships:',
      given: 'Critical activities: {acts}. Critical relationships: {rels}.',
      cls: { normal: 'normal', reverse: 'reverse', neutral: 'neutral', bicritical: 'bicritical', incNormal: 'increasing normal', decReverse: 'decreasing reverse' },
      eff: { up: 'the project gets longer', down: 'the project gets shorter', same: 'no change' },
      relName: { FS: 'finish-to-start', SS: 'start-to-start', FF: 'finish-to-finish', SF: 'start-to-finish' },
    },
    alt: { lagNet: 'AON network of the project: {n} activities and {m} relationships, with the relationship on each arrow. Its text alternative is the data table.' },
    link: { lagEx: 'Open this exercise in “Exercises” (Lags)', lagStep: 'See the step-by-step solution in “Lags”' },
  };
  merge(es, es3);
  merge(en, en3);
  merge(es, es5);
  merge(en, en5);

  I.dict.es.mq = es;
  I.dict.en.mq = en;
  // F3e (T013): los nombres de los idiomas se escriben igual en las dos páginas (cada uno en su lengua); T015: «Series»,
  // la categoría de las series, es la misma palabra en los dos idiomas.
  // F5i: «normal» es la misma palabra en los dos idiomas (la clase de una actividad crítica).
  for (const k of ['mq.app.langEs', 'mq.app.langEn', 'mq.series.cat', 'mq.lag.cls.normal']) if (!I.SAME_IN_BOTH.includes(k)) I.SAME_IN_BOTH.push(k);

  /** La función de textos que recibe core/moodle: tr(key, params) = i18n.t(lang, 'mq.' + key, params). */
  const tr = (lang) => (k, p) => I.t(lang, `mq.${k}`, p);
  /** Los encabezados de la notación elegida (actividades y sucesos), para ctx.labels de core/moodle. */
  const labels = (nota) => Object.assign(I.notation(nota), I.eventNotation(nota));

  const api = { tr, labels };
  root.PNL = root.PNL || {};
  root.PNL.i18nMoodle = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
