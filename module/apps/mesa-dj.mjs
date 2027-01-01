import { SYS, CAPACIDADES, SITUACIONES_ESTRES, etiquetaDificultad } from "../config.mjs";
import { amb, ambientacionMundo, REGLAS, reglaActiva, nombreRegla } from "../ambientaciones.mjs";
import { pedirEstres } from "../estres.mjs";
import { Persecucion } from "./persecucion.mjs";
import { plantilla, datosForm, aviso, html, renderizar } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

/** Mesa del DJ: pedir tiradas, Drama, KAG, Avance, Estrés y persecuciones. */
export class MesaDJ extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hds-mesa-dj",
    classes: ["hds", "hds-app", "hds-mesa"],
    tag: "form",
    window: { title: "hermanos-de-sangre.UI.MesaDelDj", icon: "fa-solid fa-clipboard-list", resizable: true },
    position: { width: 520, height: "auto" },
    form: { submitOnChange: false, closeOnSubmit: false },
    actions: {
      pedir: MesaDJ.#pedir, drama: MesaDJ.#drama, sesion: MesaDJ.#sesion, mision: MesaDJ.#mision,
      estres: MesaDJ.#estres, persecucion: () => Persecucion.abrir(), sinMunicion: MesaDJ.#sinMunicion
    }
  };
  static PARTS = { main: { template: plantilla("apps/mesa-dj.hbs") } };

  static abrir() { return (foundry.applications.instances.get("hds-mesa-dj") ?? new MesaDJ()).render({ force: true }); }

  async _prepareContext() {
    const a = amb(ambientacionMundo());
    return {
      tema: a.tema, amb: a,
      capacidades: Object.entries(CAPACIDADES).map(([k, c]) => ({ k, label: c.label })),
      dificultades: [8, 10, 12, 14, 16, 18].map(v => ({ v, label: `${v} · ${etiquetaDificultad(v)}`, sel: v === 12 })),
      estres: reglaActiva("estres"), situaciones: SITUACIONES_ESTRES,
      reglas: Object.keys(REGLAS).map(k => ({ k, nombre: nombreRegla(k), on: reglaActiva(k), desc: REGLAS[k].desc })),
      fueraDeCamara: reglaActiva("fueraDeCamara"), nombreFdc: nombreRegla("fueraDeCamara"),
      pjs: this._pjs().map(p => ({ id: p.id, name: p.name, img: p.img, drama: p.system.drama.value, kag: `${p.system.kag.libres}/${p.system.kag.max}`, avance: p.system.avance.value }))
    };
  }

  _onRender() {
    const tema = amb(ambientacionMundo()).tema;
    for (const t of ["expediente", "kowloon", "irezumi"]) this.element.classList.toggle(`tema-${t}`, t === tema);
  }

  _pjs() { return game.actors.filter(a => a.type === "personaje" && a.hasPlayerOwner); }

  /** Seleccionados si los hay; si no, todos los PJ con jugador. */
  _destino() {
    const sel = (canvas.tokens?.controlled ?? []).map(t => t.actor).filter(a => a?.type === "personaje");
    return sel.length ? sel : this._pjs();
  }

  static async #pedir() {
    const f = datosForm(this.element);
    const cap = f.cap, dif = Number(f.dif) || 12;
    const d = { tipo: "pedida", tema: amb(ambientacionMundo()).tema, cap, capLabel: CAPACIDADES[cap].label, dif, difLabel: etiquetaDificultad(dif), titulo: f.motivo || CAPACIDADES[cap].label, motivo: f.motivo };
    return ChatMessage.create({ content: await renderizar("chat/pedida.hbs", d), flags: { [SYS]: d } });
  }
  static async #drama(event, el) {
    const delta = Number(el.dataset.delta) || 1;
    for (const a of this._destino()) await a.update({ "system.drama.value": Math.clamp(a.system.drama.value + delta, 0, 3) });
    this.render();
  }
  static async #sesion() {
    for (const a of this._pjs()) {
      await a.update({ "system.kag.usados": 0 });
      const enEscena = a.items.filter(i => i.type === "contacto" && i.system.enEscena).map(i => ({ _id: i.id, "system.enEscena": false }));
      if (enEscena.length) await a.updateEmbeddedDocuments("Item", enEscena);
    }
    aviso(tr("hermanos-de-sangre.UI.NuevaSesionContactosKagDisponiblesDe"));
    this.render();
  }
  static async #mision() {
    for (const a of this._destino()) await a.update({ "system.avance.value": a.system.avance.value + 1, "system.avance.total": a.system.avance.total + 1 });
    aviso(tr("hermanos-de-sangre.UI.MisionCompletada1PuntoDeAvance"));
    this.render();
  }
  static async #estres() {
    const f = datosForm(this.element);
    const actores = this._destino();
    if (!actores.length) return aviso(tr("hermanos-de-sangre.UI.NoHayPjALosQue"), "info");
    return pedirEstres(f.situacion, actores);
  }
  /** Ringo Lam / Takashi Miike: el DJ paga 1 Drama para dejar un arma sin balas. */
  static async #sinMunicion(event, el) {
    const a = game.actors.get(el.dataset.id);
    if (!a) return;
    const lleno = a.system.drama.value >= 3;
    if (lleno) await a.update({ "system.bonoProximo": (a.system.bonoProximo ?? 0) + 2 });
    else await a.update({ "system.drama.value": a.system.drama.value + 1 });
    await ChatMessage.create({ content: `<div class="hds-card hds-nota tema-${amb(ambientacionMundo()).tema}"><p><b>${nombreRegla("fueraDeCamara")}</b>${tr("hermanos-de-sangre.UI.ClicClicElArmaDe")} <b>${html(a.name)}</b> ${tr("hermanos-de-sangre.UI.SeQuedaSinBalasP", { p: lleno ? tr("hermanos-de-sangre.UI.DramaAlMaximo2ASu") : tr("hermanos-de-sangre.UI.Gana1PuntoDeDrama") })}</p></div>`, speaker: { alias: "DJ" } });
    this.render();
  }
}
