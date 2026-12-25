import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SYS = "hermanos-de-sangre";
export const RUTA = `systems/${SYS}`;
const ALFA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** ID estable de 16 caracteres a partir de una clave. */
export function id(clave) {
  const h = createHash("sha256").update(clave).digest();
  let s = "";
  for (let i = 0; i < 16; i++) s += ALFA[h[i] % ALFA.length];
  return s;
}

export const p = t => `<p>${t}</p>`;
export const icono = n => `${RUTA}/icons/items/${n}.svg`;
export const iconoActor = n => `${RUTA}/icons/actores/${n}.svg`;

const FOTOS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "icons", "fotos");
export const slugFoto = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** Foto recortada de un objeto o vehículo (icons/fotos/<nombre>.webp); si no hay, el icono de siempre. */
const conFoto = (tipo, nombre, img) => {
  const s = slugFoto(nombre);
  return ["arma", "blindaje", "equipo", "patogeno", "vehiculo"].includes(tipo) && fs.existsSync(path.join(FOTOS, `${s}.webp`)) ? `${RUTA}/icons/fotos/${s}.webp` : img;
};

const STATS = { coreVersion: "13.351", systemId: SYS, systemVersion: "1.0.0" };

export function item(pack, data) {
  data = { ...data, img: conFoto(data.type, data.name, data.img ?? icono("mochila")) };
  const _id = id(`${pack}:${data.type}:${data.system?.entrenamiento ?? ""}:${data.name}`);
  return { _id, _key: `!items!${_id}`, img: icono("mochila"), effects: [], folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: STATS, ...data };
}

export function actor(pack, data, items = []) {
  data = { ...data, img: conFoto(data.type, data.name, data.img ?? iconoActor("pnj")) };
  const _id = id(`${pack}:actor:${data.name}`);
  const its = items.map((i, n) => {
    const iid = id(`${pack}:${data.name}:${i.type}:${i.name}:${n}`);
    return { _id: iid, _key: `!actors.items!${_id}.${iid}`, img: icono("mochila"), effects: [], folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: STATS, ...i };
  });
  return {
    _id, _key: `!actors!${_id}`, img: iconoActor("pnj"), items: its, effects: [], folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: STATS,
    prototypeToken: { name: data.name, actorLink: false, disposition: -1, bar1: { attribute: data.type === "vehiculo" ? "estructura" : "salud" }, texture: { src: data.img ?? iconoActor("pnj") } },
    ...data
  };
}

export function tabla(pack, name, formula, filas, { img = `${RUTA}/icons/ui/dado.svg`, descripcion = "" } = {}) {
  const _id = id(`${pack}:tabla:${name}`);
  const results = filas.map(([a, b, texto], n) => {
    const rid = id(`${pack}:${name}:${n}`);
    return { _id: rid, _key: `!tables.results!${_id}.${rid}`, type: "text", text: texto, name: texto, description: "", img: "icons/svg/d20-black.svg", weight: 1, range: [a, b], drawn: false, flags: {}, _stats: STATS };
  });
  return { _id, _key: `!tables!${_id}`, name, img, description: descripcion, formula, replacement: true, displayRoll: true, results, folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: STATS };
}

export function diario(pack, name, paginas, { img = null } = {}) {
  const _id = id(`${pack}:diario:${name}`);
  const pages = paginas.map(([titulo, html], n) => {
    const pid = id(`${pack}:${name}:p${n}`);
    return { _id: pid, _key: `!journal.pages!${_id}.${pid}`, name: titulo, type: "text", title: { show: true, level: 1 }, text: { content: html, format: 1 }, sort: (n + 1) * 100000, ownership: { default: -1 }, flags: {}, _stats: STATS };
  });
  return { _id, _key: `!journal!${_id}`, name, pages, folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: STATS, ...(img ? { img } : {}) };
}

export function macro(pack, name, command, img) {
  const _id = id(`${pack}:macro:${name}`);
  return { _id, _key: `!macros!${_id}`, name, type: "script", scope: "global", command, img: img ?? `${RUTA}/icons/ui/dado.svg`, author: null, folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: STATS };
}

const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);

export function escribir(raiz, pack, docs) {
  const dir = path.join(raiz, "src", "packs", pack);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const d of docs) fs.writeFileSync(path.join(dir, `${slug(d.name)}_${d._id}.json`), JSON.stringify(d, null, 2) + "\n");
  return docs.length;
}

/** Tabla HTML sencilla. */
export function tablaHtml(cabeceras, filas) {
  return `<table><thead><tr>${cabeceras.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
