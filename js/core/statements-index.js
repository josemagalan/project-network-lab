/*
 * core/statements-index — los títulos de los enunciados de M0 sin su texto (spec f3c-enunciados, plan P12; puerta T001).
 * M0 lo carga siempre para el selector; core/statements (el texto, 37 KB) solo se pide al abrir uno de esos
 * enunciados, así que M0 con un enunciado al azar o propio no lo carga. Una prueba comprueba que coincide con
 * core/statements. Sin DOM ni azar.
 */
(function (root) {
  'use strict';

  const LIST = [
    { id: 'ej1', title: { es: 'Nave almacén', en: 'Warehouse' } },
    { id: 'ej2', title: { es: 'Trece actividades sin duraciones', en: 'Thirteen activities, no durations' } },
    { id: 'ej3', title: { es: 'Catorce actividades sin duraciones', en: 'Fourteen activities, no durations' } },
    { id: 'ej4', title: { es: 'Proyecto industrial', en: 'Industrial project' } },
    { id: 'ej5', title: { es: 'Electrona', en: 'Electrona' } },
    { id: 'ej6', title: { es: 'Mecánicas del Sureste', en: 'Mecánicas del Sureste' } },
    { id: 'ej7', title: { es: 'Nueve actividades con duraciones', en: 'Nine activities with durations' } },
    { id: 'cocina', title: { es: 'Reforma de la cocina', en: 'Kitchen remodel' } },
    { id: 'congreso', title: { es: 'Organizar un congreso', en: 'Organizing a conference' } },
    { id: 'mudanza', title: { es: 'Mudanza de un laboratorio', en: 'Moving a laboratory' } },
    { id: 'lanzamiento', title: { es: 'Lanzamiento de un producto', en: 'Product launch' } },
  ];
  const byId = Object.fromEntries(LIST.map((s) => [s.id, s]));
  const api = { list: (opts) => (opts && opts.all ? LIST.slice() : LIST.filter((s) => !s.hidden)), get: (id) => byId[id] || null };
  root.PNL = root.PNL || {};
  root.PNL.statementsIndex = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
