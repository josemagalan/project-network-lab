/*
 * i18n-mqpage — textos de la página del exportador de Moodle (mq.page), en español e inglés. Estaban en
 * i18n-moodle; F5i (T008) los separa porque solo los usa moodle.html, y examen.html, que carga i18n-moodle para los
 * textos de las preguntas y la cabecera (mq.app), no tiene por qué pagarlos (principio 27: 1 MB por vista). Se carga
 * después de i18n-moodle y añade sus claves a dict.es.mq y dict.en.mq sin pisar ninguna.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const I = isNode ? require('./i18n.js') : root.PNL.i18n;
  if (isNode) require('./i18n-moodle.js');

  // ---------- Vista del exportador (F3b) ----------
  const es = {
    page: {
      title: 'Bancos de preguntas para Moodle',
      lead: 'Genera preguntas con el mismo núcleo que el laboratorio y descárgalas en formato Moodle XML para importarlas en el banco de preguntas de tu curso. Las preguntas van por etapas: la 0 pide pasar un enunciado a la tabla y, en las de cálculo, cada una da como datos los resultados correctos de la anterior, así que un error no se arrastra de una pregunta a otra. En la retroalimentación, cada pregunta enlaza con su ejercicio o su enunciado en el laboratorio y con la solución paso a paso.',
      stagesTitle: 'Etapas',
      stagesHint: 'Una categoría por etapa y nivel. Las preguntas 4a y 4b dan los cuatro tiempos de cada actividad, sin las holguras.',
      sf: 'Pedir también la holgura de seguridad en la etapa 3',
      levelsTitle: 'Niveles',
      levelHint: {
        easy: '6 o 7 actividades, 1,2 predecesoras por actividad de media al sortear la tabla, 0 o 1 ficticias, 1 camino crítico y duraciones de 1 a 9.',
        medium: '9 o 10 actividades, 1,6 predecesoras por actividad de media al sortear la tabla, de 2 a 3 ficticias, 1 o 2 caminos críticos y duraciones de 1 a 12.',
        hard: 'De 12 a 14 actividades, 2 predecesoras por actividad de media al sortear la tabla, de 3 a 5 ficticias, 2 o 3 caminos críticos y duraciones de 1 a 15.',
      },
      sizeTitle: 'Tamaño',
      count: 'Ejemplares por categoría',
      countHint: 'De 1 a 50.',
      summary: 'Se generarán {q} preguntas en {c} categorías.',
      summaryOneCat: 'Se generarán {q} preguntas en una categoría.',
      summaryOne: 'Se generará 1 pregunta en una categoría.',
      nothing: 'Elige al menos una etapa y un nivel.',
      download: 'Descargar banco (Moodle XML)',
      cancel: 'Cancelar',
      progressLabel: 'Progreso de la generación',
      progress: 'Generando: {made} de {total} preguntas…',
      done: 'Descargado {file}: {q} preguntas, semilla del banco {seed}.',
      doneOne: 'Descargado {file}: 1 pregunta, semilla del banco {seed}.',
      missing: 'No se han encontrado bastantes ejemplares distintos para: {list}.',
      missingItem: '{stage}, {level} ({made} de {wanted})',
      cancelled: 'Generación cancelada: no se ha descargado nada.',
      previewTitle: 'Vista previa',
      previewHint: 'Así verá el alumnado una pregunta del banco, sin el estilo de Moodle. La solución y los enlaces van en la retroalimentación.',
      previewFeedback: 'Retroalimentación general',
      hole: 'Hueco',
      howTitle: 'Cómo usarlo en Moodle',
      how1: 'En Moodle 5: en el curso, Más → Bancos de preguntas (si no hay ninguno, «Crear banco de preguntas por defecto»); en el banco, Preguntas → Importar → «Formato Moodle XML», con «Obtener categoría de archivo» marcada. En Moodle 4: Banco de preguntas → Importar → «Moodle XML». Se crea una categoría por etapa y nivel dentro de «Redes de proyectos».',
      how2: 'En el cuestionario, añade una «pregunta aleatoria» de cada categoría: cada estudiante recibe ejemplares distintos del mismo nivel. En Moodle 5, el diálogo empieza en el banco del propio cuestionario: pulsa «Cambiar de banco» y elige el del curso. Elige la categoría del nivel, no la de la etapa: Moodle marca por defecto «Mostrar también preguntas de las subcategorías» y se mezclarían los niveles. Cada pregunta vale 1 punto, y puedes cambiarlo en el cuestionario.',
      how3: 'En las opciones de revisión, muestra la «Respuesta correcta», la «Retroalimentación específica» y la «Retroalimentación general» solo «Después de cerrar el cuestionario»: las tres dejan ver la solución, y la general lleva además los enlaces al laboratorio.',
      how4: 'Si usas Safe Exam Browser, comprueba que los enlaces se puedan abrir durante la revisión.',
      seedNote: 'Cada descarga usa una semilla nueva, así que el banco no se puede volver a generar desde aquí. El nombre de cada pregunta (que el alumnado no ve) lleva su semilla y la versión del generador, para reproducir el ejercicio ante una reclamación.',
      file: 'banco-redes',
      stageHint: {
        minDummy: 'Un número: las ficticias de la red PERT mínima. El enunciado enlaza el ejercicio «Construir el PERT» en modo Examen.',
        succ: 'La red PERT de las reglas como lista de sucesos numerados con lo que llega a cada uno; se marca lo que sale.',
        immPred: 'La tabla con 1, 2 o 3 precedencias redundantes añadidas; se marcan las inmediatas (marcar una redundante resta).',
        detective: 'Una red con un error, como imagen y como tabla; opción múltiple.',
      },
      labNote: 'La etapa 7 pide trabajar en el laboratorio (enlaza «Construir el PERT»), y las 8 a 10 se resuelven abriendo la misma tabla en M2 o en el taller. Sirven para practicar o para un examen en el aula; en uno a distancia, son menos seguras.',
    },
  };
  const en = {
    page: {
      title: 'Question banks for Moodle',
      lead: 'Generate questions with the same core as the lab and download them in Moodle XML format to import them into your course question bank. The questions go in stages: stage 0 asks students to turn a statement into the table and, in the calculation stages, each one gives the correct results of the previous one as data, so a mistake is not carried from one question to the next. In the feedback, each question links to its exercise or statement in the lab and to the step-by-step solution.',
      stagesTitle: 'Stages',
      stagesHint: 'One category per stage and level. Questions 4a and 4b give the four times of each activity, without the floats.',
      sf: 'Also ask for the safety float in stage 3',
      levelsTitle: 'Levels',
      levelHint: {
        easy: '6 or 7 activities, 1.2 predecessors per activity on average when the table is drawn, 0 or 1 dummies, 1 critical path, and durations from 1 to 9.',
        medium: '9 or 10 activities, 1.6 predecessors per activity on average when the table is drawn, 2 to 3 dummies, 1 or 2 critical paths, and durations from 1 to 12.',
        hard: '12 to 14 activities, 2 predecessors per activity on average when the table is drawn, 3 to 5 dummies, 2 or 3 critical paths, and durations from 1 to 15.',
      },
      sizeTitle: 'Size',
      count: 'Instances per category',
      countHint: 'From 1 to 50.',
      summary: '{q} questions will be generated in {c} categories.',
      summaryOneCat: '{q} questions will be generated in one category.',
      summaryOne: '1 question will be generated in one category.',
      nothing: 'Choose at least one stage and one level.',
      download: 'Download bank (Moodle XML)',
      cancel: 'Cancel',
      progressLabel: 'Generation progress',
      progress: 'Generating: {made} of {total} questions…',
      done: 'Downloaded {file}: {q} questions, bank seed {seed}.',
      doneOne: 'Downloaded {file}: 1 question, bank seed {seed}.',
      missing: 'Not enough distinct instances were found for: {list}.',
      missingItem: '{stage}, {level} ({made} of {wanted})',
      cancelled: 'Generation canceled: nothing was downloaded.',
      previewTitle: 'Preview',
      previewHint: 'This is how students will see a question from the bank, without Moodle’s styling. The solution and the links go in the feedback.',
      previewFeedback: 'General feedback',
      hole: 'Blank',
      howTitle: 'How to use it in Moodle',
      how1: 'In Moodle 5: in the course, More → Question banks (if there is none, “Create default question bank”); in the bank, Questions → Import → “Moodle XML format”, with “Get category from file” checked. In Moodle 4: Question bank → Import → “Moodle XML”. One category per stage and level is created under “Project networks”.',
      how2: 'In the quiz, add a “random question” from each category: each student gets different instances of the same level. In Moodle 5 the dialog opens on the quiz’s own bank: click “Switch bank” and choose the course one. Choose the level category, not the stage one: Moodle checks “Also show questions from subcategories” by default and the levels would be mixed. Each question is worth 1 mark, and you can change that in the quiz.',
      how3: 'In the review options, show the “Right answer”, the “Specific feedback”, and the “General feedback” only “After the quiz is closed”: all three reveal the solution, and the general feedback also holds the links to the lab.',
      how4: 'If you use Safe Exam Browser, check that the links can be opened during the review.',
      seedNote: 'Each download uses a new seed, so the bank cannot be regenerated from here. Each question’s name (hidden from students) includes its seed and the generator version, to reproduce the exercise if a student queries the score.',
      file: 'network-bank',
      stageHint: {
        minDummy: 'A number: the dummies of the minimum AOA network. The statement links to the “Build the AOA” exercise in Exam mode.',
        succ: 'The AOA network of the rules as a list of numbered events with what arrives at each one; students check what leaves.',
        immPred: 'The table with 1, 2, or 3 redundant precedences added; students check the immediate ones (checking a redundant one subtracts).',
        detective: 'A network with one error, as an image and as a table; multiple choice.',
      },
      labNote: 'Stage 7 asks students to work in the lab (it links to “Build the AOA”), and stages 8 to 10 can be solved by opening the same table in M2 or in the workshop. They are good for practice or for an exam in the classroom; in a remote exam they are less secure.',
    },
  };
  // F3e (T016; plan P2 y P7; tableros 100, 101 y 105): la página del exportador con las etapas 11 a 17 y las series.
  const es3 = {
    page: {
      modeLabel: 'Qué generar', modeStages: 'Preguntas por etapas', modeSeries: 'Series encadenadas',
      fam: { calc: 'Cálculo · 0 a 6', lab: 'Construir y detectar · 7 a 10', prob: 'Probabilidad y Montecarlo · 11 a 17' },
      stageHint: {
        tclMoments: 'Con a, m y b: tₑ y σ² de cada actividad (±0,01).',
        tclPath: 'Da las medias y las varianzas; el camino, opción múltiple de hasta 4 caminos, y μ y σ² del proyecto.',
        tclProb: 'Da μ y σ²: z y P(T ≤ plazo), y la z y el plazo de una probabilidad. Valen la tabla o la exacta, y la z con σ redondeada a dos decimales; para el 95 %, 1,64, 1,645 y 1,65.',
        tclRoute: 'Da el camino crítico y su probabilidad; se piden la media, la varianza, la z y la probabilidad de una ruta sin actividades en común con él, y la de las dos (el producto).',
        mcRead: 'Histograma, función de distribución y tornado como imágenes SVG, con texto alternativo y sus datos en una tabla plegada: un percentil, P(T ≤ plazo), un índice y una pregunta de interpretación.',
        mcDisc: 'E[T], P(T ≤ plazo) y la criticidad de las discretas, sin pedir cada combinación (±0,001).',
        mcRep: 'La duración del proyecto en cada réplica, P(T ≤ plazo) y la criticidad de cada actividad (k/n, ±0,001).',
      },
      previewStage: 'Etapa',
      accepted: 'Respuestas que acepta Moodle (salen del núcleo)',
      acceptedOption: 'Opción correcta',
      sr: {
        lead: 'Una serie es una sola pregunta cloze que lleva un mismo proyecto por las etapas que elijas, en su orden. Una parte no da los resultados de las anteriores, así que cada estudiante sigue con los suyos. Todas las series de una descarga van a la misma categoría.',
        stagesTitle: 'Etapas de la serie',
        off: 'En gris, las que no pueden ir en una serie: la 9 y la 10 cambian la tabla o enseñan una red con errores; de la 15 a la 17 son de Montecarlo, con otros datos, y de la 18 a la 22 son de desfases, con su propia tabla.',
        means: 'Con una etapa del TCL (11 a 14), las etapas 1 a 6 usan como duraciones las medias tₑ (±0,01), como en el examen. Con el enunciado, este da m y una tabla debajo da a y b.',
        levelTitle: 'Nivel',
        count: 'Número de series',
        summary: 'Se generarán {q} series en la categoría {cat}.',
        summaryOne: 'Se generará 1 serie en la categoría {cat}.',
        nothing: 'Elige al menos una etapa.',
        goTo: 'Ir a la parte',
        how: 'En Moodle 5: en el curso, Más → Bancos de preguntas; en el banco, Preguntas → Importar → «Formato Moodle XML», con «Obtener categoría de archivo» marcada (en Moodle 4: Banco de preguntas → Importar → «Moodle XML»). Las series van a la categoría Series/<etapas>/<nivel>, dentro de «Redes de proyectos»; en el cuestionario, una «pregunta aleatoria» de esa categoría da a cada estudiante una serie distinta (en Moodle 5, después de «Cambiar de banco» y elegir el del curso).',
      },
    },
  };
  const en3 = {
    page: {
      modeLabel: 'What to generate', modeStages: 'Questions by stage', modeSeries: 'Chained series',
      fam: { calc: 'Calculation · 0 to 6', lab: 'Build and detect · 7 to 10', prob: 'Probability and Monte Carlo · 11 to 17' },
      stageHint: {
        tclMoments: 'With a, m, and b: tₑ and σ² of each activity (±0.01).',
        tclPath: 'Gives the means and the variances; the path, multiple choice among up to 4 paths, and μ and σ² of the project.',
        tclProb: 'Gives μ and σ²: z and P(T ≤ deadline), and the z and the deadline for a probability. The table or the exact value both count, and so does z with σ rounded to two decimals; for 95%, 1.64, 1.645, and 1.65.',
        tclRoute: 'Gives the critical path and its probability; asks for the mean, the variance, the z, and the probability of a route with no activities in common with it, and that of both (the product).',
        mcRead: 'Histogram, distribution function, and tornado as SVG images, with alt text and their data in a folded table: a percentile, P(T ≤ deadline), an index, and an interpretation question.',
        mcDisc: 'E[T], P(T ≤ deadline) and the criticality of the discrete activities, without asking for each combination (±0.001).',
        mcRep: 'The project duration in each replication, P(T ≤ deadline) and the criticality of each activity (k/n, ±0.001).',
      },
      previewStage: 'Stage',
      accepted: 'Answers Moodle accepts (from the core)',
      acceptedOption: 'Correct option',
      sr: {
        lead: 'A series is a single cloze question that takes one project through the stages you choose, in order. A part does not give the results of the previous ones, so each student carries on with their own. All the series in a download go into the same category.',
        stagesTitle: 'Stages of the series',
        off: 'Grayed out, those that cannot go in a series: 9 and 10 change the table or show a network with errors; 15 to 17 are Monte Carlo, with other data, and 18 to 22 are lags, with their own table.',
        means: 'With a CLT stage (11 to 14), stages 1 to 6 use the means tₑ as durations (±0.01), as in the exam. With the statement, it gives m and a table below gives a and b.',
        levelTitle: 'Level',
        count: 'Number of series',
        summary: '{q} series will be generated in the category {cat}.',
        summaryOne: '1 series will be generated in the category {cat}.',
        nothing: 'Choose at least one stage.',
        goTo: 'Go to part',
        how: 'In Moodle 5: in the course, More → Question banks; in the bank, Questions → Import → “Moodle XML format”, with “Get category from file” checked (in Moodle 4: Question bank → Import → “Moodle XML”). The series go into the category Series/<stages>/<level>, inside “Project networks”; in the quiz, a “random question” from that category gives each student a different series (in Moodle 5, after “Switch bank” and choosing the course one).',
      },
    },
  };
  // F5i (T004; plan P4): la familia «Desfases», etapas 18 a 22.
  const es5 = {
    page: {
      fam: { lag: 'Desfases · 18 a 22' },
      stageHint: {
        lagEarly: 'La tabla con las relaciones y la red ROY como imagen SVG: los comienzos y fines tempranos y la duración del proyecto.',
        lagLate: 'Da los tiempos tempranos y la duración: los comienzos y fines tardíos.',
        lagFloats: 'Da los cuatro tiempos: la holgura total y la libre.',
        lagCrit: 'Da los cuatro tiempos: casillas de actividades y de relaciones críticas (+100/c cada acierto, −100/c cada falsa).',
        lagClass: 'Da las críticas: un desplegable con las seis clases por actividad crítica; al menos una no es normal.',
      },
      lagNote: 'Los niveles de «Desfases» son los de «Ejercicios»: fácil, 5–6 actividades con {fs} y {ss}; media, 7–8 con las cuatro relaciones; difícil, 9–10 con adelantos y un par de actividades con dos relaciones.',
    },
  };
  const en5 = {
    page: {
      fam: { lag: 'Lags · 18 to 22' },
      stageHint: {
        lagEarly: 'The table with the relationships and the AON network as an SVG image: the early starts and finishes and the project duration.',
        lagLate: 'Gives the early times and the duration: the late starts and finishes.',
        lagFloats: 'Gives the four times: the total and free floats.',
        lagCrit: 'Gives the four times: checkboxes for critical activities and relationships (+100/c each hit, −100/c each false one).',
        lagClass: 'Gives the critical ones: a drop-down list with the six classes for each critical activity; at least one is not normal.',
      },
      lagNote: 'The “Lags” levels are those of “Exercises”: easy, 5–6 activities with {fs} and {ss}; medium, 7–8 with all four relationships; hard, 9–10 with leads and a pair of activities with two relationships.',
    },
  };
  const merge = (to, from) => {
    for (const [k, v] of Object.entries(from)) {
      if (v && typeof v === 'object') merge(to[k] || (to[k] = {}), v);
      else if (k in to) throw new Error(`i18n-mqpage: ${k} repetida`);
      else to[k] = v;
    }
  };
  for (const [lang, parts] of [['es', [es, es3, es5]], ['en', [en, en3, en5]]]) for (const p of parts) merge(I.dict[lang].mq, p);

  const api = { loaded: true };
  root.PNL = root.PNL || {};
  root.PNL.i18nMqPage = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
