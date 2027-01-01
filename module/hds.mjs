/**
 * Hermanos de Sangre para Foundry VTT.
 * Juego base (operaciones especiales) y hacks: Hard Boiled, Blood of the Yakuza y A la deriva.
 */
import { SYS, RUTA, ESTADOS, CAPACIDADES } from "./config.mjs";
import { configurarEstados } from "./compat.mjs";
import { AMBIENTACIONES, ambientacionMundo, amb, reglaActiva } from "./ambientaciones.mjs";
import { registrarAjustes } from "./settings.mjs";
import { PersonajeData, PnjData, VehiculoData } from "./data/actor-models.mjs";
import { ArmaData, BlindajeData, EquipoData, HabilidadData, EntrenamientoData, ContactoData, PatologiaData, PatogenoData } from "./data/item-models.mjs";
import { ActorHdS } from "./documents/actor.mjs";
import { ItemHdS } from "./documents/item.mjs";
import { CombatHdS, registrarCombate } from "./documents/combat.mjs";
import { HojaPersonaje } from "./sheets/personaje.mjs";
import { HojaPnj } from "./sheets/pnj.mjs";
import { HojaVehiculo } from "./sheets/vehiculo.mjs";
import { HojaItem } from "./sheets/item.mjs";
import { registrarChat } from "./hooks/chat.mjs";
import { registrarHelpers, PARCIALES } from "./helpers.mjs";
import { rls } from "./dice/rls.mjs";
import { valorDano } from "./dice/motor.mjs";
import { registrarSocket, aviso, teclado } from "./util.mjs";
import { MesaDJ } from "./apps/mesa-dj.mjs";
import { Persecucion } from "./apps/persecucion.mjs";
import { pedirEstres, sumarEstres } from "./estres.mjs";
import { generarContacto } from "./apps/kag.mjs";
import { Reclutamiento } from "./apps/reclutamiento.mjs";
import { registrarSoporte } from "./soporte.mjs";
import { t as tr, D } from "./i18n.mjs";

registrarSoporte({ id: "hermanos-de-sangre", tipo: "system", titulo: D("hermanos-de-sangre.Datos._.HermanosDeSangre", "Hermanos de Sangre"), repo: "https://github.com/elfonochasis/foundryvtt_hermanosdesangre" });

Hooks.once("init", () => {
  console.log(`${SYS} | Iniciando Hermanos de Sangre`);
  registrarAjustes();

  CONFIG.Actor.documentClass = ActorHdS;
  CONFIG.Item.documentClass = ItemHdS;
  CONFIG.Combat.documentClass = CombatHdS;
  Object.assign(CONFIG.Actor.dataModels, { personaje: PersonajeData, pnj: PnjData, vehiculo: VehiculoData });
  Object.assign(CONFIG.Item.dataModels, {
    arma: ArmaData, blindaje: BlindajeData, equipo: EquipoData, habilidad: HabilidadData, entrenamiento: EntrenamientoData,
    contacto: ContactoData, patologia: PatologiaData, patogeno: PatogenoData
  });
  CONFIG.Actor.trackableAttributes = {
    personaje: { bar: ["salud", "drama", "estres"], value: ["reaccion", "apuntar"] },
    pnj: { bar: ["salud"], value: ["reaccion"] },
    vehiculo: { bar: ["estructura"], value: ["velEf", "bliEf"] }
  };
  CONFIG.Combat.initiative = { formula: "1d6 + @iniciativa", decimals: 0 };

  configurarEstados(ESTADOS);
  CONFIG.specialStatusEffects.DEFEATED = "muerto";

  const DSC = foundry.applications?.apps?.DocumentSheetConfig ?? globalThis.DocumentSheetConfig;
  try { DSC.unregisterSheet(Actor, "core", foundry.appv1?.sheets?.ActorSheet ?? globalThis.ActorSheet); } catch { /* sin hoja core */ }
  try { DSC.unregisterSheet(Item, "core", foundry.appv1?.sheets?.ItemSheet ?? globalThis.ItemSheet); } catch { /* sin hoja core */ }
  DSC.registerSheet(Actor, SYS, HojaPersonaje, { types: ["personaje"], makeDefault: true, label: tr("hermanos-de-sangre.UI.HojaDePersonajeHds") });
  DSC.registerSheet(Actor, SYS, HojaPnj, { types: ["pnj"], makeDefault: true, label: tr("hermanos-de-sangre.UI.HojaDePnjHds") });
  DSC.registerSheet(Actor, SYS, HojaVehiculo, { types: ["vehiculo"], makeDefault: true, label: tr("hermanos-de-sangre.UI.HojaDeVehiculoHds") });
  DSC.registerSheet(Item, SYS, HojaItem, { makeDefault: true, label: tr("hermanos-de-sangre.UI.ObjetoHds") });

  registrarHelpers();
  const cargar = foundry.applications?.handlebars?.loadTemplates ?? globalThis.loadTemplates;
  cargar(Object.fromEntries(Object.entries(PARCIALES).map(([k, p]) => [k, `${RUTA}/templates/${p}`])));

  registrarChat();
  registrarCombate();

  game.hds = {
    rls, valorDano, MesaDJ, Persecucion, Reclutamiento, pedirEstres, sumarEstres, generarContacto,
    /** Uso de un objeto desde una macro. */
    usarItem: async uuid => (await fromUuid(uuid))?.usar(),
    /** RlS de una Capacidad desde una macro (actor del token seleccionado o asignado). */
    tirar: (cap, opts = {}) => {
      const actor = canvas.tokens?.controlled[0]?.actor ?? game.user.character;
      if (!actor) return aviso(tr("hermanos-de-sangre.UI.SeleccionaUnTokenOAsignaUn"), "warn");
      return rls(actor, { capacidad: cap, ...opts });
    }
  };
});

function marcarCuerpo(body) {
  if (!game.settings.get(SYS, "temaInterfaz")) return;
  body.classList.add("hds-ui", `hds-tema-${amb(ambientacionMundo()).tema}`);
}
Hooks.once("setup", () => marcarCuerpo(document.body));
/* v14: las aplicaciones se pueden separar en ventanas propias; su <body> también lleva el tema */
Hooks.on("renderApplicationV2", (_app, el) => {
  if (el?.classList?.contains("hds")) teclado(el);
  const body = el?.ownerDocument?.body;
  if (body && body !== document.body && !body.classList.contains("hds-ui")) marcarCuerpo(body);
});

Hooks.once("ready", () => {
  registrarSocket();
  if (game.user.isGM && !game.settings.get(SYS, "version-mundo")) {
    game.settings.set(SYS, "version-mundo", game.system.version);
    const a = amb(ambientacionMundo());
    ChatMessage.create({
      whisper: [game.user.id], speaker: { alias: tr("hermanos-de-sangre.Datos._.HermanosDeSangre") },
      content: `<div class="hds-card hds-bienvenida tema-${a.tema}"><header><h3>${a.label}</h3></header>
        <p>${tr("hermanos-de-sangre.UI.AmbientacionDelMundo")} <b>${a.label}</b> ${tr("hermanos-de-sangre.UI.SubCambialaEn", { sub: a.sub })} <i>${tr("hermanos-de-sangre.UI.ConfiguracionDelJuegoHermanosDeSangre")}</i>.</p>
        <p>${tr("hermanos-de-sangre.UI.La")} <b>${tr("hermanos-de-sangre.UI.MesaDelDj")}</b> ${tr("hermanos-de-sangre.UI.EstaEnLosControlesDeToken")}</p>
        <p>${tr("hermanos-de-sangre.UI.CreaUnPersonajeYPulsa")} <b>${tr("hermanos-de-sangre.UI.Reclutamiento")}</b> ${tr("hermanos-de-sangre.UI.EnSuHojaParaElAsistente")}</p></div>`
    });
  }
});

/* Controles de escena: Mesa del DJ y Persecución */
Hooks.on("getSceneControlButtons", controls => {
  const tools = [
    { name: "hdsMesa", title: tr("hermanos-de-sangre.UI.MesaDelDjHermanosDeSangre"), icon: "fa-solid fa-clipboard-list", button: true, visible: game.user.isGM, order: 90, fn: () => MesaDJ.abrir() },
    { name: "hdsPersecucion", title: tr("hermanos-de-sangre.UI.Persecucion"), icon: "fa-solid fa-person-running", button: true, visible: game.user.isGM, order: 91, fn: () => Persecucion.abrir() }
  ];
  if (Array.isArray(controls)) {
    const tok = controls.find(c => c.name === "token");
    if (tok) for (const t of tools) tok.tools.push({ ...t, onClick: t.fn });
  } else {
    const tok = controls.tokens ?? controls.token;
    if (tok?.tools) for (const t of tools) tok.tools[t.name] = { ...t, onChange: t.fn };
  }
});

/* Pausa tematizada */
Hooks.on("renderGamePause", (app, html) => {
  const el = html instanceof HTMLElement ? html : html?.[0];
  if (!el) return;
  const a = amb(ambientacionMundo());
  const cap = el.querySelector("figcaption");
  if (cap) cap.textContent = a.textos.pausa;
  const img = el.querySelector("img");
  if (img) img.src = `${RUTA}/icons/marca/pausa-${a.tema}.svg`;
  el.classList.add(`hds-pausa`, `tema-${a.tema}`);
});

/* Macros: arrastrar objetos y Capacidades a la barra */
Hooks.on("hotbarDrop", (bar, data, slot) => {
  if (data.type === "Item") {
    const item = fromUuidSync(data.uuid);
    if (!item?.parent) return;
    crearMacro(item.name, item.img, `game.hds.usarItem("${data.uuid}");`, slot);
    return false;
  }
  if (data.type === "hds-capacidad") {
    const c = CAPACIDADES[data.cap];
    crearMacro(tr("hermanos-de-sangre.UI.RlsLabel", { label: c.label }), `${RUTA}/icons/ui/dado.svg`, `game.hds.tirar("${data.cap}", { rapido: event?.shiftKey });`, slot);
    return false;
  }
});

async function crearMacro(name, img, command, slot) {
  let m = game.macros.find(x => x.name === name && x.command === command && x.isOwner);
  m ??= await Macro.create({ name, img, type: "script", command, flags: { [SYS]: { auto: true } } });
  return game.user.assignHotbarMacro(m, slot);
}

/* Dice So Nice: colores de cada ambientación */
Hooks.once("diceSoNiceReady", dice3d => {
  const sets = {
    expediente: { foreground: "#f4efe4", background: "#a3161d", outline: "#2a0507", edge: "#7d1016" },
    kowloon: { foreground: "#ff2f86", background: "#0d0f14", outline: "#29e0ff", edge: "#191c26" },
    irezumi: { foreground: "#1b1714", background: "#efe6d2", outline: "#b3261e", edge: "#d9ccb1" }
  };
  const actual = amb(ambientacionMundo()).tema;
  for (const [k, c] of Object.entries(sets)) {
    dice3d.addColorset({ name: `hds-${k}`, description: tr("hermanos-de-sangre.UI.HermanosDeSangreK", { k }), category: tr("hermanos-de-sangre.Datos._.HermanosDeSangre"), texture: "none", material: "plastic", ...c }, k === actual ? "default" : "no");
  }
});
