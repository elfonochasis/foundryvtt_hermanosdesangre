// Banco de pruebas visual: renderiza las plantillas reales con datos de los compendios
// y genera páginas HTML que imitan las ventanas de Foundry (para revisar el diseño y hacer capturas).
import Handlebars from "handlebars";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SYS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = path.join(SYS, "tools", "capturas", "html");
fs.mkdirSync(OUT, { recursive: true });
globalThis.Handlebars = Handlebars;
const { registrarHelpers, PARCIALES } = await import(`${SYS}/module/helpers.mjs`);
const C = await import(`${SYS}/module/config.mjs`);
const { AMBIENTACIONES } = await import(`${SYS}/module/ambientaciones.mjs`);
registrarHelpers();
for (const [k, p] of Object.entries(PARCIALES)) Handlebars.registerPartial(k, fs.readFileSync(path.join(SYS, "templates", p), "utf8"));
const tpl = p => Handlebars.compile(fs.readFileSync(path.join(SYS, "templates", p), "utf8"));
const fix = s => JSON.parse(JSON.stringify(s).replaceAll("systems/hermanos-de-sangre/", `file://${SYS}/`));
const leer = n => fs.readdirSync(`${SYS}/src/packs/${n}`).map(f => fix(JSON.parse(fs.readFileSync(`${SYS}/src/packs/${n}/${f}`, "utf8"))));
const ICON = n => `file://${SYS}/icons/ui/${n}.svg`;
const sysjson = JSON.parse(fs.readFileSync(`${SYS}/system.json`, "utf8"));
const css = sysjson.styles.map(s => `<link rel="stylesheet" href="file://${SYS}/${s}">`).join("\n");
const FA = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css";
const fa = fs.existsSync("/tmp/fa/css/all.min.css") ? "file:///tmp/fa/css/all.min.css" : FA;

const pagina = (cuerpo, { ancho = 1400, fondo = "#2a2c33", extra = "" } = {}) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${fa}">
${css}
<style>
  body{margin:0;padding:24px;background:${fondo};font-family:sans-serif;display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap;width:${ancho}px}
  .application{position:relative;display:flex;flex-direction:column;box-shadow:0 10px 34px rgba(0,0,0,.6);overflow:hidden;border-radius:4px}
  .window-header{padding:4px 10px;font-size:13px;height:30px;display:flex;align-items:center;gap:8px;flex:0 0 auto}
  .window-header .x{margin-left:auto;opacity:.6}
  .window-content{flex:1;min-height:0;display:flex;flex-direction:column}
  .window-content > form, .window-content > div { flex: 1; min-height: 0; }
  .chat{width:330px;display:flex;flex-direction:column;gap:10px;padding:10px;background:#16171b;border-radius:4px;box-shadow:0 10px 34px rgba(0,0,0,.6)}
  .chat .msg{padding:6px;background:#1f2026;border-radius:3px}
  .chat .msg > header{font:12px sans-serif;color:#aaa;margin:0 2px 4px;display:flex;justify-content:space-between}
  ${extra}
</style></head><body>${cuerpo}</body></html>`;

const ventana = (titulo, clases, ancho, alto, html) => `<div class="application hds ${clases}" style="width:${ancho}px;height:${alto}px"><header class="window-header"><i class="fa-solid fa-id-card"></i><span>${titulo}</span><span class="x"><i class="fa-solid fa-xmark"></i></span></header><section class="window-content">${html}</section></div>`;

/* ---------------- Datos de ejemplo ---------------- */
const ents = { base: leer("base-entrenamientos"), hardboiled: leer("hb-entrenamientos"), yakuza: leer("yak-entrenamientos") };
const habs = { base: leer("base-habilidades"), hardboiled: leer("hb-habilidades"), yakuza: leer("yak-habilidades") };
const armas = [...leer("base-armas"), ...leer("yak-armas")];
const equipo = leer("base-equipo");
const arma = n => armas.find(a => a.name === n);

const PJS = {
  base: { name: "Tatyana Vasileva", alias: "Mamá Osa", jugador: "Vanessa", ent: "CQC (Combate en Espacios Cerrados)", hab: ["Protección", "Artes Marciales"],
    caps: { acechar: 1, conocer: 0, construir: 1, detectar: 1, disparar: 4, esforzarse: 5, hackear: 0, luchar: 5, moverse: 2, operar: 2, persuadir: 2, tratar: 0 },
    pers: ["Sentido de la justicia", "Optimista", "Mecha corta"], marcadas: 5, drama: 2, armas: ["Pistola (alto calibre)", "Cuchillo de combate", "Subfusil (bajo calibre)"], img: "operativo", estres: 5 },
  hardboiled: { name: "Tequila Yuen", alias: "Tequila", jugador: "Marcos", ent: "Policía", hab: ["Pistolero", "Duro"],
    caps: { acechar: 1, conocer: 2, construir: 0, detectar: 4, disparar: 5, esforzarse: 3, hackear: 0, luchar: 3, moverse: 3, operar: 2, persuadir: 1, tratar: 0 },
    pers: ["Sentido de la justicia", "Confiable", "Terco"], marcadas: 3, drama: 3, armas: ["Pistola (alto calibre)", "Escopeta de asalto (corredera)", "Desarmado"], img: "policia" },
  yakuza: { name: "Kazuma Himura", alias: "Dragón de Dojima", jugador: "Lucía", ent: "Heiho (へいほ)", hab: ["El camino de la espada", "Matar en Silencio"],
    caps: { acechar: 3, conocer: 1, construir: 0, detectar: 2, disparar: 2, esforzarse: 4, hackear: 0, luchar: 5, moverse: 3, operar: 1, persuadir: 2, tratar: 1 },
    pers: ["Honor", "Autocontrol", "Terco"], marcadas: 6, drama: 1, armas: ["Katana", "Tanto", "Pistola (bajo calibre)"], img: "yakuza" }
};

function mon(pl, marc, ruta) {
  return pl.map((c, i) => { const pe = i === 0 || pl[i - 1].id !== c.id; let span = 0; if (pe) for (let j = i; j < pl.length && pl[j].id === c.id; j++) span++; return { ...c, n: i, marcada: i < marc, ruta, primeraEstado: pe, span, corto: c.corto ?? c.label }; });
}

function ctxPersonaje(ambId, tab = "ficha", { estres = false, avance = false } = {}) {
  const a = AMBIENTACIONES[ambId];
  const pj = PJS[ambId];
  const ent = ents[ambId].find(e => e.name === pj.ent);
  const tema = a.tema;
  const caps = Object.entries(C.CAPACIDADES).map(([k, c]) => ({ k, label: c.label, abbr: c.abbr, kanji: tema === "kowloon" ? c.hanzi : c.kanji, valor: pj.caps[k], estimacion: C.ESTIMACION[pj.caps[k]], pips: Array.from({ length: 5 }, (_, i) => i < pj.caps[k]), entrenamiento: ent.system.capacidades.includes(k) }));
  const monitor = mon(C.MONITOR, pj.marcadas, "salud");
  const mEstres = mon(C.MONITOR_ESTRES, pj.estres ?? 0, "estres");
  const pest = [["ficha", "Ficha", "ficha"], ["combate", "Combate", "combate"], ["especial", "Habilidades", "especial"], ["equipo", "Logística", "equipo"], ["contactos", "Contactos", "contactos"], ...(estres ? [["psique", "Psique", "psique"]] : []), ["historia", "Historia", "historia"]]
    .map(([id, label, ic]) => ({ id, label, icono: ICON(ic), activa: id === tab }));
  const est = C.estadoSalud(pj.marcadas);
  const armasCtx = pj.armas.map((n, i) => {
    const it = arma(n); const s = it.system;
    const t = C.TIPOS_ARMA[s.tipo];
    const valor = i === 2 ? Math.max(0, s.cap.max - 9) : s.cap.max;
    return { id: `a${i}`, name: it.name, img: it.img, s: { ...s, equipada: true }, tipo: t.label, dano: `${s.dano}D${s.tipo === "desarmado" ? "÷2" : ""}`, ae: t.ae ? C.ALCANCES[t.ae].label : "C/C",
      modos: t.familia === "cac" ? "—" : [s.modos.sa && "SA", s.modos.r3 && "R3", s.modos.fa && "FA"].filter(Boolean).join(" · "),
      efectos: s.efectos.map(e => C.EFECTOS[e].label).join(", "),
      municion: s.cap.max && ambId === "base" ? { valor, max: s.cap.max, tipo: s.cap.tipo, pct: Math.round(valor / s.cap.max * 100), vacia: false, balas: s.cap.max <= 20 ? Array.from({ length: s.cap.max }, (_, n) => n < valor) : null } : null,
      teatral: ambId === "hardboiled" && s.tipo === "escopeta", cargado: true, apuntable: t.familia !== "cac" };
  });
  const habilidades = pj.hab.map(n => habs[ambId].find(h => h.name === n)).map((h, i) => ({ id: `h${i}`, name: h.name, img: h.img, resumen: h.system.resumen, propia: true, auto: !!h.system.clave }));
  const contactos = [{ id: "c1", name: ambId === "yakuza" ? "Majima «el Perro Loco»" : ambId === "hardboiled" ? "Mr. Woo" : "El Turco", img: `file://${SYS}/icons/items/contacto.svg`, modalidad: "Especialista", s: { nivel: 1, oficio: ambId === "yakuza" ? "Kanbu del clan rival" : "Traficante de armas", especialidades: "Persuadir 4", relacion: "Buena: os caéis bien.", obligado: "Te debe una.", quePuede: "Lo hará. Sin preguntas.", enEscena: true } },
    { id: "c2", name: "Doctora Ramos", img: `file://${SYS}/icons/items/contacto.svg`, modalidad: "Generalista", s: { nivel: 2, oficio: "Cirujana de urgencias", relacion: "Uña y carne.", obligado: "Le debes una muy gorda.", quePuede: "Lo hará, pero pedirá algo personal." } }];
  return {
    actor: { name: pj.name, img: `file://${SYS}/icons/actores/${pj.img}.svg`, uuid: "Actor.x" },
    system: { bio: { alias: pj.alias, jugador: pj.jugador, descripcion: "" }, reaccion: pj.caps.detectar + pj.caps.disparar + pj.caps.luchar, blindaje: ambId === "base" ? 2 : 1, llevaBlindaje: true,
      salud: { marcadas: pj.marcadas, estado: est }, estres: { value: pj.estres ?? 0, estado: C.estadoEstres(pj.estres ?? 0) }, drama: { value: pj.drama },
      personalidad: { motivacion: pj.pers[0], virtud: pj.pers[1], defecto: pj.pers[2] }, avance: { value: 3 }, impulso: 1, apuntar: 2, furia: ambId === "yakuza", idiomas: "Ruso, inglés", psique: { crisis: "" } },
    source: { kag: { manual: null }, ambientacion: "" },
    editable: true, gm: true, amb: a, tema, textos: a.textos, ambientaciones: [{ k: "", label: "Según el mundo" }],
    pestanas: pest, tab: Object.fromEntries(pest.map(p => [p.id, p.activa ? "active" : ""])), estres,
    estados: ambId === "yakuza" ? [C.ESTADOS.find(e => e.id === "hemorragia")].map(e => fix({ ...e, desc: "1 punto cada 5 asaltos" })) : ambId === "base" ? [fix({ ...C.ESTADOS.find(e => e.id === "aturdido"), desc: "+2", hasta: 4 })] : [],
    capacidades: caps, monitor, monitorEstres: mEstres, dramaPips: [0, 1, 2].map(i => ({ on: i < pj.drama })),
    armas: armasCtx, blindajes: [fix({ ...equipo.find(e => e.name === "Chaleco de kevlar"), id: "b1" })], equipo: equipo.filter(e => e.type === "equipo").slice(0, 6).map((e, i) => ({ ...e, id: `e${i}` })),
    contactos, patologias: [{ id: "p1", name: "Paranoia", img: `file://${SYS}/icons/items/patologia.svg`, s: { grado: "leve", episodio: false }, grado: C.GRADOS.leve }], patogenos: [],
    entrenamiento: { id: "ent", name: ent.name, img: ent.img, lema: ent.system.lema, caps: ent.system.capacidades.map(c => C.CAPACIDADES[c].label).join(" · ") },
    habilidades, modoAvance: avance, apuntarPips: [true, true, false], recuperacion: { salud: { normal: "6 d", reposo: "12 d", medico: "3 d" }, estres: "1 h 45 min", estresTratado: "53 min" },
    kagTxt: "1/2", kagPips: [{ usado: true }, { usado: false }], bio: { descripcion: "<p>1,85 m, pelo teñido de azul y sonrisa permanente.</p>", trasfondo: "", notas: "" }, reglaNoGrave: ambId !== "base" ? (ambId === "yakuza" ? "Regla de «Beat» Takeshi" : "Regla de Tsui Hark") : null
  };
}

const hojaPJ = tpl("actor/personaje.hbs");
const hojaPNJ = tpl("actor/pnj.hbs");
const hojaVeh = tpl("actor/vehiculo.hbs");
const rlsCard = tpl("chat/rls.hbs"), danoCard = tpl("chat/dano.hbs"), aplCard = tpl("chat/aplicado.hbs"), estresCard = tpl("chat/estres.hbs"), kagCard = tpl("chat/kag.hbs");
const dlg = tpl("dialogs/rls.hbs");
const recl = tpl("apps/reclutamiento.hbs");
const pers = tpl("apps/persecucion.hbs");
const mesa = tpl("apps/mesa-dj.hbs");

function cara(v, cls = "") {
  const pips = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }[v];
  return `<span class="hds-dado v${v} ${cls}">${Array.from({ length: 9 }, (_, i) => `<i class="${pips.includes(i + 1) ? "on" : ""}"></i>`).join("")}</span>`;
}

function tarjetas(ambId) {
  const a = AMBIENTACIONES[ambId], tema = a.tema, pj = PJS[ambId];
  const t = a.textos;
  const n1 = ambId === "yakuza" ? "Katana" : ambId === "hardboiled" ? "Pistola (alto calibre)" : "Subfusil (bajo calibre)";
  const it = arma(n1);
  const filas = ambId === "hardboiled"
    ? [{ dados: [6, 5, 3], total: 19, dif: 12, clase: "exito", efectos: 1 }, { dados: [4, 2, 2], total: 13, dif: 13, clase: "exito", efectos: 0 }, { dados: [1, 3, 2], total: 11, dif: 14, clase: "parcial", efectos: 0 }]
    : ambId === "yakuza" ? [{ dados: [6, 6, 2], total: 19, dif: 14, clase: "exito", efectos: 2 }] : [{ dados: [5, 4, 6], total: 19, dif: 15, clase: "exito", efectos: 1 }];
  const fs2 = filas.map((f, i) => ({ ...f, i, dadosHtml: f.dados.map(v => cara(v, v === 6 && f.clase === "exito" ? "seis" : v === 1 ? "uno" : "")).join(""), etiqueta: t[f.clase], margenTxt: "", puedeDano: f.clase === "exito", efectosTxt: f.efectos ? `${f.efectos} punto${f.efectos > 1 ? "s" : ""} de Efecto` : "" }));
  const c1 = rlsCard({ tema, titulo: it.name, capLabel: ambId === "yakuza" ? "Luchar" : "Disparar", cap: ambId === "yakuza" ? 5 : 5, bono: ambId === "hardboiled" ? 1 : ambId === "yakuza" ? 1 : 0, ataque: { img: it.img, extras: ambId === "hardboiled" ? [{ label: "Pistolero", d: 1 }] : ambId === "yakuza" ? [{ label: "El camino de la espada", d: 1 }] : [], gratis: [] },
    objetivos: [{ nombre: ambId === "yakuza" ? "Kanbu del Omi-rengo" : ambId === "hardboiled" ? "Soldado de la tríada" : "Delincuente entrenado" }], filas: fs2, multi: fs2.length > 1,
    municion: ambId === "base" ? { gastada: 5, queda: 18, max: 32 } : null, desglose: [{ label: "Alcance Corto", valor: 12, base: true }, { label: "1/2 cuerpo (+2)", valor: 2 }, { label: "Penumbra (+1)", valor: 1 }], nota: ambId === "hardboiled" ? "Regla de John Woo: tres disparos." : null });
  const dados = ambId === "yakuza" ? [5, 5, 3, 2, 6, 1, 5] : ambId === "hardboiled" ? [4, 4, 2, 6, 3] : [3, 5, 5, 2, 1];
  const grupo = ambId === "yakuza" ? 5 : ambId === "hardboiled" ? 4 : 5;
  const bruto = ambId === "yakuza" ? 7 : ambId === "hardboiled" ? 6 : 6;
  const c2 = danoCard({ tema, nombre: it.name, img: it.img, n: dados.length, dadosHtml: dados.map(v => cara(v, v === grupo ? "grupo" : "")).join(""), valor: bruto, bruto, grupo, repes: dados.filter(x => x === grupo).length, agrupado: true,
    desglose: [{ label: it.name, d: it.system.dano }], efectosTxt: ambId === "yakuza" ? ["Hemorragia"] : ["Daño crítico"], objetivos: [{ uuid: "x", nombre: "Kanbu", hecho: false }], interponer: ambId === "yakuza", estadosTxt: [] });
  const c3 = aplCard({ tema, nombre: ambId === "yakuza" ? "Kanbu del Omi-rengo" : "Soldado de la tríada", img: `file://${SYS}/icons/actores/${ambId === "yakuza" ? "yakuza" : "maton"}.svg`, fuente: it.name, puntos: bruto, blindaje: 1, neto: bruto - 1, estado: "Herido grave", estados: ambId === "yakuza" ? ["Hemorragia"] : [], pj: true, tsui: ambId !== "base", nombreRegla: ambId === "yakuza" ? "Regla de «Beat» Takeshi" : "Regla de Tsui Hark" });
  const msg = (who, html) => `<div class="msg"><header><b>${who}</b><span>ahora</span></header>${html}</div>`;
  return `<div class="chat">${msg(pj.name, c1)}${msg(pj.name, c2)}${msg("DJ", c3)}</div>`;
}

function hoja(ambId, tab, opts = {}) {
  const a = AMBIENTACIONES[ambId];
  return ventana(PJS[ambId].name, `hds-hoja hds-personaje tema-${a.tema}`, opts.ancho ?? 860, opts.alto ?? 780, `<form>${hojaPJ(ctxPersonaje(ambId, tab, opts))}</form>`);
}

function hojaPnj(ambId) {
  const a = AMBIENTACIONES[ambId];
  const pnj = leer(ambId === "yakuza" ? "yak-pnj" : ambId === "hardboiled" ? "hb-pnj" : "base-pnj").find(x => x.system.categoria === "principal") ?? leer("base-pnj").find(x => x.name === "Soldado");
  const s = pnj.system;
  const principal = s.categoria === "principal";
  const val = k => s.capacidades[k].value ?? (principal ? 0 : s.nivel);
  const caps = Object.entries(C.CAPACIDADES).map(([k, c]) => ({ k, label: c.label, kanji: a.tema === "kowloon" ? c.hanzi : c.kanji, valor: val(k), fuente: s.capacidades[k].value, propia: s.capacidades[k].value !== null, pips: Array.from({ length: 5 }, (_, i) => i < val(k)) }));
  const pest = [["ficha", "Ficha", "ficha"], ["arsenal", "Arsenal", "combate"], ["notas", "Notas", "historia"]].map(([id, label, ic], i) => ({ id, label, icono: ICON(ic), activa: i === 0 }));
  const ctx = {
    actor: { name: pnj.name, img: pnj.img }, system: { ...s, reaccion: val("detectar") + val("disparar") + val("luchar"), blindaje: 0, puntosCapacidad: Object.keys(C.CAPACIDADES).reduce((t, k) => t + val(k), 0), salud: { marcadas: 2, estado: C.estadoSalud(2) } },
    source: { ambientacion: "" }, editable: true, gm: true, amb: a, tema: a.tema, textos: a.textos, ambientaciones: [], pestanas: pest, tab: { ficha: "active" }, estados: [],
    capacidades: caps, monitor: mon(C.MONITOR, 2, "salud"),
    armas: pnj.items.filter(i => i.type === "arma").map((i, n) => ({ id: `x${n}`, name: i.name, img: i.img, dano: `${i.system.dano}D`, ae: C.TIPOS_ARMA[i.system.tipo].ae ? C.ALCANCES[C.TIPOS_ARMA[i.system.tipo].ae].label : "C/C", s: i.system })),
    categorias: [{ k: "figurante", label: "Figurante" }, { k: "secundario", label: "Secundario" }, { k: "principal", label: "Principal" }].map(c => ({ ...c, sel: c.k === s.categoria })),
    principal, rango: principal ? "Élite" : null
  };
  return ventana(pnj.name, `hds-hoja hds-pnj tema-${a.tema}`, 720, 640, `<form>${hojaPNJ(ctx)}</form>`);
}

function hojaVehiculo(ambId) {
  const a = AMBIENTACIONES[ambId];
  const v = leer("base-vehiculos").find(x => x.name === "HUMVEE");
  const s = v.system;
  const max = s.est + 8, marc = 6;
  const casillas = Array.from({ length: max }, (_, i) => { const extra = i - (s.est + 4); return { n: i, marcada: i < marc, estado: extra >= 0 ? C.ESTADOS_VEHICULO[extra] : null }; });
  const pest = [["ficha", "Ficha", "vehiculo"], ["maniobras", "Maniobras", "maniobras"], ["armamento", "Armamento", "combate"], ["notas", "Notas", "historia"]].map(([id, label, ic], i) => ({ id, label, icono: ICON(ic), activa: i === 0 }));
  const ctx = {
    actor: { name: v.name, img: v.img }, system: { ...s, velEf: s.vel, bliEf: s.bli, estado: "sin", casillasSin: s.est + 4, estructura: { max: s.est + 8 } }, editable: true, amb: a, tema: a.tema, textos: a.textos, ambientaciones: [], pestanas: pest, tab: { ficha: "active" },
    casillas: casillas.filter(c => !c.estado), casillasEstado: casillas.filter(c => c.estado), tipos: C.TIPOS_VEHICULO, velKmh: "≈ 150 km/h",
    piloto: { name: PJS[ambId].name, img: `file://${SYS}/icons/actores/operativo.svg` }, ocupantes: [{ name: "Brian", img: `file://${SYS}/icons/actores/operativo.svg` }], plazas: "2 / 7", estadoTxt: "Sin daños",
    maniobras: Object.entries(C.MANIOBRAS).filter(([, m]) => !m.aereo).map(([k, m]) => ({ k, ...m }))
  };
  return ventana(v.name, `hds-hoja hds-vehiculo tema-${a.tema}`, 760, 640, `<form>${hojaVeh(ctx)}</form>`);
}

function dialogo(ambId) {
  const a = AMBIENTACIONES[ambId];
  const it = arma("Fusil de asalto (5,56)");
  const ctx = {
    ataque: "distancia", arma: it, capacidades: Object.entries(C.CAPACIDADES).map(([k, c]) => ({ k, label: c.label, valor: 3, sel: k === "disparar" })),
    alcances: Object.entries(C.ALCANCES).map(([k, v]) => ({ k, label: `${v.label} (${v.dif}) · ${v.dist}`, sel: k === "medio" })), coberturas: C.COBERTURAS, visibilidades: C.VISIBILIDAD, movTirador: C.MOV_TIRADOR, tamanos: C.TAMANOS,
    localizaciones: Object.entries(C.LOCALIZACIONES).map(([k, v]) => ({ k, label: v.label })), modos: [{ k: "sa", label: "Semiautomático" }, { k: "rociada", label: "Fuego automático: rociada (−1, +1D)" }, { k: "zona", label: "Fuego automático: zona mortal" }],
    apuntarActual: 1, maxApuntar: 3, objetivosTxt: "Delincuente entrenado", reglas: { rafagaSA: true }, nombres: { rafagaSA: "Regla de John Woo" }, maxDisparos: 4,
    mods: [{ id: "heridas", label: "Herido", tipo: "dif", valor: 1, activo: true }, { id: "impulso", label: "Impulso de moral ×1", tipo: "dif", valor: -1, activo: true }, { id: "estres", label: "Estrés: Inquieto", tipo: "rls", valor: -1, activo: true }, { id: "sit", label: "Observador (aliado)", tipo: "dif", valor: -1, activo: false, nota: "si un compañero te guía" }],
    modosRoll: [{ k: "publicroll", label: "Tirada pública", sel: true }]
  };
  const resumen = `<script>document.querySelector('.r-dif').textContent='15';document.querySelector('.r-mod').textContent='+3';document.querySelector('.r-prob').textContent='50%';document.querySelector('.r-desglose').innerHTML='<li class="base"><span>Alcance Medio</span><b>14</b></li><li><span>1/2 cuerpo (+2)</span><b>+2</b></li><li><span>Apuntar 1 asalto</span><b>−1</b></li><li><span>Herido</span><b>+1</b></li><li><span>Impulso de moral ×1</span><b>−1</b></li><li class="rls"><span>Estrés: Inquieto</span><b>−1</b></li>';document.querySelectorAll('[data-solo-modo]').forEach(e=>e.hidden=!e.dataset.soloModo.includes('sa'))</script>`;
  return ventana("Resolver la Situación · Fusil de asalto (5,56)", `hds-dialogo tema-${a.tema}`, 590, 700, `<form class="dialog-form"><div class="dialog-content">${dlg(ctx)}</div></form>${resumen}`);
}

function reclutamiento(ambId) {
  const a = AMBIENTACIONES[ambId];
  const ent = ents[ambId][0];
  const filas = Object.entries(C.CAPACIDADES).map(([k, c]) => ({ k, label: c.label, basica: C.CAPS_BASICAS.includes(k), deEnt: ent.system.capacidades.includes(k), basico: { disparar: 3, luchar: 2, detectar: 2, moverse: 1 }[k] ?? 0, avanzado: { [ent.system.capacidades[0]]: 2, [ent.system.capacidades[1]]: 2, [ent.system.capacidades[2]]: 2 }[k] ?? 0, civil: 0, estimacion: "" }))
    .map(f => ({ ...f, final: f.basico + f.avanzado, estimacion: C.ESTIMACION[Math.min(5, f.basico + f.avanzado)] }));
  const ctx = {
    actor: { name: "Nuevo recluta" }, e: { paso: "avanzado", idiomas: {} }, ambLabel: a.label,
    pasos: [["basico", 1, "Básico", true], ["avanzado", 2, "Avanzado", false], ["civil", 3, "Vida civil", false], ["rasgos", 4, "Rasgos", false], ["alistar", 5, "Alistar", false]].map(([id, n, label, ok]) => ({ id, n, label, ok, activo: id === "avanzado" })),
    filas, fases: [{ label: "Entrenamiento básico", gastado: 8, puntos: 8 }, { label: "Entrenamiento avanzado", gastado: 6, puntos: 6 }, { label: "Vida civil", gastado: 0, puntos: 10 }],
    ents: ents[ambId].map((x, i) => ({ id: i, name: x.name, img: x.img, caps: x.system.capacidades.map(c => C.CAPACIDADES[c].label).join(" · "), sel: i === 0 })),
    ent, habsEnt: habs[ambId].filter(h => h.system.entrenamiento === ent.name).map((h, i) => ({ id: i, name: h.name, img: h.img, resumen: h.system.resumen, sel: i === 1 })), reaccion: 9, errores: []
  };
  return ventana("Reclutamiento · Nuevo recluta", `hds-app hds-reclutamiento tema-${a.tema}`, 880, 720, `<form>${recl(ctx)}</form>`);
}

function persecucion(ambId) {
  const a = AMBIENTACIONES[ambId];
  const ctx = {
    e: { modo: "pie", asalto: 6, ventaja: true }, fatiga: true, pie: true,
    distancias: C.DISTANCIAS.map((d, i) => ({ ...d, i, actual: i === 1 })),
    perseguidores: [{ name: PJS[ambId].name, img: `file://${SYS}/icons/actores/policia.svg`, mov: 3, esf: 3, tipo: "personaje" }],
    perseguidos: [{ name: "Johnny Wong", img: `file://${SYS}/icons/actores/sicario.svg`, mov: 2, esf: 2, tipo: "pnj" }],
    log: [{ asalto: 6, texto: "<b>Johnny Wong</b> supera los obstáculos y gana Ventaja." }, { asalto: 5, texto: "<b>Tequila Yuen</b> recorta distancia → Media." }, { asalto: 4, texto: "<b>Johnny Wong</b> gana distancia → Larga." }]
  };
  return ventana("Persecución", `hds-app hds-persecucion tema-${a.tema}`, 640, 520, persRender(ctx));
}
const persRender = ctx => pers(ctx);

/* ---------------- Páginas ---------------- */
const paginas = {
  "pj-expediente": pagina(hoja("base", "ficha") + tarjetas("base"), { ancho: 1260 }),
  "pj-kowloon": pagina(hoja("hardboiled", "ficha") + tarjetas("hardboiled"), { ancho: 1260, fondo: "#121318" }),
  "pj-irezumi": pagina(hoja("yakuza", "ficha") + tarjetas("yakuza"), { ancho: 1260, fondo: "#2b2822" }),
  "combate-kowloon": pagina(hoja("hardboiled", "combate", { ancho: 820, alto: 620 }), { ancho: 868, fondo: "#121318" }),
  "especial-irezumi": pagina(hoja("yakuza", "especial", { ancho: 820, alto: 620 }), { ancho: 868, fondo: "#2b2822" }),
  "psique-expediente": pagina(hoja("base", "psique", { estres: true, ancho: 820, alto: 640 }), { ancho: 868 }),
  "contactos-expediente": pagina(hoja("base", "contactos", { ancho: 820, alto: 560 }), { ancho: 868 }),
  "pnj-irezumi": pagina(hojaPnj("yakuza") + hojaPnj("hardboiled"), { ancho: 1490, fondo: "#2b2822" }),
  "vehiculo-expediente": pagina(hojaVehiculo("base") + persecucion("hardboiled"), { ancho: 1446 }),
  "dialogo-rls": pagina(dialogo("base") + dialogo("hardboiled"), { ancho: 1228 }),
  "reclutamiento": pagina(reclutamiento("yakuza"), { ancho: 928, fondo: "#2b2822" }),
  "avance-expediente": pagina(hoja("base", "ficha", { avance: true, ancho: 760, alto: 640 }), { ancho: 808 })
};
for (const [n, h] of Object.entries(paginas)) fs.writeFileSync(path.join(OUT, `${n}.html`), h);
console.log(`${Object.keys(paginas).length} páginas en ${OUT}`);
