import { MANIOBRAS, ESTADOS_VEHICULO, TIPOS_VEHICULO, VEL_UNIDAD } from "../config.mjs";
import { HojaActorHdS } from "./base-actor.mjs";
import { plantilla, aviso } from "../util.mjs";
import { obtenerActorSync } from "../dice/motor.mjs";
import { maniobra, accidente, atropellar, saltar, taller, pilotoDe } from "../apps/vehiculos.mjs";
import { t } from "../i18n.mjs";

export class HojaVehiculo extends HojaActorHdS {
  static DEFAULT_OPTIONS = {
    classes: ["hds-vehiculo"],
    position: { width: 760, height: 660 },
    actions: {
      maniobra: HojaVehiculo.#maniobra, accidente: HojaVehiculo.#accidente, atropellar: HojaVehiculo.#atropellar,
      saltar: HojaVehiculo.#saltar, taller: HojaVehiculo.#taller, quitarTripulante: HojaVehiculo.#quitar,
      abrirTripulante: HojaVehiculo.#abrir, disparar: HojaVehiculo.#disparar
    }
  };
  static PARTS = { hoja: { template: plantilla("actor/vehiculo.hbs"), scrollable: [".hds-tab.active"] } };

  get pestanas() {
    return [
      { id: "ficha", label: t("hermanos-de-sangre.UI.Ficha"), icono: "vehiculo" },
      { id: "maniobras", label: t("hermanos-de-sangre.UI.Maniobras"), icono: "maniobras" },
      { id: "armamento", label: t("hermanos-de-sangre.UI.Armamento"), icono: "combate" },
      { id: "notas", label: t("hermanos-de-sangre.UI.Notas"), icono: "historia" }
    ];
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const s = this.actor.system;
    const casillas = Array.from({ length: Math.min(200, s.estructura.max) }, (_, i) => {
      const extra = i - s.casillasSin;
      return { n: i, marcada: i < s.marcadas, ruta: "estructura", estado: extra >= 0 ? ESTADOS_VEHICULO[extra] : null };
    });
    const tripulante = uuid => { const a = obtenerActorSync(uuid); return a ? { uuid, name: a.name, img: a.img } : { uuid, name: t("hermanos-de-sangre.UI.NoEncontrado"), img: "icons/svg/mystery-man.svg" }; };
    const aereo = s.tipo === "aereo";
    Object.assign(ctx, {
      casillas: casillas.filter(c => !c.estado), casillasEstado: casillas.filter(c => c.estado),
      tipos: TIPOS_VEHICULO, velKmh: s.velEf ? `≈ ${s.velEf * VEL_UNIDAD[s.tipo]} km/h` : `hasta ≈ 20 km/h`,
      piloto: s.piloto ? tripulante(s.piloto) : null,
      artillero: s.artillero ? tripulante(s.artillero) : null,
      ocupantes: s.ocupantes.map(tripulante),
      plazas: `${s.ocupantes.length + (s.piloto ? 1 : 0)} / ${s.tri + s.pas}`,
      maniobras: Object.entries(MANIOBRAS).filter(([, m]) => aereo ? !m.corta : !m.aereo).map(([k, m]) => ({ k, ...m })),
      armas: this._armas(),
      estadoTxt: { sin: t("hermanos-de-sangre.UI.SinDanos"), leve: t("hermanos-de-sangre.UI.DanosLeves"), grave: t("hermanos-de-sangre.UI.DanosGraves"), inmovilizado: t("hermanos-de-sangre.UI.Inmovilizado"), destruido: t("hermanos-de-sangre.UI.Destruido") }[s.estado],
      notas: await this._enriquecer(s.notas),
      aereo
    });
    return ctx;
  }

  _admite(item) { return ["arma", "equipo", "blindaje"].includes(item.type); }

  /** Arrastrar un actor: primero piloto, después ocupantes. Con Mayús, artillero. */
  async _soltarActor(actor, event) {
    if (actor.type === "vehiculo") return;
    const s = this.actor.system;
    if (event.shiftKey) return this.actor.update({ "system.artillero": actor.uuid });
    if (!s.piloto) return this.actor.update({ "system.piloto": actor.uuid });
    if (s.piloto === actor.uuid || s.ocupantes.includes(actor.uuid)) return;
    if (s.ocupantes.length + 1 >= s.tri + s.pas) aviso(t("hermanos-de-sangre.UI.ElVehiculoVaPorEncimaDe"), "warn");
    return this.actor.update({ "system.ocupantes": [...s.ocupantes, actor.uuid] });
  }

  static #maniobra(event, el) { return maniobra(this.actor, el.dataset.maniobra); }
  static #accidente() { return accidente(this.actor); }
  static #atropellar() { return atropellar(this.actor); }
  static #saltar() { return saltar(this.actor); }
  static #taller(event, el) { return taller(this.actor, el.dataset.tipo); }
  static #quitar(event, el) {
    const u = el.dataset.uuid, s = this.actor.system;
    if (s.piloto === u) return this.actor.update({ "system.piloto": "" });
    if (s.artillero === u) return this.actor.update({ "system.artillero": "" });
    return this.actor.update({ "system.ocupantes": s.ocupantes.filter(x => x !== u) });
  }
  static #abrir(event, el) { obtenerActorSync(el.dataset.uuid)?.sheet.render({ force: true }); }
  /** Armas integradas: se usan con Operar del artillero (o del piloto). */
  static #disparar(event, el) {
    const arma = this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId);
    const tirador = obtenerActorSync(this.actor.system.artillero) ?? pilotoDe(this.actor);
    if (!arma || !tirador) return aviso(t("hermanos-de-sangre.UI.AsignaUnArtilleroOPiloto"), "warn");
    return import("../dice/rls.mjs").then(m => m.rls(tirador, { arma, capacidad: "operar", titulo: `${arma.name} (${this.actor.name})`, rapido: event.shiftKey }));
  }
}
