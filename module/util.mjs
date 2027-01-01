import { SYS, RUTA } from "./config.mjs";
import { t } from "./i18n.mjs";

export const plantilla = p => `${RUTA}/templates/${p}`;

export async function renderizar(ruta, ctx) {
  const fn = foundry.applications?.handlebars?.renderTemplate ?? globalThis.renderTemplate;
  return fn(plantilla(ruta), ctx);
}

export async function enriquecer(htmlText, opts = {}) {
  const TE = foundry.applications?.ux?.TextEditor?.implementation ?? globalThis.TextEditor;
  return TE.enrichHTML(htmlText ?? "", { secrets: opts.secrets ?? false, relativeTo: opts.relativeTo });
}

export function datosForm(form) {
  const FDE = foundry.applications?.ux?.FormDataExtended ?? globalThis.FormDataExtended;
  return new FDE(form).object;
}

export const DialogV2 = () => foundry.applications.api.DialogV2;

/** Elemento raíz desde el callback render de DialogV2 (firma distinta según versión). */
export function raizDialogo(event, arg2) {
  const cand = event?.target?.element ?? arg2?.element ?? arg2 ?? event?.target;
  return cand instanceof HTMLElement ? cand : null;
}

export async function confirmar(titulo, contenido) {
  return DialogV2().confirm({ window: { title: titulo }, content: `<p>${contenido}</p>`, rejectClose: false, modal: true });
}

export const html = s => foundry.utils.escapeHTML(String(s ?? ""));

export function aviso(msg, tipo = "info") { ui.notifications?.[tipo]?.(msg); }

/** Ejecuta en el GM activo lo que el usuario no puede hacer (aplicar daño a PNJ ajenos, etc.). */
const ACCIONES = {};
export function registrarAccionGM(nombre, fn) { ACCIONES[nombre] = fn; }
export async function comoGM(nombre, datos) {
  if (game.user.isGM) return ACCIONES[nombre]?.(datos);
  if (!game.users.activeGM) { aviso(t("hermanos-de-sangre.UI.HaceFaltaUnDjConectadoPara"), "warn"); return null; }
  game.socket.emit(`system.${SYS}`, { accion: nombre, datos, usuario: game.user.id });
  return null;
}
export function registrarSocket() {
  game.socket.on(`system.${SYS}`, async msg => {
    if (!game.users.activeGM?.isSelf) return;
    try { await ACCIONES[msg.accion]?.(msg.datos, msg.usuario); } catch (e) { console.error(`${SYS} | socket`, e); }
  });
}

/** Lanza 2d6 en una tabla de rangos y devuelve {n, texto}. */
export async function tirar2d6(tabla) {
  const r = await new Roll("2d6").evaluate();
  const n = r.total;
  return { n, texto: tabla.find(([a, b]) => n >= a && n <= b)?.[2] ?? "", roll: r };
}

/* Controles que no son <button> (enlaces con data-action, dados elegibles…): alcanzables con Tab
 * y activables con Intro o Espacio, como un botón. */
const SIN_TECLADO = "a[data-action]:not([href]), a[data-accion], .hds-dado.seleccionable, .hds-retrato[data-action], [data-action]:is(span, div, li, figure, label, b)";
export function teclado(raiz) {
  for (const n of raiz.querySelectorAll(SIN_TECLADO)) {
    if (!n.hasAttribute("tabindex")) n.tabIndex = 0;
    if (!n.hasAttribute("role")) n.setAttribute("role", "button");
    if (!n.hasAttribute("aria-label") && !n.textContent.trim() && n.dataset.tooltip) n.setAttribute("aria-label", n.dataset.tooltip);
  }
  if (raiz.dataset.hdsTeclado) return; // el elemento raíz sobrevive a los re-render: un solo oyente
  raiz.dataset.hdsTeclado = "1";
  raiz.addEventListener("keydown", ev => {
    if ((ev.key !== "Enter" && ev.key !== " ") || ev.repeat || !ev.target.matches?.(SIN_TECLADO)) return;
    ev.preventDefault();
    ev.target.click();
  });
}
