import { SYS, CAPACIDADES, CAPS_BASICAS, ESTIMACION, TABLA_MOTIVACIONES, TABLA_VIRTUDES, TABLA_DEFECTOS, buscarTabla } from "../config.mjs";
import { amb, ambientacionDe } from "../ambientaciones.mjs";
import { plantilla, aviso, html } from "../util.mjs";
import { t as tr, registraDatos } from "../i18n.mjs";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

const FASES = {
  basico: { label: "Entrenamiento básico", puntos: 8, maxCap: 3 },
  avanzado: { label: "Entrenamiento avanzado", puntos: 6 },
  civil: { label: "Vida civil", puntos: 10 }
};

/** Asistente de creación (Reclutamiento, cap. 2): Básico 8 · Avanzado 6 · Vida civil 10. */
export class Reclutamiento extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "hds-reclutamiento-{id}",
    classes: ["hds", "hds-app", "hds-reclutamiento"],
    tag: "form",
    window: { title: "hermanos-de-sangre.UI.Reclutamiento", icon: "fa-solid fa-user-plus", resizable: true },
    position: { width: 880, height: 760 },
    form: { handler: Reclutamiento.#alCambiar, submitOnChange: true, closeOnSubmit: false },
    actions: { paso: Reclutamiento.#paso, rasgo: Reclutamiento.#rasgo, alistar: Reclutamiento.#alistar, entrenamiento: Reclutamiento.#elegirEnt }
  };
  static PARTS = { main: { template: plantilla("apps/reclutamiento.hbs"), scrollable: [".hds-paso.active"] } };

  constructor(options = {}) {
    super(options);
    this.actor = options.actor;
    const p = this.actor.system.personalidad;
    this.estado = {
      paso: "basico",
      basico: {}, avanzado: {}, civil: {},
      idiomas: { basico: 0, avanzado: 0, civil: 0 },
      entrenamiento: null, habilidad: null, extra: null,
      motivacion: p.motivacion, virtud: p.virtud, defecto: p.defecto
    };
    this._docs = null;
  }

  get title() { return tr("hermanos-de-sangre.UI.ReclutamientoName", { name: this.actor.name }); }

  async _cargar() {
    if (this._docs) return this._docs;
    const a = amb(ambientacionDe(this.actor));
    const ents = (await game.packs.get(a.packs.entrenamientos)?.getDocuments()) ?? [];
    const habs = (await game.packs.get(a.packs.habilidades)?.getDocuments()) ?? [];
    this._docs = { ents: ents.sort((x, y) => x.name.localeCompare(y.name)), habs };
    return this._docs;
  }

  _totales() {
    const e = this.estado;
    const ent = this._docs?.ents.find(x => x.id === e.entrenamiento);
    const extraHab = this._docs?.habs.find(x => x.id === e.extra);
    const costeExtra = extraHab ? (ent && extraHab.system.entrenamiento === ent.name ? 3 : 6) : 0;
    const suma = f => Object.values(e[f]).reduce((s, v) => s + (Number(v) || 0), 0) + (Number(e.idiomas[f]) || 0) + (f === "civil" ? costeExtra : 0);
    const final = Object.fromEntries(Object.keys(CAPACIDADES).map(k => [k, ["basico", "avanzado", "civil"].reduce((s, f) => s + (Number(e[f][k]) || 0), 0)]));
    return { ent, extraHab, costeExtra, gastado: { basico: suma("basico"), avanzado: suma("avanzado"), civil: suma("civil") }, final };
  }

  _errores(t) {
    const err = [];
    for (const [f, d] of Object.entries(FASES)) if (t.gastado[f] > d.puntos) err.push(tr("hermanos-de-sangre.UI.LabelHasGastadoFDePuntos", { label: d.label, f: t.gastado[f], puntos: d.puntos }));
    for (const [k, v] of Object.entries(t.final)) if (v > 5) err.push(tr("hermanos-de-sangre.UI.LabelSuperaElMaximoDe5", { label: CAPACIDADES[k].label }));
    if (!t.ent) err.push(tr("hermanos-de-sangre.UI.EligeUnEntrenamientoAvanzado"));
    if (t.ent && !this.estado.habilidad) err.push(tr("hermanos-de-sangre.UI.EligeLaHabilidadEspecialGratuita"));
    return err;
  }

  async _prepareContext() {
    const docs = await this._cargar();
    const e = this.estado;
    const t = this._totales();
    const capsEnt = t.ent?.system.capacidades ?? [];
    const filas = Object.entries(CAPACIDADES).map(([k, c]) => ({
      k, label: c.label, basica: CAPS_BASICAS.includes(k), deEnt: capsEnt.includes(k),
      basico: e.basico[k] ?? 0, avanzado: e.avanzado[k] ?? 0, civil: e.civil[k] ?? 0,
      final: t.final[k], estimacion: ESTIMACION[Math.min(t.final[k], 5)], excede: t.final[k] > 5
    }));
    const habsEnt = t.ent ? docs.habs.filter(h => h.system.entrenamiento === t.ent.name) : [];
    const errores = this._errores(t);
    return {
      actor: this.actor, e, tema: amb(ambientacionDe(this.actor)).tema, ambLabel: amb(ambientacionDe(this.actor)).label,
      pasos: [
        { id: "basico", n: 1, label: tr("hermanos-de-sangre.UI.Basico"), ok: t.gastado.basico === 8 },
        { id: "avanzado", n: 2, label: tr("hermanos-de-sangre.UI.Avanzado"), ok: !!t.ent && !!e.habilidad && t.gastado.avanzado === 6 },
        { id: "civil", n: 3, label: tr("hermanos-de-sangre.UI.VidaCivil"), ok: t.gastado.civil === 10 },
        { id: "rasgos", n: 4, label: tr("hermanos-de-sangre.UI.Rasgos"), ok: !!(e.motivacion && e.virtud && e.defecto) },
        { id: "alistar", n: 5, label: tr("hermanos-de-sangre.UI.Alistar"), ok: errores.length === 0 }
      ].map(p => ({ ...p, activo: p.id === e.paso })),
      filas, fases: Object.entries(FASES).map(([k, d]) => ({ k, ...d, gastado: t.gastado[k], resto: d.puntos - t.gastado[k], exceso: t.gastado[k] > d.puntos })),
      ents: docs.ents.map(x => ({ id: x.id, name: x.name, img: x.img, lema: x.system.lema, caps: x.system.capacidades.map(c => CAPACIDADES[c]?.label).join(" · "), sel: x.id === e.entrenamiento })),
      habsEnt: habsEnt.map(h => ({ id: h.id, name: h.name, img: h.img, resumen: h.system.resumen, sel: h.id === e.habilidad })),
      habsExtra: docs.habs.filter(h => h.id !== e.habilidad).map(h => ({ id: h.id, name: h.name, ent: h.system.entrenamiento, coste: t.ent && h.system.entrenamiento === t.ent.name ? 3 : 6, sel: h.id === e.extra })),
      ent: t.ent, costeExtra: t.costeExtra, errores, reaccion: t.final.detectar + t.final.disparar + t.final.luchar
    };
  }

  _onRender() {
    for (const t of ["expediente", "kowloon", "irezumi"]) this.element.classList.toggle(`tema-${t}`, t === amb(ambientacionDe(this.actor)).tema);
  }

  static async #alCambiar(event, form, formData) {
    const o = foundry.utils.expandObject(formData.object);
    const e = this.estado;
    for (const f of ["basico", "avanzado", "civil"]) {
      if (o[f]) for (const [k, v] of Object.entries(o[f])) e[f][k] = Math.max(0, Number(v) || 0);
    }
    if (o.idiomas) for (const [f, v] of Object.entries(o.idiomas)) e.idiomas[f] = Math.max(0, Number(v) || 0);
    if (o.habilidad !== undefined) e.habilidad = o.habilidad || null;
    if (o.extra !== undefined) e.extra = o.extra || null;
    for (const r of ["motivacion", "virtud", "defecto"]) if (o[r] !== undefined) e[r] = o[r];
    // Límites de fase
    for (const k of Object.keys(e.basico)) if (!CAPS_BASICAS.includes(k)) e.basico[k] = 0; else e.basico[k] = Math.min(3, e.basico[k]);
    const capsEnt = this._totales().ent?.system.capacidades ?? [];
    for (const k of Object.keys(e.avanzado)) if (!capsEnt.includes(k)) e.avanzado[k] = 0;
    this.render();
  }

  static #paso(event, el) { this.estado.paso = el.dataset.paso; this.render(); }
  static #elegirEnt(event, el) { this.estado.entrenamiento = el.dataset.id; this.estado.habilidad = null; this.estado.avanzado = {}; this.render(); }

  static async #rasgo(event, el) {
    const r = el.dataset.rasgo;
    const tabla = r === "motivacion" ? TABLA_MOTIVACIONES[amb(ambientacionDe(this.actor)).motivaciones] : r === "virtud" ? TABLA_VIRTUDES : TABLA_DEFECTOS;
    const roll = await new Roll("2d6").evaluate();
    if (game.dice3d) await game.dice3d.showForRoll(roll, game.user, true);
    this.estado[r] = buscarTabla(tabla, roll.total);
    this.render();
  }

  static async #alistar() {
    const t = this._totales();
    const err = this._errores(t);
    if (err.length) return aviso(err[0], "warn");
    const e = this.estado;
    const upd = {
      "system.creado": true,
      "system.personalidad.motivacion": e.motivacion, "system.personalidad.virtud": e.virtud, "system.personalidad.defecto": e.defecto
    };
    for (const [k, v] of Object.entries(t.final)) upd[`system.capacidades.${k}.value`] = v;
    const idiomas = (e.idiomas.basico || 0) + (e.idiomas.avanzado || 0) + (e.idiomas.civil || 0);
    if (idiomas) upd["system.idiomas"] = [this.actor.system.idiomas, tr("hermanos-de-sangre.UI.LenguaMaternaIdiomasIdiomaPPor", { idiomas, p: idiomas > 1 ? "s" : "" })].filter(Boolean).join(" · ");
    await this.actor.update(upd);
    const viejos = this.actor.items.filter(i => i.type === "entrenamiento").map(i => i.id);
    if (viejos.length) await this.actor.deleteEmbeddedDocuments("Item", viejos);
    const crear = [t.ent, this._docs.habs.find(h => h.id === e.habilidad), t.extraHab].filter(Boolean).map(d => { const o = d.toObject(); delete o._id; return o; });
    await this.actor.createEmbeddedDocuments("Item", crear);
    aviso(tr("hermanos-de-sangre.UI.NameSeHaAlistadoReaccionLuchar", { name: this.actor.name, luchar: t.final.detectar + t.final.disparar + t.final.luchar }));
    this.close();
  }
}

registraDatos({ FASES });
