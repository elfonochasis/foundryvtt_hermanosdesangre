// Personajes, PNJ y vehículos de ejemplo construidos con los documentos de los compendios.
import { ActorSim, compendio, ajustes } from "./entorno.mjs";

const buscar = (pack, nombre) => {
  const d = compendio(pack).find(x => x.name === nombre);
  if (!d) throw new Error(`No está «${nombre}» en ${pack}`);
  const c = structuredClone(d); delete c._key; return c;
};

export const PJS = {
  base: {
    name: "Tatyana Vasileva", alias: "Mamá Osa", jugador: "Vanessa", edad: "34", sexo: "Mujer", img: "operativo",
    ent: ["base-entrenamientos", "CQC (Combate en Espacios Cerrados)"], habs: [["base-habilidades", "Protección"], ["base-habilidades", "Artes Marciales"]],
    caps: { acechar: 1, conocer: 0, construir: 1, detectar: 1, disparar: 4, esforzarse: 5, hackear: 0, luchar: 5, moverse: 2, operar: 2, persuadir: 2, tratar: 0 },
    pers: ["Sentido de la justicia", "Optimista", "Mecha corta"], salud: 3, drama: 2, estres: 5, idiomas: "Ruso (materna), inglés",
    armas: [["base-armas", "Pistola (alto calibre)"], ["base-armas", "Cuchillo de combate"], ["base-armas", "Subfusil (bajo calibre)"], ["base-armas", "Granada explosiva"]],
    equipo: [["base-equipo", "Armadura balística"], ["base-equipo", "Botiquín de campaña"], ["base-equipo", "Comunicador militar"], ["base-equipo", "Visor nocturno"], ["base-equipo", "Equipo de escalada"], ["base-equipo", "Ración MRE"]],
    estados: ["aturdido"]
  },
  hardboiled: {
    name: "Tequila Yuen", alias: "Tequila", jugador: "Marcos", edad: "41", sexo: "Hombre", img: "policia",
    ent: ["hb-entrenamientos", "Policía"], habs: [["hb-habilidades", "Pistolero"], ["hb-habilidades", "Duro"]],
    caps: { acechar: 1, conocer: 2, construir: 0, detectar: 4, disparar: 5, esforzarse: 3, hackear: 0, luchar: 3, moverse: 3, operar: 2, persuadir: 1, tratar: 0 },
    pers: ["Sentido de la justicia", "Confiable", "Terco"], salud: 5, drama: 3, idiomas: "Cantonés, inglés",
    armas: [["base-armas", "Pistola (alto calibre)"], ["base-armas", "Pistola (alto calibre)"], ["base-armas", "Escopeta de asalto (corredera)"], ["base-armas", "Desarmado"]],
    equipo: [["base-equipo", "Chaleco de kevlar"]], estados: []
  },
  yakuza: {
    name: "Kazuma Himura", alias: "Dragón de Dojima", jugador: "Lucía", edad: "37", sexo: "Hombre", img: "yakuza",
    ent: ["yak-entrenamientos", "Heiho (へいほ)"], habs: [["yak-habilidades", "El camino de la espada"], ["yak-habilidades", "Matar en Silencio"]],
    caps: { acechar: 3, conocer: 1, construir: 0, detectar: 2, disparar: 2, esforzarse: 4, hackear: 0, luchar: 5, moverse: 3, operar: 1, persuadir: 2, tratar: 1 },
    pers: ["Honor", "Autocontrol", "Terco"], salud: 2, drama: 1, idiomas: "Japonés",
    armas: [["yak-armas", "Katana"], ["yak-armas", "Tanto"], ["base-armas", "Pistola (bajo calibre)"]],
    equipo: [], estados: ["hemorragia"]
  }
};

export function crearPJ(ambId, extra = {}) {
  const p = PJS[ambId];
  const items = [buscar(...p.ent), ...p.habs.map(h => buscar(...h)), ...p.armas.map(a => buscar(...a)), ...p.equipo.map(e => buscar(...e))];
  // munición gastada en el subfusil, para que se vea
  for (const i of items) if (i.name.startsWith("Subfusil")) i.system.cap.valor = 23;
  items.push({ name: ambId === "yakuza" ? "Majima «el Perro Loco»" : ambId === "hardboiled" ? "Mr. Woo" : "El Turco", type: "contacto", img: "systems/hermanos-de-sangre/icons/items/contacto.svg",
    system: { modalidad: "especialista", nivel: 1, especialidades: "Persuadir 4", oficio: ambId === "yakuza" ? "Kanbu del clan rival" : "Traficante de armas", relacion: "Buena: os caéis bien.", obligado: "Te debe una.", quePuede: "Lo hará. Sin preguntas.", enEscena: true } });
  items.push({ name: "Doctora Ramos", type: "contacto", img: "systems/hermanos-de-sangre/icons/items/contacto.svg", system: { modalidad: "generalista", nivel: 2, oficio: "Cirujana de urgencias", relacion: "Uña y carne.", obligado: "Le debes una muy gorda.", quePuede: "Lo hará, pero pedirá algo personal." } });
  if (extra.patologia) items.push({ name: "Paranoia", type: "patologia", img: "systems/hermanos-de-sangre/icons/items/patologia.svg", system: { grado: "leve" } });
  return new ActorSim({
    name: p.name, type: "personaje", img: `systems/hermanos-de-sangre/icons/actores/${p.img}.svg`,
    statuses: p.estados, flagsEstado: { aturdido: { hasta: 4, fuente: "Granada aturdidora" }, hemorragia: { fuente: "Tanto" } },
    system: {
      ambientacion: ambId === ajustes.get("ambientacion") ? "" : ambId, creado: true,
      capacidades: Object.fromEntries(Object.entries(p.caps).map(([k, v]) => [k, { value: v }])),
      salud: { value: 8 - p.salud }, estres: { value: p.estres ?? 0 }, drama: { value: p.drama }, avance: { value: 3, total: 5 },
      kag: { manual: null, usados: 1 }, impulso: 1, apuntar: 2, furia: ambId === "yakuza", idiomas: p.idiomas,
      personalidad: { motivacion: p.pers[0], virtud: p.pers[1], defecto: p.pers[2] },
      bio: { alias: p.alias, jugador: p.jugador, edad: p.edad, sexo: p.sexo, unidad: "", descripcion: "<p>1,85 m, pelo teñido de azul y una sonrisa que no se le borra ni bajo fuego.</p>", trasfondo: "<p>Exmiembro de las fuerzas especiales; ahora trabaja por su cuenta.</p>", notas: "" },
      psique: { sedado: false, abstinencia: false, medicado: false, adicto: false, crisis: "" }
    },
    items
  });
}

export function crearPNJ(pack, nombre) {
  const d = buscar(pack, nombre);
  d.items = (d.items ?? []).map(i => { const c = { ...i }; delete c._key; return c; });
  const a = new ActorSim(d);
  a._source.system.salud.value = 6;
  a.preparar();
  return a;
}

export function crearVehiculo(nombre, piloto) {
  const d = buscar("base-vehiculos", nombre);
  d.items = (d.items ?? []).map(i => { const c = { ...i }; delete c._key; return c; });
  d.system.estructura.value = d.system.est + 8 - 6;
  const v = new ActorSim(d);
  return v;
}

export { buscar };
