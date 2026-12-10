/*
 * portal-content — textos de la portada en español e inglés, resolución del idioma y enlaces al
 * laboratorio. Sin DOM: se prueba en Node (tests/portal.test.js). Mismo patrón que el portal del GA Lab.
 */
(function (root) {
  'use strict';

  const messages = {
    es: {
      docTitle: 'Laboratorio de redes de proyectos · Herramientas docentes',
      description: 'Laboratorio docente de redes de proyectos: de la tabla de precedencias al camino crítico con redes ROY y PERT, y del PERT de tres tiempos a Montecarlo.',
      skip: 'Ir a los módulos', brand: 'Herramientas docentes',
      modulesNav: 'Módulos', workshopNav: 'Taller', manualNav: 'Libro', aboutNav: 'Sobre el proyecto', languageLabel: 'Idioma del portal',
      eyebrow: 'Construye · Calcula · Simula', titleLine1: 'Laboratorio de', titleLine2: 'redes de proyectos.',
      lead: 'Desde la tabla de precedencias hasta el riesgo de terminar tarde. Aprende cada paso con redes ROY y PERT que se construyen y se calculan delante de ti, actividad a actividad.',
      startRoute: 'Empezar la ruta guiada', chooseModule: 'Elige un módulo', openWorkshop: 'Abrir el taller',
      heroNote: '¿Empiezas de cero? La ruta guiada sigue un único proyecto, Mecánicas del Sureste, desde la tabla hasta el camino crítico. El libro lo explica con más calma, con ejemplos resueltos y actividades.', heroBook: 'Leer el libro',
      heroCardTitle: 'Mecánicas del Sureste · red ROY', heroVisual: 'Red ROY de Mecánicas del Sureste con el camino crítico B, E, I, J, K resaltado',
      heroCardKey: 'tᵢ / d / tᵢ*', ilFloat: 'HT = 1',
      nodeStart: 'Inicio', nodeEnd: 'Fin', heroCaption: 'Camino crítico B → E → I → J → K · 13 días',
      modulesTitle: 'Ocho módulos. Del enunciado a la incertidumbre.', modulesNote: 'Abiertos · Interactivos · ES / EN',
      groupKnown: 'Del enunciado al camino crítico · duraciones conocidas', groupUncertain: 'Cuando las duraciones son inciertas',
      bookRead: 'Leer el borrador', bookCode: 'Código del libro en GitHub',
      m0Question: '¿Qué hay que hacer y en qué orden?', m0Title: 'Del enunciado a la tabla',
      m0Desc: 'Convierte un enunciado en actividades, duraciones y precedencias: paso a paso con Electrona, o practicando con los once del laboratorio o con enunciados nuevos al azar. Aprende a detectar las precedencias redundantes antes de dibujar. De M1 a M7 seguirás con otro proyecto, Mecánicas del Sureste.',
      m0Topics: 'Actividades · Precedencias · Redundancias', m0Open: 'Empezar paso a paso', m0Practice: 'Practicar con un enunciado',
      m1Question: '¿Cómo se dibuja el proyecto?', m1Title: 'Red ROY',
      m1Desc: 'Construye la red nivel a nivel a partir de la tabla, con la matriz de encadenamiento al lado y la caja de nodo que uses en clase.',
      m1Topics: 'Actividad en nodo · Niveles · Matriz · 3 formatos de caja', m1Open: 'Abrir red ROY',
      m2Question: '¿Y si las actividades van en las flechas?', m2Title: 'Red PERT y ficticias',
      m2Desc: 'Dibuja la misma tabla con actividades en arco y descubre cuándo hacen falta ficticias, con las reglas de los conjuntos: iguales, contenidos y compartidos. Después, compara siete métodos de dibujarla y ponte a prueba con el reto de ficticias.',
      m2Topics: 'Actividad en arco · Sucesos · Ficticias · ROY ⇄ PERT', m2Open: 'Abrir red PERT', m2Compare: 'Comparar métodos', m2Reto: 'Reto de ficticias',
      m3Question: '¿Cuánto dura el proyecto?', m3Title: 'Cálculo de tiempos',
      m3Desc: 'Pasadas hacia delante y hacia atrás, actividad a actividad, con la fórmula y sus números en cada paso. Predice el valor antes de verlo.',
      m3Topics: 'tᵢ · fᵢ · tᵢ* · fᵢ* · Modo predicción · ¿Y si…?', m3Open: 'Abrir cálculo de tiempos',
      m4Question: '¿Qué actividades no pueden retrasarse?', m4Title: 'Holguras y caminos críticos',
      m4Desc: 'Calcula las cuatro holguras, encuentra todos los caminos críticos y mira en el Gantt qué margen tiene cada actividad.',
      m4Topics: 'Total · Libre · Independiente · De seguridad · Gantt', m4Open: 'Abrir holguras',
      m5Question: '¿Y si no sabemos cuánto dura?', m5Title: 'PERT de tres tiempos',
      m5Desc: 'Duraciones optimista, más probable y pesimista. De dónde salen la media y la varianza de cada actividad, y qué supone la beta.',
      m5Topics: 'a · m · b · Media · Varianza', m5Open: 'Abrir tres tiempos',
      m6Question: '¿Cuánto nos fiamos de la normal?', m6Title: 'El TCL y sus trampas',
      m6Desc: 'La probabilidad de terminar a tiempo según el teorema central del límite, y por qué mirar solo el camino crítico medio subestima el riesgo.',
      m6Topics: 'Normal · Sesgo de fusión · Caminos casi críticos', m6Open: 'Explorar el TCL',
      m7Question: '¿Qué actividad importa de verdad?', m7Title: 'Montecarlo e índices',
      m7Desc: 'Simula miles de veces el proyecto y mide con qué frecuencia es crítica cada actividad y cuánto influye en la duración total.',
      m7Topics: 'Simulación · Índice de criticidad · Crucialidad', m7Open: 'Abrir Montecarlo',
      groupExt: 'Más allá de fin–comienzo · extensiones',
      gprQuestion: '¿Y si B puede empezar antes de que acabe A?', gprTitle: 'Precedencias generalizadas',
      gprDesc: 'Relaciones fin–comienzo, comienzo–comienzo, fin–fin y comienzo–fin con desfase, en la red ROY y en su red PERT con actividades partidas. Tiempos paso a paso, holguras y actividades críticas que no se comportan como siempre.',
      gprTopics: 'FC · CC · FF · CF · Desfases · Gantt · Clases de críticas', gprOpen: 'Abrir precedencias generalizadas',
      ctQuestion: '¿Cuánto cuesta acabar antes?', ctTitle: 'Coste–tiempo',
      ctDesc: 'Compresión de proyectos: qué actividades acortar para ganar cada semana al menor coste, la regla de los libros frente al óptimo exacto, y los costes indirectos, las penalizaciones y las primas con la duración de coste mínimo.',
      ctTopics: 'Pendiente · Corte mínimo · Óptimo · Coste total · Atajo', ctOpen: 'Abrir coste–tiempo',
      rsQuestion: '¿Y si no hay gente para todo a la vez?', rsTitle: 'Recursos',
      rsDesc: 'El perfil de cada recurso bajo el Gantt. Nivelar sin alargar el proyecto (a mano, con Burgess paso a paso o con el mínimo exacto del pico) y programar con recursos limitados (reglas de prioridad en serie y en paralelo, la cota de Baker y el óptimo), con la cadena crítica.',
      rsTopics: 'Perfil · Burgess · Reglas de prioridad · Baker · Cadena crítica', rsOpen: 'Abrir recursos',
      fitTitle: 'Así encajan', fitNote: 'Una misma red de M1 a M7', fitKnown: 'Duraciones conocidas', fitUncertain: 'Duraciones inciertas',
      fitTable: 'Enunciado → tabla', fitTableSub: 'M0 · precedencias', fitRoy: 'Red ROY', fitOr: 'o', fitPert: 'Red PERT',
      fitNetSub: 'M1 · M2 · dos dibujos de la misma tabla', fitTimes: 'Tiempos', fitTimesSub: 'M3 · hacia delante y hacia atrás',
      fitFloats: 'Holguras y camino crítico', fitFloatsSub: 'M4 · cuatro holguras · Gantt',
      fitNext: 'La misma red entra en la fila de abajo con duraciones aleatorias',
      fitThree: 'Tres tiempos', fitThreeSub: 'M5 · media y varianza', fitNormal: 'Aproximación normal', fitNormalSub: 'M6 · y por qué falla',
      fitMc: 'Montecarlo', fitMcSub: 'M7 · criticidad y crucialidad',
      fitExplain: 'ROY y PERT parten de la misma tabla y llegan a los mismos tiempos; cambian el dibujo y la necesidad de ficticias. El bloque de incertidumbre reutiliza la red ya construida, y el taller sirve para todos los módulos.',
      toolsTitle: 'Para todos los módulos', toolsNote: 'Tus propios proyectos y ejercicios',
      workEyebrow: 'Taller', workTitle: 'Tu propia tabla',
      workDesc: 'Escribe o pega desde una hoja de cálculo cualquier proyecto de hasta 30 actividades, o pide una tabla al azar, y resuélvelo paso a paso. El enlace guarda la tabla para compartirla.',
      workTopics: 'Predecesoras o posteriores · Tabla al azar · Enlace para compartir',
      practiceEyebrow: 'Práctica', practiceTitle: 'Ejercicios generados',
      practiceDesc: 'Proyectos nuevos de tres niveles, o con tus parámetros, que se repiten con su semilla. Calcula tiempos y holguras, construye las redes ROY y PERT, busca errores en modo detective, calcula probabilidades con el TCL, lee una simulación de Montecarlo o resuelve un proyecto con desfases, con corrección casilla a casilla y error consecuente, en modo Practicar o Examen.',
      practiceTopics: 'Generador · Semilla · Error consecuente', practiceOpen: 'Generar un ejercicio',
      moodleEyebrow: 'Profesorado', moodleTitle: 'Banco de Moodle',
      moodleDesc: 'Preguntas por etapas en Moodle XML: del enunciado a la tabla, tiempos, holguras, caminos críticos, sucesos, construcción de redes, probabilidad con el TCL, Montecarlo y desfases, en tres niveles, y series encadenadas que recorren un proyecto entero. Cada pregunta enlaza con su ejercicio y con la solución en el laboratorio.',
      moodleTopics: 'Moodle XML · Cloze · Por etapas · Series', moodleOpen: 'Para el profesorado: bancos de preguntas para Moodle',
      examEyebrow: 'Profesorado', examTitle: 'Examen imprimible',
      examDesc: 'Un examen en papel sobre un proyecto generado o sobre tu tabla propia: de la tabla a las redes ROY y PERT, tiempos, holguras, detective, probabilidad con el TCL y Montecarlo, y una parte de desfases. Con el enunciado del alumno, la solución completa y la rúbrica con el error consecuente, en varios modelos, y un QR para repasarlo en el laboratorio.',
      examTopics: 'Enunciado · Solución · Rúbrica · Tabla propia · A4 o carta', examOpen: 'Para el profesorado: examen imprimible con solución y rúbrica',
      // F6e (T1): la tarjeta y la página «Para el profesorado» (profesorado.html, con portal.js).
      teachEyebrow: 'Profesorado', teachTitle: '10 cosas que puedes hacer',
      teachDesc: 'Proyectar en clase, preparar enunciados y exámenes, bancos de Moodle, exportar las redes y más, con un enlace a cada cosa, y dos clases preparadas.',
      teachTopics: 'Proyectar · Enunciados · Exámenes · Moodle · Exportar', teachOpen: 'Para el profesorado: 10 cosas que puedes hacer',
      tDocTitle: 'Para el profesorado · Laboratorio de redes de proyectos',
      tDescription: 'Diez cosas que el profesorado puede hacer con el laboratorio de redes de proyectos, con un enlace a cada una.',
      tSkip: 'Ir a la lista', tHome: 'Portada', tTitle: 'Para el profesorado: 10 cosas que puedes hacer', tNote: 'Cada una con un enlace que la abre',
      t1Title: 'Proyectar la ruta en clase', t1Desc: '«Proyectar» amplía la red a toda la pantalla y pone la explicación del paso debajo, en grande. Las flechas avanzan; Esc sale.', t1Open: 'Abrir la ruta guiada',
      t2Title: 'Preguntar antes de enseñar', t2Desc: 'Con el modo predicción, la clase dice el resultado de cada paso antes de verlo. «¿Y si…?» cambia una duración y enseña qué cambia.', t2Open: 'Abrir con predicción',
      t3Title: 'Un enunciado tuyo, con dos enlaces', t3Desc: 'En «Del enunciado a la tabla», «Preparar un enunciado» da un enlace para el alumnado, con la tabla vacía, y otro con la solución, para proyectarla.', t3Open: 'Preparar un enunciado',
      t4Title: 'Un examen en papel', t4Desc: 'Enunciado, solución y rúbrica con el error consecuente, con varios modelos y en A4 o carta. Cada examen sale de una semilla nueva.', t4Open: 'Preparar un examen',
      t5Title: 'Bancos de preguntas para Moodle', t5Desc: 'Preguntas por etapas en Moodle XML, en tres niveles, con la retroalimentación enlazada a la solución paso a paso.', t5Open: 'Generar un banco',
      t6Title: 'Ejercicios nuevos, en práctica o en examen', t6Desc: 'Proyectos generados en tres niveles. En modo Examen no hay pistas ni solución hasta entregar; la corrección aplica el error consecuente.', t6Open: 'Generar un ejercicio',
      t7Title: 'Las redes, en tus apuntes', t7Desc: '«Exportar», junto a cada red, da el dibujo en TikZ, SVG o PNG, con la misma caja y la misma notación.', t7Open: 'Ver una red para exportar',
      t8Title: 'ROY y PERT, y siete métodos', t8Desc: '«Lado a lado» enseña las dos redes del mismo paso; «Comparar métodos» dibuja la red PERT con siete métodos de construcción.', t8Open: 'Comparar métodos',
      t9Title: 'Tu propia tabla, también desde MS Project', t9Desc: 'En el taller, escribe o pega una tabla de hasta 30 actividades, o ábrela desde MS Project o ProjectLibre (.xml), y resuélvela paso a paso.', t9Open: 'Abrir el taller',
      t10Title: 'Todo cabe en un enlace', t10Desc: 'El enlace guarda el ejercicio, el paso, las respuestas, el idioma y la notación: compartirlo es copiarlo. Todo se calcula en el navegador, sin servidor. Si editas el enlace a mano, el paso cuenta desde 0 («step=12» es el paso 13) y debe llevar rl=1 (red ROY) o rl=2 (red PERT); sin esa marca, se toma por un enlace antiguo y se lleva al paso equivalente.',
      // F6h (m13 de Fable): dos clases de 50 minutos y los errores frecuentes por módulo.
      sTitle: 'Dos clases con el laboratorio', sNote: 'Dos sesiones de 50 minutos para proyectar en el aula: la primera empieza con Electrona, para pasar del enunciado a la tabla, y desde el minuto 10 todo sigue con Mecánicas del Sureste. Cada tramo abre el paso que se proyecta; los que llevan una pregunta abren en modo predicción: la clase responde antes de ver el resultado.',
      sAsk: 'Parar y preguntar:',
      s1Eyebrow: 'Clase 1 · 50 min', s1Title: 'De la tabla a los tiempos',
      s1aDo: 'Del enunciado a la tabla (M0): leer Electrona frase a frase.', s1aAsk: '¿Qué precedencias da cada frase? En las redundantes, ¿por qué sobran?', s1aOpen: 'Abrir M0 con predicción',
      s1bDo: 'La red ROY por niveles (M1).', s1bAsk: '¿Qué actividades van en el nivel 2? ¿Y en el 3?', s1bOpen: 'Abrir el nivel 2',
      s1cDo: 'Tiempos tempranos (M3).', s1cAsk: 'En E (le preceden A y B) y en I (E, F y G): ¿cuál manda?', s1cOpen: 'Abrir los tiempos tempranos',
      s1dDo: 'Tiempos tardíos (M3).', s1dAsk: 'En B (le siguen E, F y G): ¿cuál es la más urgente?', s1dOpen: 'Abrir la pasada hacia atrás',
      s1eDo: 'Para casa: un ejercicio nuevo de nivel fácil, en el modo «Practicar».', s1eOpen: 'Abrir Ejercicios',
      s2Eyebrow: 'Clase 2 · 50 min', s2Title: 'Holguras, camino crítico y red PERT',
      s2aDo: 'Las cuatro holguras (M4), con los ejemplos de cada paso.', s2aAsk: '¿Cuánto vale la holgura libre de C? ¿Y la independiente de G? Después, pulsar G para ver su cálculo.', s2aOpen: 'Abrir M4 con predicción',
      s2bDo: 'El camino crítico.', s2bAsk: '¿Qué actividades son críticas? Antes de que se marquen.', s2bOpen: 'Abrir el camino crítico',
      s2cDo: 'La red PERT por reglas (M2): conjuntos iguales, contenidos y compartidos; después, colocar sucesos y actividades.', s2cAsk: 'En la regla de los conjuntos contenidos: ¿de dónde a dónde va cada ficticia?', s2cOpen: 'Abrir M2 con predicción',
      s2dDo: 'Los tiempos sobre los sucesos.', s2dAsk: 'Al suceso 3 le llegan A y la ficticia f1: ¿cuánto vale y por qué?', s2dOpen: 'Abrir el suceso 3',
      s2eDo: 'Para casa: el reto de ficticias de Mecánicas del Sureste.', s2eOpen: 'Abrir el reto',
      eTitle: 'Errores frecuentes, por módulo', eNote: 'Lo que suele fallar y dónde lo enseña el laboratorio',
      e1Mod: 'M0 · Del enunciado a la tabla', e1Desc: 'Apuntar una precedencia que ya implican otras (redundante), o leer «después de» al revés. Se ve en la corrección de M0.',
      e2Mod: 'M1 · Red ROY', e2Desc: 'Poner una actividad en un nivel antes de que estén colocadas todas sus predecesoras. Se ve en la predicción de los niveles.',
      e3Mod: 'M3 · Tiempos', e3Desc: 'Tomar la predecesora que termina antes en vez de la que termina más tarde, o sumar o restar 1 de más. El diagnóstico de la predicción los nombra.',
      e4Mod: 'M4 · Holguras', e4Desc: 'Dar la holgura total cuando se pide la libre, dejar negativa la independiente u olvidar restar la duración. El diagnóstico de cada holgura los nombra.',
      e5Mod: 'M2 · Red PERT', e5Desc: 'Poner ficticias que sobran o dejar sin unir dos actividades que se preceden. Se ve en el reto de ficticias y en el comparador.',
      e6Mod: 'M2 · Tiempos de los sucesos', e6Desc: 'Olvidar la duración de la actividad que llega, o tomar el mínimo hacia delante. El diagnóstico de la predicción los nombra.',
      learnEyebrow: 'En clase o por tu cuenta', learnTitle: 'Aprende haciendo.',
      learnLead: 'Todos los módulos comparten la misma forma de trabajar. Elige un ejemplo y sigue cada decisión del cálculo.',
      featStepTitle: 'Sigue cada paso', featStepDesc: 'Cada valor aparece con su explicación, su fórmula y la línea del pseudocódigo que lo calcula.',
      featPredictTitle: 'Predice el resultado', featPredictDesc: 'Escribe el valor antes de verlo y comprueba tu respuesta en el modo predicción.',
      featWhatIfTitle: 'Pregunta «¿y si…?»', featWhatIfDesc: 'Cambia una duración y mira qué tiempos, holguras y caminos críticos se mueven.',
      featNotationTitle: 'Usa tu notación', featNotationDesc: 'Español o inglés, siglas anglosajonas o españolas y la caja de nodo que uses en clase.',
      // F6n: el capítulo del libro de cada tarjeta y de la página del profesorado.
      bookCh2: 'En el libro: cap. 2', bookCh3: 'En el libro: cap. 3', bookCh4: 'En el libro: cap. 4', bookCh5: 'En el libro: cap. 5', bookCh6: 'En el libro: cap. 6', bookCh7: 'En el libro: cap. 7', bookCh8: 'En el libro: cap. 8', bookCh9: 'En el libro: cap. 9', bookCh11: 'En el libro: cap. 11', bookCh12: 'En el libro: cap. 12', bookCh13: 'En el libro: cap. 13', bookCh16: 'En el libro: cap. 16', bookCh17: 'En el libro: cap. 17', bookCh18: 'En el libro: cap. 18', bookCh19: 'En el libro: cap. 19', bookCh15to20: 'En el libro: caps. 15 a 20',
      tBook: 'El libro lo explica con calma en su segunda parte: del recorrido por el portal (cap. 15) a preparar una asignatura (cap. 20)',
      bookCoverAlt: 'Portada del libro Proyectos a la vista',
      manualEyebrow: 'El libro · versión 0.8, borrador completo en revisión', manualTitle: 'Proyectos a la vista, el libro del laboratorio',
      manualDesc: 'Teoría, ejemplos resueltos y actividades para hacer en el laboratorio, con la red de la ruta guiada como hilo conductor. Los 20 capítulos están ya en borrador, en español y en inglés.',
      manualTopics: 'Explicaciones · Ejemplos resueltos · Actividades',
      aboutEyebrow: 'Herramientas docentes abiertas', aboutTitle: 'Para enseñar y aprender.',
      aboutLead: 'Este portal reúne los módulos de redes de proyectos para cursos de organización y dirección de proyectos en ingeniería, en grado y en máster.',
      siblingText: 'Es hermano del', siblingLink: 'Laboratorio de algoritmos genéticos',
      creditsScope: 'Equipo del laboratorio de redes de proyectos',
      creditsLinks: 'Los nombres enlazan a páginas personales o perfiles académicos, e «iD», a su registro ORCID.',
      correspondingAuthor: 'Autor de correspondencia', licenses: 'Código MIT · contenido docente CC BY 4.0.',
      feedbackText: '¿Has visto un error o tienes una sugerencia?', feedbackLink: 'Coméntalo en GitHub',
      feedbackAuthors: 'sin GitHub, escribe a los autores desde sus páginas, enlazadas arriba.',
      statsNote: 'Para saber si este material resulta útil, la portada cuenta las páginas vistas con GoatCounter, sin cookies y sin identificar a los visitantes. El laboratorio no cuenta nada.',
      statsLink: 'Estadísticas públicas', visits: 'Páginas vistas: {n}',
      institutions: 'Instituciones participantes',
      gooniesAlt: 'Los Goonies (Group Of OrganizatioN and Industrial ENgineering and Simulation), grupo de investigación de la Universidad de Burgos',
      footerText: 'Laboratorio de redes de proyectos · Herramientas docentes abiertas · v0.1.0', backTop: 'Volver arriba',
    },
    en: {
      docTitle: 'Project Network Lab · Teaching tools',
      description: 'A teaching lab for project networks: from the precedence table to the critical path with activity-on-node and activity-on-arrow networks, and from three-point PERT to Monte Carlo.',
      skip: 'Skip to the modules', brand: 'Teaching tools',
      modulesNav: 'Modules', workshopNav: 'Workshop', manualNav: 'Book', aboutNav: 'About', languageLabel: 'Portal language',
      eyebrow: 'Build · Compute · Simulate', titleLine1: 'Project', titleLine2: 'Network Lab.',
      lead: 'From the precedence table to the risk of finishing late. Learn every step with activity-on-node and activity-on-arrow networks that are built and solved in front of you, one activity at a time.',
      startRoute: 'Start the guided tour', chooseModule: 'Choose a module', openWorkshop: 'Open the workshop',
      heroNote: 'New to the topic? The guided tour follows a single project, Mecánicas del Sureste, from the table to the critical path. The book explains it at a slower pace, with worked examples and activities.', heroBook: 'Read the book',
      heroCardTitle: 'Mecánicas del Sureste · activity on node', heroVisual: 'Activity-on-node network of Mecánicas del Sureste with the critical path B, E, I, J, K highlighted',
      heroCardKey: 'ES / d / LS', ilFloat: 'TF = 1',
      nodeStart: 'Start', nodeEnd: 'End', heroCaption: 'Critical path B → E → I → J → K · 13 days',
      modulesTitle: 'Eight modules. From the statement to uncertainty.', modulesNote: 'Open · Interactive · ES / EN',
      groupKnown: 'From the problem statement to the critical path · known durations', groupUncertain: 'When durations are uncertain',
      bookRead: 'Read the draft', bookCode: 'Book source on GitHub',
      m0Question: 'What has to be done, and in what order?', m0Title: 'From statement to table',
      m0Desc: 'Turn a problem statement into activities, durations, and precedences: step by step with Electrona, or practicing with the lab’s eleven or with new random statements. Learn to spot redundant precedences before drawing. From M1 to M7 you will carry on with another project, Mecánicas del Sureste.',
      m0Topics: 'Activities · Precedences · Redundancies', m0Open: 'Start step by step', m0Practice: 'Practice with a statement',
      m1Question: 'How is the project drawn?', m1Title: 'Activity-on-node network',
      m1Desc: 'Build the network level by level from the table, with the precedence matrix alongside and the node box you use in class.',
      m1Topics: 'Activity on node · Levels · Matrix · 3 node boxes', m1Open: 'Open activity on node',
      m2Question: 'What if activities sit on the arrows?', m2Title: 'Activity-on-arrow network and dummies',
      m2Desc: 'Draw the same table with activities on arrows and find out when dummy activities are needed, using the set rules: equal, contained, and shared. Then compare seven ways of drawing it and test yourself with the dummy challenge.',
      m2Topics: 'Activity on arrow · Events · Dummies · AON ⇄ AOA', m2Open: 'Open activity on arrow', m2Compare: 'Compare methods', m2Reto: 'Dummy challenge',
      m3Question: 'How long does the project take?', m3Title: 'Computing times',
      m3Desc: 'Forward and backward passes, one activity at a time, with the formula and its numbers at every step. Predict each value before you see it.',
      m3Topics: 'ES · EF · LS · LF · Prediction mode · What if…?', m3Open: 'Open computing times',
      m4Question: 'Which activities cannot be delayed?', m4Title: 'Float and critical paths',
      m4Desc: 'Compute the four floats, find every critical path, and see in the Gantt chart how much float each activity has.',
      m4Topics: 'Total · Free · Independent · Safety · Gantt', m4Open: 'Open floats',
      m5Question: 'What if we do not know how long it takes?', m5Title: 'Three-point PERT',
      m5Desc: 'Optimistic, most likely, and pessimistic durations. Where each activity’s mean and variance come from, and what the beta assumption implies.',
      m5Topics: 'a · m · b · Mean · Variance', m5Open: 'Open three-point estimates',
      m6Question: 'How far can we trust the normal?', m6Title: 'The CLT and its pitfalls',
      m6Desc: 'The probability of finishing on time according to the central limit theorem, and why looking only at the mean critical path underestimates the risk.',
      m6Topics: 'Normal · Merge bias · Near-critical paths', m6Open: 'Explore the CLT',
      m7Question: 'Which activity really matters?', m7Title: 'Monte Carlo and indices',
      m7Desc: 'Simulate the project thousands of times and measure how often each activity is critical and how much it drives the total duration.',
      m7Topics: 'Simulation · Criticality index · Cruciality', m7Open: 'Open Monte Carlo',
      groupExt: 'Beyond finish-to-start · extensions',
      gprQuestion: 'What if B can start before A finishes?', gprTitle: 'Generalized precedences',
      gprDesc: 'Finish-to-start, start-to-start, finish-to-finish, and start-to-finish relationships with lags, in the AON network and its AOA network with split activities. Step-by-step times, floats, and critical activities that do not behave as usual.',
      gprTopics: 'FS · SS · FF · SF · Lags · Gantt · Critical classes', gprOpen: 'Open generalized precedences',
      ctQuestion: 'How much does finishing earlier cost?', ctTitle: 'Time–cost',
      ctDesc: 'Project crashing: which activities to shorten to gain each week at the lowest cost, the textbook rule against the exact optimum, and indirect costs, penalties, and bonuses with the minimum-cost duration.',
      ctTopics: 'Slope · Minimum cut · Optimum · Total cost · Shortcut', ctOpen: 'Open time–cost',
      rsQuestion: 'What if there are not enough people for everything at once?', rsTitle: 'Resources',
      rsDesc: 'Each resource’s profile under the Gantt chart. Smooth it without lengthening the project (by hand, with Burgess step by step, or with the exact minimum peak) and schedule with limited resources (serial and parallel priority rules, Baker’s bound, and the optimum), with the critical chain.',
      rsTopics: 'Profile · Burgess · Priority rules · Baker · Critical chain', rsOpen: 'Open resources',
      fitTitle: 'How they fit together', fitNote: 'One network from M1 to M7', fitKnown: 'Known durations', fitUncertain: 'Uncertain durations',
      fitTable: 'Statement → table', fitTableSub: 'M0 · precedences', fitRoy: 'Activity on node', fitOr: 'or', fitPert: 'Activity on arrow',
      fitNetSub: 'M1 · M2 · two drawings of the same table', fitTimes: 'Times', fitTimesSub: 'M3 · forward and backward',
      fitFloats: 'Floats and critical path', fitFloatsSub: 'M4 · four floats · Gantt',
      fitNext: 'The same network enters the row below with random durations',
      fitThree: 'Three-point estimates', fitThreeSub: 'M5 · mean and variance', fitNormal: 'Normal approximation', fitNormalSub: 'M6 · and why it fails',
      fitMc: 'Monte Carlo', fitMcSub: 'M7 · criticality and cruciality',
      fitExplain: 'Activity-on-node and activity-on-arrow networks start from the same table and reach the same times; what changes is the drawing and the need for dummies. The uncertainty block reuses the network already built, and the workshop works with every module.',
      toolsTitle: 'For every module', toolsNote: 'Your own projects and exercises',
      workEyebrow: 'Workshop', workTitle: 'Your own table',
      workDesc: 'Type or paste from a spreadsheet any project with up to 30 activities, or ask for a random table, and solve it step by step. The link keeps the table so you can share it.',
      workTopics: 'Predecessors or successors · Random table · Shareable link',
      practiceEyebrow: 'Practice', practiceTitle: 'Generated exercises',
      practiceDesc: 'New projects at three levels, or with your own parameters, that a seed reproduces. Work out times and floats, build the AON and AOA networks, hunt for errors in detective mode, compute probabilities with the CLT, read a Monte Carlo simulation, or solve a project with lags, with a cell-by-cell correction and errors carried forward, in Practice or Exam mode.',
      practiceTopics: 'Generator · Seed · Errors carried forward', practiceOpen: 'Generate an exercise',
      moodleEyebrow: 'For teachers', moodleTitle: 'Moodle question bank',
      moodleDesc: 'Stage-by-stage questions in Moodle XML: from statement to table, times, floats, critical paths, events, building networks, probability with the CLT, Monte Carlo, and lags, at three levels, and chained series that walk through a whole project. Each question links to its exercise and to the solution in the lab.',
      moodleTopics: 'Moodle XML · Cloze · By stage · Series', moodleOpen: 'For teachers: question banks for Moodle',
      examEyebrow: 'For teachers', examTitle: 'Printable exam',
      examDesc: 'A paper exam on a generated project or on your own table: from the table to the AON and AOA networks, times, floats, detective, probability with the CLT and Monte Carlo, and a part on lags. With the student’s statement, the full solution, and the marking guide with errors carried forward, in several forms, and a QR code to review it in the lab.',
      examTopics: 'Statement · Solution · Marking guide · Your own table · A4 or Letter', examOpen: 'For teachers: printable exam with solution and marking guide',
      teachEyebrow: 'For teachers', teachTitle: '10 things you can do',
      teachDesc: 'Presenting in class, preparing statements and exams, Moodle banks, exporting the networks, and more, with a link to each, and two ready-made classes.',
      teachTopics: 'Presenting · Statements · Exams · Moodle · Export', teachOpen: 'For teachers: 10 things you can do',
      tDocTitle: 'For teachers · Project Network Lab',
      tDescription: 'Ten things instructors can do with the project network lab, with a link to each.',
      tSkip: 'Skip to the list', tHome: 'Home', tTitle: 'For teachers: 10 things you can do', tNote: 'Each one with a link that opens it',
      t1Title: 'Present the guided tour in class', t1Desc: '“Present” enlarges the network to the whole screen and puts the step’s explanation below it, in large type. The arrow keys move on; Esc exits.', t1Open: 'Open the guided tour',
      t2Title: 'Ask before you show', t2Desc: 'With prediction mode, the class gives each step’s result before seeing it. “What if…?” changes a duration and shows what changes.', t2Open: 'Open with prediction',
      t3Title: 'Your own statement, with two links', t3Desc: 'In “From statement to table”, “Prepare a statement” gives a link for students, with an empty table, and another with the solution, to show on the screen.', t3Open: 'Prepare a statement',
      t4Title: 'A paper exam', t4Desc: 'Statement, solution, and marking guide with errors carried forward, with several forms, on A4 or Letter. Each exam comes from a new seed.', t4Open: 'Prepare an exam',
      t5Title: 'Question banks for Moodle', t5Desc: 'Step-by-step questions in Moodle XML, at three levels, with feedback linked to the step-by-step solution.', t5Open: 'Generate a bank',
      t6Title: 'New exercises, for practice or as a test', t6Desc: 'Generated projects at three levels. In Exam mode there are no hints or solution until you hand it in; grading allows for errors carried forward.', t6Open: 'Generate an exercise',
      t7Title: 'The networks, in your notes', t7Desc: '“Export”, next to each network, gives the drawing in TikZ, SVG, or PNG, with the same box and the same notation.', t7Open: 'See a network to export',
      t8Title: 'AON and AOA, and seven methods', t8Desc: '“Side by side” shows both networks at the same step; “Compare methods” draws the AOA network with seven construction methods.', t8Open: 'Compare methods',
      t9Title: 'Your own table, also from MS Project', t9Desc: 'In the workshop, type or paste a table of up to 30 activities, or open it from MS Project or ProjectLibre (.xml), and solve it step by step.', t9Open: 'Open the workshop',
      t10Title: 'Everything fits in a link', t10Desc: 'The link stores the exercise, the step, the answers, the language, and the notation: sharing it is copying it. Everything is computed in the browser, with no server. If you edit the link by hand, the step counts from 0 (“step=12” is step 13) and must carry rl=1 (activity-on-node) or rl=2 (activity-on-arrow); without it, it is taken as an old link and moved to the equivalent step.',
      // F6h (m13 de Fable): dos clases de 50 minutos y los errores frecuentes por módulo.
      sTitle: 'Two classes with the lab', sNote: 'Two 50-minute sessions to project in the classroom: the first opens with Electrona, to go from statement to table, and from minute 10 everything uses Mecánicas del Sureste. Each segment opens the step to project; those with a question open in prediction mode: the class answers before seeing the result.',
      sAsk: 'Stop and ask:',
      s1Eyebrow: 'Class 1 · 50 min', s1Title: 'From the table to the times',
      s1aDo: 'From statement to table (M0): read Electrona sentence by sentence.', s1aAsk: 'Which precedences does each sentence give? Why are the redundant ones not needed?', s1aOpen: 'Open M0 with prediction',
      s1bDo: 'The activity-on-node network by levels (M1).', s1bAsk: 'Which activities go on level 2? And on level 3?', s1bOpen: 'Open level 2',
      s1cDo: 'Early times (M3).', s1cAsk: 'At E (preceded by A and B) and at I (by E, F, and G): which one decides?', s1cOpen: 'Open the early times',
      s1dDo: 'Late times (M3).', s1dAsk: 'At B (followed by E, F, and G): which one is the most urgent?', s1dOpen: 'Open the backward pass',
      s1eDo: 'Homework: a new easy exercise, in “Practice” mode.', s1eOpen: 'Open Exercises',
      s2Eyebrow: 'Class 2 · 50 min', s2Title: 'Floats, critical path, and activity-on-arrow network',
      s2aDo: 'The four floats (M4), with the examples in each step.', s2aAsk: 'What is the free float of C? And the independent float of G? Then click G to see its calculation.', s2aOpen: 'Open M4 with prediction',
      s2bDo: 'The critical path.', s2bAsk: 'Which activities are critical? Before they are highlighted.', s2bOpen: 'Open the critical path',
      s2cDo: 'The activity-on-arrow network by rules (M2): equal, contained, and shared sets; then placing events and activities.', s2cAsk: 'In the contained-sets rule: where does each dummy go from and to?', s2cOpen: 'Open M2 with prediction',
      s2dDo: 'Times on the events.', s2dAsk: 'Activity A and dummy f1 reach event 3: what is its value, and why?', s2dOpen: 'Open event 3',
      s2eDo: 'Homework: the Mecánicas del Sureste dummy challenge.', s2eOpen: 'Open the challenge',
      eTitle: 'Common mistakes, by module', eNote: 'What usually goes wrong and where the lab shows it',
      e1Mod: 'M0 · From statement to table', e1Desc: 'Writing down a precedence that others already imply (redundant), or reading “after” the wrong way around. M0’s check shows it.',
      e2Mod: 'M1 · Activity-on-node network', e2Desc: 'Placing an activity on a level before all its predecessors are placed. The level prediction shows it.',
      e3Mod: 'M3 · Times', e3Desc: 'Taking the predecessor that finishes first instead of the one that finishes last, or adding or subtracting an extra 1. The prediction feedback names them.',
      e4Mod: 'M4 · Floats', e4Desc: 'Giving the total float when the free float is asked, leaving the independent float negative, or forgetting to subtract the duration. The feedback on each float names them.',
      e5Mod: 'M2 · Activity-on-arrow network', e5Desc: 'Adding dummies that are not needed, or leaving unconnected two activities that precede each other. The dummy challenge and the method comparison show it.',
      e6Mod: 'M2 · Event times', e6Desc: 'Forgetting the duration of the incoming activity, or taking the minimum in the forward pass. The prediction feedback names them.',
      learnEyebrow: 'In class or on your own', learnTitle: 'Learn by doing.',
      learnLead: 'Every module works the same way. Pick an example and follow each decision of the calculation.',
      featStepTitle: 'Follow every step', featStepDesc: 'Each value appears with its explanation, its formula, and the line of pseudocode that computes it.',
      featPredictTitle: 'Predict the result', featPredictDesc: 'Type the value before you see it and check your answer in prediction mode.',
      featWhatIfTitle: 'Ask “what if…?”', featWhatIfDesc: 'Change a duration and see which times, floats, and critical paths move.',
      featNotationTitle: 'Use your notation', featNotationDesc: 'Spanish or English, English or Spanish abbreviations, and the node box you use in class.',
      // F6n: the book chapter of each card and of the teachers’ page.
      bookCh2: 'In the book: ch. 2', bookCh3: 'In the book: ch. 3', bookCh4: 'In the book: ch. 4', bookCh5: 'In the book: ch. 5', bookCh6: 'In the book: ch. 6', bookCh7: 'In the book: ch. 7', bookCh8: 'In the book: ch. 8', bookCh9: 'In the book: ch. 9', bookCh11: 'In the book: ch. 11', bookCh12: 'In the book: ch. 12', bookCh13: 'In the book: ch. 13', bookCh16: 'In the book: ch. 16', bookCh17: 'In the book: ch. 17', bookCh18: 'In the book: ch. 18', bookCh19: 'In the book: ch. 19', bookCh15to20: 'In the book: chs. 15 to 20',
      tBook: 'The book explains it at length in its second part: from the tour of the portal (ch. 15) to planning a course (ch. 20)',
      bookCoverAlt: 'Cover of the book Projects Made Visible',
      manualEyebrow: 'The book · version 0.8, complete draft under review', manualTitle: 'Projects Made Visible, the lab’s companion book',
      manualDesc: 'Theory, worked examples, and activities to do in the lab, with the guided-tour network as the common thread. All 20 chapters are already drafted, in English and in Spanish.',
      manualTopics: 'Explanations · Worked examples · Activities',
      aboutEyebrow: 'Open teaching tools', aboutTitle: 'For teaching and learning.',
      aboutLead: 'This portal brings together the project network modules for engineering courses in project organization and management, at undergraduate and master’s level.',
      siblingText: 'It is a sibling of the', siblingLink: 'Genetic Algorithms Lab',
      creditsScope: 'Project Network Lab team',
      creditsLinks: 'Names link to personal pages or academic profiles, and “iD” to their ORCID record.',
      correspondingAuthor: 'Corresponding author', licenses: 'Code MIT · teaching content CC BY 4.0.',
      feedbackText: 'Found a mistake or have a suggestion?', feedbackLink: 'Tell us on GitHub',
      feedbackAuthors: 'without GitHub, write to the authors from their pages, linked above.',
      statsNote: 'To know whether this material is useful, the portal counts page views with GoatCounter, without cookies and without identifying visitors. The lab itself counts nothing.',
      statsLink: 'Public statistics', visits: 'Page views: {n}',
      institutions: 'Participating institutions',
      gooniesAlt: 'Los Goonies (Group Of OrganizatioN and Industrial ENgineering and Simulation), research group at the Universidad de Burgos',
      footerText: 'Project Network Lab · Open teaching tools · v0.1.0', backTop: 'Back to top',
    },
  };

  const LANGS = ['es', 'en'];

  // Un enlace compartido manda sobre la preferencia guardada; después, el idioma del navegador; si no, español.
  function resolveLanguage(search, saved, browser) {
    const q = new URLSearchParams(search || '').get('lang');
    if (LANGS.includes(q)) return q;
    if (LANGS.includes(saved)) return saved;
    return String(browser || '').toLowerCase().startsWith('en') ? 'en' : 'es';
  }

  // Puntos de entrada en el laboratorio. Los pasos son los de la traza del Ejercicio 6:
  // 0 = tabla, 1 = construcción de la red, 2 = primera actividad hacia delante, 26 = primera holgura.
  // M2 abre el paso 0 de la traza de la red PERT (tabla de posteriores), con graph=aoa (F2a, AC14); sus otros
  // dos enlaces, el comparador de métodos (F2b, T024) y el reto de ficticias (T026). «Ejercicios» (F3a, T017) abre sin
  // semilla: la elige la interfaz al abrir.
  const TARGETS = {
    m0: 'v=m0&st=ej5&mm=route', m0p: 'v=m0&st=ej5', route: 'v=route&ex=ej6&step=0', m1: 'v=route&ex=ej6&step=1&rl=1', m2: 'v=route&ex=ej6&step=0&graph=aoa', cmp: 'v=route&ex=tipo&step=0&graph=aoa&view=cmp', reto: 'v=route&ex=ej6&step=0&graph=aoa&view=reto', m3: 'v=route&ex=ej6&step=7&rl=1',
    m4: 'v=route&ex=ej6&step=31&rl=1', m5: 'v=unc&um=m5', m6: 'v=unc&um=m6', m7: 'v=unc&um=m7', gpr: 'v=gpr', ct: 'v=ct', rs: 'v=rs', work: 'v=work', ex: 'v=ex', moodle: 'v=moodle', exam: '',
    // F6e (T1): la página del profesorado y sus enlaces al laboratorio (sin nota: la del idioma).
    teach: '', home: '', tPred: 'v=route&ex=ej6&step=7&rl=1&pred=1', tPrep: 'v=m0&st=ej5&mm=prepare', tExport: 'v=route&ex=ej6&step=36&rl=1',
    // F6h: los tramos de las dos clases (los demás, s1m3 = tPred y s2reto = reto, ya estaban).
    s1m0: 'v=m0&st=ej5&mm=route&pred=1', s1m1: 'v=route&ex=ej6&step=2&rl=1&pred=1', s1back: 'v=route&ex=ej6&step=19&rl=1&pred=1', s1ex: 'v=ex&lv=easy',
    s2m4: 'v=route&ex=ej6&step=31&rl=1&pred=1', s2crit: 'v=route&ex=ej6&step=35&rl=1&pred=1', s2m2: 'v=route&ex=ej6&step=0&graph=aoa&pred=1',
    s2pt: 'v=route&ex=ej6&step=9&graph=aoa&rl=2&pred=1',
  };
  // F3e (T017, P2) y F3f (T016, P5): el exportador y el examen imprimible tienen su página; examen.html solo necesita el idioma.
  const PAGES = { moodle: 'moodle.html', exam: 'examen.html', teach: 'profesorado.html', home: 'index.html' };
  // La página del profesorado, como la portada, lee el idioma de la consulta (?lang=).
  const QUERY = { teach: true, home: true };

  // T056 (11): si la portada o profesorado.html se abren con ?nota=en|es, sus enlaces la llevan; sin ella, no llevan nota
  // y el laboratorio abre la del idioma (F6d).
  const NOTAS = ['en', 'es'];
  function resolveNota(search) {
    const q = new URLSearchParams(search || '').get('nota');
    return NOTAS.includes(q) ? q : null;
  }
  function labHref(target, lang, nota) {
    if (!Object.prototype.hasOwnProperty.call(TARGETS, target)) throw new Error('unknown target: ' + target);
    if (!LANGS.includes(lang)) throw new Error('unknown language: ' + lang);
    const n = NOTAS.includes(nota) ? `nota=${nota}` : '';
    if (QUERY[target]) return `${PAGES[target]}?${[`lang=${lang}`, n].filter(Boolean).join('&')}`;
    return `${PAGES[target] || 'cpm.html'}#${[TARGETS[target], `lang=${lang}`, n].filter(Boolean).join('&')}`;
  }

  // T6 (traducción): el libro tiene edición inglesa en /en/, con los mismos archivos y las mismas anclas. Los enlaces al libro
  // que trae el HTML (los de la edición española) pasan a ella en inglés, y vuelven en español; el código en GitHub no cambia.
  const BOOK = 'https://josemagalan.github.io/project-network-lab-book/';
  const BOOK_COVER = { es: 'img/libro-portada.svg', en: 'img/libro-portada-en.svg' };
  function bookHref(href, lang) {
    const s = String(href);
    if (!s.startsWith(BOOK)) return s;
    const rest = s.slice(BOOK.length).replace(/^en\//, '');
    return lang === 'en' ? `${BOOK}en/${rest}` : `${BOOK}${rest}`;
  }

  // Contador de la portada (constitución v2.1.0): GoatCounter cuenta las vistas de la ruta de la portada (portal.js añade el
  // guion con la ruta en data-goatcounter-settings) y su contador público da el total de esa ruta.
  // F6g (G4): el contador solo en el dominio publicado (host): en local, desde file:// o en una copia, ni se cuenta ni se lee.
  const COUNTER = { path: '/project-network-lab/', url: 'https://josemagalan.goatcounter.com/counter/%2Fproject-network-lab%2F.json',
    host: 'josemagalan.github.io', script: 'https://gc.zgo.at/count.js', endpoint: 'https://josemagalan.goatcounter.com/count' };

  // El total llega como texto con separadores en inglés («1,234»): se lee como número y se escribe en el idioma de la portada.
  function visitsText(lang, raw) {
    const digits = String(raw == null ? '' : raw).replace(/[^\d]/g, '');
    if (!digits || !LANGS.includes(lang)) return null;
    const n = lang === 'en' ? Number(digits).toLocaleString('en-GB') : String(Number(digits)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');   // F6r: «10 000»; también «1 234», como el libro
    return messages[lang].visits.replace('{n}', n);
  }

  const api = { messages, resolveLanguage, resolveNota, labHref, TARGETS, LANGS, COUNTER, visitsText, BOOK, BOOK_COVER, bookHref };
  root.PNLPortal = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
