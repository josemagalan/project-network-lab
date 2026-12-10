/*
 * learn-gpr — «Aprende más» de la pestaña «Precedencias generalizadas» (spec f5a-precedencias-generalizadas, AC4 y el
 * apartado «Aprende más»; plan T014, bloque 4): las cuatro relaciones y su escritura, las fechas, ROY frente a PERT, las seis
 * clases de Valls y Lino, ROSEBUD contado como decidió el autor (sin decir que el libro se equivoca) y por qué solo hay
 * holgura total y libre. Va en su propio grupo bajo demanda (gl): se carga al abrir el diálogo, no con la pestaña
 * (principio 27). Los nombres de las clases son los de i18n-gpr (tests/learn-gpr.test.js lo comprueba).
 */
(function (root) {
  'use strict';

  const es = {
    title: 'Precedencias generalizadas',
    sections: [
      { head: 'Las cuatro relaciones', paras: [
        'Entre dos actividades hay cuatro relaciones: fin–comienzo (FC; en inglés, FS), comienzo–comienzo (CC; SS), fin–fin (FF) y comienzo–fin (CF; SF). La primera letra dice de dónde sale la relación en la predecesora y la segunda, dónde actúa en la sucesora: con FF, la sucesora no puede acabar antes de que acabe la predecesora.',
        'En la tabla, cada fila lleva sus predecesoras: «B CC+2» en la fila de C quiere decir que C empieza al menos 2 después de que empiece B. Un desfase negativo es un adelanto: con «B FC-1», C puede empezar 1 antes de que acabe B. Sin tipo, la relación es FC sin desfase, la de siempre.',
        'Son desfases mínimos: la relación dice «al menos». Con FC+3 hay una espera entre las dos actividades (el secado de una pintura, por ejemplo); CC y FF dejan que dos actividades se solapen, como una tubería que se tiende mientras se abre la zanja.',
      ] },
      { head: 'Las fechas', paras: [
        'La pasada hacia delante es la de siempre con más términos: el comienzo temprano de una actividad es el mayor de 0 y de lo que exige cada relación que le llega. Con FF y CF la relación limita el fin, así que se resta la duración. Hacia atrás, igual, con el menor.',
        'Hay dos sorpresas. Una relación puede dar un comienzo antes de 0, y entonces manda el inicio del proyecto. Y el proyecto no tiene por qué acabar en una actividad final: con CC o CF una sucesora puede acabar antes que su predecesora, así que la duración es el mayor fin temprano de todas.',
      ] },
      { head: 'ROY frente a PERT', paras: [
        'En la red ROY una relación generalizada es solo una etiqueta en la flecha («CC+2»): los nodos no cambian. El método de Roy (o de los potenciales) las admite desde el principio, y por eso se suelen estudiar en ROY: Nicholas y Steyn las presentan con el método de diagramas de precedencias (§6.5, p. 212), que es la red ROY (p. 198).',
        'En la red PERT las actividades son arcos entre sucesos, y un suceso solo puede ser el comienzo o el fin de una actividad. Para que otra actividad se enganche a mitad de una, hay que partirla en trozos (Y₁, Y₂…) por donde se engancha; un desfase que no cabe en la actividad se dibuja como una espera, y un fin que solo marca una relación FF o CF, como un trozo de duración 0.',
        'El PERT con actividades partidas deja que los trozos de una actividad se separen en el tiempo: es como si la actividad se pudiera interrumpir. Por eso dura lo mismo que el ROY o menos (en el ejemplo de la crítica al revés, 10 frente a 14). Un adelanto que no cabe en ninguna de las dos actividades necesitaría un arco de duración negativa, y el PERT lo deja fuera.',
      ] },
      { head: 'Las seis clases de actividad crítica', paras: [
        'Con FC sin desfase, alargar una actividad crítica siempre alarga el proyecto, y acortarla nunca lo alarga (lo acorta lo mismo, menos o nada). Con relaciones generalizadas eso deja de ser verdad (Wiest, 1981). Valls y Lino (2001) clasifican cada actividad crítica que no se interrumpe por el efecto de alargarla un poco y de acortarla un poco. La pestaña lo calcula así, y el «¿Y si…?» deja probar cambios más grandes.',
        'normal: alargarla alarga el proyecto y acortarla lo acorta. El camino crítico le llega por el comienzo y sale por el fin, así que su duración está en el camino.',
        'al revés: alargarla acorta el proyecto y acortarla lo alarga. El camino crítico le llega por el fin (con una FF, por ejemplo) y sale por el comienzo (con una CC): si dura más, empieza antes, y su sucesora también.',
        'neutra: ni lo uno ni lo otro. El camino crítico le llega y sale por el mismo extremo (comienzo y comienzo, o fin y fin), y su duración no está en él.',
        'bicrítica: alargarla y acortarla alargan el proyecto, porque pasan por ella un camino crítico normal y otro al revés. normal creciente: alargarla alarga el proyecto y acortarla no lo cambia (un camino normal y uno neutro). al revés decreciente: alargarla no lo cambia y acortarla lo alarga (un camino al revés y uno neutro).',
        'En los ejemplos de la pestaña, la normal está en todos; la neutra, en ROSEBUD (Y y W), en el ejemplo «Demora comienzo–comienzo» (A) y en la figura 6.16 (B); la al revés, en su ejemplo (B); y la bicrítica, la normal creciente y la al revés decreciente, en el de las seis clases (C, D y B).',
      ] },
      { head: 'ROSEBUD y la actividad Y', paras: [
        'En el ejemplo 6.1 de Nicholas y Steyn, ROSEBUD dura 24 con las relaciones generalizadas, y no 26 como con FC. Y es crítica, y el libro comenta que acortarla alargaría el proyecto.',
        'Con actividades que no se interrumpen, como en esta pestaña, Y es neutra: el camino crítico le llega por el fin (la FF+6 de V) y sale por el fin (la FF con W). Con Y de 6, 7, 9 o 10, la duración sigue en 24: pruébalo con el «¿Y si…?».',
        'El resultado depende de si las actividades se pueden interrumpir. La figura 6.21 del libro las parte en trozos, y con actividades partidas las cuentas son otras; el PERT de esta pestaña también las parte.',
      ] },
      { head: 'Por qué solo dos holguras', paras: [
        'La holgura total (lo que una actividad puede retrasarse sin retrasar el proyecto) y la libre (lo que puede retrasarse sin mover el comienzo temprano de ninguna sucesora ni el fin del proyecto) se generalizan sin problema: la libre es el menor margen que deja cada relación que sale de la actividad.',
        'La holgura independiente y la de seguridad no tienen una definición asentada con estas relaciones, y por eso la pestaña no las calcula.',
      ] },
      { head: 'Del laboratorio a MS Project y ProjectLibre', paras: [
        'El portal cuenta en días desde el 0; MS Project y ProjectLibre, en fechas de un calendario. Al exportar, el archivo lleva un calendario propio, «Laboratorio (7 días, 8 h)», con todos los días laborables de 8:00 a 12:00 y de 13:00 a 17:00: el día t de la red empieza en la fecha de inicio + t, y un día de duración son 8 horas también en los dos programas. Si el ejemplo cuenta en semanas, cada semana pasa a ser un día del calendario. Cada actividad lleva su identificador en el nombre («A. Excavar»), para reconocerla al volver a abrirla aquí.',
        'El archivo lleva las actividades, las duraciones, las precedencias con su tipo y su desfase y, en recursos, lo que hay de cada recurso y lo que usa cada actividad. Las fechas van escritas, pero el programa las recalcula. No lleva el calendario nivelado ni el de recursos limitados: cada programa nivela con su propio algoritmo, sin explicarlo, y MS Project lo hace posponiendo actividades (el «retraso por redistribución»). Compara su resultado con el de la vista.',
        'Al abrir un .xml, el portal se queda con lo que entiende y avisa de lo demás: tareas de resumen, restricciones de fecha, recursos de material o de coste. Se abre en el taller si todas las relaciones son fin–comienzo sin desfase; en recursos, si además hay recursos; si no, en precedencias generalizadas. El archivo se lee en el navegador: no se sube a ningún sitio. Si ProjectLibre deja el archivo con «_tmp0» al final del nombre, ese es el que has guardado: se abre igual.',
        'Al exportar se elige el programa. MS Project admite varias relaciones entre las mismas dos actividades (en ROSEBUD, L va tras G con CC+3 y con FF); ProjectLibre se queda con la primera. Para ProjectLibre, la segunda va por un hito auxiliar con el nombre entre corchetes, «[G FF L]», que impone lo mismo; al volver a abrir el archivo aquí, el portal lo deshace. Las críticas pueden no coincidir: el portal no deja que ninguna actividad acabe después del Fin, y los programas solo atan al final del proyecto las que no tienen sucesoras, así que una actividad con una sucesora FF o CF puede ser crítica aquí y no allí.',
      ] },
    ],
    // F5h (P7): al final, antes de las referencias.
    after: 'Para practicar con proyectos nuevos, «Ejercicios» tiene el tipo «Desfases»: tablas generadas por niveles y con semilla, corregidas casilla a casilla con error consecuente y con nota en modo Examen.',
  };

  const en = {
    title: 'Generalized precedence relationships',
    sections: [
      { head: 'The four relationships', paras: [
        'Between two activities there are four relationships: finish-to-start (FS), start-to-start (SS), finish-to-finish (FF), and start-to-finish (SF). The first letter says where the relationship leaves the predecessor and the second, where it acts on the successor: with FF, the successor cannot finish before the predecessor finishes.',
        'In the table, each row lists its predecessors: “B SS+2” in the row of C means that C starts at least 2 after B starts. A negative lag is a lead: with “B FS-1”, C can start 1 before B finishes. With no type, the relationship is FS with no lag, the usual one.',
        'They are minimum lags: the relationship says “at least”. With FS+3 there is a wait between the two activities (paint drying, for example); SS and FF let two activities overlap, like a pipe being laid while the trench is dug.',
      ] },
      { head: 'The dates', paras: [
        'The forward pass is the usual one with more terms: the early start of an activity is the largest of 0 and of what each incoming relationship requires. With FF and SF the relationship limits the finish, so the duration is subtracted. Backward, the same with the smallest.',
        'There are two surprises. A relationship may give a start before 0, and then the project start governs. And the project need not end with a final activity: with SS or SF a successor can finish before its predecessor, so the duration is the largest early finish of all.',
      ] },
      { head: 'AON versus AOA', paras: [
        'In the AON network a generalized relationship is just a label on the arrow (“SS+2”): the nodes do not change. Roy’s method (the potentials method) allows them from the start, and that is why they are usually studied in AON: Nicholas and Steyn present them with the precedence diagramming method (§6.5, p. 212), which is the AON network (p. 198).',
        'In the AOA network activities are arrows between events, and an event can only be the start or the finish of an activity. For another activity to hook onto the middle of one, it must be split into pieces (Y₁, Y₂…) where it hooks on; a lag that does not fit in the activity is drawn as a wait, and a finish marked only by an FF or SF relationship, as a piece of duration 0.',
        'The AOA network with split activities lets the pieces of an activity drift apart in time: it is as if the activity could be interrupted. That is why it lasts the same as the AON network or less (in the reverse critical example, 10 against 14). A lead that fits in neither activity would need an arrow of negative duration, and the AOA network leaves it out.',
      ] },
      { head: 'The six classes of critical activity', paras: [
        'With FS and no lag, lengthening a critical activity always lengthens the project, and shortening it never lengthens it (it shortens it by the same amount, by less, or not at all). With generalized relationships that is no longer true (Wiest, 1981). Valls and Lino (2001) classify each non-interruptible critical activity by the effect of lengthening it a little and of shortening it a little. The tab computes it that way, and “What if…?” lets you try larger changes.',
        'normal: lengthening it lengthens the project and shortening it shortens it. The critical path reaches it at its start and leaves at its finish, so its duration is on the path.',
        'reverse: lengthening it shortens the project and shortening it lengthens it. The critical path reaches it at its finish (through an FF, for example) and leaves at its start (through an SS): if it lasts longer, it starts earlier, and so does its successor.',
        'neutral: neither. The critical path reaches it and leaves it at the same end (start and start, or finish and finish), and its duration is not on it.',
        'bicritical: lengthening it and shortening it both lengthen the project, because a normal critical path and a reverse one go through it. increasing normal: lengthening it lengthens the project and shortening it does not change it (a normal path and a neutral one). decreasing reverse: lengthening it does not change the project and shortening it lengthens it (a reverse path and a neutral one).',
        'In the examples of the tab, the normal class appears in all of them; the neutral one, in ROSEBUD (Y and W), in the “Start-to-start lag” example (A), and in figure 6.16 (B); the reverse one, in its example (B); and the bicritical, increasing normal and decreasing reverse ones, in the six classes example (C, D, and B).',
      ] },
      { head: 'ROSEBUD and activity Y', paras: [
        'In example 6.1 of Nicholas and Steyn, ROSEBUD lasts 24 with the generalized relationships, not 26 as with FS. Y is critical, and the book remarks that shortening it would lengthen the project.',
        'With activities that are not interrupted, as in this tab, Y is neutral: the critical path reaches it at its finish (the FF+6 from V) and leaves at its finish (the FF to W). With Y at 6, 7, 9, or 10, the duration stays at 24: try it with “What if…?”.',
        'The result depends on whether activities can be interrupted. Figure 6.21 of the book splits them into pieces, and with split activities the numbers are different; the AOA network of this tab splits them too.',
      ] },
      { head: 'Why only two floats', paras: [
        'Total float (how long an activity can be delayed without delaying the project) and free float (how long it can be delayed without moving the early start of any successor or the end of the project) generalize without trouble: free float is the smallest margin left by each relationship leaving the activity.',
        'Independent float and safety float have no settled definition with these relationships, and that is why the tab does not compute them.',
      ] },
      { head: 'From the lab to MS Project and ProjectLibre', paras: [
        'The portal counts in days from 0; MS Project and ProjectLibre, in calendar dates. On export, the file carries its own calendar, “Lab (7 days, 8 h)”, with every day a working day from 8:00 to 12:00 and from 13:00 to 17:00: day t of the network starts on the start date + t, and one day of duration is 8 hours in both programs too. If the example counts in weeks, each week becomes a calendar day. Each activity carries its identifier in its name (“A. Excavate”), so that it is recognized when opened here again.',
        'The file carries the activities, the durations, the precedences with their type and lag, and, in resources, what is available of each resource and what each activity uses. The dates are written, but the program recomputes them. It does not carry the smoothed schedule or the resource-constrained one: each program levels resources with its own algorithm, without explaining it, and MS Project does it by postponing activities (the “leveling delay”). Compare its result with the view’s.',
        'When opening an .xml, the portal keeps what it understands and warns about the rest: summary tasks, date constraints, material or cost resources. It opens in the workshop if all relationships are finish–start without lag; in resources, if there are also resources; otherwise, in generalized precedences. The file is read in the browser: it is not uploaded anywhere. If ProjectLibre leaves the file with “_tmp0” at the end of its name, that is the one you saved: it opens all the same.',
        'On export you choose the program. MS Project allows several relationships between the same two activities (in ROSEBUD, L follows G with SS+3 and with FF); ProjectLibre keeps the first one. For ProjectLibre, the second goes through an auxiliary milestone named in brackets, “[G FF L]”, which imposes the same; when the file is opened here again, the portal undoes it. Critical activities may differ: the portal lets no activity finish after the End, while the programs only tie to the project end the activities with no successors, so an activity with an FF or SF successor can be critical here and not there.',
      ] },
    ],
    after: 'To practice with new projects, “Exercises” has the “Lags” type: tables generated by level and with a seed, marked cell by cell with errors carried forward and with a score in Exam mode.',
  };

  // Referencias, con la puntuación de cada idioma.
  // R4c: APA 7 en los dos idiomas; cambian solo los conectores («y»/«&», «cap.»/«ch.», «ed.ª»/«ed.», «En»/«In»).
  const refs = {
    es: [
      'Roy, B. (Ed.). (1964). Les problèmes d’ordonnancement : applications et méthodes. Dunod.',
      'Domínguez Machuca, J. A., García González, S., Domínguez Machuca, M. Á., Ruiz Jiménez, A. y Álvarez Gil, M. J. (1995). Dirección de operaciones: aspectos tácticos y operativos en la producción y los servicios. McGraw-Hill/Interamericana de España.',
      'Nicholas, J. M. y Steyn, H. (2012). Project management for engineering, business and technology (4.ª ed.). Routledge (cap. 6).',
      'Wiest, J. D. (1981). Precedence diagramming method: Some unusual characteristics and their implications for project managers. Journal of Operations Management, 1(3), 121–130. https://doi.org/10.1016/0272-6963(81)90015-2',
      'Elmaghraby, S. E. y Kamburowski, J. (1992). The analysis of activity networks under generalized precedence relations (GPRs). Management Science, 38(9), 1245–1263. https://doi.org/10.1287/mnsc.38.9.1245',
      'Valls, V. y Lino, P. (2001). Criticality analysis in activity-on-node networks with minimal time lags. Annals of Operations Research, 102, 17–37. https://doi.org/10.1023/A:1010941729204',
    ],
    en: [
      'Roy, B. (Ed.). (1964). Les problèmes d’ordonnancement : applications et méthodes [Scheduling problems: Applications and methods]. Dunod.',
      'Domínguez Machuca, J. A., García González, S., Domínguez Machuca, M. Á., Ruiz Jiménez, A., & Álvarez Gil, M. J. (1995). Dirección de operaciones: aspectos tácticos y operativos en la producción y los servicios [Operations management: Tactical and operational aspects in manufacturing and services]. McGraw-Hill/Interamericana de España.',
      'Nicholas, J. M., & Steyn, H. (2012). Project management for engineering, business and technology (4th ed.). Routledge (ch. 6).',
      'Wiest, J. D. (1981). Precedence diagramming method: Some unusual characteristics and their implications for project managers. Journal of Operations Management, 1(3), 121–130. https://doi.org/10.1016/0272-6963(81)90015-2',
      'Elmaghraby, S. E., & Kamburowski, J. (1992). The analysis of activity networks under generalized precedence relations (GPRs). Management Science, 38(9), 1245–1263. https://doi.org/10.1287/mnsc.38.9.1245',
      'Valls, V., & Lino, P. (2001). Criticality analysis in activity-on-node networks with minimal time lags. Annals of Operations Research, 102, 17–37. https://doi.org/10.1023/A:1010941729204',
    ],
  };

  const api = { es, en, refs };
  root.PNL = root.PNL || {};
  root.PNL.learnGpr = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
