/**
 * Genera los iconos del sistema a partir de game-icons.net (CC BY 3.0).
 *   git clone --depth 1 https://github.com/game-icons/icons.git /tmp/game-icons
 *   node tools/iconos.mjs /tmp/game-icons
 * Los iconos resultantes se versionan en icons/; este script solo hace falta para regenerarlos.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGEN = process.argv[2];
if (!ORIGEN || !fs.existsSync(ORIGEN)) { console.error("Indica la ruta del clon de game-icons."); process.exit(1); }

const indice = new Map();
const autores = new Map();
for (const autor of fs.readdirSync(ORIGEN)) {
  const dir = path.join(ORIGEN, autor);
  if (!fs.statSync(dir).isDirectory() || autor.startsWith(".")) continue;
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".svg") && !indice.has(f.slice(0, -4))) { indice.set(f.slice(0, -4), path.join(dir, f)); autores.set(f.slice(0, -4), autor); }
}

const usados = new Map();
function glifo(cands) {
  for (const c of [].concat(cands)) {
    const f = indice.get(c);
    if (!f) continue;
    usados.set(c, autores.get(c));
    const svg = fs.readFileSync(f, "utf8");
    return svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<path d="M0 0h512v512H0z"\/>/, "");
  }
  throw new Error(`Sin icono para ${cands}`);
}

const blanco = (cands, color = "#fff") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${glifo(cands).replaceAll('fill="#fff"', `fill="${color}"`)}</svg>`;

function baldosa(cands, bg, fg, marco) {
  const g = glifo(cands).replaceAll('fill="#fff"', `fill="${fg}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${bg}"/><rect x="18" y="18" width="476" height="476" fill="none" stroke="${marco}" stroke-width="6" stroke-dasharray="${marco === fg ? "none" : "none"}" opacity=".55"/><path d="M0 0h96L0 96z" fill="${marco}" opacity=".9"/><g transform="translate(64 64) scale(.75)">${g}</g></svg>`;
}

const PALETA = {
  arma: ["#1d1c1b", "#ece5d6", "#a3161d"],
  eq: ["#384231", "#ece5d6", "#c9b98a"],
  hab: ["#8f1d1d", "#f6f0e4", "#f6f0e4"],
  ent: ["#141414", "#d6b25e", "#d6b25e"],
  psi: ["#34304a", "#e7e2f2", "#9d8fd8"],
  con: ["#4b3b23", "#f1e6cf", "#d6b25e"],
  veh: ["#26313a", "#e8e2d4", "#7fa3b8"],
  pnj: ["#3a1416", "#efe6d6", "#a3161d"],
  pj: ["#8f1d1d", "#f6f0e4", "#141414"]
};

const escribir = (rel, svg) => { const f = path.join(RAIZ, "icons", rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, svg); };

const UI = {
  ficha: "id-card", combate: "crossed-pistols", especial: "rank-3", equipo: "backpack", contactos: ["rolodex", "phone"],
  psique: "brain", historia: "quill-ink", vehiculo: "jeep", maniobras: "steering-wheel", dado: "rolling-dices", drama: "drama-masks", mesa: "checklist"
};
for (const [k, c] of Object.entries(UI)) escribir(`ui/${k}.svg`, blanco(c));

const ESTADOS = {
  aturdido: ["knockout", "dizzy"], agarrado: "grab", cegado: "blindfold", derribado: "falling", desjarretado: ["leg", "knee-bandage"],
  tullido: ["arm-bandage", "broken-arm"], hemorragia: "bleeding-wound", incendiado: "flame", apuntando: "target-shot", acubierto: ["brick-wall", "shield"],
  incapacitado: ["bandaged", "knockout"], muerto: ["skull", "dead-head"], crisis: ["brain-freeze", "brain"]
};
for (const [k, c] of Object.entries(ESTADOS)) escribir(`estados/${k}.svg`, blanco(c));

const ITEMS = {
  // genéricos por tipo
  pistola: ["arma", "pistol-gun"], chaleco: ["eq", "kevlar-vest"], mochila: ["eq", "backpack"], habilidad: ["hab", "rank-3"],
  entrenamiento: ["ent", "rank-3"], contacto: ["con", ["rolodex", "phone"]], patologia: ["psi", "brain"], patogeno: ["psi", "poison-bottle"],
  // armas
  "arma-baston": ["arma", "bo"], "arma-cadena": ["arma", ["chain", "flail"]], "arma-cuchillo": ["arma", "bowie-knife"], "arma-puno": ["arma", "fist"],
  "arma-hacha": ["arma", ["wood-axe", "axe-sword"]], "arma-katana": ["arma", "katana"], "arma-latigo": ["arma", "whip"], "arma-motosierra": ["arma", "chainsaw"],
  "arma-nudillera": ["arma", "brass-knuckles"], "arma-nunchaku": ["arma", "nunchaku"], "arma-taser": ["arma", ["electric", "lightning-bolt", "stun-grenade"]],
  "arma-porra": ["arma", ["police-baton", "tonfa", "baton"]], "arma-tanto": ["arma", ["tanto", "curvy-knife", "bowie-knife"]], "arma-espada": ["arma", "broadsword"],
  "arma-arco": ["arma", "bow-arrow"], "arma-ballesta": ["arma", "crossbow"], "arma-revolver": ["arma", "revolver"], "arma-pistola": ["arma", "pistol-gun"],
  "arma-subfusil": ["arma", ["mp5", "uzi"]], "arma-fusil": ["arma", "ak47"], "arma-rifle": ["arma", "winchester-rifle"], "arma-francotirador": ["arma", ["sniper-rifle", "rifle"]],
  "arma-escopeta": ["arma", "shotgun"], "arma-ametralladora": ["arma", "machine-gun"], "arma-lanzagranadas": ["arma", ["grenade-launcher", "missile-launcher"]],
  "arma-granada": ["arma", "grenade"], "arma-aturdidora": ["arma", ["flash-grenade", "stun-grenade"]], "arma-humo": ["arma", "smoke-bomb"], "arma-mina": ["arma", ["land-mine", "teller-mine"]],
  "arma-lanzacohetes": ["arma", "missile-launcher"], "arma-c4": ["arma", "time-bomb"], "arma-misil": ["arma", "rocket-flight"], "arma-bomba": ["arma", "falling-bomb"],
  // equipo
  "eq-escudo": ["eq", ["riot-shield", "shield"]], "eq-chaleco": ["eq", "kevlar-vest"], "eq-traje": ["eq", ["armor-vest", "kevlar-vest"]],
  "eq-botiquin": ["eq", "medical-pack"], "eq-camara": ["eq", "cctv-camera"], "eq-radio": ["eq", "walkie-talkie"], "eq-desfibrilador": ["eq", "heart-beats"],
  "eq-dron": ["eq", "delivery-drone"], "eq-cuerda": ["eq", "rope-coil"], "eq-supervivencia": ["eq", "compass"], "eq-gps": ["eq", "gps"],
  "eq-bengala": ["eq", ["flare-gun", "cross-flare"]], "eq-mochila": ["eq", "backpack"], "eq-portatil": ["eq", "laptop"], "eq-prismaticos": ["eq", "binoculars"],
  "eq-racion": ["eq", "hot-meal"], "eq-telefono": ["eq", ["smartphone", "phone"]], "eq-nocturno": ["eq", "night-vision"], "eq-mira": ["eq", ["crosshair", "target-shot"]],
  "eq-silenciador": ["eq", ["silenced", "pistol-gun"]], "eq-bipode": ["eq", ["tripod", "sniper-rifle", "rifle"]], "eq-linterna": ["eq", "flashlight"], "eq-pastillas": ["eq", "medicine-pills"],
  // habilidades
  "hab-camuflaje": ["hab", ["camouflage", "hood"]], "hab-mira": ["hab", "target-shot"], "hab-prismaticos": ["hab", "binoculars"], "hab-coordinado": ["hab", ["team-idea", "fist-bump", "crossed-swords"]],
  "hab-puno": ["hab", "punch"], "hab-cuerda": ["hab", "mountain-climbing"], "hab-chaleco": ["hab", "kevlar-vest"], "hab-cobertura": ["hab", ["brick-wall", "shield"]],
  "hab-cuchillo": ["hab", "knife-thrust"], "hab-ojo": ["hab", "eye-target"], "hab-supervivencia": ["hab", "compass"], "hab-carrera": ["hab", "run"],
  "hab-contacto": ["hab", "conversation"], "hab-interrogatorio": ["hab", ["interrogation", "talk"]], "hab-documento": ["hab", ["scroll-quill", "id-card"]], "hab-portatil": ["hab", "laptop"],
  "hab-mascara": ["hab", "domino-mask"], "hab-bomba": ["hab", "time-bomb"], "hab-mascara-gas": ["hab", "gas-mask"], "hab-llave": ["hab", "wrench"],
  "hab-botiquin": ["hab", "medical-pack"], "hab-corazon": ["hab", "heart-beats"], "hab-volante": ["hab", "steering-wheel"], "hab-llave-coche": ["hab", "car-key"],
  "hab-pistola": ["hab", "pistol-gun"], "hab-furia": ["hab", ["enrage", "angry-eyes"]], "hab-rayo": ["hab", ["lightning-bolt", "sprint"]], "hab-katana": ["hab", "katana"],
  "hab-zorro": ["hab", "fox-head"], "hab-escudo": ["hab", ["bodyguard", "shield"]], "hab-perro": ["hab", "sniffing-dog"], "hab-habilidad": ["hab", "rank-3"],
  // entrenamientos
  "ent-francotirador": ["ent", "winchester-rifle"], "ent-cqc": ["ent", ["breaking-chain", "crossed-pistols"]], "ent-reconocimiento": ["ent", "hood"], "ent-inteligencia": ["ent", "spy"],
  "ent-apoyo": ["ent", "medical-pack"], "ent-piloto": ["ent", "helicopter"], "ent-k9": ["ent", "sniffing-dog"], "ent-policia": ["ent", "police-badge"],
  "ent-encubierto": ["ent", "domino-mask"], "ent-pandillero": ["ent", "brass-knuckles"], "ent-gangster": ["ent", "sunglasses"], "ent-ejecutor": ["ent", "hooded-assassin"],
  "ent-artista-marcial": ["ent", "high-kick"], "ent-chimpira": ["ent", "fist"], "ent-heiho": ["ent", "katana"], "ent-ijime": ["ent", "strong-man"],
  "ent-kuromaku": ["ent", "fox-head"], "ent-yojimbo": ["ent", "samurai-helmet"]
};
for (const [k, [pal, c]] of Object.entries(ITEMS)) { const [bg, fg, m] = PALETA[pal]; escribir(`items/${k}.svg`, baldosa(c, bg, fg, m)); }

const ACTORES = {
  operativo: ["pj", ["person", "hood"]], pnj: ["pnj", "cowled"], civil: ["pnj", "person"], policia: ["pnj", "police-officer-head"], maton: ["pnj", "hood"],
  soldado: ["pnj", ["soldier", "ak47"]], sicario: ["pnj", "hooded-assassin"], jefe: ["pnj", "sunglasses"], yakuza: ["pnj", "dragon-head"], perro: ["pnj", "sniffing-dog"],
  vehiculo: ["veh", "jeep"], "veh-coche": ["veh", ["city-car", "sedan"]], "veh-autobus": ["veh", "bus"], "veh-camion": ["veh", "truck"], "veh-camioneta": ["veh", ["pickup-truck", "truck"]],
  "veh-moto": ["veh", ["motorcycle", "scooter"]], "veh-furgon": ["veh", ["surfer-van", "truck"]], "veh-jeep": ["veh", "jeep"], "veh-barco": ["veh", "fishing-boat"],
  "veh-lancha": ["veh", "speed-boat"], "veh-carguero": ["veh", "cargo-ship"], "veh-yate": ["veh", ["boat-engine", "speed-boat"]], "veh-velero": ["veh", "sailboat"],
  "veh-caza": ["veh", "jet-fighter"], "veh-avion": ["veh", "commercial-airplane"], "veh-avioneta": ["veh", "biplane"], "veh-helicoptero": ["veh", "helicopter"]
};
for (const [k, [pal, c]] of Object.entries(ACTORES)) { const [bg, fg, m] = PALETA[pal]; escribir(`actores/${k}.svg`, baldosa(c, bg, fg, m)); }

// Pausa: un emblema por tema
escribir("marca/pausa-expediente.svg", blanco("crossed-pistols", "#f4efe4"));
escribir("marca/pausa-kowloon.svg", blanco(["double-dragon", "dragon-head"], "#ff2f86"));
escribir("marca/pausa-irezumi.svg", blanco(["wave-crest", "big-wave"], "#f2ebdc"));

// Siluetas de fondo de la hoja del manual
escribir("marca/silueta-jeep.svg", blanco("jeep"));
escribir("marca/silueta-helicoptero.svg", blanco("helicopter"));
escribir("marca/silueta-tirador.svg", blanco(["sniper-rifle", "winchester-rifle"]));

// Créditos
const lineas = [...usados.entries()].sort().map(([n, a]) => `- ${n} — ${a}`).join("\n");
fs.writeFileSync(path.join(RAIZ, "icons", "CREDITOS.md"), `# Iconos\n\nIconos de [game-icons.net](https://game-icons.net) bajo licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), recoloreados y enmarcados para este sistema.\n\n${lineas}\n`);
console.log(`${usados.size} glifos de game-icons.`);
