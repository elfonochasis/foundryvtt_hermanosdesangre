// PNJ de ejemplo (cap. 6) y arquetipos propios para Hard Boiled y Blood of the Yakuza.
import { actor, p, iconoActor } from "./comun.mjs";

const CAPS = ["acechar", "conocer", "construir", "detectar", "disparar", "esforzarse", "hackear", "luchar", "moverse", "operar", "persuadir", "tratar"];
const caps = (esp = {}, principal = false) => Object.fromEntries(CAPS.map(k => [k, { value: esp[k] ?? (principal ? 0 : null) }]));

function pnj(pack, { name, cat, nivel = 1, esp = {}, mot = "", desc = "", img = "pnj", armas = [], virtud = "", defecto = "", ent = "", blindaje = 0, animal = false, conf = "" }) {
  return actor(pack, {
    name, type: "pnj", img: iconoActor(img),
    system: {
      ambientacion: "", categoria: cat, nivel, capacidades: caps(esp, cat === "principal"), salud: { value: 8 }, blindajeNatural: blindaje,
      motivacion: mot, virtud, defecto, entrenamiento: ent, descripcion: desc ? p(desc) : "", confidencial: conf ? p(conf) : "", apuntar: 0, impulso: 0, furia: false, animal
    }
  }, armas);
}

export function pnjBase(pack, armas) {
  const A = n => { const a = armas.find(x => x.name === n); if (!a) throw new Error(n); const c = structuredClone(a); delete c._id; delete c._key; return c; };
  return [
    pnj(pack, { name: "Niño", cat: "figurante", nivel: 0, desc: "Un niño, adolescente o joven cualquiera.", img: "civil" }),
    pnj(pack, { name: "Civil", cat: "figurante", nivel: 1, desc: "Un adulto cualquiera, irrelevante para la historia.", img: "civil" }),
    pnj(pack, { name: "Agente de policía", cat: "secundario", nivel: 1, mot: "Hacer cumplir la ley.", esp: { detectar: 2, disparar: 2, persuadir: 2 }, desc: "Agente uniformado medio.", img: "policia", armas: [A("Pistola (bajo calibre)"), A("Tonfa / Porra policial")] }),
    pnj(pack, { name: "Médico de urgencias", cat: "secundario", nivel: 1, mot: "Salvar vidas.", esp: { conocer: 2, detectar: 2, tratar: 2 }, desc: "Sanitario curtido en las urgencias de un gran hospital.", img: "civil" }),
    pnj(pack, { name: "Miembro de banda", cat: "secundario", nivel: 1, mot: "Vivir a tope.", esp: { esforzarse: 2, luchar: 2, moverse: 2 }, desc: "Pandillero callejero.", img: "maton", armas: [A("Navaja")] }),
    pnj(pack, { name: "Delincuente violento", cat: "secundario", nivel: 1, mot: "Dinero, sexo y poder.", esp: { acechar: 2, disparar: 2, luchar: 2 }, desc: "Miembro de una banda o de la mafia.", img: "maton", armas: [A("Pistola (bajo calibre)")] }),
    pnj(pack, { name: "Ladrón de guante blanco", cat: "secundario", nivel: 1, mot: "Hacerse rico sin ser descubierto.", esp: { acechar: 2, hackear: 2, moverse: 2 }, desc: "Experto en trabajos delicados.", img: "civil" }),
    pnj(pack, { name: "Soldado", cat: "secundario", nivel: 2, mot: "Patriotismo, revolución o dinero.", esp: { disparar: 3, esforzarse: 3, luchar: 3 }, desc: "Militar, paramilitar o mercenario.", img: "soldado", armas: [A("Fusil de asalto (5,56)"), A("Cuchillo de combate")] }),
    pnj(pack, { name: "Delincuente entrenado", cat: "secundario", nivel: 2, mot: "Fanatismo, revolución o dinero.", esp: { acechar: 3, disparar: 3, luchar: 3 }, desc: "Comando terrorista o banda con entrenamiento paramilitar.", img: "soldado", armas: [A("Subfusil (bajo calibre)")] }),
    pnj(pack, { name: "K9 Tipo A", cat: "secundario", nivel: 0, esp: { detectar: 2, luchar: 2, moverse: 4 }, desc: "Perro de intervención. Mordisco: 1d6 (no se divide), Hemorragia y Agarrar.", img: "perro", animal: true, armas: [{ ...A("Desarmado"), name: "Mordisco", system: { ...A("Desarmado").system, tipo: "cac", efectos: ["hemorragia", "agarrar"] } }] }),
    pnj(pack, { name: "K9 Tipo B", cat: "secundario", nivel: 0, esp: { detectar: 4, luchar: 1, moverse: 3 }, desc: "Perro de detección. Mordisco: 1d6, Hemorragia y Agarrar.", img: "perro", animal: true, armas: [{ ...A("Desarmado"), name: "Mordisco", system: { ...A("Desarmado").system, tipo: "cac", efectos: ["hemorragia", "agarrar"] } }] }),
    pnj(pack, { name: "K9 Tipo C", cat: "secundario", nivel: 0, esp: { detectar: 3, moverse: 5 }, desc: "Perro de rastreo y rescate. Mordisco: 1d6, Hemorragia y Agarrar.", img: "perro", animal: true, armas: [{ ...A("Desarmado"), name: "Mordisco", system: { ...A("Desarmado").system, tipo: "cac", efectos: ["hemorragia", "agarrar"] } }] })
  ];
}

export function pnjHardBoiled(pack, armas) {
  const A = n => { const c = structuredClone(armas.find(x => x.name === n)); delete c._id; delete c._key; return c; };
  return [
    pnj(pack, { name: "Matón sin rostro", cat: "figurante", nivel: 1, mot: "Cumplir órdenes.", desc: "Uno de los muchos que caen en los tiroteos. Cae con el primer impacto.", img: "maton", armas: [A("Pistola (bajo calibre)")] }),
    pnj(pack, { name: "Soldado de la tríada", cat: "secundario", nivel: 2, mot: "Lealtad a la familia.", esp: { disparar: 3, esforzarse: 3, luchar: 3 }, desc: "Traje oscuro, gafas de sol y un subfusil bajo la gabardina.", img: "maton", armas: [A("Subfusil (bajo calibre)"), A("Navaja")] }),
    pnj(pack, { name: "Sicario a sueldo", cat: "secundario", nivel: 2, mot: "Dinero.", esp: { acechar: 3, disparar: 4, luchar: 3 }, desc: "Profesional frío; dos pistolas y ninguna pregunta.", img: "sicario", armas: [A("Pistola (alto calibre)"), A("Pistola (alto calibre)")] }),
    pnj(pack, { name: "Inspector de policía", cat: "secundario", nivel: 2, mot: "Sentido de la justicia.", esp: { detectar: 3, disparar: 3, persuadir: 3 }, desc: "Lleva años detrás de la misma tríada y ya no distingue la línea.", img: "policia", armas: [A("Revólver (alto calibre)")] }),
    pnj(pack, { name: "Jefe de la tríada", cat: "principal", nivel: 2, mot: "Poder.", virtud: "Autocontrol", defecto: "Cruel", ent: "Gángster",
      esp: { acechar: 2, conocer: 3, detectar: 3, disparar: 3, esforzarse: 2, luchar: 2, operar: 1, persuadir: 4, hackear: 0, construir: 0, moverse: 1, tratar: 0 },
      desc: "Sonríe en las cenas benéficas y ordena masacres en los muelles. 21 puntos: élite.", img: "jefe", armas: [A("Pistola (alto calibre)")] })
  ];
}

export function pnjYakuza(pack, armas) {
  const A = n => { const c = structuredClone(armas.find(x => x.name === n)); delete c._id; delete c._key; return c; };
  return [
    pnj(pack, { name: "Jiyunkouseiin (aspirante)", cat: "figurante", nivel: 1, mot: "Ser aceptado.", desc: "Hermano menor: chico de los recados, a veces violento e incontrolable.", img: "maton", armas: [A("Navaja")] }),
    pnj(pack, { name: "Wakashu (soldado)", cat: "secundario", nivel: 1, mot: "Giri hacia su superior.", esp: { luchar: 2, esforzarse: 2, persuadir: 2 }, desc: "El rango del 95 % de los yakuza.", img: "maton", armas: [A("Tanto"), A("Desarmado")] }),
    pnj(pack, { name: "Kanbu (jefe de grupo)", cat: "secundario", nivel: 2, mot: "Ascender en el clan.", esp: { disparar: 3, luchar: 3, persuadir: 3 }, desc: "Sargento del clan, con un puñado de wakashu a sus órdenes.", img: "yakuza", armas: [A("Wakizashi"), A("Desarmado")] }),
    pnj(pack, { name: "Bosozoku", cat: "secundario", nivel: 1, mot: "Velocidad y territorio.", esp: { operar: 2, luchar: 2, moverse: 2 }, desc: "Motorista de banda «fuera de control», a veces al servicio de un clan.", img: "maton", armas: [A("Cadena")] }),
    pnj(pack, { name: "Detective marubō", cat: "secundario", nivel: 2, mot: "Acabar con los bōryokudan.", esp: { detectar: 3, persuadir: 3, conocer: 3 }, desc: "Itachi, comadreja: tenaz policía de la división contra el crimen organizado.", img: "policia" }),
    pnj(pack, { name: "Oyabun", cat: "principal", nivel: 2, mot: "Honor (y poder).", virtud: "Autocontrol", defecto: "Arrogante", ent: "Kuromaku",
      esp: { acechar: 2, conocer: 4, detectar: 3, disparar: 1, esforzarse: 2, luchar: 2, persuadir: 5, hackear: 0, construir: 0, moverse: 0, operar: 0, tratar: 1 },
      desc: "El padre del clan. Nunca da una orden directa: para eso está su wakagashira. 20 puntos: importante.", img: "jefe", armas: [A("Katana")] })
  ];
}
