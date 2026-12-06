import { CAPACIDADES, estadoSalud, estadoEstres, kagPorPJ, SYS } from "../config.mjs";

const F = foundry.data.fields;
const num = (initial = 0, opts = {}) => new F.NumberField({ required: true, nullable: false, integer: true, initial, ...opts });
const txt = (initial = "") => new F.StringField({ required: true, blank: true, initial });
const html = () => new F.HTMLField({ required: true, blank: true, initial: "" });

function esquemaCapacidades(nullable = false) {
  return new F.SchemaField(Object.fromEntries(Object.keys(CAPACIDADES).map(k => [k, new F.SchemaField({
    value: new F.NumberField({ required: true, nullable, integer: true, min: 0, max: 6, initial: nullable ? null : 0 })
  })])));
}

/** Claves de Habilidades Especiales presentes en el actor (para automatizaciones). */
export function clavesDe(actor) {
  const s = new Set();
  for (const i of actor?.items ?? []) if (i.type === "habilidad" && i.system.clave) s.add(i.system.clave);
  return s;
}

function blindajeDe(actor, claves) {
  let b = 0;
  let lleva = false;
  for (const i of actor.items) {
    if (i.type === "blindaje" && i.system.equipado) { lleva = true; b = Math.max(b, i.system.valor); }
  }
  if (lleva && claves.has("proteccion")) b += 1;
  if (!lleva && claves.has("duro")) b = Math.max(b, 1);
  return { valor: b, lleva };
}

function contarPJ() {
  try {
    if (!game.actors) return 4;
    const n = game.actors.filter(a => a.type === "personaje" && a.hasPlayerOwner).length;
    return Math.max(1, n);
  } catch { return 4; }
}

class ModeloCombatiente extends foundry.abstract.TypeDataModel {
  /** Marcadas = casillas tachadas en el Monitor de Estado. */
  _derivarSalud() {
    const max = 8;
    this.salud.max = max;
    this.salud.value = Math.clamp(this.salud.value, 0, max);
    this.salud.marcadas = max - this.salud.value;
    this.salud.estado = estadoSalud(this.salud.marcadas);
    this.difHeridas = this.salud.estado.dif;
  }
}

export class PersonajeData extends ModeloCombatiente {
  static defineSchema() {
    return {
      ambientacion: txt(""),
      capacidades: esquemaCapacidades(false),
      salud: new F.SchemaField({ value: num(8, { min: 0, max: 8 }) }),
      estres: new F.SchemaField({ value: num(0, { min: 0, max: 8 }) }),
      drama: new F.SchemaField({ value: num(0, { min: 0, max: 3 }) }),
      avance: new F.SchemaField({ value: num(0, { min: 0 }), total: num(0, { min: 0 }) }),
      kag: new F.SchemaField({ manual: new F.NumberField({ required: true, nullable: true, integer: true, min: 0, initial: null }), usados: num(0, { min: 0 }) }),
      personalidad: new F.SchemaField({ motivacion: txt(), virtud: txt(), defecto: txt() }),
      bio: new F.SchemaField({
        jugador: txt(), edad: txt(), sexo: txt(), alias: txt(), unidad: txt(),
        descripcion: html(), trasfondo: html(), notas: html()
      }),
      idiomas: txt(""),
      apuntar: num(0, { min: 0, max: 5 }),
      impulso: num(0, { min: 0 }),
      bonoProximo: num(0),
      furia: new F.BooleanField({ initial: false }),
      psique: new F.SchemaField({
        sedado: new F.BooleanField({ initial: false }),
        abstinencia: new F.BooleanField({ initial: false }),
        medicado: new F.BooleanField({ initial: false }),
        adicto: new F.BooleanField({ initial: false }),
        crisis: txt("")
      }),
      creado: new F.BooleanField({ initial: false })
    };
  }

  prepareDerivedData() {
    const actor = this.parent;
    const claves = clavesDe(actor);
    this.claves = claves;
    this._derivarSalud();
    const e = Math.clamp(this.estres.value, 0, 8);
    this.estres.max = 8;
    this.estres.estado = estadoEstres(e);
    this.drama.max = 3;
    const c = k => this.capacidades[k]?.value ?? 0;
    this.reaccion = c("detectar") + c("disparar") + c("luchar") + (claves.has("deCabeza") ? 3 : 0);
    this.iniciativa = this.reaccion;
    const bl = blindajeDe(actor, claves);
    this.blindaje = bl.valor;
    this.llevaBlindaje = bl.lleva;
    let auto = true;
    try { auto = game.settings.get(SYS, "kagAuto"); } catch { /* inicio */ }
    const baseKag = this.kag.manual ?? (auto ? kagPorPJ(contarPJ()) : 1);
    const extra = actor.items.filter(i => i.type === "habilidad" && i.system.clave === "kag2").length * 2;
    this.kag.max = baseKag + extra;
    this.kag.libres = Math.max(0, this.kag.max - this.kag.usados);
    this.entrenamiento = actor.items.find(i => i.type === "entrenamiento") ?? null;
    this.puntosCapacidad = Object.keys(CAPACIDADES).reduce((s, k) => s + c(k), 0);
  }

  valorCapacidad(k) { return this.capacidades[k]?.value ?? 0; }
}

export class PnjData extends ModeloCombatiente {
  static defineSchema() {
    return {
      ambientacion: txt(""),
      categoria: new F.StringField({ required: true, initial: "secundario", choices: ["figurante", "secundario", "principal"] }),
      nivel: num(1, { min: 0, max: 6 }),
      capacidades: esquemaCapacidades(true),
      salud: new F.SchemaField({ value: num(8, { min: 0, max: 8 }) }),
      blindajeNatural: num(0, { min: 0, max: 10 }),
      motivacion: txt(), virtud: txt(), defecto: txt(),
      entrenamiento: txt(""),
      descripcion: html(),
      confidencial: html(),
      apuntar: num(0, { min: 0, max: 5 }),
      impulso: num(0, { min: 0 }),
      furia: new F.BooleanField({ initial: false }),
      animal: new F.BooleanField({ initial: false })
    };
  }

  prepareDerivedData() {
    const actor = this.parent;
    const claves = clavesDe(actor);
    this.claves = claves;
    this._derivarSalud();
    const bl = blindajeDe(actor, claves);
    this.blindaje = Math.max(bl.valor, this.blindajeNatural);
    this.llevaBlindaje = bl.lleva;
    const principal = this.categoria === "principal";
    this.especialidades = Object.entries(this.capacidades)
      .filter(([, v]) => v.value !== null && v.value !== undefined && (principal || v.value !== this.nivel))
      .map(([k, v]) => ({ key: k, label: CAPACIDADES[k].label, valor: v.value }));
    const c = k => this.valorCapacidad(k);
    this.reaccion = principal ? c("detectar") + c("disparar") + c("luchar") : this.nivel * 3;
    if (claves.has("deCabeza")) this.reaccion += 3;
    this.iniciativa = this.reaccion;
    this.puntosCapacidad = Object.keys(CAPACIDADES).reduce((s, k) => s + c(k), 0);
  }

  /** Figurantes y secundarios: especialidad si la tiene, si no el Nivel. Principales: su valor. */
  valorCapacidad(k) {
    const v = this.capacidades[k]?.value;
    if (v !== null && v !== undefined) return v;
    return this.categoria === "principal" ? 0 : this.nivel;
  }
}

export class VehiculoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ambientacion: txt(""),
      tipo: new F.StringField({ required: true, initial: "terrestre", choices: ["terrestre", "acuatico", "aereo"] }),
      vel: num(2, { min: 0, max: 6 }),
      est: num(3, { min: 0, max: 12 }),
      tri: num(1, { min: 0 }),
      pas: num(4, { min: 0 }),
      bli: num(1, { min: 0, max: 8 }),
      velActual: new F.NumberField({ required: true, nullable: true, integer: true, min: 0, initial: null }),
      estructura: new F.SchemaField({ value: num(15, { min: 0 }) }),
      contramedidas: new F.BooleanField({ initial: false }),
      terrenoReduce: num(0, { min: 0, max: 3 }),
      mejoras: new F.SchemaField({ blindaje: num(0), potencia: num(0), chapuza: new F.BooleanField({ initial: false }) }),
      piloto: txt(""),
      artillero: txt(""),
      ocupantes: new F.ArrayField(new F.StringField()),
      rasgos: txt(""),
      notas: html()
    };
  }

  prepareDerivedData() {
    const sin = this.est + 4;
    const max = sin + 4;
    this.estructura.max = max;
    this.estructura.value = Math.clamp(this.estructura.value, 0, max);
    const marc = max - this.estructura.value;
    this.marcadas = marc;
    this.casillasSin = sin;
    let estado = "sin", red = 0;
    if (marc > sin) { estado = "leve"; red = 1; }
    if (marc > sin + 1) { estado = "grave"; red = 2; }
    if (marc > sin + 2) estado = "inmovilizado";
    if (marc > sin + 3) estado = "destruido";
    this.estado = estado;
    this.velEf = Math.max(0, this.vel + this.mejoras.potencia - red);
    this.bliEf = Math.max(0, this.bli + this.mejoras.blindaje - red);
    if (estado === "inmovilizado" || estado === "destruido") this.velEf = 0;
  }
}
