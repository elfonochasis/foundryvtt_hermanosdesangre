/** Helpers de Handlebars (con prefijo propio para no chocar con otros sistemas). */
export const PARCIALES = {
  "hds-nav": "actor/partes/nav.hbs",
  "hds-pj-mando": "actor/personaje-mando.hbs",
  "hds-pj-secciones": "actor/partes/pj-secciones.hbs",
  "hds-monitor": "actor/partes/monitor.hbs",
  "hds-armas": "actor/partes/armas.hbs",
  "hds-estados": "actor/partes/estados.hbs",
  "hds-lista": "actor/partes/lista.hbs",
  "hds-item-arma": "item/partes/arma.hbs",
  "hds-item-otros": "item/partes/otros.hbs"
};

export function registrarHelpers() {
  const H = globalThis.Handlebars;
  H.registerHelper("hdsEq", (a, b) => a === b);
  H.registerHelper("hdsNe", (a, b) => a !== b);
  H.registerHelper("hdsGt", (a, b) => Number(a) > Number(b));
  H.registerHelper("hdsFmt", n => (Number(n) > 0 ? `+${n}` : `${n}`));
  H.registerHelper("hdsSel", (a, b) => (String(a) === String(b) ? "selected" : ""));
  H.registerHelper("hdsCheck", v => (v ? "checked" : ""));
  H.registerHelper("hdsOr", (...a) => a.slice(0, -1).some(Boolean));
  H.registerHelper("hdsAnd", (...a) => a.slice(0, -1).every(Boolean));
  H.registerHelper("hdsNot", v => !v);
  H.registerHelper("hdsAdd", (a, b) => Number(a) + Number(b));
  H.registerHelper("hdsTimes", (n, opts) => Array.from({ length: Number(n) || 0 }, (_, i) => opts.fn(i)).join(""));
  H.registerHelper("hdsVal", v => (v === null || v === undefined ? "" : v));
  H.registerHelper("hdsIncludes", (arr, v) => Array.isArray(arr) && arr.includes(v));
}
