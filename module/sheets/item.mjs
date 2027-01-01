import { SYS, TIPOS_ARMA, EFECTOS, ALCANCES, CAPACIDADES, GRADOS, KAG_MODALIDAD, KAG_TABLAS } from "../config.mjs";
import { amb, ambientacionDe, AMBIENTACIONES } from "../ambientaciones.mjs";
import { plantilla, enriquecer } from "../util.mjs";
import { TEMAS, cambiarPestana } from "./base-actor.mjs";
import { t as tr, registraDatos } from "../i18n.mjs";

import { delFormulario, listaViva } from "../guardado.mjs";
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class HojaItem extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["hds", "hds-hoja", "hds-item"],
    form: { submitOnChange: true },
    window: { resizable: true },
    position: { width: 560, height: 560 },
    actions: {
      pestana: HojaItem.#pestana, imagen: HojaItem.#imagen, efecto: HojaItem.#efecto, capEnt: HojaItem.#capEnt,
      addSit: HojaItem.#addSit, delSit: HojaItem.#delSit, usar: HojaItem.#usar
    }
  };
  static PARTS = { hoja: { template: plantilla("item/item.hbs"), scrollable: [".hds-tab.active"] } };

  tabGroups = { primary: "datos" };

  get tema() { return amb(ambientacionDe(this.item.actor)).tema; }

  get pestanas() {
    const p = [{ id: "datos", label: tr("hermanos-de-sangre.UI.Datos"), icono: "ficha" }, { id: "descripcion", label: tr("hermanos-de-sangre.UI.Descripcion"), icono: "historia" }];
    if (this.item.type === "habilidad") p.splice(1, 0, { id: "auto", label: tr("hermanos-de-sangre.UI.Automatizacion"), icono: "especial" });
    return p;
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const it = this.item, s = it.system;
    const pest = this.pestanas;
    if (!pest.find(p => p.id === this.tabGroups.primary)) this.tabGroups.primary = "datos";
    Object.assign(ctx, {
      item: it, system: s, source: it._source.system, editable: this.isEditable, tema: this.tema, ruta: `systems/${SYS}`,
      tipoLabel: game.i18n.localize(`TYPES.Item.${it.type}`),
      pestanas: pest.map(p => ({ ...p, activa: p.id === this.tabGroups.primary, icono: `systems/${SYS}/icons/ui/${p.icono}.svg` })),
      tab: Object.fromEntries(pest.map(p => [p.id, p.id === this.tabGroups.primary ? "active" : ""])),
      [`es_${it.type}`]: true,
      tiposArma: Object.entries(TIPOS_ARMA).map(([k, v]) => ({ k, label: v.label })),
      alcances: [{ k: "", label: tr("hermanos-de-sangre.UI.SegunElTipo") }, ...Object.entries(ALCANCES).map(([k, v]) => ({ k, label: `${v.label} (${v.dist})` }))],
      efectos: Object.entries(EFECTOS).filter(([, e]) => !e.basico).map(([k, e]) => ({ k, label: e.label, on: s.efectos?.includes(k), desc: e.desc })),
      capacidades: Object.entries(CAPACIDADES).map(([k, c]) => ({ k, label: c.label, on: s.capacidades?.includes?.(k) })),
      grados: Object.entries(GRADOS).map(([k, g]) => ({ k, label: g.label })),
      modalidades: Object.entries(KAG_MODALIDAD).map(([k, m]) => ({ k, label: `${m.label} (${m.desc})` })),
      kagTablas: Object.entries(KAG_TABLAS).map(([k, t]) => ({ k, label: t.label, valor: s[k] })),
      ambientaciones: Object.values(AMBIENTACIONES).map(a => ({ k: a.id, label: a.label })),
      descripcion: await enriquecer(s.descripcion, { relativeTo: it, secrets: it.isOwner }),
      claves: CLAVES
    });
    return ctx;
  }

  /** Los modificadores situacionales llegan como {0:{…},1:{…}}: se convierten en array. */
  _processFormData(event, form, formData) {
    // Antes, lo que el esquema rechazaría se ajusta o se queda como estaba: un solo valor malo no puede dejar la hoja sin guardar.
    const data = delFormulario(this, super._processFormData(event, form, formData));
    const sit = data?.system?.situacionales;
    if (sit && !Array.isArray(sit)) data.system.situacionales = Object.keys(sit).sort((a, b) => a - b).map(k => sit[k]);
    return data;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    for (const t of TEMAS) this.element.classList.toggle(`tema-${t}`, t === this.tema);
  }

  static #pestana(event, el) { cambiarPestana(this, el.dataset.tab); }

  static async #imagen() {
    const FP = foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
    return new FP({ type: "image", current: this.item.img, callback: path => this.item.update({ img: path }) }).browse();
  }
  static #efecto(event, el) {
    const k = el.dataset.efecto;
    const set = new Set(this.item.system.efectos);
    set.has(k) ? set.delete(k) : set.add(k);
    return this.item.update({ "system.efectos": [...set] });
  }
  static #capEnt(event, el) {
    const k = el.dataset.cap;
    const set = new Set(this.item.system.capacidades);
    set.has(k) ? set.delete(k) : set.add(k);
    return this.item.update({ "system.capacidades": [...set] });
  }
  static #addSit() {
    const l = listaViva(this, "system.situacionales");
    l.push({ capacidades: "", tipo: "dif", valor: -2, condicion: "" });
    return this.item.update({ "system.situacionales": l });
  }
  static #delSit(event, el) {
    const l = listaViva(this, "system.situacionales");
    l.splice(Number(el.dataset.n), 1);
    return this.item.update({ "system.situacionales": l });
  }
  static #usar(event) { return this.item.usar({ rapido: event.shiftKey }); }
}

/** Claves de automatización reconocidas por el sistema. */
export const CLAVES = [
  { k: "", label: "— Ninguna (solo texto o situacionales) —" },
  { k: "duro", label: "Duro: Blindaje 1 si no llevas" },
  { k: "proteccion", label: "Protección: +1 al Blindaje que lleves" },
  { k: "artesMarciales", label: "Artes marciales / Puños de acero: desarmado sin dividir" },
  { k: "tiradorLetal", label: "Tirador letal: Punto vital con armas de fuego" },
  { k: "pistolero", label: "Pistolero: +1 RlS y +1D con pistolas y revólveres" },
  { k: "caminoEspada", label: "El camino de la espada: +1 RlS y +1D con espadas japonesas" },
  { k: "matarEnSilencio", label: "Matar en silencio: Punto vital en ataques sigilosos" },
  { k: "paciencia", label: "Paciencia: apuntar hasta 5 asaltos" },
  { k: "kag2", label: "Amigos en todas partes / Contactos en el infierno: KAG +2" },
  { k: "deCabeza", label: "De cabeza sin pensar: Reacción +3" },
  { k: "furia", label: "Furia: +2 a tu siguiente ataque tras sufrir daño" },
  { k: "aprovecharCobertura", label: "Aprovechar la cobertura: +2 a quien te ataque a cubierto" },
  { k: "conductorExperto", label: "Conductor experto / Sacar el máximo: +1 Velocidad" },
  { k: "conduccionCombate", label: "Conducción de combate: +1 Estructura" },
  { k: "expertoEvasion", label: "Experto en evasión: −2 al huir a pie (persecuciones)" },
  { k: "parkourExtremo", label: "Parkour extremo: −1 en persecuciones a pie" },
  { k: "contencion", label: "Contención: mitad de daño en accidentes" },
  { k: "mecanicoExperto", label: "Mecánico experto: −2 y mitad de tiempo al reparar" },
  { k: "sanitarioExperto", label: "Sanitario experto: primeros auxilios mejorados" },
  { k: "quedateConmigo", label: "Quédate conmigo: resucitar a un caído" },
  { k: "enLaLineaDeFuego", label: "En la línea de fuego: interponerse por 1 Drama" }
];

registraDatos({ CLAVES });
