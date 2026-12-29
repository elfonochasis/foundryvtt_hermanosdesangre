// Genera páginas HTML con las hojas, diálogos y tarjetas REALES del sistema (vía tools/prueba/entorno.mjs)
// imitando las ventanas de Foundry, para revisar el diseño y hacer las capturas del README.
import fs from "node:fs";
import path from "node:path";
import { cargarSistema, ajustes, plantillaFS, dialogos, RAIZ, ItemSim, compendio } from "../prueba/entorno.mjs";
import { crearPJ, crearPNJ, crearVehiculo, buscar } from "../prueba/escenarios.mjs";

await cargarSistema();
const OUT = path.join(RAIZ, "tools", "capturas", "html");
fs.mkdirSync(OUT, { recursive: true });
const sys = JSON.parse(fs.readFileSync(`${RAIZ}/system.json`, "utf8"));
const css = sys.styles.map(s => `<link rel="stylesheet" href="file://${RAIZ}/${s}">`).join("\n");
const fa = fs.existsSync("/tmp/fa/css/all.min.css") ? "file:///tmp/fa/css/all.min.css" : "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css";
const fix = h => h.replaceAll("systems/hermanos-de-sangre/", `file://${RAIZ}/`);

const { HojaPersonaje } = await import(`${RAIZ}/module/sheets/personaje.mjs`);
const { HojaPnj } = await import(`${RAIZ}/module/sheets/pnj.mjs`);
const { HojaVehiculo } = await import(`${RAIZ}/module/sheets/vehiculo.mjs`);
const { HojaItem } = await import(`${RAIZ}/module/sheets/item.mjs`);
const { rls, tarjetaRlS, calcular, construirContexto } = await import(`${RAIZ}/module/dice/rls.mjs`);
const { tarjetaDano, tarjetaAplicado } = await import(`${RAIZ}/module/dice/dano.mjs`);
const { resolver, valorDano } = await import(`${RAIZ}/module/dice/motor.mjs`);
const { amb } = await import(`${RAIZ}/module/ambientaciones.mjs`);
const C = await import(`${RAIZ}/module/config.mjs`);

const pagina = (cuerpo, { ancho = 1400, fondo = "#2a2c33" } = {}) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${fa}">
${css}
<style>
  body{margin:0;padding:24px;background:${fondo};font-family:sans-serif;display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap;width:${ancho}px}
  .application{position:relative;display:flex;flex-direction:column;box-shadow:0 10px 34px rgba(0,0,0,.6);overflow:hidden;border-radius:4px}
  .window-header{padding:4px 10px;font-size:13px;height:30px;display:flex;align-items:center;gap:8px;flex:0 0 auto}
  .window-header .x{margin-left:auto;opacity:.6}
  .window-content{flex:1;min-height:0;display:flex;flex-direction:column}
  .window-content > form, .window-content > div { flex: 1; min-height: 0; }
  .chat{width:300px;display:flex;flex-direction:column;gap:10px;padding:10px;background:#16171b;border-radius:4px;box-shadow:0 10px 34px rgba(0,0,0,.6)}
  .chat .msg{padding:6px;background:#1f2026;border-radius:3px}
  .chat .msg > header{font:12px sans-serif;color:#aaa;margin:0 2px 4px;display:flex;justify-content:space-between}
</style></head><body>${fix(cuerpo)}</body></html>`;

const ventana = (titulo, clases, ancho, alto, html, icono = "fa-id-card") => `<div class="application hds ${clases}" style="width:${ancho}px;height:${alto}px"><header class="window-header"><i class="fa-solid ${icono}"></i><span>${titulo}</span><span class="x"><i class="fa-solid fa-xmark"></i></span></header><section class="window-content">${html}</section></div>`;

async function hoja(Clase, doc, tab, clases, ancho, alto) {
  const app = new Clase({ document: doc });
  if (tab) app.tabGroups.primary = tab;
  const ctx = await app._prepareContext({});
  return ventana(doc.name, `hds-hoja ${clases} tema-${app.tema}`, ancho, alto, `<form>${plantillaFS(Clase.PARTS.hoja.template)(ctx)}</form>`);
}

async function pj(ambId, tab = "ficha", { estres = false, ancho = 980, alto = 840, avance = false } = {}) {
  ajustes.set("ambientacion", ambId);
  ajustes.set("regla-estres", estres ? "si" : "no");
  const a = crearPJ(ambId, { patologia: estres });
  const app = new HojaPersonaje({ document: a });
  app.tabGroups.primary = tab;
  app.modoAvance = avance;
  const ctx = await app._prepareContext({});
  const html = plantillaFS(HojaPersonaje.PARTS.hoja.template)(ctx);
  ajustes.set("regla-estres", "no");
  return ventana(a.name, `hds-hoja hds-personaje tema-${app.tema}`, ancho, alto, `<form>${html}</form>`);
}

/* ---------- Tarjetas de chat (funciones reales) ---------- */
async function chat(ambId) {
  ajustes.set("ambientacion", ambId);
  const tema = amb(ambId).tema;
  const actor = crearPJ(ambId);
  const nombre = { base: "Subfusil (bajo calibre)", hardboiled: "Pistola (alto calibre)", yakuza: "Katana" }[ambId];
  const arma = actor.items.find(i => i.name === nombre);
  const objetivo = { base: "Delincuente entrenado", hardboiled: "Soldado de la tríada", yakuza: "Kanbu del Omi-rengo" }[ambId];
  const ctx = construirContexto(actor, { arma, objetivos: [{ uuid: "x", nombre: objetivo }] });
  const r = calcular(ctx, { modo: ambId === "base" ? "rociada" : "sa", alcance: "corto", cobertura: 1, disparos: ambId === "hardboiled" ? 3 : 1, modoDif: "enfrentada", rival: 2 });
  const tiradas = { base: [[5, 4, 6]], hardboiled: [[6, 5, 3], [4, 2, 2], [1, 3, 2]], yakuza: [[6, 6, 2]] }[ambId];
  const filas = tiradas.slice(0, r.filas).map((d, i) => { const res = resolver(d, r.capValor, r.bono, r.dif + i); return { dados: d, dif: r.dif + i, ...res, efectos: res.seises, objetivo: null, danoHecho: false }; });
  const datos = { tipo: "rls", tema, titulo: arma.name, capacidad: r.capacidad, capLabel: C.CAPACIDADES[r.capacidad].label, cap: r.capValor, bono: r.bono, desglose: r.desglose, filas,
    ataque: { nombre: arma.name, img: arma.img, dano: arma.system.danoTotal, extras: r.danoExtra, efectos: arma.system.efectos, gratis: r.efectosGratis }, episodios: [],
    objetivos: ctx.objetivos, municion: r.municion && ambId === "base" ? { gastada: r.municion, queda: arma.system.cap.valor - r.municion, max: arma.system.cap.max } : null,
    nota: ambId === "hardboiled" ? "Regla de John Woo: tres disparos." : null };
  const c1 = await tarjetaRlS(datos);
  const dados = { base: [3, 5, 5, 2, 1], hardboiled: [4, 4, 2, 6, 3], yakuza: [5, 5, 3, 2, 6, 1, 5] }[ambId];
  const v = valorDano(dados);
  const c2 = await tarjetaDano({ tema, nombre: arma.name, img: arma.img, dados, n: dados.length, desglose: [{ label: arma.name, d: arma.system.dano }, ...r.danoExtra], bruto: v.valor, grupo: v.grupo, valor: v.valor,
    efectosTxt: ambId === "yakuza" ? ["Hemorragia"] : ["Daño crítico"], estados: ambId === "yakuza" ? ["hemorragia"] : [], narrativos: [], objetivos: datos.objetivos, aplicados: {} });
  const c3 = await tarjetaAplicado({ tema, nombre: objetivo, img: `systems/hermanos-de-sangre/icons/actores/${ambId === "yakuza" ? "yakuza" : "maton"}.svg`, fuente: arma.name, puntos: v.valor, blindaje: 1, neto: v.valor - 1,
    antes: 8, despues: 9 - v.valor, estado: C.estadoSalud(v.valor - 1).label, estados: ambId === "yakuza" ? ["Hemorragia"] : [], pj: true });
  const msg = (who, html) => `<div class="msg hds-mensaje"><header><b>${who}</b><span>ahora</span></header>${html}</div>`;
  return `<div class="chat">${msg(actor.name, c1)}${msg(actor.name, c2)}${msg("DJ", c3)}</div>`;
}

/* ---------- Diálogo de RlS (real) ---------- */
async function dialogo(ambId) {
  ajustes.set("ambientacion", ambId);
  ajustes.set("regla-estres", "si");
  const actor = crearPJ(ambId);
  const arma = actor.items.find(i => i.name === (ambId === "base" ? "Subfusil (bajo calibre)" : "Pistola (alto calibre)"));
  dialogos.length = 0;
  await rls(actor, { arma, objetivos: [{ uuid: "x", nombre: "Delincuente entrenado" }] });
  const d = dialogos[0];
  const ctx = construirContexto(actor, { arma, objetivos: [] });
  ajustes.set("regla-estres", "no");
  const r = calcular(ctx, { alcance: arma.system.ae, apuntar: actor.system.apuntar, cobertura: 2, modo: "sa" });
  const desg = r.desglose.map(x => `<li class="${x.base ? "base" : ""}${x.rls ? " rls" : ""}"><span>${x.label}</span><b>${x.base ? x.valor : (x.valor > 0 ? "+" : "") + x.valor}</b></li>`).join("");
  const resumen = `<script>document.currentScript.parentElement.querySelectorAll('.hds-resumen').forEach(o=>{o.querySelector('.r-dif').textContent='${r.dif}';o.querySelector('.r-mod').textContent='${r.capValor + r.bono >= 0 ? "+" : ""}${r.capValor + r.bono}';o.querySelector('.r-prob').textContent='${r.prob}%';o.querySelector('.r-desglose').innerHTML=${JSON.stringify(desg)};});document.currentScript.parentElement.querySelectorAll('[data-solo-modo]').forEach(e=>e.hidden=!e.dataset.soloModo.includes('sa'));document.currentScript.parentElement.querySelectorAll('select[name=cobertura]').forEach(s=>s.value='2')</script>`;
  return ventana(d.window.title, `hds-dialogo tema-${amb(ambId).tema}`, 590, ambId === "base" ? 800 : 850, `<form class="dialog-form"><div class="dialog-content">${d.content}</div><footer class="form-footer"><button data-action="tirar"><i class="fa-solid fa-dice-d6"></i> Resolver</button><button><i class="fa-solid fa-xmark"></i> Cancelar</button></footer></form>${resumen}`, "fa-dice");
}

async function objeto(ambId, pack, nombre, tab = "datos") {
  ajustes.set("ambientacion", ambId);
  return hoja(HojaItem, new ItemSim(buscar(pack, nombre)), tab, "hds-item", 560, 560);
}

async function reclutamiento(ambId) {
  ajustes.set("ambientacion", ambId);
  const { Reclutamiento } = await import(`${RAIZ}/module/apps/reclutamiento.mjs`);
  const actor = crearPJ(ambId);
  const app = new Reclutamiento({ actor });
  const p = amb(ambId).packs;
  const docs = n => compendio(n.split(".")[1]).map(d => new ItemSim(d));
  app._docs = { ents: docs(p.entrenamientos), habs: docs(p.habilidades) };
  const ent = app._docs.ents.find(e => e.name.startsWith("Heiho")) ?? app._docs.ents[0];
  Object.assign(app.estado, { paso: "avanzado", basico: { disparar: 2, luchar: 3, detectar: 2, moverse: 1 }, entrenamiento: ent.id,
    avanzado: Object.fromEntries(ent.system.capacidades.map(c => [c, 2])), habilidad: app._docs.habs.find(h => h.system.entrenamiento === ent.name)?.id, idiomas: { basico: 0, avanzado: 0, civil: 0 } });
  const ctx = await app._prepareContext();
  return ventana(app.title, `hds-app hds-reclutamiento tema-${amb(ambId).tema}`, 880, 720, `<form>${plantillaFS("templates/apps/reclutamiento.hbs")(ctx)}</form>`, "fa-user-plus");
}

async function persecucion(ambId) {
  ajustes.set("ambientacion", ambId);
  const { Persecucion } = await import(`${RAIZ}/module/apps/persecucion.mjs`);
  const perseguidor = crearPJ(ambId);
  const huido = crearPNJ("hb-pnj", "Sicario a sueldo");
  ajustes.set("persecucion", { modo: "pie", distancia: 1, asalto: 6, ventaja: true, perseguidores: [perseguidor.uuid], perseguidos: [huido.uuid],
    log: [{ asalto: 4, texto: `<b>${huido.name}</b> gana distancia → Larga.` }, { asalto: 5, texto: `<b>${perseguidor.name}</b> recorta distancia → Media.` }, { asalto: 6, texto: `<b>${huido.name}</b> supera los obstáculos y gana Ventaja.` }] });
  const app = new Persecucion();
  const ctx = await app._prepareContext();
  return ventana("Persecución", `hds-app hds-persecucion tema-${amb(ambId).tema}`, 640, 520, plantillaFS("templates/apps/persecucion.hbs")(ctx), "fa-person-running");
}

// Los ajustes son globales: las hojas se generan de una en una
const enSerie = async (l, f) => { const r = []; for (const x of l) r.push(await f(x)); return r; };
const conAmb = async (id, fn) => { ajustes.set("ambientacion", id); return fn(); };

/* ---------- Páginas ---------- */
const paginas = {
  "pj-expediente": pagina(await pj("base", "ficha", { ancho: 980, alto: 840 }) + await chat("base"), { ancho: 1366 }),
  "pj-kowloon": pagina(await pj("hardboiled") + await chat("hardboiled"), { ancho: 1366, fondo: "#121318" }),
  "pj-irezumi": pagina(await pj("yakuza") + await chat("yakuza"), { ancho: 1366, fondo: "#2b2822" }),
  "combate-expediente": pagina(await pj("base", "combate", { ancho: 980, alto: 720 }), { ancho: 1028 }),
  "equipo-expediente": pagina(await pj("base", "equipo", { ancho: 980, alto: 640 }), { ancho: 1028 }),
  "combate-kowloon": pagina(await pj("hardboiled", "combate", { ancho: 980, alto: 700 }), { ancho: 1028, fondo: "#121318" }),
  "especial-irezumi": pagina(await pj("yakuza", "especial", { ancho: 980, alto: 700 }), { ancho: 1028, fondo: "#2b2822" }),
  "psique-expediente": pagina(await pj("base", "psique", { estres: true, ancho: 980, alto: 700 }), { ancho: 1028 }),
  "contactos-irezumi": pagina(await pj("yakuza", "contactos", { ancho: 980, alto: 700 }), { ancho: 1028, fondo: "#2b2822" }),
  "pnj": pagina(await conAmb("yakuza", () => hoja(HojaPnj, crearPNJ("yak-pnj", "Oyabun"), "ficha", "hds-pnj", 720, 640))
    + await conAmb("hardboiled", () => hoja(HojaPnj, crearPNJ("hb-pnj", "Jefe de la tríada"), "ficha", "hds-pnj", 720, 640)), { ancho: 1490, fondo: "#2b2822" }),
  "pnj-expediente": pagina(await conAmb("base", () => hoja(HojaPnj, crearPNJ("base-pnj", "Soldado"), "ficha", "hds-pnj", 720, 600))
    + await objeto("base", "base-armas", "Fusil de asalto (5,56)"), { ancho: 1350 }),
  "vehiculo-expediente": pagina(await conAmb("base", () => hoja(HojaVehiculo, crearVehiculo("HUMVEE"), "ficha", "hds-vehiculo", 760, 640)) + await persecucion("hardboiled"), { ancho: 1446 }),
  "dialogo-rls": pagina(await dialogo("base") + await dialogo("hardboiled"), { ancho: 1228 }),
  "reclutamiento": pagina(await reclutamiento("yakuza"), { ancho: 928, fondo: "#2b2822" }),
  "reclutamiento-expediente": pagina(await reclutamiento("base"), { ancho: 928 }),
  "objetos": pagina(await objeto("hardboiled", "hb-habilidades", "Pistolero", "auto") + await objeto("yakuza", "yak-armas", "Katana"), { ancho: 1190, fondo: "#1d1d22" }),
  "avance-expediente": pagina(await pj("base", "ficha", { avance: true, ancho: 760, alto: 780 }), { ancho: 808 })
};
// REVISION=1: vistas para mirar a mano (tamaños mínimos, nombres largos, resto de pestañas); no van a docs/
if (process.env.REVISION) {
  const larga = async (o) => (await pj("base", "ficha", o)).replaceAll("Tatyana Vasileva", "Maximiliano Fernández de Córdoba").replace("--letras:16", "--letras:33");
  const { MesaDJ } = await import(`${RAIZ}/module/apps/mesa-dj.mjs`);
  ajustes.set("ambientacion", "base");
  const mesa = new MesaDJ();
  Object.assign(paginas, {
    "rev-estrecha": pagina(await larga({ ancho: 620, alto: 900, estres: true }) + await larga({ ancho: 460, alto: 900 }), { ancho: 1130 }),
    "rev-estres": pagina(await larga({ ancho: 980, alto: 840, estres: true }), { ancho: 1028 }),
    "rev-pestanas": pagina(await pj("base", "especial", { ancho: 780, alto: 620 }) + await pj("base", "contactos", { ancho: 780, alto: 620 }) + await pj("base", "historia", { ancho: 780, alto: 620 }) + await pj("base", "combate", { ancho: 600, alto: 620 }), { ancho: 1610 }),
    "rev-apps": pagina(await persecucion("base") + ventana("Mesa del DJ", "hds-app hds-mesa tema-expediente", 640, 640, plantillaFS("templates/apps/mesa-dj.hbs")(await mesa._prepareContext())), { ancho: 1330 }),
    ...Object.fromEntries((await enSerie(["hardboiled", "yakuza"], async a => {
      const largo = async o => (await pj(a, "ficha", o)).replaceAll(/Tequila Yuen|Kazuma Himura/g, "Maximiliano Fernández de Córdoba").replace(/--letras:1[23]/, a === "yakuza" ? "--letras:33" : "--letras:13").replace(/--letras:7/, "--letras:13");
      return [
        [`rev-estrecha-${a}`, pagina(await largo({ ancho: 780, alto: 780, avance: true }) + await largo({ ancho: 620, alto: 900 }) + await largo({ ancho: 450, alto: 900 }), { ancho: 1920 })],
        [`rev-estres-${a}`, pagina(await largo({ estres: true }), { ancho: 1028 })],
        [`rev-pestanas-${a}`, pagina((await enSerie(["combate", "especial", "equipo", "contactos", "historia"], t => pj(a, t, { ancho: 980, alto: 600 }))).join("") + await pj(a, "psique", { ancho: 980, alto: 600, estres: true }), { ancho: 2010 })],
        [`rev-apps-${a}`, pagina(await persecucion(a) + await reclutamiento(a) + ventana("Mesa del DJ", `hds-app hds-mesa tema-${amb(a).tema}`, 640, 640, plantillaFS("templates/apps/mesa-dj.hbs")(await mesa._prepareContext())), { ancho: 2250 })],
        [`rev-otros-${a}`, pagina(await conAmb(a, () => hoja(HojaPnj, crearPNJ(a === "yakuza" ? "yak-pnj" : "hb-pnj", a === "yakuza" ? "Oyabun" : "Jefe de la tríada"), "ficha", "hds-pnj", 720, 640)) + await conAmb(a, () => hoja(HojaVehiculo, crearVehiculo("HUMVEE"), "ficha", "hds-vehiculo", 760, 640)) + await objeto(a, a === "yakuza" ? "yak-armas" : "base-armas", a === "yakuza" ? "Katana" : "Pistola (alto calibre)"), { ancho: 2100 })]
      ];
    })).flat()),
    "rev-objetos": pagina(await objeto("base", "base-habilidades", process.env.HAB ?? "Artes Marciales", "auto") + await objeto("base", "base-armas", "Pistola (alto calibre)", "descripcion"), { ancho: 1190 })
  });
}
for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f));
for (const [n, h] of Object.entries(paginas)) fs.writeFileSync(path.join(OUT, `${n}.html`), h);
console.log(`${Object.keys(paginas).length} páginas en ${OUT}`);
