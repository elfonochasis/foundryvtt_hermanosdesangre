import { SYS } from "./config.mjs";
import { registraDatos } from "./i18n.mjs";

/**
 * Ambientaciones: el juego base y sus hacks. Cada una aporta tema visual,
 * tablas, compendios de entrenamientos y reglas opcionales activadas por defecto.
 * «A la deriva» no es una ambientación: es un módulo de reglas (estrés) combinable con todas.
 */
export const AMBIENTACIONES = {
  base: {
    id: "base", label: "Hermanos de Sangre", sub: "Operaciones especiales", tema: "expediente",
    motivaciones: "base", sello: "HdS",
    packs: { entrenamientos: `${SYS}.base-entrenamientos`, habilidades: `${SYS}.base-habilidades` },
    reglas: { rafagaSA: false, multiCaC: false, dosArmas: false, recargaTeatral: false, noEsTanGrave: false, fueraDeCamara: false },
    textos: {
      pausa: "Operación en pausa", hoja: "Hoja de servicio", pnj: "Ficha de inteligencia", vehiculo: "Parque móvil",
      exito: "Éxito", fallo: "Fallo", parcial: "Éxito parcial", critico: "Fallo crítico",
      monitor: "Monitor de estado", entrenamiento: "Entrenamiento avanzado", contactos: "Conozco a un tipo…"
    }
  },
  hardboiled: {
    id: "hardboiled", label: "Hard Boiled", sub: "Cine de acción de Hong Kong", tema: "kowloon",
    motivaciones: "cine", sello: "喋血",
    packs: { entrenamientos: `${SYS}.hb-entrenamientos`, habilidades: `${SYS}.hb-habilidades` },
    reglas: { rafagaSA: true, multiCaC: true, dosArmas: true, recargaTeatral: true, noEsTanGrave: true, fueraDeCamara: true },
    textos: {
      pausa: "Corten · 停", hoja: "Reparto", pnj: "Matones y jefes", vehiculo: "Persecución",
      exito: "¡Acción!", fallo: "Corten", parcial: "Con precio", critico: "Toma fallida",
      monitor: "Monitor de estado", entrenamiento: "Papel", contactos: "Conozco a un tipo…"
    }
  },
  yakuza: {
    id: "yakuza", label: "Blood of the Yakuza", sub: "Cine de yakuzas", tema: "irezumi",
    motivaciones: "cine", sello: "極道",
    packs: { entrenamientos: `${SYS}.yak-entrenamientos`, habilidades: `${SYS}.yak-habilidades` },
    reglas: { rafagaSA: true, multiCaC: false, dosArmas: false, recargaTeatral: false, noEsTanGrave: true, fueraDeCamara: true },
    textos: {
      pausa: "一時停止", hoja: "Registro del clan", pnj: "Expediente marubō", vehiculo: "Vehículo",
      exito: "成功", fallo: "失敗", parcial: "半", critico: "凶",
      monitor: "Monitor de estado", entrenamiento: "Rango", contactos: "Conozco a un tipo…"
    }
  }
};

/** Reglas opcionales: id → nombre en cada ambientación. */
export const REGLAS = {
  rafagaSA: { base: "Regla de John Woo", hardboiled: "Regla de John Woo", yakuza: "Regla de John Woo",
    desc: "Tantos disparos semiautomáticos como tu Disparar; cada disparo tras el primero +1 a la Dificultad." },
  multiCaC: { base: "Regla de Jackie Chan", hardboiled: "Regla de Jackie Chan", yakuza: "Regla de Jackie Chan",
    desc: "Tantos ataques cuerpo a cuerpo como la mitad de tu Luchar (redondeando arriba); +1 a la Dificultad tras el primero." },
  dosArmas: { base: "Regla de Chow Yun Fat", hardboiled: "Regla de Chow Yun Fat", yakuza: "Regla de Chow Yun Fat",
    desc: "Dos armas cortas a la vez: una sola tirada y +2D al daño del arma que más cause." },
  recargaTeatral: { base: "Regla de Johnny Wong", hardboiled: "Regla de Johnny Wong", yakuza: "Regla de Johnny Wong",
    desc: "Imita el ruido de la escopeta de corredera mientras finges recargar: +1D al siguiente disparo." },
  noEsTanGrave: { base: "Regla de Tsui Hark", hardboiled: "Regla de Tsui Hark", yakuza: "Regla de «Beat» Takeshi",
    desc: "Sustituye «No es tan grave como parece»: 1 Drama cancela todo el daño menos 1, que el Blindaje no absorbe." },
  fueraDeCamara: { base: "Regla de Ringo Lam", hardboiled: "Regla de Ringo Lam", yakuza: "Regla de Takashi Miike",
    desc: "Se recarga fuera de cámara: no se cuenta la munición. El DJ puede pagar 1 Drama para dejar un arma sin balas." },
  estres: { base: "A la deriva: estrés y trauma", hardboiled: "A la deriva: estrés y trauma", yakuza: "A la deriva: estrés y trauma",
    desc: "Monitor de Estrés, crisis, chequeos de Trauma y patologías de estrés postraumático." }
};

export function ambientacionMundo() {
  try { return game.settings.get(SYS, "ambientacion") || "base"; } catch { return "base"; }
}
export function ambientacionDe(actor) {
  const propia = actor?.system?.ambientacion;
  return AMBIENTACIONES[propia] ? propia : ambientacionMundo();
}
export const amb = id => AMBIENTACIONES[id] ?? AMBIENTACIONES.base;
export const temaDe = actor => amb(ambientacionDe(actor)).tema;

/** ¿Está activa una regla opcional? Ajuste del mundo: «auto» sigue la ambientación del mundo. */
export function reglaActiva(id) {
  let v = "auto";
  try { v = game.settings.get(SYS, `regla-${id}`); } catch { /* sin ajustes aún */ }
  if (v === "si") return true;
  if (v === "no") return false;
  if (id === "estres") return false;
  return !!amb(ambientacionMundo()).reglas[id];
}
export const nombreRegla = id => REGLAS[id]?.[ambientacionMundo()] ?? REGLAS[id]?.base ?? id;

registraDatos({ AMBIENTACIONES, REGLAS });
