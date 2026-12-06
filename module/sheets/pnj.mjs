import { CAPACIDADES, MONITOR } from "../config.mjs";
import { HojaActorHdS } from "./base-actor.mjs";
import { plantilla } from "../util.mjs";

export class HojaPnj extends HojaActorHdS {
  static DEFAULT_OPTIONS = {
    classes: ["hds-pnj"],
    position: { width: 720, height: 680 },
    actions: { categoria: HojaPnj.#categoria }
  };
  static PARTS = { hoja: { template: plantilla("actor/pnj.hbs"), scrollable: [".hds-tab"] } };

  get pestanas() {
    return [
      { id: "ficha", label: "Ficha", icono: "ficha" },
      { id: "arsenal", label: "Arsenal", icono: "combate" },
      { id: "notas", label: "Notas", icono: "historia" }
    ];
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const a = this.actor, s = a.system;
    const items = t => a.items.filter(i => i.type === t).sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0));
    Object.assign(ctx, {
      capacidades: this._capacidades().map(c => ({ ...c, propia: c.fuente !== null && c.fuente !== undefined })),
      monitor: this._monitor(s.salud.marcadas, MONITOR, "salud"),
      armas: this._armas(),
      blindajes: items("blindaje"), equipo: items("equipo"), habilidades: items("habilidad"),
      categorias: [
        { k: "figurante", label: "Figurante", desc: "Nivel 0–1, cae con cualquier daño" },
        { k: "secundario", label: "Secundario", desc: "Nivel, Motivación y especialidades" },
        { k: "principal", label: "Principal", desc: "Capacidades completas (15–30 puntos)" }
      ].map(c => ({ ...c, sel: c.k === s.categoria })),
      principal: s.categoria === "principal",
      rango: s.categoria === "principal" ? (s.puntosCapacidad >= 26 ? "Superior" : s.puntosCapacidad >= 21 ? "Élite" : s.puntosCapacidad >= 15 ? "Importante" : "En construcción") : null,
      descripcion: await this._enriquecer(s.descripcion),
      confidencial: await this._enriquecer(s.confidencial)
    });
    return ctx;
  }

  static #categoria(event, el) { return this.actor.update({ "system.categoria": el.dataset.cat }); }
}
