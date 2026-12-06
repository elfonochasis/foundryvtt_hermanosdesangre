/**
 * Genera src/packs/<pack>/*.json (fuente de los compendios) y la lista de compendios de system.json.
 *   node tools/datos/generar.mjs
 */
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { escribir, item, icono, p, SYS } from "./comun.mjs";
import { generarEntrenamientos, generarHabilidades } from "./habilidades.mjs";
import { armasCaC, armasFuego, explosivos, blindajes, equipo, patogenos, vehiculos } from "./logistica.mjs";
import { pnjBase, pnjHardBoiled, pnjYakuza } from "./pnj.mjs";
import { diariosBase, diarioHardBoiled, diarioYakuza, diarioDeriva, tablasBase, tablasCine, tablasDeriva, macros } from "./referencia.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const PATOLOGIAS = [
  ["Ansiedad libre flotante", "Episodios de ansiedad sin causa aparente: temblores, opresión en el pecho, hiperventilación y pensamientos que no paran."],
  ["Depresión", "Tristeza, apatía, sensación de derrota e incapacidad para disfrutar."],
  ["Paranoia", "Hipervigilancia constante y precauciones exageradas por miedo a que se repita lo vivido."],
  ["Amnesia / Delirios", "El suceso se borra o se sustituye por otra versión, pero vuelve en pesadillas y flashbacks."],
  ["Fobia", "Miedo irracional a algo relacionado con el trauma, con crisis de ansiedad al enfrentarlo."],
  ["Fatiga crónica", "Dolor muscular, cansancio, somnolencia y pérdida de apetito y deseo."]
];

const armasCacBase = armasCaC("base-armas");
const fuego = armasFuego("base-armas");
const expl = explosivos("base-armas");
const todasBase = [...armasCacBase, ...fuego, ...expl];
const armasYak = armasCaC("yak-armas", { japonesas: true });

const PACKS = [
  // [nombre, etiqueta, tipo, carpeta, docs]
  ["base-entrenamientos", "Entrenamientos avanzados", "Item", "base", generarEntrenamientos("base", "base-entrenamientos")],
  ["base-habilidades", "Habilidades especiales", "Item", "base", generarHabilidades("base", "base-habilidades")],
  ["base-armas", "Armas y explosivos", "Item", "base", todasBase],
  ["base-equipo", "Blindaje, equipo y patógenos", "Item", "base", [...blindajes("base-equipo"), ...equipo("base-equipo"), ...patogenos("base-equipo")]],
  ["base-vehiculos", "Vehículos", "Actor", "base", vehiculos("base-vehiculos", expl)],
  ["base-pnj", "Personajes no jugadores", "Actor", "base", pnjBase("base-pnj", todasBase)],
  ["base-tablas", "Tablas", "RollTable", "base", tablasBase("base-tablas")],
  ["base-reglas", "Referencia y ayuda", "JournalEntry", "base", diariosBase("base-reglas")],
  ["macros", "Macros", "Macro", "base", macros("macros")],
  ["hb-entrenamientos", "Entrenamientos (Hard Boiled)", "Item", "hb", generarEntrenamientos("hardboiled", "hb-entrenamientos")],
  ["hb-habilidades", "Habilidades especiales (Hard Boiled)", "Item", "hb", generarHabilidades("hardboiled", "hb-habilidades")],
  ["hb-pnj", "Matones, polis y jefes", "Actor", "hb", pnjHardBoiled("hb-pnj", todasBase)],
  ["hb-referencia", "Hard Boiled: referencia y tablas", "JournalEntry", "hb", diarioHardBoiled("hb-referencia")],
  ["hb-tablas", "Tablas (Hard Boiled)", "RollTable", "hb", tablasCine("hb-tablas")],
  ["yak-entrenamientos", "Entrenamientos (Yakuza)", "Item", "yak", generarEntrenamientos("yakuza", "yak-entrenamientos")],
  ["yak-habilidades", "Habilidades especiales (Yakuza)", "Item", "yak", generarHabilidades("yakuza", "yak-habilidades")],
  ["yak-armas", "Armas cuerpo a cuerpo (Yakuza)", "Item", "yak", armasYak],
  ["yak-pnj", "Clan, policía y bosozoku", "Actor", "yak", pnjYakuza("yak-pnj", [...todasBase, ...armasYak])],
  ["yak-referencia", "El mundo de la Yakuza", "JournalEntry", "yak", diarioYakuza("yak-referencia")],
  ["yak-tablas", "Tablas y nombres (Yakuza)", "RollTable", "yak", tablasCine("yak-tablas", true)],
  ["deriva-patologias", "Patologías", "Item", "deriva", PATOLOGIAS.map(([n, d]) => item("deriva-patologias", { name: n, type: "patologia", img: icono("patologia"), system: { grado: "leve", episodio: false, finEpisodio: "", origen: "", descripcion: p(d) + p("<i>Los síntomas son narrativos: interprétalos con cuidado y acuerdo de la mesa.</i>") } }))],
  ["deriva-tablas", "Crisis y patologías", "RollTable", "deriva", tablasDeriva("deriva-tablas")],
  ["deriva-referencia", "A la deriva: referencia", "JournalEntry", "deriva", diarioDeriva("deriva-referencia")]
];

const CARPETAS = {
  base: { name: "Hermanos de Sangre", color: "#8f1d1d", sorting: "m" },
  hb: { name: "Hard Boiled", color: "#c2185b", sorting: "m" },
  yak: { name: "Blood of the Yakuza", color: "#1b1714", sorting: "m" },
  deriva: { name: "A la deriva", color: "#3b3350", sorting: "m" }
};

let total = 0;
for (const [nombre, , , , docs] of PACKS) total += escribir(RAIZ, nombre, docs);

// system.json: compendios y carpetas
const sysPath = path.join(RAIZ, "system.json");
const sys = JSON.parse(fs.readFileSync(sysPath, "utf8"));
sys.packs = PACKS.map(([name, label, type]) => ({
  name, label, path: `packs/${name}`, type, system: type === "Actor" || type === "Item" ? SYS : undefined,
  ownership: { PLAYER: type === "Macro" ? "OBSERVER" : "OBSERVER", ASSISTANT: "OWNER" }, flags: {}
})).map(o => JSON.parse(JSON.stringify(o)));
sys.packFolders = Object.entries(CARPETAS).map(([k, c]) => ({ name: c.name, sorting: c.sorting, color: c.color, packs: PACKS.filter(x => x[3] === k).map(x => x[0]) }));
fs.writeFileSync(sysPath, JSON.stringify(sys, null, 2) + "\n");
console.log(`${PACKS.length} compendios, ${total} documentos.`);
