/**
 * Entorno mínimo que imita la API de Foundry v13 que usa el sistema, para ejecutar
 * el código REAL (modelos de datos, hojas, diálogos y tarjetas) fuera de Foundry.
 * Sirve para las pruebas automáticas y para generar las capturas del README.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Handlebars from "handlebars";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const RUTA_SYS = "systems/hermanos-de-sangre/";

/* ---------------- utilidades ---------------- */
const deepClone = o => (o === undefined ? undefined : structuredClone(o));
const getProperty = (o, k) => k.split(".").reduce((a, p) => (a == null ? undefined : a[p]), o);
const setProperty = (o, k, v) => { const ps = k.split("."); let a = o; for (const p of ps.slice(0, -1)) a = a[p] ??= {}; a[ps.at(-1)] = v; };
const expandObject = o => { const r = {}; for (const [k, v] of Object.entries(o)) setProperty(r, k, v); return r; };
function mergeObject(a, b, { inplace = true } = {}) {
  const t = inplace ? a : deepClone(a);
  for (const [k, v] of Object.entries(b ?? {})) {
    if (v && typeof v === "object" && !Array.isArray(v) && t[k] && typeof t[k] === "object") mergeObject(t[k], v);
    else t[k] = v;
  }
  return t;
}
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
Math.clamp ??= (v, a, b) => Math.min(Math.max(v, a), b);
Number.isNumeric ??= n => Number.isFinite(Number(n));

/* ---------------- campos de datos ---------------- */
class Campo { constructor(o = {}) { this.o = o; } inicial() { const i = this.o.initial; return typeof i === "function" ? i() : deepClone(i); } limpiar(v) { return v === undefined ? this.inicial() : v; } }
class SchemaField extends Campo {
  constructor(campos, o = {}) { super(o); this.campos = campos; }
  inicial() { return Object.fromEntries(Object.entries(this.campos).map(([k, c]) => [k, c.inicial()])); }
  limpiar(v = {}) { return Object.fromEntries(Object.entries(this.campos).map(([k, c]) => [k, c.limpiar(v?.[k])])); }
}
class NumberField extends Campo {
  inicial() { return this.o.initial ?? (this.o.nullable ? null : 0); }
  limpiar(v) {
    if (v === undefined) return this.inicial();
    if (v === null || v === "") return this.o.nullable ? null : this.inicial();
    let n = Number(v);
    if (this.o.integer) n = Math.round(n);
    if (this.o.min !== undefined) n = Math.max(this.o.min, n);
    if (this.o.max !== undefined) n = Math.min(this.o.max, n);
    return n;
  }
}
class StringField extends Campo {
  inicial() { return this.o.initial ?? ""; }
  limpiar(v) {
    if (v === undefined || v === null) return this.inicial();
    if (this.o.choices && !this.o.choices.includes(v) && !(this.o.blank && v === "")) throw new Error(`Valor «${v}» fuera de ${this.o.choices}`);
    return String(v);
  }
}
class BooleanField extends Campo { inicial() { return this.o.initial ?? false; } limpiar(v) { return v === undefined ? this.inicial() : !!v; } }
class HTMLField extends StringField {}
class ArrayField extends Campo {
  constructor(el, o = {}) { super(o); this.el = el; }
  inicial() { return []; }
  limpiar(v) { return (v ?? []).map(x => this.el.limpiar(x)); }
}
class ObjectField extends Campo { inicial() { return {}; } }

class TypeDataModel {
  constructor(source = {}, { parent } = {}) {
    Object.defineProperty(this, "parent", { value: parent, enumerable: false });
    const esquema = new SchemaField(this.constructor.defineSchema());
    Object.assign(this, esquema.limpiar(source));
  }
  prepareBaseData() {}
  prepareDerivedData() {}
}

/* ---------------- documentos simulados ---------------- */
class Coleccion extends Array {
  get(id) { return this.find(x => x.id === id); }
  get contents() { return [...this]; }
}

let modelos = {};
export function registrarModelos(m) { modelos = m; }

let n = 0;
const nuevoId = () => `prueba${String(++n).padStart(9, "0")}`;

export class ItemSim {
  constructor(data, parent = null) {
    this.id = data._id ?? nuevoId();
    this.name = data.name;
    this.type = data.type;
    this.img = (data.img ?? "").replace(RUTA_SYS, `file://${RAIZ}/`);
    this.sort = data.sort ?? 0;
    this.parent = this.actor = parent;
    this._source = { system: deepClone(data.system ?? {}) };
    this.uuid = parent ? `${parent.uuid}.Item.${this.id}` : `Item.${this.id}`;
    this.isOwner = true;
    this.preparar();
  }
  preparar() { this.system = new modelos.Item[this.type](this._source.system, { parent: this }); this.system.prepareDerivedData(); }
  toObject() { return { _id: this.id, name: this.name, type: this.type, img: this.img, system: deepClone(this._source.system) }; }
  toDragData() { return { type: "Item", uuid: this.uuid }; }
  async update(d) { for (const [k, v] of Object.entries(d)) setProperty(this, k.replace(/^system\./, "_source.system."), v); this.preparar(); this.parent?.preparar(); return this; }
}

export const registro = new Map();
export class ActorSim {
  constructor(data) {
    this.id = data._id ?? nuevoId();
    this.name = data.name;
    this.type = data.type;
    this.img = (data.img ?? "").replace(RUTA_SYS, `file://${RAIZ}/`);
    this.uuid = `Actor.${this.id}`;
    registro.set(this.uuid, this);
    this.isOwner = true;
    this.hasPlayerOwner = data.type === "personaje";
    this.statuses = new Set(data.statuses ?? []);
    this.effects = new Coleccion(...(data.statuses ?? []).map(s => ({ statuses: new Set([s]), flags: { "hermanos-de-sangre": data.flagsEstado?.[s] ?? {} } })));
    this._source = { system: deepClone(data.system ?? {}) };
    this.items = new Coleccion(...(data.items ?? []).map(i => new ItemSim(i, this)));
    this.preparar();
  }
  preparar() {
    this.system = new modelos.Actor[this.type](this._source.system, { parent: this });
    this.system.prepareBaseData();
    this.system.prepareDerivedData();
  }
  get tema() { return globalThis.__hds.amb(globalThis.__hds.ambientacionDe(this)).tema; }
  getActiveTokens() { return []; }
  async update(d) { for (const [k, v] of Object.entries(d)) setProperty(this, k.replace(/^system\./, "_source.system."), v); this.preparar(); return this; }
  async createEmbeddedDocuments(t, arr) { const r = arr.map(i => new ItemSim(i, this)); this.items.push(...r); this.preparar(); return r; }
}

/* ---------------- aplicaciones ---------------- */
class ApplicationV2 {
  static DEFAULT_OPTIONS = {};
  constructor(options = {}) { this.options = options; this.document = options.document; this.element = null; }
  async _prepareContext() { return {}; }
  get isEditable() { return true; }
  render() { return this; }
}
const HandlebarsApplicationMixin = B => class extends B {};
class ActorSheetV2 extends ApplicationV2 { get actor() { return this.document; } }
class ItemSheetV2 extends ApplicationV2 { get item() { return this.document; } }

export const dialogos = [];
class DialogV2 {
  static async wait(opts) { dialogos.push(opts); return null; }
  static async confirm() { return true; }
}

/* ---------------- Idioma: lang/es.json de verdad ---------------- */
const ES = JSON.parse(fs.readFileSync(path.join(RAIZ, "lang/es.json"), "utf8"));
const buscaEs = k => k.split(".").reduce((a, x) => a?.[x], ES);
const TRADUCCION = { lang: "es", translations: ES, has: k => typeof buscaEs(k) === "string", localize: k => (typeof buscaEs(k) === "string" ? buscaEs(k) : k), format: (k, d = {}) => TRADUCCION.localize(k).replace(/\{(\w+)\}/g, (m, n) => (n in d ? d[n] : m)) };
Handlebars.registerHelper("localize", (k, o) => (o?.hash && Object.keys(o.hash).length ? TRADUCCION.format(k, o.hash) : TRADUCCION.localize(k)));

/* ---------------- Handlebars ---------------- */
const cache = new Map();
export function plantillaFS(ruta) {
  const rel = ruta.replace(RUTA_SYS, "");
  if (!cache.has(rel)) cache.set(rel, Handlebars.compile(fs.readFileSync(path.join(RAIZ, rel), "utf8")));
  return cache.get(rel);
}
const fixRutas = s => s.replaceAll(RUTA_SYS, `file://${RAIZ}/`);

/* ---------------- ajustes y juego ---------------- */
export const ajustes = new Map([["ambientacion", "base"], ["kagAuto", true], ["efectosAuto", true], ["figurantesCaen", true], ["ocultarDificultad", false], ["temaInterfaz", true], ["core.rollMode", "publicroll"]]);

globalThis.Handlebars = Handlebars;
globalThis.foundry = {
  utils: { deepClone, getRoute: r => `/${r}`, getProperty, setProperty, expandObject, mergeObject, escapeHTML, performIntegerSort: () => [] },
  data: { fields: { SchemaField, NumberField, StringField, BooleanField, HTMLField, ArrayField, ObjectField } },
  abstract: { TypeDataModel },
  applications: {
    api: { ApplicationV2, HandlebarsApplicationMixin, DialogV2 },
    sheets: { ActorSheetV2, ItemSheetV2 },
    instances: new Map(),
    handlebars: { renderTemplate: async (p, ctx) => fixRutas(plantillaFS(p)(ctx)), loadTemplates: async () => {} },
    ux: { TextEditor: { implementation: { enrichHTML: async t => t } }, FormDataExtended: class { constructor() { this.object = {}; } } }
  }
};
globalThis.game = {
  settings: {
    get: (s, k) => (s === "core" ? ajustes.get(`core.${k}`) : ajustes.has(k) ? ajustes.get(k) : k.startsWith("regla-") ? "auto" : undefined),
    set: (s, k, v) => ajustes.set(k, v)
  },
  i18n: TRADUCCION,
  user: { isGM: true, targets: new Set(), character: null, id: "u1" },
  users: { activeGM: { isSelf: true } },
  actors: [],
  packs: new Map(),
  combat: null
};
globalThis.CONFIG = { Dice: { rollModes: { publicroll: { label: "Tirada pública" }, gmroll: { label: "Tirada privada del DJ" }, blindroll: { label: "Tirada a ciegas" }, selfroll: { label: "Solo para mí" } } }, sounds: { dice: "" } };
globalThis.ui = { notifications: { info: () => {}, warn: m => console.warn("AVISO:", m), error: m => console.error(m) } };
globalThis.Hooks = { on() {}, once() {} };
globalThis.fromUuidSync = u => registro.get(u) ?? null;
globalThis.fromUuid = async u => registro.get(u) ?? null;
globalThis.ChatMessage = { create: async d => d, getSpeaker: () => ({}), applyRollMode: (d, m) => { d._modo = m; } };

/* Simulación de la generación de Foundry: HDS_FOUNDRY=14 activa la API de v14 (modos de mensaje). */
export const GENERACION = Number(process.env.HDS_FOUNDRY ?? 13);
game.release = { generation: GENERACION };
game.version = `${GENERACION}.0`;
if (GENERACION >= 14) {
  delete CONFIG.Dice.rollModes;
  CONFIG.ChatMessage = { modes: { public: { label: "CHAT.MODES.public" }, gm: { label: "CHAT.MODES.gm" }, blind: { label: "CHAT.MODES.blind" }, self: { label: "CHAT.MODES.self" }, ic: { label: "CHAT.MODES.ic" } } };
  ajustes.set("core.messageMode", "public");
  ajustes.delete("core.rollMode");
  ChatMessage.applyRollMode = () => { throw new Error("applyRollMode está obsoleto en v14"); };
  ChatMessage.applyMode = (d, m) => {
    if (!(m in CONFIG.ChatMessage.modes)) throw new Error(`modo desconocido: ${m}`);
    return { ...d, _modo: m, whisper: m === "public" || m === "ic" ? [] : ["gm"], blind: m === "blind" };
  };
}

/** Carga el sistema y registra sus modelos de datos. */
export async function cargarSistema() {
  const am = await import(`${RAIZ}/module/data/actor-models.mjs`);
  const im = await import(`${RAIZ}/module/data/item-models.mjs`);
  const amb = await import(`${RAIZ}/module/ambientaciones.mjs`);
  globalThis.__hds = amb;
  registrarModelos({
    Actor: { personaje: am.PersonajeData, pnj: am.PnjData, vehiculo: am.VehiculoData },
    Item: { arma: im.ArmaData, blindaje: im.BlindajeData, equipo: im.EquipoData, habilidad: im.HabilidadData, entrenamiento: im.EntrenamientoData, contacto: im.ContactoData, patologia: im.PatologiaData, patogeno: im.PatogenoData }
  });
  const { registrarHelpers, PARCIALES } = await import(`${RAIZ}/module/helpers.mjs`);
  registrarHelpers();
  for (const [k, p] of Object.entries(PARCIALES)) Handlebars.registerPartial(k, fs.readFileSync(path.join(RAIZ, "templates", p), "utf8"));
}

/** Documentos de un compendio fuente (src/packs). */
export function compendio(nombre) {
  const dir = path.join(RAIZ, "src", "packs", nombre);
  return fs.readdirSync(dir).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
}
