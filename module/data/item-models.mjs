import { TIPOS_ARMA, EFECTOS, ALCANCES } from "../config.mjs";

const F = foundry.data.fields;
const num = (initial = 0, opts = {}) => new F.NumberField({ required: true, nullable: false, integer: true, initial, ...opts });
const txt = (initial = "", opts = {}) => new F.StringField({ required: true, blank: true, initial, ...opts });
const bool = (initial = false) => new F.BooleanField({ initial });
const html = () => new F.HTMLField({ required: true, blank: true, initial: "" });

export class ArmaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      tipo: new F.StringField({ required: true, initial: "corta", choices: Object.keys(TIPOS_ARMA) }),
      dano: num(3, { min: 0, max: 60 }),
      explosivo: bool(false),
      porKg: bool(false),
      kg: num(1, { min: 1 }),
      aturdeAuto: bool(false),
      cap: new F.SchemaField({ valor: num(0, { min: 0 }), max: num(0, { min: 0 }), tipo: txt("C") }),
      modos: new F.SchemaField({ sa: bool(true), r3: bool(false), fa: bool(false) }),
      alcance: txt(""),
      efectos: new F.ArrayField(new F.StringField({ choices: Object.keys(EFECTOS) })),
      etiquetas: txt(""),
      accesorios: new F.SchemaField({
        mira: num(0, { min: 0, max: 3 }), holografica: bool(), laser: bool(), nocturna: bool(),
        silenciador: bool(), agarre: bool(), linterna: bool(), lanzagranadas: bool()
      }),
      equipada: bool(true),
      cargaTeatral: bool(false),
      cantidad: num(1, { min: 0 }),
      descripcion: html()
    };
  }

  prepareDerivedData() {
    const t = TIPOS_ARMA[this.tipo] ?? TIPOS_ARMA.cac;
    this.familia = t.familia;
    this.capacidad = t.capacidad ?? "luchar";
    this.ae = ALCANCES[this.alcance] ? this.alcance : t.ae;
    this.esCaC = t.familia === "cac";
    this.esFuego = t.familia === "fuego";
    this.esCorta = this.tipo === "corta";
    this.desarmado = this.tipo === "desarmado";
    this.usaMunicion = this.cap.max > 0;
    this.listaEtiquetas = this.etiquetas.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    this.danoTotal = this.porKg ? this.dano * this.kg : this.dano;
  }
}

export class BlindajeData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { valor: num(1, { min: 0, max: 8 }), equipado: bool(true), descripcion: html() };
  }
}

export class EquipoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { cantidad: num(1, { min: 0 }), etiquetas: txt(""), descripcion: html() };
  }
  prepareDerivedData() {
    this.listaEtiquetas = this.etiquetas.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  }
}

export class HabilidadData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      entrenamiento: txt(""),
      ambientacion: txt("base"),
      clave: txt(""),
      resumen: txt(""),
      situacionales: new F.ArrayField(new F.SchemaField({
        capacidades: txt(""), tipo: new F.StringField({ required: true, initial: "dif", choices: ["dif", "rls"] }),
        valor: num(-2), condicion: txt("")
      })),
      descripcion: html()
    };
  }
}

export class EntrenamientoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ambientacion: txt("base"),
      capacidades: new F.ArrayField(new F.StringField()),
      habilidades: new F.ArrayField(new F.StringField()),
      lema: txt(""),
      descripcion: html()
    };
  }
}

export class ContactoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      modalidad: new F.StringField({ required: true, initial: "generalista", choices: ["generalista", "concentrado", "especialista"] }),
      nivel: num(2, { min: 0, max: 6 }),
      especialidades: txt(""),
      oficio: txt(""),
      deQue: txt(""), relacion: txt(""), ultimaVez: txt(""), obligado: txt(""), quePuede: txt(""),
      enEscena: bool(false),
      descripcion: html()
    };
  }
}

export class PatologiaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      grado: new F.StringField({ required: true, initial: "leve", choices: ["leve", "moderado", "agudo"] }),
      episodio: bool(false),
      finEpisodio: txt(""),
      origen: txt(""),
      descripcion: html()
    };
  }
}

export class PatogenoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      transmisor: txt(""),
      virulencia: num(3, { min: 1, max: 6 }),
      efectoMecanico: new F.StringField({ required: true, blank: true, initial: "", choices: ["", "aturdir", "dano", "muerte"] }),
      descripcion: html()
    };
  }
}
