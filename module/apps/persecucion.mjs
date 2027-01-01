import { SYS, DISTANCIAS } from "../config.mjs";
import { amb, ambientacionMundo } from "../ambientaciones.mjs";
import { rls } from "../dice/rls.mjs";
import { obtenerActorSync } from "../dice/motor.mjs";
import { maniobra } from "./vehiculos.mjs";
import { plantilla, DialogV2, aviso, html } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

const VACIA = () => ({ modo: "pie", distancia: 1, asalto: 1, ventaja: false, perseguidores: [], perseguidos: [], log: [], fin: "" });

/** Persecuciones (cap. 3): escala abstracta de Distancia, fatiga desde el 5.º asalto, parkour y vehículos. */
export class Persecucion extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hds-persecucion",
    classes: ["hds", "hds-app", "hds-persecucion"],
    window: { title: "hermanos-de-sangre.UI.Persecucion", icon: "fa-solid fa-person-running", resizable: true },
    position: { width: 720, height: 620 },
    actions: {
      modo: Persecucion.#modo, distancia: Persecucion.#distancia, asalto: Persecucion.#asalto, reiniciar: Persecucion.#reiniciar,
      sumar: Persecucion.#sumar, quitar: Persecucion.#quitar, perseguir: Persecucion.#perseguir, evadir: Persecucion.#evadir,
      parkour: Persecucion.#parkour, abrir: Persecucion.#abrir
    }
  };
  static PARTS = { main: { template: plantilla("apps/persecucion.hbs"), scrollable: [".hds-log"] } };

  static abrir() {
    const app = foundry.applications.instances.get("hds-persecucion") ?? new Persecucion();
    return app.render({ force: true });
  }

  get estado() { return foundry.utils.mergeObject(VACIA(), game.settings.get(SYS, "persecucion") ?? {}, { inplace: false }); }
  async guardar(e) { await game.settings.set(SYS, "persecucion", e); this.render(); }

  async _prepareContext() {
    const e = this.estado;
    const lado = l => e[l].map(u => { const a = obtenerActorSync(u); return a ? { uuid: u, name: a.name, img: a.img, mov: a.system.valorCapacidad?.("moverse"), esf: a.system.valorCapacidad?.("esforzarse"), vel: a.system.velEf, tipo: a.type } : null; }).filter(Boolean);
    return {
      e, gm: game.user.isGM, tema: amb(ambientacionMundo()).tema,
      distancias: DISTANCIAS.map((d, i) => ({ ...d, i, actual: i === e.distancia })),
      perseguidores: lado("perseguidores"), perseguidos: lado("perseguidos"),
      fatiga: e.asalto >= 5 && e.modo === "pie",
      log: [...e.log].reverse().slice(0, 30),
      pie: e.modo === "pie", vehiculos: e.modo !== "pie"
    };
  }

  _onRender() {
    const tema = amb(ambientacionMundo()).tema;
    for (const t of ["expediente", "kowloon", "irezumi"]) this.element.classList.toggle(`tema-${t}`, t === tema);
    this.element.querySelectorAll("[data-lado]").forEach(z => {
      z.addEventListener("dragover", ev => ev.preventDefault());
      z.addEventListener("drop", async ev => {
        ev.preventDefault();
        let d; try { d = JSON.parse(ev.dataTransfer.getData("text/plain")); } catch { return; }
        if (d.type !== "Actor" && d.type !== "Token") return;
        const doc = await fromUuid(d.uuid);
        const actor = doc?.documentName === "Token" ? doc.actor : doc;
        if (actor) this._anadir(z.dataset.lado, actor.uuid);
      });
    });
  }

  async _anadir(lado, uuid) {
    const e = this.estado;
    for (const l of ["perseguidores", "perseguidos"]) e[l] = e[l].filter(x => x !== uuid);
    e[lado].push(uuid);
    await this.guardar(e);
  }

  _registrar(e, texto) { e.log.push({ asalto: e.asalto, texto }); }

  /** Rival por defecto: el primero del otro bando. */
  _rival(e, uuid) {
    const otro = e.perseguidores.includes(uuid) ? e.perseguidos : e.perseguidores;
    return obtenerActorSync(otro[0]);
  }

  async _accion(uuid, tipo) {
    const e = this.estado;
    const actor = obtenerActorSync(uuid);
    const rival = this._rival(e, uuid);
    if (!actor) return;
    const aplicar = async r => {
      const ne = this.estado;
      if (r?.exito) {
        if (tipo === "evadir") {
          ne.distancia += 1;
          if (ne.distancia > 3) { ne.distancia = 3; ne.fin = tr("hermanos-de-sangre.UI.NameDejaAtrasASusPerseguidores", { name: actor.name }); this._registrar(ne, `<b>${html(actor.name)}</b> ${tr("hermanos-de-sangre.UI.DesaparecePersecucionTerminada")}`); }
          else this._registrar(ne, `<b>${html(actor.name)}</b> ${tr("hermanos-de-sangre.UI.GanaDistanciaLabel", { label: DISTANCIAS[ne.distancia].label })}`);
        } else {
          ne.distancia = Math.max(0, ne.distancia - 1);
          this._registrar(ne, `<b>${html(actor.name)}</b> ${tr("hermanos-de-sangre.UI.RecortaDistanciaLabelP", { label: DISTANCIAS[ne.distancia].label, p: ne.distancia === 0 ? " (puede atacar cuerpo a cuerpo o agarrar)" : "" })}`);
        }
      } else if (r) this._registrar(ne, `<b>${html(actor.name)}</b> ${tr("hermanos-de-sangre.UI.NoConsiguePP2", { p: tipo === "evadir" ? "despegarse" : "acercarse", p2: r.clase === "parcial" ? tr("hermanos-de-sangre.UI.CasiElDjPuedeOfrecerUn") : "" })}`);
      await this.guardar(ne);
    };
    if (e.modo !== "pie") {
      if (actor.type !== "vehiculo") return aviso(tr("hermanos-de-sangre.UI.EnPersecucionesConVehiculosAnadeLos"), "warn");
      return maniobra(actor, tipo === "evadir" ? "evadir" : "perseguir", { rival, onResultado: aplicar });
    }
    let dif = 12 + (rival?.system.valorCapacidad?.("moverse") ?? 0);
    const notas = [tr("hermanos-de-sangre.UI.N12MoverseRivalP", { p: rival?.name ?? "—" })];
    if (e.asalto >= 5 && rival) {
      const diff = (rival.system.valorCapacidad("esforzarse") ?? 0) - actor.system.valorCapacidad("esforzarse");
      dif += diff; notas.push(tr("hermanos-de-sangre.UI.FatigaEsforzarsePDiff", { p: diff >= 0 ? "+" : "", diff }));
    }
    const claves = actor.system.claves ?? new Set();
    if (tipo === "evadir" && claves.has("expertoEvasion")) { dif -= 2; notas.push(tr("hermanos-de-sangre.UI.ExpertoEnEvasion2")); }
    if (claves.has("parkourExtremo")) { dif -= 1; notas.push(tr("hermanos-de-sangre.UI.ParkourExtremo1")); }
    const r = await rls(actor, { capacidad: "moverse", dificultad: dif, titulo: `${tipo === "evadir" ? "Evadir" : "Perseguir"} · ${DISTANCIAS[e.distancia].label}`, objetivos: [], nota: notas.join(" · ") });
    if (r) await aplicar(r);
  }

  static #modo(event, el) { const e = this.estado; e.modo = el.dataset.modo; return this.guardar(e); }
  static #distancia(event, el) { const e = this.estado; e.distancia = Math.clamp(Number(el.dataset.i), 0, 3); e.fin = ""; return this.guardar(e); }
  static #asalto(event, el) { const e = this.estado; e.asalto = Math.max(1, e.asalto + Number(el.dataset.delta || 1)); return this.guardar(e); }
  static async #reiniciar() { await this.guardar(VACIA()); }
  static async #sumar(event, el) {
    const sel = (canvas.tokens?.controlled ?? []).map(t => t.actor?.uuid).filter(Boolean);
    if (!sel.length) return aviso(tr("hermanos-de-sangre.UI.SeleccionaTokensOArrastraActoresA"), "info");
    const e = this.estado;
    for (const u of sel) { for (const l of ["perseguidores", "perseguidos"]) e[l] = e[l].filter(x => x !== u); e[el.dataset.lado].push(u); }
    return this.guardar(e);
  }
  static #quitar(event, el) { const e = this.estado; for (const l of ["perseguidores", "perseguidos"]) e[l] = e[l].filter(x => x !== el.dataset.uuid); return this.guardar(e); }
  static #perseguir(event, el) { return this._accion(el.dataset.uuid, "perseguir"); }
  static #evadir(event, el) { return this._accion(el.dataset.uuid, "evadir"); }
  static #abrir(event, el) { obtenerActorSync(el.dataset.uuid)?.sheet.render({ force: true }); }

  /** Parkour: el perseguido elige la dificultad de la ruta (competición). */
  static async #parkour(event, el) {
    const e = this.estado;
    const huye = obtenerActorSync(el.dataset.uuid);
    if (!huye) return;
    const dif = await DialogV2().wait({
      window: { title: tr("hermanos-de-sangre.UI.RutaDeParkour") }, classes: ["hds", "hds-dialogo"], rejectClose: false,
      content: `<p>${tr("hermanos-de-sangre.UI.NameTomaUnaRutaLlenaDe", { name: html(huye.name) })}</p><select name="d">${[10, 12, 14, 15, 16, 18].map(v => `<option value="${v}" ${v === 14 ? "selected" : ""}>${v}</option>`).join("")}</select>`,
      buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Salta"), default: true, callback: (ev, b) => Number(b.form.elements.d.value) }]
    });
    if (!dif) return;
    const r1 = await rls(huye, { capacidad: "moverse", dificultad: dif, titulo: tr("hermanos-de-sangre.UI.ParkourPerseguido"), objetivos: [] });
    if (!r1) return;
    e.ventaja = !!r1.exito;
    this._registrar(e, r1.critico ? `<b>${html(huye.name)}</b> ${tr("hermanos-de-sangre.UI.CaeYNoPuedeSeguir")}` : r1.exito ? `<b>${html(huye.name)}</b> ${tr("hermanos-de-sangre.UI.SuperaLosObstaculosYGanaVentaja")}` : `<b>${html(huye.name)}</b> ${tr("hermanos-de-sangre.UI.SeAtascaEnLaRutaSin")}`);
    for (const u of e.perseguidores) {
      const p = obtenerActorSync(u);
      if (!p) continue;
      const r = await rls(p, { capacidad: "moverse", dificultad: dif, titulo: tr("hermanos-de-sangre.UI.ParkourPerseguidor"), objetivos: [] });
      if (!r) continue;
      if (r.critico) this._registrar(e, `<b>${html(p.name)}</b> ${tr("hermanos-de-sangre.UI.CaeYAbandonaLaPersecucion")}`);
      else if (e.ventaja) {
        if (r.exito) { e.ventaja = false; this._registrar(e, `<b>${html(p.name)}</b> ${tr("hermanos-de-sangre.UI.SigueLaRutaSeMantieneLa")}`); }
        else { e.distancia = Math.min(3, e.distancia + 1); this._registrar(e, `<b>${html(p.name)}</b> ${tr("hermanos-de-sangre.UI.PierdeTerrenoLabel", { label: DISTANCIAS[e.distancia].label })}`); }
      } else if (r.exito) { e.distancia = Math.max(0, e.distancia - 1); this._registrar(e, `<b>${html(p.name)}</b> ${tr("hermanos-de-sangre.UI.RecortaLabel", { label: DISTANCIAS[e.distancia].label })}`); }
      else this._registrar(e, `<b>${html(p.name)}</b> ${tr("hermanos-de-sangre.UI.MantieneLaDistancia")}`);
    }
    await this.guardar(e);
  }
}
