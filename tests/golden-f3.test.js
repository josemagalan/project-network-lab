'use strict';
// Huella dorada de la F3 (spec f3e-probabilidad-montecarlo, AC12; plan §5 y T002; revisión de la F3d, N-F7). Fija, para
// semillas dadas, lo que ya está publicado: las tablas del generador de la F3a en los tres niveles, los enunciados de la
// F3c, los errores que siembra el detective de la F3d (con la semilla siguiente si hace falta) y el XML de las doce etapas
// del exportador (F3b, F3c y F3d) en español y en inglés. Las huellas se calcularon sobre 2a01c12, antes de la F3e: si una
// cambia, un enlace ya compartido o un banco ya importado dejaría de reproducirse con su semilla.
// F3f (T002): se añade lo de la F3e, calculado sobre 84fe163 (antes de la F3f): los ejercicios de core/probgen (TCL con
// y sin la otra ruta, «Leer», discretas y réplicas), el XML de las etapas 11 a 17 y el de tres series. El examen de la
// F3f los usa tal como están.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const G = require('../js/core/generator.js');
const SG = require('../js/core/stmtgen.js');
const D = require('../js/core/detective.js');
const M = require('../js/core/moodle.js');
const IM = require('../js/i18n-moodle.js');
const NS = require('../js/views/net-svg.js');
const PG = require('../js/core/probgen.js');
const SR = require('../js/core/series.js');
const CS = require('../js/views/chart-svg.js');

const hashOf = (x) => crypto.createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');
const SEEDS = [1, 17, 4321, 92846];
// F6g: detective, moodle y series renovadas: cambian los nombres de las ficticias con una actividad F (f1, f2…) y la
// etapa 4a (una fila de casillas); con los nombres en minúscula y sin la 4a, salen las de antes (comprobado).
const HUELLA = {
  // F6s: renovadas las cuatro de abajo (statements, moodle|en, stoch|en, series|en); en inglés, solo cambian los textos de la terminología americana (comillas “ ”, replication, error carried forward, check, Form A; comprobado con eb8a332).
  tables: '9f867f6fea1a1951a6f5425d8125339e01e11b6e7aa72e0aef6cdb309f423886',
  // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
  // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
  statements: '6e75fc5eb174ca729af594cb92ef048f509ab61cf5a6662ddd33b4b81390c5c3',
  // F6g: renovada; cambian los nombres de las ficticias con una actividad F (f1, f2…) y la etapa 4a (una fila de casillas);
  // con los nombres en minúscula en las dos versiones y sin la 4a, sale la de antes (comprobado).
  detective: '025d40dedd695a508bf60c66df867fed52eb910a988f76cead97dd9a4abfa35d',
  'moodle|es': '420cf3d9e6a87470f3238c3013c63a99677c69937618e757e6ea8db181a09cf9',
  // F6b (E9): renovada; solo cambia la opción «Activities A and F go from the same event…» (mq.opt.pertParallel, comprobado).
  // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
  // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
  'moodle|en': '4b311650bba1b7588d4d7b9af9b10805bcc9a1f008ca63bf37020eeb14b3e2d3',
  probgen: 'bb9eb14b58d91a133531f45fd979e8899ea9828878ab6f93525b71d26cfc64b6',
  // F6r: renovadas; solo cambia el enunciado de la etapa 11 («Con las fórmulas del PERT», no «Con la beta-PERT»; comprobado).
  'stoch|es': '44a503004b70b8bc761b98642e1b869eea16bdd880f55911ce4e8d39ffdeabd0',
  // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
  // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
  'stoch|en': '12e6c34c40b7b8920eac72e2278ed67593231aefe2f770bd69f013a01a6d0bb3',
  'series|es': '68febf59d7850d549c226f98f4b92ff13e0cdb140da923b02aa3adba71357fc5',
  // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
  // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
  'series|en': '0725b3135a2d987a07ed821478e2aea855a745f5a673b4ee6bacf449bceca677',
};
const chart = (m) => (m.kind === 'dist' ? CS.dist(m) : CS.indices(m));

test('huella dorada · tablas del generador (F3a), cuatro semillas por nivel', () => {
  assert.equal(hashOf(M.LEVELS.map((lv) => SEEDS.map((sd) => G.generate(sd, G.LEVELS[lv]).rows))), HUELLA.tables);
});

test('huella dorada · enunciados al azar (F3c)', () => {
  assert.equal(hashOf(M.LEVELS.map((lv) => SEEDS.map((sd) => SG.make(sd, lv)))), HUELLA.statements);
});

test('huella dorada · errores sembrados del detective (F3d), red ROY y PERT, de red, de cálculo y todos', () => {
  const all = M.LEVELS.map((lv) => SEEDS.map((sd) => ['aon', 'aoa'].map((graph) => ['net', 'calc', 'all'].map((kind) => {
    const r = D.forSeed(G.LEVELS[lv], sd, { graph, kind, level: lv });
    return r && { sd: r.sd, errors: r.seeded.errors };
  }))));
  assert.equal(hashOf(all), HUELLA.detective);
});

test('huella dorada · XML de las doce etapas del exportador (F3b, F3c y F3d), en español y en inglés', () => {
  for (const [lang, nota] of [['es', 'es'], ['en', 'en']]) {
    // Las doce de antes de la F3e (STAGES_ALL crece por el final: F3e, T014).
    const stages = M.STAGES_ALL.slice(0, M.STAGES_ALL.indexOf('detective') + 1);
    assert.equal(stages.length, 12);
    const bank = M.generate({ lang, nota, sf: true, labels: IM.labels(nota), stages, levels: M.LEVELS, count: 2, seed: 20261117, svg: NS.render }, IM.tr(lang));
    assert.equal(hashOf(M.toXml(bank, IM.tr(lang))), HUELLA[`moodle|${lang}`], lang);
  }
});

test('huella dorada · ejercicios de probabilidad y Montecarlo (F3e): TCL con y sin la otra ruta, «Leer», discretas y réplicas', () => {
  const all = M.LEVELS.map((lv) => SEEDS.map((sd) => [['tcl', {}], ['tcl', { route: true }], ['read', {}], ['disc', {}], ['rep', {}]]
    .map(([kind, opts]) => { const c = PG.candidate(kind, sd, lv, opts); return c.ok ? { ex: c.ex } : { reason: c.reason }; })));
  assert.equal(hashOf(all), HUELLA.probgen);
});

test('huella dorada · XML de las etapas 11 a 17 (F3e), en español y en inglés', () => {
  for (const [lang, nota] of [['es', 'en'], ['en', 'es']]) {
    const bank = M.generate({ lang, nota, sf: false, labels: IM.labels(nota), stages: M.STAGES_F3E, levels: M.LEVELS, count: 1, seed: 20261120, svg: NS.render, chart }, IM.tr(lang));
    assert.equal(hashOf(M.toXml(bank, IM.tr(lang))), HUELLA[`stoch|${lang}`], lang);
  }
});

test('huella dorada · XML de tres series encadenadas (F3e), en español y en inglés', () => {
  const SERIES = [[['stmt', 'early', 'floats', 'tclMoments', 'tclPath', 'tclProb'], 'medium'], [SR.TCL, 'hard'],
    [['early', 'late', 'floats', 'critAct', 'critPath', 'evEarly', 'evLate', 'minDummy'], 'easy']];
  for (const [lang, nota] of [['es', 'en'], ['en', 'es']]) {
    const xml = SERIES.map(([stages, level]) => M.toXml(SR.generate({ lang, nota, sf: false, labels: IM.labels(nota), stages, level, count: 1, seed: 20261120 }, IM.tr(lang)), IM.tr(lang)));
    assert.equal(hashOf(xml), HUELLA[`series|${lang}`], lang);
  }
});
