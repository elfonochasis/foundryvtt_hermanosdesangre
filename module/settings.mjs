import { SYS } from "./config.mjs";
import { AMBIENTACIONES, REGLAS } from "./ambientaciones.mjs";

export function registrarAjustes() {
  game.settings.register(SYS, "ambientacion", {
    name: "Ambientación del mundo",
    hint: "Juego base o hack. Cambia el aspecto de hojas, chat e interfaz, los entrenamientos y las reglas opcionales que se activan por defecto. Cada personaje puede forzar otra ambientación desde su hoja.",
    scope: "world", config: true, type: String, default: "base",
    choices: Object.fromEntries(Object.values(AMBIENTACIONES).map(a => [a.id, `${a.label} — ${a.sub}`])),
    requiresReload: true
  });

  for (const [id, r] of Object.entries(REGLAS)) {
    game.settings.register(SYS, `regla-${id}`, {
      name: r.base, hint: r.desc, scope: "world", config: true, type: String, default: "auto",
      choices: { auto: "Según la ambientación", si: "Activada", no: "Desactivada" },
      onChange: () => { for (const app of foundry.applications.instances.values()) if (app.document?.documentName === "Actor") app.render(); }
    });
  }

  game.settings.register(SYS, "kagAuto", {
    name: "KAG automático", hint: "Calcula el KAG de cada PJ según el número de personajes jugadores del mundo (4+: 1, 2-3: 2, 1: 4).",
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(SYS, "efectosAuto", {
    name: "Aplicar Efectos y estados automáticamente", hint: "Los Efectos de los ataques (Aturdir, Hemorragia…) se aplican como estados al blanco, y la hemorragia y el fuego restan casillas al pasar los asaltos.",
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(SYS, "figurantesCaen", {
    name: "Los figurantes caen al primer daño", hint: "Un PNJ figurante queda incapacitado con cualquier daño, como indica el manual.",
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(SYS, "ocultarDificultad", {
    name: "Ocultar la Dificultad a los jugadores", hint: "Las tarjetas de chat muestran el resultado pero no el número de Dificultad a los jugadores.",
    scope: "world", config: true, type: Boolean, default: false
  });
  game.settings.register(SYS, "temaInterfaz", {
    name: "Tematizar la interfaz", hint: "Aplica la ambientación a la pausa, el chat, los diálogos y el registro de combate.",
    scope: "client", config: true, type: Boolean, default: true, requiresReload: true
  });
  game.settings.register(SYS, "persecucion", { scope: "world", config: false, type: Object, default: {} });
  game.settings.register(SYS, "version-mundo", { scope: "world", config: false, type: String, default: "" });
}
