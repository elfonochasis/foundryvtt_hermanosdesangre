import { CAPACIDADES, MONITOR } from "../config.mjs";
import { HojaActorHdS } from "./base-actor.mjs";
import { plantilla } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

export class HojaPnj extends HojaActorHdS {
  static DEFAULT_OPTIONS = {
    classes: ["hds-pnj"],
    position: { width: 720, height: 680 },
    actions: { categoria: HojaPnj.#categoria, importar: HojaPnj.#importar }
  };
  static PARTS = { hoja: { template: plantilla("actor/pnj.hbs"), scrollable: [".hds-tab.active"] } };

  get pestanas() {
    return [
      { id: "ficha", label: tr("hermanos-de-sangre.UI.Ficha"), icono: "ficha" },
      { id: "arsenal", label: tr("hermanos-de-sangre.UI.Arsenal"), icono: "combate" },
      { id: "notas", label: tr("hermanos-de-sangre.UI.Notas"), icono: "historia" }
    ];
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const a = this.actor, s = a.system;
    const items = t => a.items.filter(i => i.type === t).sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0));
    Object.assign(ctx, {
      capacidades: this._capacidades().map(c => ({ ...c, propia: c.fuente !== null && c.fuente !== undefined })),
      monitor: this._monitor(s.salud.marcadas, MONITOR, "salud"),
      armas: this._armas(),
      blindajes: items("blindaje"), equipo: items("equipo"), habilidades: items("habilidad"),
      categorias: [
        { k: "figurante", label: tr("hermanos-de-sangre.UI.Figurante"), desc: tr("hermanos-de-sangre.UI.Nivel01CaeConCualquier") },
        { k: "secundario", label: tr("hermanos-de-sangre.UI.Secundario"), desc: tr("hermanos-de-sangre.UI.NivelMotivacionYEspecialidades") },
        { k: "principal", label: tr("hermanos-de-sangre.UI.Principal"), desc: tr("hermanos-de-sangre.UI.CapacidadesCompletas1530Puntos") }
      ].map(c => ({ ...c, sel: c.k === s.categoria })),
      principal: s.categoria === "principal",
      rango: s.categoria === "principal" ? (s.puntosCapacidad >= 26 ? "Superior" : s.puntosCapacidad >= 21 ? tr("hermanos-de-sangre.UI.Elite") : s.puntosCapacidad >= 15 ? "Importante" : tr("hermanos-de-sangre.UI.EnConstruccion")) : null,
      descripcion: await this._enriquecer(s.descripcion),
      confidencial: await this._enriquecer(s.confidencial)
    });
    return ctx;
  }

  static #categoria(event, el) { return this.actor.update({ "system.categoria": el.dataset.cat }); }

  /** Pegar el bloque de un PNJ tal como aparece en el manual o en una aventura. */
  static async #importar() {
    const { DialogV2 } = foundry.applications.api;
    const texto = await DialogV2.wait({
      window: { title: tr("hermanos-de-sangre.UI.ImportarBloqueDePnj"), icon: "fa-solid fa-paste" }, classes: ["hds", "hds-dialogo", `tema-${this.tema}`], position: { width: 520 }, rejectClose: false,
      content: `<p class="hds-nota-dialogo">${tr("hermanos-de-sangre.UI.PegaElBloqueDelPnjSe")}</p>
        <textarea name="t" rows="9" placeholder="${tr("hermanos-de-sangre.UI.SoldadoNivel2MotivacionPatriotismoEspeci")}"></textarea>`,
      buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Importar"), icon: "fa-solid fa-file-import", default: true, callback: (e, b) => b.form.elements.t.value }]
    });
    if (!texto || texto === "ok") return;
    const { upd, armas } = await analizarBloque(texto, this.actor);
    await this.actor.update(upd);
    if (armas.length) await this.actor.createEmbeddedDocuments("Item", armas);
    ui.notifications.info(`PNJ actualizado: ${Object.keys(upd).length} campos, ${armas.length} arma(s).`);
  }
}

/** Analiza un bloque de texto de PNJ. Exportado para las pruebas. */
export async function analizarBloque(texto, actor) {
  const t = texto.replace(/\s+/g, " ");
  const sinTildes = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const plano = sinTildes(t);
  const upd = {};
  const nivel = plano.match(/nivel\s*:?\s*(\d)/);
  if (nivel) upd["system.nivel"] = Number(nivel[1]);
  const mot = t.match(/Motivaci[oó]n\s*:?\s*([^.\n]+)/i);
  if (mot) upd["system.motivacion"] = mot[1].trim();
  for (const cat of ["figurante", "secundario", "principal"]) if (plano.includes(cat)) upd["system.categoria"] = cat;
  const bl = plano.match(/blindaje\s*:?\s*(\d)/);
  if (bl) upd["system.blindajeNatural"] = Number(bl[1]);
  for (const [k, c] of Object.entries(CAPACIDADES)) {
    const m = plano.match(new RegExp(`${sinTildes(c.label)}\\s*\\(?:?\\s*(\\d)`));
    if (m) upd[`system.capacidades.${k}.value`] = Number(m[1]);
  }
  const armas = [];
  for (const id of ["hermanos-de-sangre.base-armas", "hermanos-de-sangre.yak-armas"]) {
    const pack = game.packs?.get(id);
    if (!pack) continue;
    const idx = await pack.getIndex();
    for (const e of idx) {
      if (!plano.includes(sinTildes(e.name)) || armas.some(a => a.name === e.name) || actor.items.some(i => i.name === e.name)) continue;
      const d = (await pack.getDocument(e._id)).toObject();
      delete d._id;
      armas.push(d);
    }
  }
  return { upd, armas };
}
