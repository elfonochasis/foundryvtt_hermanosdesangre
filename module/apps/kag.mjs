import { SYS, CAPACIDADES, KAG_MODALIDAD, KAG_TABLAS } from "../config.mjs";
import { hablante, caraDado } from "../dice/motor.mjs";
import { DialogV2, datosForm, aviso, html, renderizar } from "../util.mjs";
import { t } from "../i18n.mjs";

/** «Conozco a un tipo…»: crea un contacto con las tablas de generación de KAG. */
export async function generarContacto(actor) {
  const caps = Object.entries(CAPACIDADES).map(([k, c]) => `<label class="hds-chip"><input type="checkbox" name="caps" value="${k}"> ${c.label}</label>`).join("");
  const content = `
    <div class="hds-form-kag">
      <label>${t("hermanos-de-sangre.UI.NombreOAlias")} <input type="text" name="nombre" placeholder="${t("hermanos-de-sangre.UI.ElTurcoMamaLinKenji")}" autofocus></label>
      <label>${t("hermanos-de-sangre.UI.AQueSeDedica")} <input type="text" name="oficio" placeholder="${t("hermanos-de-sangre.UI.FalsificadorPilotoPrestamista")}"></label>
      <fieldset><legend>${t("hermanos-de-sangre.UI.Competencia")}</legend>
        ${Object.entries(KAG_MODALIDAD).map(([k, m], i) => `<label class="hds-opcion"><input type="radio" name="modalidad" value="${k}" ${i === 0 ? "checked" : ""}> <b>${m.label}</b> · ${m.desc}</label>`).join("")}
      </fieldset>
      <fieldset><legend>${t("hermanos-de-sangre.UI.CapacidadesDestacadasConcentrado3Especia")}</legend><div class="hds-chips">${caps}</div></fieldset>
      <label class="hds-opcion"><input type="checkbox" name="tirar" checked> ${t("hermanos-de-sangre.UI.TirarEnLasTablasDeRelacion")}</label>
    </div>`;
  const f = await DialogV2().wait({
    window: { title: t("hermanos-de-sangre.UI.ConozcoAUnTipo"), icon: "fa-solid fa-address-book" }, classes: ["hds", "hds-dialogo", `tema-${actor.tema}`],
    position: { width: 520 }, content, rejectClose: false,
    buttons: [{ action: "ok", label: t("hermanos-de-sangre.UI.Llamar"), icon: "fa-solid fa-phone", default: true, callback: (e, b) => datosForm(b.form) }]
  });
  if (!f || f === "ok") return;
  const sel = [].concat(f.caps ?? []).filter(Boolean);
  const mod = f.modalidad;
  if (mod === "concentrado" && sel.length !== 3) return aviso(t("hermanos-de-sangre.UI.UnContactoConcentradoNecesitaExactamente"), "warn");
  if (mod === "especialista" && sel.length !== 1) return aviso(t("hermanos-de-sangre.UI.UnContactoEspecialistaNecesitaUnaSola"), "warn");
  const valor = mod === "concentrado" ? 3 : 4;
  const especialidades = mod === "generalista" ? "" : sel.map(k => `${CAPACIDADES[k].label} ${valor}`).join(", ");
  const system = { modalidad: mod, nivel: mod === "generalista" ? 2 : 1, especialidades, oficio: f.oficio ?? "" };
  let dados = [];
  if (f.tirar) {
    const r = await new Roll("5d6").evaluate();
    if (game.dice3d) await game.dice3d.showForRoll(r, game.user, true);
    dados = r.dice[0].results.map(x => x.result);
    Object.keys(KAG_TABLAS).forEach((k, i) => { system[k] = KAG_TABLAS[k].filas[dados[i] - 1]; });
  }
  const [item] = await actor.createEmbeddedDocuments("Item", [{ name: f.nombre || t("hermanos-de-sangre.UI.ContactoSinNombre"), type: "contacto", img: `systems/${SYS}/icons/items/contacto.svg`, system }]);
  const filas = Object.entries(KAG_TABLAS).map(([k, t], i) => ({ pregunta: t.label, respuesta: system[k] ?? "—", dado: dados[i] ? caraDado(dados[i]) : "" }));
  const d = { tipo: "kag", actor: actor.uuid, tema: actor.tema, nombre: item.name, oficio: system.oficio, modalidad: KAG_MODALIDAD[mod].label, nivel: system.nivel, especialidades, filas };
  return ChatMessage.create({ speaker: hablante(actor), content: await renderizar("chat/kag.hbs", d), flags: { [SYS]: d } });
}
