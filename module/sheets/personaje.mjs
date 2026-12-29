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

export class HojaPersonaje extends HojaActorHdS {
  static DEFAULT_OPTIONS = {
    classes: ["hds-personaje"],
    position: { width: 860, height: 780 },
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

  static PARTS = { hoja: { template: plantilla("actor/personaje.hbs"), scrollable: [".hds-tab"] } };

  /** La ficha del juego base es apaisada; el resto conserva el tamaño común. */
  _initializeApplicationOptions(options) {
    const actor = options.document;
    if (actor && amb(ambientacionDe(actor)).tema === "expediente") options = { ...options, position: { width: 980, height: 840, ...options.position } };
    return super._initializeApplicationOptions(options);
  }

  modoAvance = false;

  get pestanas() {
    const p = [
      { id: "ficha", label: "Ficha", icono: "ficha" },
      { id: "combate", label: "Combate", icono: "combate" },
      { id: "especial", label: "Habilidades", icono: "especial" },
      { id: "equipo", label: "Logística", icono: "equipo" },
      { id: "contactos", label: "Contactos", icono: "contactos" }
    ];
    if (reglaActiva("estres")) p.push({ id: "psique", label: "Psique", icono: "psique" });
    p.push({ id: "historia", label: "Historia", icono: "historia" });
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
      mando: ctx.tema === "expediente",
      armasEnMano: this._armas().filter(x => x.s.equipada),
      // Los iconos por defecto no son retratos: en la cámara se ve una silueta
      retrato: /\/icons\/actores\/.+\.svg$/.test(a.img ?? "") || /mystery-man/.test(a.img ?? "") ? `${ctx.ruta}/icons/actores/silueta.webp` : a.img,
      retratoIcono: /\.svg$/.test(a.img ?? "") && !/\/icons\/actores\//.test(a.img) && !/mystery-man/.test(a.img),
      nombreLargo: Math.max(12, a.name.length),
      kagTxt: `${s.kag.libres}/${s.kag.max}`,
      kagPips: Array.from({ length: s.kag.max }, (_, i) => ({ n: i, usado: i < s.kag.usados })),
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
    return { normal: `${dias} d`, reposo: `${dias * 2} d sin reposo`, medico: `${Math.ceil(dias / 2)} d con atención médica` };
  }

  _admite(item) { return item.type !== "contacto" || true; }

  async _soltarItem(item, event) {
    if (item.parent === this.actor) return this._ordenar(item, event);
    if (item.type === "entrenamiento") return this._soltarEntrenamiento(item);
    if (item.type === "habilidad" && this.modoAvance) {
      const ent = this.actor.system.entrenamiento;
      const propia = ent && item.system.entrenamiento === ent.name;
      const coste = propia ? 3 : 6;
      if (this.actor.system.avance.value < coste) return aviso(`Necesitas ${coste} puntos de Avance (tienes ${this.actor.system.avance.value}).`, "warn");
      if (!(await confirmar("Nueva Habilidad Especial", `¿Comprar <b>${html(item.name)}</b> por ${coste} puntos de Avance?`))) return;
      await this.actor.update({ "system.avance.value": this.actor.system.avance.value - coste });
    }
    return super._soltarItem(item, event);
  }

  async _soltarEntrenamiento(item) {
    const viejo = this.actor.system.entrenamiento;
    if (viejo && !(await confirmar("Entrenamiento avanzado", `¿Sustituir <b>${html(viejo.name)}</b> por <b>${html(item.name)}</b>?`))) return;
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
    if (s.avance.value < coste) return aviso(`Necesitas ${coste} punto(s) de Avance.`, "warn");
    await this.actor.update({ [`system.capacidades.${k}.value`]: v + 1, "system.avance.value": s.avance.value - coste });
  }

  static async #rasgo(event, el) {
    const r = el.dataset.rasgo;
    const tabla = r === "motivacion" ? TABLA_MOTIVACIONES[amb(ambientacionDe(this.actor)).motivaciones] : r === "virtud" ? TABLA_VIRTUDES : TABLA_DEFECTOS;
    const { n, texto, roll } = await tirar2d6(tabla);
    await this.actor.update({ [`system.personalidad.${r}`]: texto });
    roll.toMessage({ speaker: hablante(this.actor), flavor: `${{ motivacion: "Motivación", virtud: "Virtud", defecto: "Defecto" }[r]}: <b>${texto}</b> (${n})` });
  }

  static async #contacto() { return generarContacto(this.actor); }

  static async #usarContacto(event, el) {
    const c = this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId);
    if (!c) return;
    const s = this.actor.system;
    if (!c.system.enEscena) {
      if (s.kag.libres <= 0) return aviso("No te quedan KAG disponibles en esta sesión.", "warn");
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
      window: { title: "Sumar Estrés" }, classes: ["hds", "hds-dialogo", `tema-${this.tema}`], rejectClose: false,
      content: `<label>Puntos de Estrés <input type="number" name="n" value="1" min="1" max="8"></label>`,
      buttons: [{ action: "ok", label: "Sumar", default: true, callback: (e, b) => Number(b.form.elements.n.value) || 0 }]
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
      window: { title: "Curación y recuperación" }, classes: ["hds", "hds-dialogo", `tema-${this.tema}`], rejectClose: false,
      content: `<p>Las casillas se recuperan de la peor a la mejor. Sano: 1 día cada una · Herido: 2 días · Herido grave: 4 días · Incapacitado: 8 días. Sin reposo completo, el doble; con médico u hospital, la mitad.</p>
        <label>Casillas de Daño que se curan <input type="number" name="salud" value="${s.salud.marcadas ? 1 : 0}" min="0" max="${s.salud.marcadas}"></label>
        ${reglaActiva("estres") ? `<label>Casillas de Estrés que se recuperan <input type="number" name="estres" value="0" min="0" max="${s.estres.value}"></label>` : ""}`,
      buttons: [{ action: "ok", label: "Recuperar", default: true, callback: (e, b) => datosForm(b.form) }]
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
    if (!ent) return aviso("Primero arrastra un Entrenamiento avanzado a la hoja.", "info");
    const pack = game.packs.get(amb(ambientacionDe(this.actor)).packs.habilidades) ?? game.packs.get(`${SYS}.${ent.system.ambientacion === "hardboiled" ? "hb" : ent.system.ambientacion === "yakuza" ? "yak" : "base"}-habilidades`);
    if (!pack) return aviso("No encuentro el compendio de Habilidades Especiales.", "warn");
    const docs = await pack.getDocuments();
    const lista = docs.filter(d => d.system.entrenamiento === ent.name);
    if (!lista.length) return aviso("Este entrenamiento no tiene habilidades en el compendio.", "info");
    const yaTiene = new Set(this.actor.items.filter(i => i.type === "habilidad").map(i => i.name));
    const content = `<p>Elige la Habilidad Especial gratuita de <b>${html(ent.name)}</b>:</p>` + lista.map((h, i) => `
      <label class="hds-opcion-hab ${yaTiene.has(h.name) ? "tiene" : ""}"><input type="radio" name="h" value="${h.id}" ${i === 0 ? "checked" : ""} ${yaTiene.has(h.name) ? "disabled" : ""}>
      <img src="${h.img}" alt=""><span><b>${html(h.name)}</b><small>${html(h.system.resumen)}</small></span></label>`).join("");
    const id = await DialogV2().wait({
      window: { title: "Habilidad Especial" }, classes: ["hds", "hds-dialogo", `tema-${this.tema}`], position: { width: 480 }, rejectClose: false,
      content, buttons: [{ action: "ok", label: "Elegir", default: true, callback: (e, b) => b.form.elements.h?.value }]
    });
    const h = lista.find(x => x.id === id);
    if (h) { const data = h.toObject(); delete data._id; await this.actor.createEmbeddedDocuments("Item", [data]); }
  }
}
