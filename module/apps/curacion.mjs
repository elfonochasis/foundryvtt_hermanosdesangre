import { SYS, ESTADOS } from "../config.mjs";
import { rls } from "../dice/rls.mjs";
import { hablante, obtenerActor } from "../dice/motor.mjs";
import { DialogV2, aviso, comoGM, registrarAccionGM, html } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

function paciente(sanitario) {
  const t = [...game.user.targets][0]?.actor;
  if (t) return t;
  const sel = canvas.tokens?.controlled.map(x => x.actor).find(a => a && a !== sanitario);
  return sel ?? sanitario;
}

registrarAccionGM("curarPaciente", async ({ uuid, niveles, estados }) => {
  const a = await obtenerActor(uuid);
  if (!a) return;
  if (niveles) await a.update({ "system.salud.value": Math.min(8, a.system.salud.value + niveles) });
  for (const e of estados ?? []) await a.quitarEstado(e);
});

/** Primeros auxilios: RlS (Tratar) 12 + casillas tachadas. Tarda tantos minutos como casillas. */
export async function primerosAuxilios(sanitario) {
  const p = paciente(sanitario);
  const marc = p.system.salud?.marcadas ?? 0;
  const estados = ESTADOS.filter(e => p.statuses.has(e.id) && !["muerto", "incapacitado", "apuntando", "acubierto", "crisis"].includes(e.id));
  if (!marc && !estados.length) return aviso(tr("hermanos-de-sangre.UI.NameNoNecesitaPrimerosAuxilios", { name: p.name }), "info");
  const r = await rls(sanitario, { capacidad: "tratar", dificultad: 12 + marc, titulo: tr("hermanos-de-sangre.UI.PrimerosAuxiliosName", { name: p.name }), objetivos: [], nota: tr("hermanos-de-sangre.UI.TardaMarcMinutoS", { marc: Math.max(1, marc) }) });
  if (!r?.exito) return;
  const experto = sanitario.system.claves?.has("sanitarioExperto");
  const opciones = experto
    ? [["n2", tr("hermanos-de-sangre.UI.SanarDosNivelesDelMonitor")], ["n1e1", tr("hermanos-de-sangre.UI.SanarUnNivelYUnEstado")], ["e2", tr("hermanos-de-sangre.UI.SanarDosEstados")]]
    : [["n1", tr("hermanos-de-sangre.UI.SanarUnNivelDelMonitor")], ["e1", tr("hermanos-de-sangre.UI.EliminarUnEstado")]];
  const lista = estados.map(e => `<label class="hds-opcion"><input type="checkbox" name="est" value="${e.id}"> ${e.name}</label>`).join("");
  const f = await DialogV2().wait({
    window: { title: tr("hermanos-de-sangre.UI.PrimerosAuxilios") }, classes: ["hds", "hds-dialogo", `tema-${sanitario.tema}`], rejectClose: false,
    content: `<p>${tr("hermanos-de-sangre.UI.QueConsiguesConNameP", { name: html(p.name), p: experto ? tr("hermanos-de-sangre.UI.SanitarioExperto") : "" })}</p>` + opciones.map(([k, l], i) => `<label class="hds-opcion"><input type="radio" name="op" value="${k}" ${i === 0 ? "checked" : ""}> ${l}</label>`).join("") + (lista ? `<hr><p>${tr("hermanos-de-sangre.UI.EstadosAEliminar")}</p>${lista}` : ""),
    buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Aplicar"), default: true, callback: (e, b) => ({ op: b.form.elements.op.value, est: [...b.form.querySelectorAll("input[name=est]:checked")].map(x => x.value) }) }]
  });
  if (!f?.op) return;
  const niveles = { n2: 2, n1e1: 1, e2: 0, n1: 1, e1: 0 }[f.op];
  const nEst = { n2: 0, n1e1: 1, e2: 2, n1: 0, e1: 1 }[f.op];
  const est = f.est.slice(0, nEst);
  const datos = { uuid: p.uuid, niveles, estados: est };
  if (p.isOwner) { if (niveles) await p.update({ "system.salud.value": Math.min(8, p.system.salud.value + niveles) }); for (const e of est) await p.quitarEstado(e); }
  else await comoGM("curarPaciente", datos);
  return ChatMessage.create({ speaker: hablante(sanitario), content: `<div class="hds-card hds-nota tema-${sanitario.tema}"><p><b>${html(sanitario.name)}</b> ${tr("hermanos-de-sangre.UI.AtiendeA")} <b>${html(p.name)}</b>: ${niveles ? `+${niveles} nivel(es)` : ""}${niveles && est.length ? " y " : ""}${est.length ? tr("hermanos-de-sangre.UI.SinP", { p: est.join(", ") }) : ""}.</p></div>` });
}

/** Quédate conmigo: RlS (Tratar) 18 (16 con desfibrilador) para devolver a la vida a quien acaba de morir. */
export async function quedateConmigo(sanitario) {
  const p = paciente(sanitario);
  if ((p.system.salud?.marcadas ?? 0) < 8) return aviso(tr("hermanos-de-sangre.UI.NameNoEstaMuertoMarcaComo", { name: p.name }), "info");
  const desfib = sanitario.items.some(i => i.type === "equipo" && (i.system.listaEtiquetas?.includes("desfibrilador") || /desfibrilador/i.test(i.name)));
  const r = await rls(sanitario, { capacidad: "tratar", dificultad: desfib ? 16 : 18, titulo: tr("hermanos-de-sangre.UI.QuedateConmigoName", { name: p.name }), objetivos: [], nota: tr("hermanos-de-sangre.UI.RequiereElPermisoDelDjY") });
  if (!r?.exito) return;
  if (p.isOwner) await p.update({ "system.salud.value": 1 });
  else await comoGM("actualizarActor", { uuid: p.uuid, upd: { "system.salud.value": 1 } });
  return ChatMessage.create({ speaker: hablante(sanitario), content: `<div class="hds-card hds-nota tema-${sanitario.tema}"><p><b>${html(p.name)}</b> ${tr("hermanos-de-sangre.UI.VuelveARespirarPasaA")} <b>${tr("hermanos-de-sangre.UI.Incapacitado")}</b>.</p></div>` });
}
