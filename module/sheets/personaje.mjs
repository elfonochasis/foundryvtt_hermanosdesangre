import { SYS, CAPACIDADES, MONITOR, MONITOR_ESTRES, GRADOS, TABLA_MOTIVACIONES, TABLA_VIRTUDES, TABLA_DEFECTOS, KAG_MODALIDAD, CURACION } from "../config.mjs";
import { amb, ambientacionDe, reglaActiva, nombreRegla } from "../ambientaciones.mjs";
import { HojaActorHdS } from "./base-actor.mjs";
import { plantilla, confirmar, aviso, DialogV2, html, tirar2d6, datosForm } from "../util.mjs";
import { rls } from "../dice/rls.mjs";
import { hablante } from "../dice/motor.mjs";
import { tomarTranquilizantes, rollTrauma, sumarEstres, controlEpisodio, tiempoRecuperacion, arribaSoldado } from "../estres.mjs";
import { generarContacto } from "../apps/kag.mjs";
import { Reclutamiento } from "../apps/reclutamiento.mjs";
import { primerosAuxilios, quedateConmigo } from "../apps/curacion.mjs";
import { t as tr } from "../i18n.mjs";

/** Imagen de cada tema para personajes sin retrato propio. */
const SIN_RETRATO = { expediente: "silueta", kowloon: "cartel", irezumi: "tatuaje" };

export class HojaPersonaje extends HojaActorHdS {
  static DEFAULT_OPTIONS = {
    classes: ["hds-personaje"],
    position: { width: 980, height: 840 },
    actions: {
      reclutar: HojaPersonaje.#reclutar,
      mejorar: HojaPersonaje.#mejorar,
      modoAvance: HojaPersonaje.#modoAvance,
      rasgo: HojaPersonaje.#rasgo,
      contacto: HojaPersonaje.#contacto,
      usarContacto: HojaPersonaje.#usarContacto,
      tranquilizantes: HojaPersonaje.#tranquilizantes,
      trauma: HojaPersonaje.#trauma,
      estresManual: HojaPersonaje.#estresManual,
      episodio: HojaPersonaje.#episodio,
      finEpisodio: HojaPersonaje.#finEpisodio,
      arriba: HojaPersonaje.#arriba,
      auxilios: HojaPersonaje.#auxilios,
      quedate: HojaPersonaje.#quedate,
      descanso: HojaPersonaje.#descanso,
      elegirHabilidad: HojaPersonaje.#elegirHabilidad
    }
  };

  static PARTS = { hoja: { template: plantilla("actor/personaje.hbs"), scrollable: [".hds-tab.active"] } };

  modoAvance = false;

  get pestanas() {
    const p = [
      { id: "ficha", label: tr("hermanos-de-sangre.UI.Ficha"), icono: "ficha" },
      { id: "combate", label: tr("hermanos-de-sangre.UI.Combate"), icono: "combate" },
      { id: "especial", label: tr("hermanos-de-sangre.UI.Habilidades2"), icono: "especial" },
      { id: "equipo", label: tr("hermanos-de-sangre.UI.Logistica"), icono: "equipo" },
      { id: "contactos", label: tr("hermanos-de-sangre.UI.Contactos"), icono: "contactos" }
    ];
    if (reglaActiva("estres")) p.push({ id: "psique", label: tr("hermanos-de-sangre.UI.Psique"), icono: "psique" });
    p.push({ id: "historia", label: tr("hermanos-de-sangre.UI.Historia"), icono: "historia" });
    return p;
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const a = this.actor, s = a.system;
    const items = t => a.items.filter(i => i.type === t).sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0));
    const ent = s.entrenamiento;
    const habilidades = items("habilidad").map(h => ({ id: h.id, name: h.name, img: h.img, resumen: h.system.resumen, propia: !ent || h.system.entrenamiento === ent.name, entrenamiento: h.system.entrenamiento, auto: !!h.system.clave || h.system.situacionales.length > 0 }));
    Object.assign(ctx, {
      capacidades: this._capacidades(),
      monitor: this._monitor(s.salud.marcadas, MONITOR, "salud"),
      monitorEstres: this._monitor(s.estres.value, MONITOR_ESTRES, "estres"),
      dramaPips: [0, 1, 2].map(i => ({ n: i, on: i < s.drama.value })),
      armas: this._armas(),
      blindajes: items("blindaje"),
      equipo: items("equipo"),
      contactos: items("contacto").map(c => ({ id: c.id, name: c.name, img: c.img, s: c.system, modalidad: KAG_MODALIDAD[c.system.modalidad]?.label })),
      patologias: items("patologia").map(p => ({ id: p.id, name: p.name, img: p.img, s: p.system, grado: GRADOS[p.system.grado] })),
      patogenos: items("patogeno"),
      entrenamiento: ent ? { id: ent.id, name: ent.name, img: ent.img, lema: ent.system.lema, caps: ent.system.capacidades.map(c => CAPACIDADES[c]?.label).join(" · ") } : null,
      habilidades,
      modoAvance: this.modoAvance,
      apuntarMax: s.claves.has("paciencia") ? 5 : 3,
      apuntarPips: Array.from({ length: s.claves.has("paciencia") ? 5 : 3 }, (_, i) => i < s.apuntar),
      recuperacion: {
        salud: s.salud.marcadas ? this._tiempoCuracion(s.salud.marcadas) : null,
        estres: s.estres.value ? tiempoRecuperacion(s.estres.value) : null,
        estresTratado: s.estres.value ? tiempoRecuperacion(s.estres.value, true) : null
      },
      sinCrear: !s.creado && s.puntosCapacidad === 0,
      armasEnMano: this._armas().filter(x => x.s.equipada),
      // Los iconos por defecto no son retratos: se ve la imagen del tema
      retrato: /\/icons\/actores\/.+\.svg$/.test(a.img ?? "") || /mystery-man/.test(a.img ?? "") ? `${ctx.ruta}/icons/actores/${SIN_RETRATO[ctx.tema] ?? "silueta"}.webp` : a.img,
      retratoIcono: /\.svg$/.test(a.img ?? "") && !/\/icons\/actores\//.test(a.img) && !/mystery-man/.test(a.img),
      nombreLargo: Math.max(12, a.name.length),
      // En el cartel el nombre ocupa varias líneas: manda la palabra más larga y no más de tres líneas
      letrasCartel: Math.max(6, Math.ceil(a.name.length / 2.6), ...a.name.split(/\s+/).map(p => p.length)),
      kagTxt: `${s.kag.libres}/${s.kag.max}`,
      kagPips: Array.from({ length: Math.min(200, s.kag.max) }, (_, i) => ({ n: i, usado: i < s.kag.usados })),
      reglaNoGrave: reglaActiva("noEsTanGrave") ? nombreRegla("noEsTanGrave") : null,
      bio: {
        descripcion: await this._enriquecer(s.bio.descripcion),
        trasfondo: await this._enriquecer(s.bio.trasfondo),
        notas: await this._enriquecer(s.bio.notas)
      }
    });
    return ctx;
  }

  _tiempoCuracion(m) {
    let dias = 0;
    for (let i = 1; i <= Math.min(m, 7); i++) dias += i <= 4 ? 1 : i === 5 ? 2 : i === 6 ? 4 : 8;
    return { normal: `${dias} d`, reposo: tr("hermanos-de-sangre.UI.PDSinReposo", { p: dias * 2 }), medico: tr("hermanos-de-sangre.UI.PDConAtencionMedica", { p: Math.ceil(dias / 2) }) };
  }

  _admite(item) { return item.type !== "contacto" || true; }

  async _soltarItem(item, event) {
    if (item.parent === this.actor) return this._ordenar(item, event);
    if (item.type === "entrenamiento") return this._soltarEntrenamiento(item);
    if (item.type === "habilidad" && this.modoAvance) {
      const ent = this.actor.system.entrenamiento;
      const propia = ent && item.system.entrenamiento === ent.name;
      const coste = propia ? 3 : 6;
      if (this.actor.system.avance.value < coste) return aviso(tr("hermanos-de-sangre.UI.NecesitasCostePuntosDeAvanceTienes", { coste, value: this.actor.system.avance.value }), "warn");
      if (!(await confirmar(tr("hermanos-de-sangre.UI.NuevaHabilidadEspecial"), `${tr("hermanos-de-sangre.UI.Comprar")} <b>${html(item.name)}</b> ${tr("hermanos-de-sangre.UI.PorCostePuntosDeAvance", { coste })}`))) return;
      await this.actor.update({ "system.avance.value": this.actor.system.avance.value - coste });
    }
    return super._soltarItem(item, event);
  }

  async _soltarEntrenamiento(item) {
    const viejo = this.actor.system.entrenamiento;
    if (viejo && !(await confirmar(tr("hermanos-de-sangre.UI.EntrenamientoAvanzado"), `${tr("hermanos-de-sangre.UI.Sustituir")} <b>${html(viejo.name)}</b> por <b>${html(item.name)}</b>?`))) return;
    if (viejo) await viejo.delete();
    const data = item.toObject(); delete data._id;
    await this.actor.createEmbeddedDocuments("Item", [data]);
    if (!this.actor.items.some(i => i.type === "habilidad" && i.system.entrenamiento === item.name)) await HojaPersonaje.#elegirHabilidad.call(this);
  }

  /* ---------------- Acciones ---------------- */

  static #reclutar() { new Reclutamiento({ actor: this.actor }).render({ force: true }); }

  static #modoAvance() { this.modoAvance = !this.modoAvance; this.render(); }

  /** Mejora del personaje: 1 punto por nivel hasta 4; 4→5 cuesta 2. */
  static async #mejorar(event, el) {
    const k = el.dataset.cap;
    const s = this.actor.system;
    const v = s.capacidades[k].value;
    if (v >= 5) return;
    const coste = v >= 4 ? 2 : 1;
    if (s.avance.value < coste) return aviso(tr("hermanos-de-sangre.UI.NecesitasCostePuntoSDeAvance", { coste }), "warn");
    await this.actor.update({ [`system.capacidades.${k}.value`]: v + 1, "system.avance.value": s.avance.value - coste });
  }

  static async #rasgo(event, el) {
    const r = el.dataset.rasgo;
    const tabla = r === "motivacion" ? TABLA_MOTIVACIONES[amb(ambientacionDe(this.actor)).motivaciones] : r === "virtud" ? TABLA_VIRTUDES : TABLA_DEFECTOS;
    const { n, texto, roll } = await tirar2d6(tabla);
    await this.actor.update({ [`system.personalidad.${r}`]: texto });
    roll.toMessage({ speaker: hablante(this.actor), flavor: `${{ motivacion: tr("hermanos-de-sangre.UI.Motivacion"), virtud: tr("hermanos-de-sangre.UI.Virtud"), defecto: tr("hermanos-de-sangre.UI.Defecto") }[r]}: <b>${texto}</b> (${n})` });
  }

  static async #contacto() { return generarContacto(this.actor); }

  static async #usarContacto(event, el) {
    const c = this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId);
    if (!c) return;
    const s = this.actor.system;
    if (!c.system.enEscena) {
      if (s.kag.libres <= 0) return aviso(tr("hermanos-de-sangre.UI.NoTeQuedanKagDisponiblesEn"), "warn");
      await c.update({ "system.enEscena": true });
      await this.actor.update({ "system.kag.usados": s.kag.usados + 1 });
      return c.mostrar();
    }
    await c.update({ "system.enEscena": false });
  }

  static #tranquilizantes() { return tomarTranquilizantes(this.actor); }
  static #trauma() { return rollTrauma(this.actor); }
  static async #estresManual() {
    const n = await DialogV2().wait({
      window: { title: tr("hermanos-de-sangre.UI.SumarEstres2") }, classes: ["hds", "hds-dialogo", `tema-${this.tema}`], rejectClose: false,
      content: `<label>${tr("hermanos-de-sangre.UI.PuntosDeEstres")} <input type="number" name="n" value="1" min="1" max="8"></label>`,
      buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Sumar"), default: true, callback: (e, b) => Number(b.form.elements.n.value) || 0 }]
    });
    if (n > 0) return sumarEstres(this.actor, n);
  }
  static #episodio(event, el) {
    const p = this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId);
    if (p) return controlEpisodio(this.actor, p);
  }
  static #finEpisodio(event, el) {
    const p = this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId);
    return p?.update({ "system.episodio": !p.system.episodio, "system.finEpisodio": "" });
  }
  static #arriba() { return arribaSoldado(this.actor); }
  static #auxilios() { return primerosAuxilios(this.actor); }
  static #quedate() { return quedateConmigo(this.actor); }
  static async #descanso() {
    const s = this.actor.system;
    const f = await DialogV2().wait({
      window: { title: tr("hermanos-de-sangre.UI.CuracionYRecuperacion") }, classes: ["hds", "hds-dialogo", `tema-${this.tema}`], rejectClose: false,
      content: `<p>${tr("hermanos-de-sangre.UI.LasCasillasSeRecuperanDeLa")}</p>
        <label>${tr("hermanos-de-sangre.UI.CasillasDeDanoQueSeCuran")} <input type="number" name="salud" value="${s.salud.marcadas ? 1 : 0}" min="0" max="${s.salud.marcadas}"></label>
        ${reglaActiva("estres") ? `<label>${tr("hermanos-de-sangre.UI.CasillasDeEstresQueSeRecuperan")} <input type="number" name="estres" value="0" min="0" max="${s.estres.value}"></label>` : ""}`,
      buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Recuperar"), default: true, callback: (e, b) => datosForm(b.form) }]
    });
    if (!f || f === "ok") return;
    const upd = { "system.salud.value": Math.min(8, s.salud.value + (Number(f.salud) || 0)) };
    if (f.estres) upd["system.estres.value"] = Math.max(0, s.estres.value - (Number(f.estres) || 0));
    if (upd["system.estres.value"] < 8) upd["system.psique.crisis"] = "";
    return this.actor.update(upd);
  }

  /** Elige la Habilidad Especial gratuita del Entrenamiento avanzado. */
  static async #elegirHabilidad() {
    const ent = this.actor.system.entrenamiento;
    if (!ent) return aviso(tr("hermanos-de-sangre.UI.PrimeroArrastraUnEntrenamientoAvanzadoA"), "info");
    const pack = game.packs.get(amb(ambientacionDe(this.actor)).packs.habilidades) ?? game.packs.get(`${SYS}.${ent.system.ambientacion === "hardboiled" ? "hb" : ent.system.ambientacion === "yakuza" ? "yak" : "base"}-habilidades`);
    if (!pack) return aviso(tr("hermanos-de-sangre.UI.NoEncuentroElCompendioDeHabilidades"), "warn");
    const docs = await pack.getDocuments();
    const lista = docs.filter(d => d.system.entrenamiento === ent.name);
    if (!lista.length) return aviso(tr("hermanos-de-sangre.UI.EsteEntrenamientoNoTieneHabilidadesEn"), "info");
    const yaTiene = new Set(this.actor.items.filter(i => i.type === "habilidad").map(i => i.name));
    const content = `<p>${tr("hermanos-de-sangre.UI.EligeLaHabilidadEspecialGratuitaDe")} <b>${html(ent.name)}</b>:</p>` + lista.map((h, i) => `
      <label class="hds-opcion-hab ${yaTiene.has(h.name) ? "tiene" : ""}"><input type="radio" name="h" value="${h.id}" ${i === 0 ? "checked" : ""} ${yaTiene.has(h.name) ? "disabled" : ""}>
      <img src="${h.img}" alt=""><span><b>${html(h.name)}</b><small>${html(h.system.resumen)}</small></span></label>`).join("");
    const id = await DialogV2().wait({
      window: { title: tr("hermanos-de-sangre.UI.HabilidadEspecial") }, classes: ["hds", "hds-dialogo", `tema-${this.tema}`], position: { width: 480 }, rejectClose: false,
      content, buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Elegir"), default: true, callback: (e, b) => b.form.elements.h?.value }]
    });
    const h = lista.find(x => x.id === id);
    if (h) { const data = h.toObject(); delete data._id; await this.actor.createEmbeddedDocuments("Item", [data]); }
  }
}
