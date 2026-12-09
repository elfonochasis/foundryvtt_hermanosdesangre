/**
 * Pruebas del código real del sistema en un entorno simulado de Foundry:
 *  - todos los documentos de los compendios pasan por sus modelos de datos
 *  - las hojas (PJ en las tres ambientaciones y todas las pestañas, PNJ, vehículos, objetos) preparan
 *    su contexto y se renderizan sin «undefined», «[object Object]» ni «NaN»
 *  - reglas: daño agrupado, RlS, Dificultades del diálogo y modificadores automáticos
 *  - tarjetas de chat y diálogos se renderizan
 */
import { cargarSistema, compendio, ActorSim, ItemSim, ajustes, plantillaFS, dialogos } from "./entorno.mjs";
import { crearPJ, crearPNJ, crearVehiculo, buscar } from "./escenarios.mjs";
import fs from "node:fs";

await cargarSistema();
const R = process.env.HDS_RAIZ ?? new URL("../..", import.meta.url).pathname;
const fallos = [];
let ok = 0;
const check = (cond, msg) => { if (cond) ok++; else fallos.push(msg); };
const limpio = (html, donde) => {
  for (const malo of ["undefined", "[object Object]", "NaN"]) {
    const i = html.indexOf(malo);
    check(i < 0, `${donde}: contiene «${malo}» → …${html.slice(Math.max(0, i - 80), i + 40).replace(/\s+/g, " ")}…`);
  }
};

// 1. Compendios → modelos de datos
const sys = JSON.parse(fs.readFileSync(`${R}/system.json`, "utf8"));
for (const p of sys.packs.filter(p => p.type === "Item" || p.type === "Actor")) {
  for (const d of compendio(p.name)) {
    try { p.type === "Item" ? new ItemSim(d) : new ActorSim({ ...d, items: d.items ?? [] }); ok++; }
    catch (e) { fallos.push(`${p.name}/${d.name}: ${e.message}`); }
  }
}

// 2. Reglas
const { valorDano, resolver } = await import(`${R}/module/dice/motor.mjs`);
check(valorDano([2, 5, 5, 6, 5]).valor === 7, "valorDano agrupado");
check(resolver([1, 1, 1], 9, 0, 8).clase === "critico", "fallo crítico");
check(resolver([6, 6, 2], 2, 0, 12).seises === 2, "seises");
const { construirContexto, calcular, tarjetaRlS } = await import(`${R}/module/dice/rls.mjs`);

const sheets = {
  personaje: (await import(`${R}/module/sheets/personaje.mjs`)).HojaPersonaje,
  pnj: (await import(`${R}/module/sheets/pnj.mjs`)).HojaPnj,
  vehiculo: (await import(`${R}/module/sheets/vehiculo.mjs`)).HojaVehiculo,
  item: (await import(`${R}/module/sheets/item.mjs`)).HojaItem
};
export async function renderHoja(Clase, doc, tab) {
  const app = new Clase({ document: doc });
  if (tab) app.tabGroups.primary = tab;
  if (Clase.prototype._configureRenderParts) {
    // nada: el banco usa PARTS directamente
  }
  const ctx = await app._prepareContext({});
  const parts = typeof app._configureRenderParts === "function" ? app._configureRenderParts({}) : Clase.PARTS;
  return { html: plantillaFS(parts.hoja.template)(ctx), ctx, app };
}

// 3. Hojas de PJ en cada ambientación y pestaña
for (const amb of ["base", "hardboiled", "yakuza"]) {
  ajustes.set("ambientacion", amb);
  for (const estres of [false, true]) {
    ajustes.set("regla-estres", estres ? "si" : "no");
    const pj = crearPJ(amb, { patologia: estres });
    for (const tab of ["ficha", "combate", "especial", "equipo", "contactos", "psique", "historia"]) {
      if (tab === "psique" && !estres) continue;
      try { const { html } = await renderHoja(sheets.personaje, pj, tab); limpio(html, `PJ ${amb} ${tab}${estres ? " +estrés" : ""}`); ok++; }
      catch (e) { fallos.push(`PJ ${amb} ${tab}: ${e.stack}`); }
    }
  }
  ajustes.set("regla-estres", "no");
  // RlS: ataque a distancia y CaC
  const pj = crearPJ(amb);
  for (const arma of pj.items.filter(i => i.type === "arma")) {
    const ctx = construirContexto(pj, { arma, objetivos: [] });
    for (const modo of ["sa", "r3", "rociada", "zona"]) {
      const r = calcular(ctx, { modo, alcance: "medio", cobertura: 2, apuntar: 1, blancos: 2, disparos: 2 });
      check(Number.isFinite(r.dif) && Number.isFinite(r.prob), `calcular ${arma.name} ${modo}`);
    }
  }
  const d = { tipo: "rls", tema: "x", titulo: "Prueba", capacidad: "disparar", capLabel: "Disparar", cap: 3, bono: 1, desglose: [{ label: "Alcance", valor: 12, base: true }],
    filas: [{ dados: [6, 4, 2], dif: 12, ...resolver([6, 4, 2], 3, 1, 12), efectos: 1 }], ataque: { nombre: "Pistola", img: "", extras: [], gratis: [], efectos: [] }, episodios: [], objetivos: [] };
  for (const tema of ["expediente", "kowloon", "irezumi"]) { d.tema = tema; limpio(await tarjetaRlS(d), `tarjeta RlS ${tema}`); }
}
ajustes.set("ambientacion", "base");

// 4. Diálogo RlS real
{
  const pj = crearPJ("base");
  const { rls } = await import(`${R}/module/dice/rls.mjs`);
  dialogos.length = 0;
  await rls(pj, { arma: pj.items.find(i => i.name.startsWith("Subfusil")), objetivos: [] });
  check(dialogos.length === 1 && dialogos[0].content.includes("zona mortal") && dialogos[0].content.includes("Aturdido"), "diálogo RlS del subfusil: modos FA y modificador de aturdido");
  if (dialogos[0]) limpio(dialogos[0].content, "diálogo RlS");
}

// 5. Modificadores automáticos
{
  const pj = crearPJ("base");
  const ctx = construirContexto(pj, { capacidad: "luchar", objetivos: [] });
  const ids = ctx.mods.map(m => m.id);
  check(ids.includes("aturdido"), "aturdido aplica +2");
  check(ids.includes("impulso"), "impulso de moral");
  check(pj.system.blindaje === 3, `Protección suma 1 al blindaje (${pj.system.blindaje})`);
  check(pj.system.reaccion === 10, "Reacción = DET + DIS + LUC");
}

// 5b. Importar bloque de PNJ
{
  const { analizarBloque } = await import(`${R}/module/sheets/pnj.mjs`);
  const { upd } = await analizarBloque("Soldado. Nivel 2. Motivación: patriotismo, revolución o dinero. Especialidades: Disparar 3, Esforzarse 3, Luchar 3. Blindaje 1. Secundario.", crearPNJ("base-pnj", "Civil"));
  check(upd["system.nivel"] === 2 && upd["system.capacidades.disparar.value"] === 3 && upd["system.capacidades.luchar.value"] === 3 && upd["system.motivacion"].startsWith("patriotismo") && upd["system.blindajeNatural"] === 1 && upd["system.categoria"] === "secundario", `analizarBloque: ${JSON.stringify(upd)}`);
}

// 6. PNJ, vehículos y objetos
for (const [pack, nombre] of [["base-pnj", "Soldado"], ["base-pnj", "Civil"], ["hb-pnj", "Jefe de la tríada"], ["yak-pnj", "Oyabun"], ["base-pnj", "K9 Tipo A"]]) {
  for (const amb of ["base", "hardboiled", "yakuza"]) {
    ajustes.set("ambientacion", amb);
    for (const tab of ["ficha", "arsenal", "notas"]) {
      try { const { html } = await renderHoja(sheets.pnj, crearPNJ(pack, nombre), tab); limpio(html, `PNJ ${nombre} ${amb} ${tab}`); ok++; }
      catch (e) { fallos.push(`PNJ ${nombre}: ${e.stack}`); }
    }
  }
}
ajustes.set("ambientacion", "base");
for (const v of ["HUMVEE", "Helicóptero de ataque", "Zódiac"]) {
  for (const tab of ["ficha", "maniobras", "armamento", "notas"]) {
    try { const { html } = await renderHoja(sheets.vehiculo, crearVehiculo(v), tab); limpio(html, `Vehículo ${v} ${tab}`); ok++; }
    catch (e) { fallos.push(`Vehículo ${v}: ${e.stack}`); }
  }
}
const tipos = new Set();
for (const p of sys.packs.filter(p => p.type === "Item")) for (const d of compendio(p.name)) {
  if (tipos.has(d.type + p.name)) continue;
  tipos.add(d.type + p.name);
  for (const tab of ["datos", "auto", "descripcion"]) {
    try { const { html } = await renderHoja(sheets.item, new ItemSim(d), tab); limpio(html, `Objeto ${d.name} ${tab}`); ok++; }
    catch (e) { fallos.push(`Objeto ${d.name}: ${e.stack}`); }
  }
}

// 7. Compatibilidad v13 / v14 (HDS_FOUNDRY=14 simula la API de v14)
{
  const { GENERACION } = await import("./entorno.mjs");
  const c = await import(`${R}/module/compat.mjs`);
  check(c.generacion() === GENERACION, `compat: generación ${c.generacion()} ≠ ${GENERACION}`);
  const modos = c.modosMensaje();
  check(modos.length >= 4 && modos.filter(m => m.sel).length === 1, `compat v${GENERACION}: selector de visibilidad (${modos.map(m => m.k)})`);
  const esperado = GENERACION >= 14 ? { gmroll: "gm", blind: "blind", undefined: "public" } : { gm: "gmroll", blindroll: "blindroll", undefined: "publicroll" };
  for (const [entrada, salida] of Object.entries(esperado)) {
    const d = c.aplicarModo({ content: "x" }, entrada === "undefined" ? undefined : entrada);
    check(d._modo === salida && d.content === "x", `compat v${GENERACION}: aplicarModo(${entrada}) → ${d._modo}, esperado ${salida}`);
  }
  const { ESTADOS } = await import(`${R}/module/config.mjs`);
  c.configurarEstados(ESTADOS);
  const lista = Array.isArray(CONFIG.statusEffects) ? CONFIG.statusEffects : Object.values(CONFIG.statusEffects);
  check(lista.length === ESTADOS.length && (GENERACION >= 14 ? CONFIG.statusEffects.aturdido?.id === "aturdido" : Array.isArray(CONFIG.statusEffects)), `compat v${GENERACION}: CONFIG.statusEffects`);
  const html = await (await import(`${R}/module/util.mjs`)).renderizar("dialogs/rls.hbs", { ...(dialogos[0]?.datos ?? {}), modosRoll: modos });
  check(modos.every(m => html.includes(`value="${m.k}"`)), `compat v${GENERACION}: el diálogo RlS lista los modos`);
}

if (fallos.length) { console.error(fallos.map(f => `✗ ${f}`).join("\n")); console.error(`${fallos.length} fallos, ${ok} correctas.`); process.exit(1); }
console.log(`✓ ${ok} comprobaciones del código real correctas.`);
