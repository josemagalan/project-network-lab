# Project Network Lab · PERT · CPM · ROY

An interactive, bilingual (English and Spanish) lab for teaching project networks. It goes from the precedence table to activity-on-node and activity-on-arrow networks, scheduling, floats and critical paths, then to three-point estimates, the central limit theorem and its pitfalls, and Monte Carlo risk analysis. It also covers generalized precedences, time–cost trade-offs, and resources. It generates exercises graded with errors carried forward, Moodle question banks, and printable exams with their solution and marking guide.

**Open the lab:** https://josemagalan.github.io/project-network-lab/

Companion book, in Spanish and English: [*Proyectos a la vista*](https://josemagalan.github.io/project-network-lab-book/) and [*Projects Made Visible*](https://josemagalan.github.io/project-network-lab-book/en/). Sister project: [Genetic Algorithms Lab](https://josemagalan.github.io/genetic-algorithms-lab/).

> **En español.** Project Network Lab es un laboratorio interactivo, en español y en inglés, para enseñar redes de proyectos. Va de la tabla de precedencias a las redes ROY (actividad en nodo) y PERT (actividad en arco), los tiempos, las holguras y los caminos críticos, y de ahí a los tres tiempos, el TCL y sus trampas y el análisis de riesgo con Montecarlo. Trata también las precedencias generalizadas, el coste–tiempo y los recursos. Genera ejercicios con corrección y error consecuente, bancos de preguntas para Moodle y exámenes en papel con solución y rúbrica. Todo se calcula en el navegador, sin servidor ni cuenta, y cualquier vista se comparte copiando su enlace. Se usa con la notación anglosajona (ES, EF, LS, LF…) o con la española de muchos apuntes (tᵢ, fᵢ, tᵢ*, fᵢ*…), y con la caja de nodo de cada asignatura.
>
> **Abrir el laboratorio:** https://josemagalan.github.io/project-network-lab/?lang=es · **El libro:** [*Proyectos a la vista*](https://josemagalan.github.io/project-network-lab-book/), que explica el portal capítulo a capítulo. Este README sigue en inglés; el [historial de desarrollo](HISTORY.md), fase a fase, está en los dos idiomas.

## The pages

| Page | What it is for |
|---|---|
| [`index.html`](https://josemagalan.github.io/project-network-lab/?lang=en) | Home page: the eight modules of the learning path, the extensions, the tools and the book. |
| [`cpm.html`](https://josemagalan.github.io/project-network-lab/cpm.html?lang=en) | The lab: the modules, the workshop, the extensions and the generated exercises. |
| [`moodle.html`](https://josemagalan.github.io/project-network-lab/moodle.html#lang=en) | Question banks for Moodle, by stage or as chained series. |
| [`examen.html`](https://josemagalan.github.io/project-network-lab/examen.html#lang=en) | Printable exam: statement, solution and marking guide. |
| [`profesorado.html`](https://josemagalan.github.io/project-network-lab/profesorado.html?lang=en) | For teachers: ten things you can do, two ready-made classes and the common mistakes by module. |

## The learning path

The guided tour follows one project, Mecánicas del Sureste, from the table to the critical path. Every step shows the formula with its numbers. In **prediction mode**, students type each value before it is revealed. **“What if…?”** changes a duration and shows what moves.

- **M0 · From statement to table.** Underline activities, durations and dependency phrases in a problem statement and write the precedence table, as a list or as a matrix. Redundant precedences and cycles are explained with the phrase that caused them. There are eleven statements in both languages, a statement generator and “Prepare a statement”, which gives a link for students and another with the solution.
- **M1 · Activity-on-node network**, built level by level, with the chain matrix alongside and three node box layouts.
- **M2 · Activity-on-arrow network and dummies.** The set rules (equal, contained and shared), event numbering and a dummy counter against the exact minimum. Seven construction methods can be compared side by side, and in the dummy challenge students draw their own network with as few dummies as possible.
- **M3 · Times.** Forward and backward passes, one activity at a time.
- **M4 · Floats and critical paths.** Total, free, independent and safety float, every critical path and the Gantt chart.
- **M5 · Three-point estimates.** The PERT mean and variance, the beta-PERT and triangular curves, and why no beta matches both formulas.
- **M6 · The CLT and its pitfalls.** The PERT calculation step by step, then the normal against a seeded simulation: merge bias, few activities, skewed and correlated durations.
- **M7 · Monte Carlo and indices.** Seven distributions per activity, up to 100,000 seeded replications, percentiles and P(duration ≤ deadline) with their interval, criticality, cruciality and significance, replication by replication, and convergence. “Python code” downloads [`python/pnl_montecarlo.py`](python/pnl_montecarlo.py), a twin that gives the same numbers as the web for the same seed.

## Extensions

- **Generalized precedences:** finish-to-start, start-to-start, finish-to-finish and start-to-finish relations with lags and leads. They are shown in the activity-on-node network and in its activity-on-arrow network with split activities, with the Gantt chart and the six classes of critical activity of Valls and Lino (2001).
- **Time–cost:** project crashing step by step, the textbook rule against the exact optimum, indirect costs, penalties and bonuses, and Nicholas’s shortcut.
- **Resources:** resource smoothing (by hand, Burgess and the exact minimum peak) and resource-constrained scheduling (serial and parallel schemes, seven priority rules, Baker’s bound and the optimum). It also covers the critical chain with its project and feeding buffers.

## Tools for every module

- **Workshop.** Type or paste any project of up to 30 activities, ask for a random table, or open an MS Project or ProjectLibre `.xml` file, and solve it with the same steps. Projects can also be exported to `.xml`.
- **Generated exercises** at three levels, reproducible from a seed. There are seven types: calculation, building the activity-on-node network, building the activity-on-arrow network, detective, probability with the CLT, Monte Carlo, and lags. Each cell is graded against the solution and against the formula applied to the student’s own data, so a mistake counts only once. The Practice and Exam modes both lead to the step-by-step solution.
- **Moodle question banks** in Moodle XML. Stages 0 to 22 go from “statement → table” to lags, at three levels. Chained series (cloze questions) follow one whole project. Each question links to its exercise and its solution in the lab.
- **Printable exam.** Thirteen parts on one chained project: a generated table, a cited example or your own table. There can be several forms (Form A, Form B…), on A4 or Letter. The statement, the full solution and a marking guide that explains errors carried forward come with the same numbers as the lab.
- **Export.** The networks and Gantt charts of the guided tour, the workshop, “Exercises” and the exam can be exported as SVG, PNG or TikZ, blank or solved.

## Settings and links

Under “Settings” you choose the language, the notation and the node box. The notation is either English (ES, EF, LS, LF, TF, FF, IF, SF) or the Spanish one used in many course notes (tᵢ, fᵢ, tᵢ*, fᵢ*, HT, HL, HI, HS). Pages follow the system’s light or dark mode.

The link stores the example or table, the step, the view, the answers, the language and the notation, so sharing an exercise is copying its URL. Everything is computed in the browser, with no server and no account. Exam mode is a self-assessment: anyone who can read the link can rebuild the solution.

## Examples and sources

Each example is checked against its source, which the lab cites in “Source” and in “Learn more”. The sources are:

- the Project Management course notes of the University of Burgos (Mecánicas del Sureste, Electrona, the industrial project, the warehouse and others);
- Klastorin (2004), *Project Management: Tools and Trade-offs*;
- Hillier and Lieberman (2015), *Introduction to Operations Research*;
- Nicholas and Steyn (2012), *Project Management for Engineering, Business and Technology*;
- Williams (2002), *Modelling Complex Projects*;
- Valls and Lino (2001);
- the activity-on-arrow literature of Kim (2008), Cohen and Sadeh (2007) and Sysło (1981).

## Offline use

Download the repository and open `index.html` in a browser. No server or connection is needed: D3 v7’s selection module (`d3-selection`) ships in `vendor/`.

## Development

Only Node 22 or later is required, plus Python 3 for the parity test of the Monte Carlo twin, which is skipped without it. The project has no dependencies.

```
npm start              # preview at http://127.0.0.1:4173
npm test               # syntax, core, texts, static accessibility, home page and Python parity
npm run coverage       # js/core coverage (at least 90 % of lines)
npm run test:browser   # Chromium with Playwright and axe-core, when installed
npm run lint           # ESLint
```

Browser tests need `npm i --no-save playwright axe-core` and `npx playwright install chromium`; continuous integration runs them on every push. They walk every view in both languages, with the mouse and with the keyboard alone. They check that the browser gives the same numbers as the Node tests, that layouts work at 1280×720 and 360 px, and that axe finds no issues in light or dark mode.

Code comments and commit messages are in Spanish. [`HISTORY.md`](HISTORY.md) is the development log, phase by phase, in both languages.

## Version and citation / Versión y cita

The portal is at version **1.0.0**, archived on Zenodo in the [Project Network Lab](https://zenodo.org/communities/project-network-lab) community ([DOI 10.5281/zenodo.25070902](https://doi.org/10.5281/zenodo.25070902); all versions: [10.5281/zenodo.25070901](https://doi.org/10.5281/zenodo.25070901)); to cite it, see [CITATION.cff](CITATION.cff). The book is at version **1.0** in both editions: [*Proyectos a la vista*](https://doi.org/10.5281/zenodo.25069182) (Spanish) and [*Projects Made Visible*](https://doi.org/10.5281/zenodo.25069340) (English).

El portal está en la versión **1.0.0**, archivada en Zenodo en la comunidad [Project Network Lab](https://zenodo.org/communities/project-network-lab) ([DOI 10.5281/zenodo.25070902](https://doi.org/10.5281/zenodo.25070902); todas las versiones: [10.5281/zenodo.25070901](https://doi.org/10.5281/zenodo.25070901)); para citarlo, consulta [CITATION.cff](CITATION.cff). El libro está en la versión **1.0** en sus dos ediciones: [*Proyectos a la vista*](https://doi.org/10.5281/zenodo.25069182) (español) y [*Projects Made Visible*](https://doi.org/10.5281/zenodo.25069340) (inglés).

## Team / Equipo

José Manuel Galán, Silvia Díaz-de la Fuente, Virginia Ahedo, María Pereda and José Ignacio Santos.

Found a mistake or have a suggestion? [Open an issue](https://github.com/josemagalan/project-network-lab/issues). / ¿Has encontrado un error o tienes una sugerencia? [Abre una incidencia](https://github.com/josemagalan/project-network-lab/issues).

## License / Licencia

- Code / Código: [MIT](LICENSE)
- Teaching content / Contenido docente: [CC BY 4.0](LICENSE-CONTENT.md)
