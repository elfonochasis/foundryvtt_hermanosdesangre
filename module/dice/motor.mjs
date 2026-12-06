import { SYS } from "../config.mjs";

/** Lanza n dados de seis caras con un Roll real (compatible con Dice So Nice). */
export async function lanzar(n, { mostrar = true } = {}) {
  if (n <= 0) return { roll: null, dados: [] };
  const roll = await new Roll(`${n}d6`).evaluate();
  const dados = roll.dice[0].results.map(r => r.result);
  if (mostrar && game.dice3d) {
    try { await game.dice3d.showForRoll(roll, game.user, true); } catch { /* sin 3D */ }
  }
  return { roll, dados };
}

/**
 * Daño de Hermanos de Sangre: el dado más alto; los resultados repetidos se agrupan
 * y suman 1 por cada dado adicional. Se queda el mayor valor posible.
 */
export function valorDano(dados) {
  if (!dados?.length) return { valor: 0, grupo: null };
  const cuenta = {};
  for (const d of dados) cuenta[d] = (cuenta[d] ?? 0) + 1;
  let mejor = 0, grupo = null;
  for (const [cara, n] of Object.entries(cuenta)) {
    const v = Number(cara) + (n - 1);
    if (v > mejor || (v === mejor && n > (cuenta[grupo] ?? 0))) { mejor = v; grupo = Number(cara); }
  }
  return { valor: mejor, grupo, repetidos: cuenta[grupo] };
}

/** Resultado de una RlS: éxito, éxito parcial (falla por 1-3), fallo, fallo crítico (3 natural). */
export function resolver(dados, cap, bono, dif) {
  const suma = dados.reduce((a, b) => a + b, 0);
  const total = suma + cap + bono;
  const critico = suma === 3;
  const exito = !critico && total >= dif;
  const margen = total - dif;
  let clase = "fallo";
  if (critico) clase = "critico";
  else if (exito) clase = "exito";
  else if (margen >= -3) clase = "parcial";
  const seises = exito ? dados.filter(d => d === 6).length : 0;
  return { suma, total, exito, critico, margen, clase, seises };
}

/** Probabilidad de éxito de 3d6 + mod ≥ dif (para mostrar en el diálogo). */
const DIST = (() => {
  const c = new Array(19).fill(0);
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let d = 1; d <= 6; d++) c[a + b + d]++;
  return c;
})();
export function probabilidad(mod, dif) {
  let ok = 0;
  for (let s = 4; s <= 18; s++) if (s + mod >= dif) ok += DIST[s];
  return Math.round(ok / 216 * 100);
}

/** Divide aplicando la regla general: 0 cuenta como 1 y se redondea al alza. */
export const mitadArriba = v => Math.ceil(Math.max(1, v) / 2);

/** HTML de un dado con pips. */
export function caraDado(v, { clases = "", fila = null, idx = null } = {}) {
  const pips = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }[v] ?? [];
  const p = Array.from({ length: 9 }, (_, i) => `<i class="${pips.includes(i + 1) ? "on" : ""}"></i>`).join("");
  const data = fila !== null ? ` data-fila="${fila}" data-dado="${idx}"` : "";
  return `<span class="hds-dado v${v} ${clases}"${data} title="${v}">${p}</span>`;
}

export const fmt = n => (n > 0 ? `+${n}` : `${n}`);

export function dueñoDe(actor) {
  return game.user.isGM || actor?.isOwner;
}

export async function obtenerActor(uuid) {
  if (!uuid) return null;
  const doc = await fromUuid(uuid);
  if (!doc) return null;
  return doc.documentName === "Token" ? doc.actor : doc;
}
export function obtenerActorSync(uuid) {
  if (!uuid) return null;
  const doc = fromUuidSync(uuid);
  if (!doc) return null;
  return doc.documentName === "Token" ? doc.actor : doc;
}

export function hablante(actor) {
  return ChatMessage.getSpeaker({ actor, token: actor?.token ?? actor?.getActiveTokens?.()[0]?.document });
}

export const flags = msg => msg?.flags?.[SYS] ?? null;
