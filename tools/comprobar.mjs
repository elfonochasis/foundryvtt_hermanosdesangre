/**
 * Comprobaciones antes de publicar:
 *  - sintaxis de todos los módulos JS
 *  - plantillas Handlebars compilables
 *  - system.json: estilos, módulos, idiomas y compendios existen
 *  - compendios: JSON válido, _id/_key coherentes, sin ids duplicados, imágenes del sistema existentes
 *  - rutas de plantillas e iconos citadas en el código existen
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import Handlebars from "handlebars";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errores = [];
const err = m => errores.push(m);
const recorrer = (dir, ext) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? recorrer(path.join(dir, d.name), ext) : d.name.endsWith(ext) ? [path.join(dir, d.name)] : []);

// 1. Sintaxis
for (const f of recorrer(path.join(RAIZ, "module"), ".mjs")) {
  try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); } catch (e) { err(`Sintaxis ${path.relative(RAIZ, f)}: ${e.stderr}`); }
}

// 2. Plantillas
const plantillas = recorrer(path.join(RAIZ, "templates"), ".hbs");
for (const f of plantillas) {
  try { Handlebars.precompile(fs.readFileSync(f, "utf8")); } catch (e) { err(`Plantilla ${path.relative(RAIZ, f)}: ${e.message}`); }
}

// 3. Manifiesto
const sys = JSON.parse(fs.readFileSync(path.join(RAIZ, "system.json"), "utf8"));
for (const s of [...sys.styles, ...sys.esmodules, ...sys.languages.map(l => l.path)]) if (!fs.existsSync(path.join(RAIZ, s))) err(`system.json cita ${s}, que no existe`);
const nombresPacks = new Set();
for (const p of sys.packs) {
  if (nombresPacks.has(p.name)) err(`Compendio duplicado ${p.name}`);
  nombresPacks.add(p.name);
  if (!fs.existsSync(path.join(RAIZ, "src", "packs", p.name))) err(`Falta src/packs/${p.name}`);
}
for (const f of sys.packFolders ?? []) for (const n of f.packs) if (!nombresPacks.has(n)) err(`Carpeta ${f.name} cita ${n}`);

// 4. Compendios
const ids = new Set();
const ruta = s => typeof s === "string" && s.startsWith(`systems/${sys.id}/`) ? path.join(RAIZ, s.slice(`systems/${sys.id}/`.length)) : null;
const revisarImg = (img, donde) => { const r = ruta(img); if (r && !fs.existsSync(r)) err(`${donde}: imagen ${img} no existe`); };
let docs = 0;
for (const p of sys.packs) {
  const dir = path.join(RAIZ, "src", "packs", p.name);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    let d;
    try { d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) { err(`${p.name}/${f}: JSON inválido`); continue; }
    docs++;
    if (!/^[A-Za-z0-9]{16}$/.test(d._id)) err(`${p.name}/${f}: _id inválido`);
    if (ids.has(d._id)) err(`${p.name}/${f}: _id duplicado ${d._id}`);
    ids.add(d._id);
    if (!d._key?.endsWith(d._id)) err(`${p.name}/${f}: _key incoherente`);
    revisarImg(d.img, `${p.name}/${f}`);
    for (const i of d.items ?? []) { if (ids.has(i._key)) err(`${p.name}/${f}: clave repetida ${i._key}`); ids.add(i._key); revisarImg(i.img, `${p.name}/${f} → ${i.name}`); if (!i._key?.includes(d._id)) err(`${p.name}/${f}: _key de ${i.name}`); }
    if (d.prototypeToken?.texture?.src) revisarImg(d.prototypeToken.texture.src, `${p.name}/${f} (token)`);
  }
}

// 5. Rutas citadas en el código
const codigo = [...recorrer(path.join(RAIZ, "module"), ".mjs"), ...plantillas, ...recorrer(path.join(RAIZ, "styles"), ".css")];
for (const f of codigo) {
  const t = fs.readFileSync(f, "utf8");
  for (const m of t.matchAll(/plantilla\("([^"]+)"\)|renderizar\("([^"]+)"/g)) {
    const r = m[1] ?? m[2];
    if (!fs.existsSync(path.join(RAIZ, "templates", r))) err(`${path.relative(RAIZ, f)} cita la plantilla ${r}`);
  }
  for (const m of t.matchAll(/icons\/(ui|estados|marca|items|actores)\/([a-z0-9-]+)\.svg/g)) {
    if (!fs.existsSync(path.join(RAIZ, "icons", m[1], `${m[2]}.svg`))) err(`${path.relative(RAIZ, f)} cita icons/${m[1]}/${m[2]}.svg`);
  }
  for (const m of t.matchAll(/url\("\.\.\/fonts\/([^"]+)"\)/g)) if (!fs.existsSync(path.join(RAIZ, "fonts", m[1]))) err(`Falta la fuente ${m[1]}`);
}
const parciales = (await import(path.join(RAIZ, "module", "helpers.mjs"))).PARCIALES;
for (const p of Object.values(parciales)) if (!fs.existsSync(path.join(RAIZ, "templates", p))) err(`Parcial ${p} no existe`);

if (errores.length) { console.error(errores.map(e => `✗ ${e}`).join("\n")); process.exit(1); }
console.log(`✓ ${plantillas.length} plantillas, ${sys.packs.length} compendios, ${docs} documentos: todo en orden.`);
