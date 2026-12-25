/**
 * Descarga de Wikimedia Commons las fotos de tools/fotos.json, les quita el fondo y las deja en
 * icons/fotos/<nombre>.webp (512×512, transparente), con autoría y licencia en icons/fotos/CREDITOS.md.
 *   cd tools && npm install --no-save @imgly/background-removal-node sharp
 *   node fotos.mjs [nombre…]     # sin nombres: todas las que falten
 *   npm run datos                # enlaza las fotos en los compendios
 * Entrada del catálogo ("buscar" es solo una pista): "Nombre del objeto": { "archivo": "Foto.jpg", "recorte": [x, y, ancho, alto] (0-1, opcional), "directo": true (ya es transparente), "piezas": n (conserva solo las n manchas mayores; por defecto, todas las que pasen del 1 % de la mayor) }
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { removeBackground } from "@imgly/background-removal-node";
import { slugFoto } from "./datos/comun.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const DESTINO = path.join(AQUI, "..", "icons", "fotos");
const CACHE = path.join(AQUI, ".cache-fotos");
const UA = { "User-Agent": "FoundryAssets/1.0 (https://github.com/elfonochasis/foundryvtt_hermanosdesangre)" };
const catalogo = JSON.parse(fs.readFileSync(path.join(AQUI, "fotos.json"), "utf8"));
const pedidos = process.argv.slice(2);
for (const d of [DESTINO, CACHE]) fs.mkdirSync(d, { recursive: true });
const limpio = t => (t ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const espera = ms => new Promise(r => setTimeout(r, ms));

/** Borra los restos tenues de fondo y las motas sueltas que deja el recorte. */
async function limpiar(png, piezas) {
  const { data: d, info: { width: w, height: h } } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < d.length; i += 4) d[i] = Math.max(0, Math.min(255, Math.round((d[i] - 70) * 255 / 150)));
  const mancha = new Int32Array(w * h), areas = [0], pila = [];
  for (let k = 0; k < w * h; k++) {
    if (mancha[k] || !d[k * 4 + 3]) continue;
    const n = areas.length;
    let area = 0;
    mancha[k] = n;
    pila.push(k);
    while (pila.length) {
      const q = pila.pop(), x = q % w;
      area++;
      for (const v of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (v >= 0 && v < w * h && !mancha[v] && d[v * 4 + 3]) { mancha[v] = n; pila.push(v); }
    }
    areas.push(area);
  }
  const orden = [...areas].sort((a, b) => b - a), minimo = piezas ? orden[piezas - 1] : orden[0] / 100;
  for (let k = 0; k < w * h; k++) if (areas[mancha[k]] < minimo) d[k * 4 + 3] = 0;
  return sharp(d, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

async function info(archivo) {
  const f = path.join(CACHE, `${slugFoto(archivo)}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8"));
  const q = new URLSearchParams({ action: "query", format: "json", formatversion: "2", titles: `File:${archivo}`, prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "1280" });
  const r = await fetch(`https://commons.wikimedia.org/w/api.php?${q}`, { headers: UA });
  if (!r.ok) throw new Error(`API ${r.status}`);
  const ii = (await r.json()).query.pages[0].imageinfo?.[0];
  if (!ii) throw new Error(`No existe File:${archivo}`);
  const m = ii.extmetadata;
  const d = { url: ii.thumburl ?? ii.url, pagina: ii.descriptionurl, autor: limpio(m.Artist?.value) || "Autor no indicado", licencia: limpio(m.LicenseShortName?.value), enlace: m.LicenseUrl?.value ?? "" };
  fs.writeFileSync(f, JSON.stringify(d));
  return d;
}

for (const [nombre, e] of Object.entries(catalogo)) {
  if (!e.archivo) { if (pedidos.includes(nombre)) console.error(`✗ ${nombre}: sin archivo en fotos.json`); continue; }
  const salida = path.join(DESTINO, `${slugFoto(nombre)}.webp`);
  if (pedidos.length ? !pedidos.includes(nombre) : fs.existsSync(salida)) continue;
  try {
    const d = await info(e.archivo);
    const crudo = path.join(CACHE, slugFoto(e.archivo));
    if (!fs.existsSync(crudo)) {
      const r = await fetch(d.url, { headers: UA });
      if (!r.ok) throw new Error(`Descarga ${r.status}`);
      fs.writeFileSync(crudo, Buffer.from(await r.arrayBuffer()));
      await espera(400);
    }
    let img = sharp(crudo).rotate().toColourspace("srgb");
    if (e.recorte) {
      const { data, info: t } = await img.png().toBuffer({ resolveWithObject: true });
      const [x, y, w, h] = e.recorte;
      img = sharp(data).extract({ left: Math.round(x * t.width), top: Math.round(y * t.height), width: Math.round(w * t.width), height: Math.round(h * t.height) });
    }
    let png = await img.png().toBuffer();
    if (!e.directo) png = await limpiar(Buffer.from(await (await removeBackground(new Blob([png], { type: "image/png" }), { model: "medium" })).arrayBuffer()), e.piezas);
    const objeto = await sharp(png).trim({ background: "#00000000", threshold: 12 }).resize(488, 488, { fit: "inside" }).png().toBuffer();
    await sharp({ create: { width: 512, height: 512, channels: 4, background: "#00000000" } }).composite([{ input: objeto, gravity: "centre" }]).webp({ quality: 86, alphaQuality: 95 }).toFile(salida);
    console.log(`✓ ${nombre}`);
  } catch (x) { console.error(`✗ ${nombre}: ${x.message}`); process.exitCode = 1; }
}

const filas = [];
for (const [nombre, e] of Object.entries(catalogo)) {
  if (!e.archivo || !fs.existsSync(path.join(DESTINO, `${slugFoto(nombre)}.webp`))) continue;
  const d = await info(e.archivo);
  filas.push(`- **${nombre}** — [${e.archivo}](${d.pagina}) · ${d.autor} · ${d.enlace ? `[${d.licencia}](${d.enlace})` : d.licencia}`);
}
fs.writeFileSync(path.join(DESTINO, "CREDITOS.md"), `# Fotografías\n\nFotos de [Wikimedia Commons](https://commons.wikimedia.org) con el fondo eliminado y reescaladas. Cada una conserva la licencia de su original (las CC BY-SA, también la versión recortada).\n\n${filas.join("\n")}\n`);
