import { SYS, CAPACIDADES, ESTIMACION, MONITOR, MONITOR_ESTRES, EFECTOS, ALCANCES, TIPOS_ARMA, ESTADOS, GRADOS } from "../config.mjs";
import { amb, ambientacionDe, AMBIENTACIONES, reglaActiva, nombreRegla } from "../ambientaciones.mjs";
import { enriquecer, confirmar, aviso, DialogV2, html } from "../util.mjs";
import { rls } from "../dice/rls.mjs";
import { t as tr } from "../i18n.mjs";

import { delFormulario } from "../guardado.mjs";
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

export const TEMAS = ["expediente", "kowloon", "irezumi"];

export function cambiarPestana(app, tab) {
  if (!tab) return;
  app.tabGroups.primary = tab;
  for (const n of app.element.querySelectorAll('[data-group="primary"][data-tab]')) n.classList.toggle("active", n.dataset.tab === tab);
}

/** Clase base: tema por ambientación, navegación vertical, arrastrar/soltar y acciones comunes. */
export class HojaActorHdS extends HandlebarsApplicationMixin(ActorSheetV2) {
  /** Lo que el esquema rechazaría se ajusta o se queda como estaba: un solo valor malo no puede dejar la hoja sin guardar. */
  _processFormData(ev, form, fd) { return delFormulario(this, super._processFormData(ev, form, fd)); }
  static DEFAULT_OPTIONS = {
    classes: ["hds", "hds-hoja"],
    form: { submitOnChange: true },
    window: { resizable: true },
    actions: {
      pestana: HojaActorHdS.#pestana,
      tirar: HojaActorHdS.#tirar,
      usar: HojaActorHdS.#usar,
      editar: HojaActorHdS.#editar,
      borrar: HojaActorHdS.#borrar,
      crear: HojaActorHdS.#crear,
      equipar: HojaActorHdS.#equipar,
      recargar: HojaActorHdS.#recargar,
      cargaTeatral: HojaActorHdS.#cargaTeatral,
      apuntar: HojaActorHdS.#apuntar,
      casilla: HojaActorHdS.#casilla,
      contador: HojaActorHdS.#contador,
      imagen: HojaActorHdS.#imagen,
      quitarEstado: HojaActorHdS.#quitarEstado,
      plegar: HojaActorHdS.#plegar,
      mostrar: HojaActorHdS.#mostrar,
      iniciativa: HojaActorHdS.#iniciativa
    }
  };

  tabGroups = { primary: "ficha" };

  /** Pestañas: [{id, label, icono}]. Las subclases la definen. */
  get pestanas() { return [{ id: "ficha", label: tr("hermanos-de-sangre.UI.Ficha"), icono: "ficha" }]; }

  get tema() { return amb(ambientacionDe(this.actor)).tema; }

  get title() { return this.actor.name; }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const actor = this.actor;
    const ambId = ambientacionDe(actor);
    const a = amb(ambId);
    const activa = this.tabGroups.primary;
    const pest = this.pestanas;
    if (!pest.find(p => p.id === activa)) this.tabGroups.primary = pest[0].id;
    Object.assign(ctx, {
      actor, system: actor.system, source: actor._source.system, editable: this.isEditable, gm: game.user.isGM,
      amb: a, ambId, tema: a.tema, textos: a.textos,
      ambientaciones: [{ k: "", label: tr("hermanos-de-sangre.UI.SegunElMundoLabel", { label: amb(game.settings.get(SYS, "ambientacion")).label }) }, ...Object.values(AMBIENTACIONES).map(x => ({ k: x.id, label: x.label }))],
      pestanas: pest.map(p => ({ ...p, activa: p.id === this.tabGroups.primary, icono: foundry.utils.getRoute(`systems/${SYS}/icons/ui/${p.icono}.svg`) })),
      tab: Object.fromEntries(pest.map(p => [p.id, p.id === this.tabGroups.primary ? "active" : ""])),
      estres: reglaActiva("estres"),
      estados: this._estados(),
      ruta: `systems/${SYS}`
    });
    return ctx;
  }

  _estados() {
    return ESTADOS.filter(e => this.actor.statuses.has(e.id)).map(e => {
      const ef = this.actor.effects.find(x => x.statuses.has(e.id));
      const f = ef?.flags?.[SYS] ?? {};
      return { ...e, desc: EFECTOS[Object.keys(EFECTOS).find(k => EFECTOS[k].estado === e.id)]?.desc ?? "", hasta: f.hasta, fuente: f.fuente };
    });
  }

  /** Datos de presentación de las Capacidades. */
  _capacidades() {
    const s = this.actor.system;
    const tema = this.tema;
    return Object.entries(CAPACIDADES).map(([k, c]) => {
      const v = s.valorCapacidad(k);
      const src = this.actor._source.system.capacidades?.[k]?.value;
      return {
        k, label: c.label, abbr: c.abbr, kanji: tema === "kowloon" ? c.hanzi : c.kanji, valor: v, fuente: src,
        estimacion: ESTIMACION[Math.min(v, 5)] ?? "", pips: Array.from({ length: 5 }, (_, i) => i < v),
        entrenamiento: s.entrenamiento?.system?.capacidades?.includes(k) ?? false
      };
    });
  }

  _monitor(marcadas, plantilla = MONITOR, ruta = "salud") {
    return plantilla.map((c, i) => {
      const primeraEstado = i === 0 || plantilla[i - 1].id !== c.id;
      let span = 0;
      if (primeraEstado) for (let j = i; j < plantilla.length && plantilla[j].id === c.id; j++) span++;
      return { ...c, n: i, marcada: i < marcadas, ruta, primeraEstado, span, corto: c.corto ?? c.label };
    });
  }

  _armas() {
    const fdc = reglaActiva("fueraDeCamara");
    const rt = reglaActiva("recargaTeatral");
    return this.actor.items.filter(i => i.type === "arma").sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)).map(i => {
      const s = i.system;
      const modos = [s.modos.sa && "SA", s.modos.r3 && "R3", s.modos.fa && "FA"].filter(Boolean).join(" · ");
      return {
        id: i.id, uuid: i.uuid, name: i.name, img: i.img, s,
        dano: s.porKg ? `${s.dano}D/kg` : `${s.dano}D${s.desarmado ? "÷2" : ""}`,
        tipo: TIPOS_ARMA[s.tipo]?.label, ae: s.ae ? ALCANCES[s.ae].label : s.esCaC ? "C/C" : "—",
        modos: s.familia === "cac" ? "—" : modos || "—",
        efectos: s.efectos.map(e => EFECTOS[e]?.label).join(", "),
        municion: s.usaMunicion && !fdc ? { valor: s.cap.valor, max: s.cap.max, tipo: s.cap.tipo, pct: Math.round(s.cap.valor / s.cap.max * 100), vacia: s.cap.valor === 0, balas: s.cap.max <= 20 ? Array.from({ length: Math.min(200, s.cap.max) }, (_, n) => n < s.cap.valor) : null } : null,
        cantidad: ["granada", "explosivo", "arrojadiza"].includes(s.tipo) ? s.cantidad : null,
        teatral: rt && s.tipo === "escopeta", cargado: s.cargaTeatral,
        explosivo: s.familia === "explosivo",
        apuntable: s.familia !== "cac" && s.familia !== "explosivo"
      };
    });
  }

  async _enriquecer(texto) { return enriquecer(texto, { relativeTo: this.actor, secrets: this.actor.isOwner }); }

  /* ---------------- Render ---------------- */

  _onRender(context, options) {
    super._onRender?.(context, options);
    const el = this.element;
    for (const t of TEMAS) el.classList.toggle(`tema-${t}`, t === this.tema);
    el.classList.toggle("hds-estres-on", reglaActiva("estres"));
    // Arrastrar objetos (hotbar u otras hojas) y Capacidades (macros)
    el.querySelectorAll("[data-drag-item]").forEach(li => {
      li.setAttribute("draggable", "true");
      li.addEventListener("dragstart", ev => {
        const it = this.actor.items.get(li.dataset.dragItem);
        if (it) ev.dataTransfer.setData("text/plain", JSON.stringify(it.toDragData()));
      });
    });
    el.querySelectorAll("[data-drag-cap]").forEach(n => {
      n.setAttribute("draggable", "true");
      n.addEventListener("dragstart", ev => ev.dataTransfer.setData("text/plain", JSON.stringify({ type: "hds-capacidad", cap: n.dataset.dragCap, actorUuid: this.actor.uuid })));
    });
    // Soltar: se gestiona aquí (y se detiene la propagación para evitar duplicados)
    const zona = el.querySelector(".hds-drop");
    if (zona && !zona.dataset.listo) {
      zona.dataset.listo = "1";
      zona.addEventListener("dragover", ev => { ev.preventDefault(); zona.classList.add("sobre"); });
      zona.addEventListener("dragleave", ev => { if (!zona.contains(ev.relatedTarget)) zona.classList.remove("sobre"); });
      zona.addEventListener("drop", ev => { zona.classList.remove("sobre"); this._alSoltar(ev); });
    }
    // Clic derecho en un objeto: editar
    el.querySelectorAll("[data-item-id]").forEach(n => n.addEventListener("contextmenu", ev => {
      ev.preventDefault();
      this.actor.items.get(n.dataset.itemId)?.sheet.render({ force: true });
    }));
  }

  async _alSoltar(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.isEditable) return;
    let data;
    try { data = JSON.parse(event.dataTransfer.getData("text/plain")); } catch { return; }
    if (!data?.type) return;
    // Mismo gancho que la hoja de core, para que los módulos puedan vetar o gestionar el soltado
    if (Hooks.call("dropActorSheetData", this.actor, this, data) === false) return;
    if (data.type === "Item") {
      const item = await Item.implementation.fromDropData(data);
      if (item) return this._soltarItem(item, event);
    }
    if (data.type === "Actor") {
      const actor = await Actor.implementation.fromDropData(data);
      if (actor) return this._soltarActor(actor, event);
    }
    if (data.type === "ActiveEffect") {
      const ef = await ActiveEffect.implementation.fromDropData(data);
      if (ef && ef.parent !== this.actor) return this.actor.createEmbeddedDocuments("ActiveEffect", [ef.toObject()]);
    }
  }

  /** Por defecto: crear la copia (o reordenar si es del mismo actor). */
  async _soltarItem(item, event) {
    if (item.parent === this.actor) return this._ordenar(item, event);
    if (!this._admite(item)) return aviso(tr("hermanos-de-sangre.UI.EstaHojaNoAdmiteObjetosDe", { p: game.i18n.localize(`TYPES.Item.${item.type}`) }), "warn");
    const data = item.toObject();
    delete data._id;
    return this.actor.createEmbeddedDocuments("Item", [data]);
  }

  _admite() { return true; }

  async _soltarActor() { return null; }

  async _ordenar(item, event) {
    const destino = event.target.closest("[data-item-id]");
    if (!destino || destino.dataset.itemId === item.id) return;
    const target = this.actor.items.get(destino.dataset.itemId);
    if (!target || target.type !== item.type) return;
    const hermanos = this.actor.items.filter(i => i.type === item.type && i.id !== item.id);
    const ordenar = foundry.utils.performIntegerSort ?? globalThis.SortingHelpers?.performIntegerSort;
    const updates = ordenar(item, { target, siblings: hermanos }).map(u => ({ _id: u.target.id, sort: u.update.sort }));
    return this.actor.updateEmbeddedDocuments("Item", updates);
  }

  /* ---------------- Acciones ---------------- */

  /** Cambio de pestaña propio (navegación vertical). */
  static #pestana(event, el) { cambiarPestana(this, el.dataset.tab); }

  static #tirar(event, el) {
    const cap = el.dataset.cap;
    return rls(this.actor, { capacidad: cap, rapido: event.shiftKey });
  }
  static #usar(event, el) {
    const id = el.closest("[data-item-id]")?.dataset.itemId;
    const it = this.actor.items.get(id);
    return it?.usar({ rapido: event.shiftKey });
  }
  static #mostrar(event, el) {
    const id = el.closest("[data-item-id]")?.dataset.itemId;
    return this.actor.items.get(id)?.mostrar();
  }
  static #editar(event, el) {
    const id = el.closest("[data-item-id]")?.dataset.itemId;
    this.actor.items.get(id)?.sheet.render({ force: true });
  }
  static async #borrar(event, el) {
    const id = el.closest("[data-item-id]")?.dataset.itemId;
    const it = this.actor.items.get(id);
    if (!it) return;
    if (event.shiftKey || await confirmar("Eliminar", `${tr("hermanos-de-sangre.UI.Eliminar2")} <b>${html(it.name)}</b> ${tr("hermanos-de-sangre.UI.DeName", { name: html(this.actor.name) })}`)) await it.delete();
  }
  static async #crear(event, el) {
    const type = el.dataset.type;
    const extra = el.dataset.subtipo ? { system: { tipo: el.dataset.subtipo } } : {};
    const [it] = await this.actor.createEmbeddedDocuments("Item", [{ name: el.dataset.nombre ?? tr("hermanos-de-sangre.UI.NuevoP", { p: game.i18n.localize(`TYPES.Item.${type}`) }), type, ...extra }]);
    it?.sheet.render({ force: true });
  }
  static async #equipar(event, el) {
    const it = this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId);
    if (!it) return;
    const campo = it.type === "blindaje" ? "system.equipado" : it.type === "contacto" ? "system.enEscena" : "system.equipada";
    return it.update({ [campo]: !foundry.utils.getProperty(it, campo) });
  }
  static #recargar(event, el) { return this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId)?.recargar(); }
  static #cargaTeatral(event, el) { return this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId)?.cargaTeatral(); }
  static async #apuntar(event) {
    const max = this.actor.system.claves?.has("paciencia") ? 5 : 3;
    const v = event.button === 2 || event.shiftKey ? 0 : Math.min(max, (this.actor.system.apuntar ?? 0) + 1);
    await this.actor.update({ "system.apuntar": v });
    if (v > 0 && !this.actor.statuses.has("apuntando")) await this.actor.toggleStatusEffect("apuntando", { active: true });
    if (v === 0 && this.actor.statuses.has("apuntando")) await this.actor.toggleStatusEffect("apuntando", { active: false });
  }
  /** Clic en una casilla de un monitor: marcar hasta ella o desmarcar desde ella. */
  static async #casilla(event, el) {
    const n = Number(el.dataset.n);
    const ruta = el.dataset.ruta;
    if (ruta === "estres") {
      const marc = this.actor.system.estres.value;
      return this.actor.update({ "system.estres.value": n < marc ? n : n + 1 });
    }
    if (ruta === "estructura") {
      const s = this.actor.system;
      const marc = s.estructura.max - s.estructura.value;
      const nueva = n < marc ? n : n + 1;
      return this.actor.update({ "system.estructura.value": s.estructura.max - nueva });
    }
    const marc = this.actor.system.salud.marcadas;
    const nueva = n < marc ? n : n + 1;
    return this.actor.update({ "system.salud.value": 8 - nueva });
  }
  /** Contadores ±: data-ruta, data-delta, data-min, data-max */
  static async #contador(event, el) {
    const ruta = el.dataset.ruta;
    const delta = Number(el.dataset.delta) * (event.shiftKey ? 5 : 1);
    const min = el.dataset.min !== undefined ? Number(el.dataset.min) : 0;
    const max = el.dataset.max !== undefined ? Number(el.dataset.max) : Infinity;
    const doc = el.dataset.itemId ? this.actor.items.get(el.dataset.itemId) : this.actor;
    const v = Number(foundry.utils.getProperty(doc, ruta)) || 0;
    return doc.update({ [ruta]: Math.clamp(v + delta, min, max) });
  }
  static async #imagen() {
    if (!this.isEditable) return;
    const FP = foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
    const fp = new FP({ type: "image", current: this.actor.img, callback: path => this.actor.update({ img: path }) });
    return fp.browse();
  }
  static async #quitarEstado(event, el) { return this.actor.quitarEstado(el.dataset.estado); }
  static #plegar(event, el) { el.closest("[data-plegable]")?.classList.toggle("plegado"); }
  static async #iniciativa() {
    const combate = game.combat;
    if (!combate) return aviso(tr("hermanos-de-sangre.UI.NoHayNingunCombateActivo"), "info");
    let c = combate.combatants.find(x => x.actor === this.actor || x.actorId === this.actor.id);
    if (!c) {
      const tok = this.actor.getActiveTokens()[0];
      if (!tok) return aviso(tr("hermanos-de-sangre.UI.ColocaElTokenEnLaEscena"), "info");
      await tok.document.toggleCombatant();
      c = combate.combatants.find(x => x.tokenId === tok.id);
    }
    if (c) return combate.rollInitiative([c.id]);
  }
}
