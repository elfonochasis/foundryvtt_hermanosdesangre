// A la deriva: estrés, crisis, trauma y patologías.
import { SYS, SITUACIONES_ESTRES, TABLA_CRISIS, PATOLOGIAS, GRADOS } from "./config.mjs";
import { lanzar, valorDano, hablante, flags, obtenerActor, caraDado } from "./dice/motor.mjs";
import { rls } from "./dice/rls.mjs";
import { renderizar, DialogV2, aviso, comoGM, registrarAccionGM, html } from "./util.mjs";
import { amb, ambientacionMundo } from "./ambientaciones.mjs";
import { t as tr } from "./i18n.mjs";

const tema = () => amb(ambientacionMundo()).tema;

/** El DJ declara una situación estresante para varios PJ. */
export async function pedirEstres(situacion, actores) {
  const sit = typeof situacion === "string" ? SITUACIONES_ESTRES.find(s => s.id === situacion) : situacion;
  if (!sit || !actores.length) return;
  const d = { tipo: "estres", tema: tema(), sit, actores: actores.map(a => ({ uuid: a.uuid, nombre: a.name, img: a.img })), resultados: {} };
  return ChatMessage.create({ content: await tarjetaEstres(d), flags: { [SYS]: d } });
}

async function tarjetaEstres(d) {
  return renderizar("chat/estres.hbs", { ...d, actores: d.actores.map(a => ({ ...a, res: d.resultados?.[a.uuid] })) });
}

registrarAccionGM("marcarEstres", async ({ id, uuid, res }) => {
  const m = game.messages.get(id);
  const d = foundry.utils.deepClone(flags(m));
  d.resultados[uuid] = res;
  await m.update({ content: await tarjetaEstres(d), [`flags.${SYS}`]: d });
});

export async function resistirEstres(message, uuid) {
  const d = flags(message);
  const actor = await obtenerActor(uuid);
  if (!actor || d.resultados?.[uuid]) return;
  if (!actor.isOwner) return aviso(tr("hermanos-de-sangre.UI.SoloSuJugadorOElDj"), "warn");
  const r = await rls(actor, { capacidad: "esforzarse", dificultad: d.sit.dif, titulo: tr("hermanos-de-sangre.UI.EstresLabel", { label: d.sit.label }), objetivos: [] });
  if (!r) return;
  let res;
  if (r.exito) res = { ok: true, txt: "Aguanta" };
  else {
    const n = await cantidadEstres(d.sit.estres);
    const final = await frioComoElAcero(actor, n);
    await sumarEstres(actor, final, { situacion: d.sit.label });
    res = { ok: false, txt: tr("hermanos-de-sangre.UI.FinalEstresP", { final, p: final < n ? tr("hermanos-de-sangre.UI.FinalCanceladoConDrama", { final: n - final }) : "" }) };
  }
  const datos = { id: message.id, uuid, res };
  if (message.isOwner) {
    const nd = foundry.utils.deepClone(d); nd.resultados[uuid] = res;
    await message.update({ content: await tarjetaEstres(nd), [`flags.${SYS}`]: nd });
  } else await comoGM("marcarEstres", datos);
}

/** «1», «2D»… Los dados de Estrés funcionan como los de Daño. */
export async function cantidadEstres(expr) {
  const m = String(expr).match(/^(\d+)\s*D$/i);
  if (!m) return Number(expr) || 0;
  const { dados } = await lanzar(Number(m[1]), { mostrar: true });
  return valorDano(dados).valor;
}

/** Puntos de Drama → cancelar Estrés (1 a 1). */
async function frioComoElAcero(actor, n) {
  const drama = actor.system.drama?.value ?? 0;
  if (!n || !drama) return n;
  const max = Math.min(drama, n);
  const gasto = await DialogV2().wait({
    window: { title: tr("hermanos-de-sangre.UI.FrioComoElAcero") }, classes: ["hds", "hds-dialogo", `tema-${actor.tema}`], rejectClose: false,
    content: `<p>${tr("hermanos-de-sangre.UI.NameVaARecibir", { name: html(actor.name) })} <b>${n}</b> ${tr("hermanos-de-sangre.UI.DeEstresGastasDramaParaCancelarlo")}</p><input type="number" name="n" value="0" min="0" max="${max}">`,
    buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Confirmar"), default: true, callback: (e, b) => Math.clamp(Number(b.form.elements.n.value) || 0, 0, max) }]
  });
  const g = Number.isFinite(gasto) ? gasto : 0;
  if (g) await actor.update({ "system.drama.value": drama - g });
  return n - g;
}

/** Suma Estrés y desencadena crisis, chequeos de Trauma y controles de episodio. */
export async function sumarEstres(actor, n, { situacion = "" } = {}) {
  if (!n) return;
  const antes = actor.system.estres.value;
  const despues = Math.min(8, antes + n);
  await actor.update({ "system.estres.value": despues });
  // Controles de episodio por cada patología (cada vez que se gana Estrés)
  for (const p of actor.items.filter(i => i.type === "patologia" && !i.system.episodio)) await controlEpisodio(actor, p);
  if (despues >= 8 && antes < 8) await crisis(actor, situacion);
  else if (antes >= 8) {
    await ChatMessage.create({
      speaker: hablante(actor),
      content: `<div class="hds-card hds-crisis tema-${actor.tema}"><header><h3>${tr("hermanos-de-sangre.UI.EstresEnPlenaCrisis")}</h3></header><p>${tr("hermanos-de-sangre.UI.NameRecibeEstresEstandoEnCrisis", { name: html(actor.name) })}</p><footer><button type="button" data-accion="trauma" data-uuid="${actor.uuid}">${tr("hermanos-de-sangre.UI.ChequeoDeTrauma")}</button></footer></div>`,
      flags: { [SYS]: { tipo: "nota", actor: actor.uuid, tema: actor.tema } }
    });
  }
}

export async function crisis(actor, situacion) {
  const { dados } = await lanzar(2, { mostrar: true });
  const c = TABLA_CRISIS[dados[0] - 1];
  const minutos = dados[1];
  await actor.update({ "system.psique.crisis": `${c.label} (${minutos} min)` });
  const d = { tipo: "crisis", actor: actor.uuid, tema: actor.tema, nombre: actor.name, img: actor.img, crisis: c, minutos, situacion, dadoHtml: caraDado(dados[0]) };
  await ChatMessage.create({ speaker: hablante(actor), content: await renderizar("chat/crisis.hbs", d), flags: { [SYS]: d } });
  await rollTrauma(actor);
}

/** Chequeo de Trauma: RlS (Esforzarse) 14 sin la penalización de Crisis. */
export async function rollTrauma(actor) {
  if (!actor) return;
  const r = await rls(actor, { capacidad: "esforzarse", dificultad: 14, titulo: tr("hermanos-de-sangre.UI.ChequeoDeTrauma"), sinEstres: true, objetivos: [], nota: tr("hermanos-de-sangre.UI.SinLaPenalizacionDe4Por") });
  if (r && !r.exito) await nuevaPatologia(actor);
}

/** Tras fallar Trauma: nueva patología leve o subir de grado una existente. */
export async function nuevaPatologia(actor) {
  const existentes = actor.items.filter(i => i.type === "patologia" && i.system.grado !== "agudo");
  const opciones = existentes.map(p => `<label class="hds-opcion"><input type="radio" name="op" value="${p.id}"> ${tr("hermanos-de-sangre.UI.Agravar")} <b>${html(p.name)}</b> (${GRADOS[p.system.grado].label} → ${p.system.grado === "leve" ? "Moderado" : "Agudo"})</label>`).join("");
  const op = existentes.length ? await DialogV2().wait({
    window: { title: tr("hermanos-de-sangre.UI.EstresPostraumatico") }, classes: ["hds", "hds-dialogo", `tema-${actor.tema}`], rejectClose: false,
    content: `<p>${tr("hermanos-de-sangre.UI.NameHaFalladoElChequeoDe", { name: html(actor.name) })}</p><label class="hds-opcion"><input type="radio" name="op" value="nueva" checked> ${tr("hermanos-de-sangre.UI.NuevaPatologia1d6NivelLeve")}</label>${opciones}`,
    buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Aceptar"), default: true, callback: (e, b) => b.form.elements.op.value }]
  }) : "nueva";
  if (!op) return;
  let texto;
  if (op === "nueva") {
    const r = await new Roll("1d6").evaluate();
    const pat = PATOLOGIAS[r.total - 1];
    const pack = game.packs.get(`${SYS}.deriva-patologias`);
    let data = null;
    if (pack) {
      const idx = await pack.getIndex();
      const e = idx.find(x => x.name === pat.label);
      if (e) data = (await pack.getDocument(e._id)).toObject();
    }
    data ??= { name: pat.label, type: "patologia", img: `systems/${SYS}/icons/items/patologia.svg` };
    data.system = { ...(data.system ?? {}), grado: "leve", origen: actor.system.psique?.crisis ?? "" };
    await actor.createEmbeddedDocuments("Item", [data]);
    texto = `${tr("hermanos-de-sangre.UI.GanaLaPatologia")} <b>${pat.label}</b> ${tr("hermanos-de-sangre.UI.Leve1d6Total", { total: r.total })}`;
  } else {
    const p = actor.items.get(op);
    const nuevo = p.system.grado === "leve" ? "moderado" : "agudo";
    await p.update({ "system.grado": nuevo });
    texto = `agrava <b>${html(p.name)}</b> ${tr("hermanos-de-sangre.UI.ANivelLabel", { label: GRADOS[nuevo].label })}`;
  }
  return ChatMessage.create({ speaker: hablante(actor), content: `<div class="hds-card hds-trauma tema-${actor.tema}"><header><h3>${tr("hermanos-de-sangre.UI.EstresPostraumatico")}</h3></header><p>${html(actor.name)} ${texto}</p></div>`, flags: { [SYS]: { tipo: "nota", actor: actor.uuid, tema: actor.tema } } });
}

/** Control de Episodio: RlS (Esforzarse) 12/14/18 según grado (+4 con fármacos). */
export async function controlEpisodio(actor, pat) {
  const g = GRADOS[pat.system.grado];
  const r = await rls(actor, {
    capacidad: "esforzarse", dificultad: g.dif - (actor.system.psique?.medicado ? 4 : 0), titulo: tr("hermanos-de-sangre.UI.ControlDeEpisodioName", { name: pat.name }),
    objetivos: [], nota: actor.system.psique?.medicado ? tr("hermanos-de-sangre.UI.Farmacos4AlControlAplicadoComo") : null
  });
  if (!r || r.exito) return r;
  const dur = await new Roll(g.formula).evaluate();
  await pat.update({ "system.episodio": true, "system.finEpisodio": `${dur.total} ${g.unidad}` });
  const extra = pat.system.grado === "agudo" ? tr("hermanos-de-sangre.UI.QuedaIncapacitadoSiSeLeObliga") : "";
  await ChatMessage.create({
    speaker: hablante(actor),
    content: `<div class="hds-card hds-episodio tema-${actor.tema}"><header><h3>${tr("hermanos-de-sangre.UI.EpisodioName", { name: html(pat.name) })}</h3></header><p>${tr("hermanos-de-sangre.UI.Dura")} <b>${dur.total} ${g.unidad}</b>${tr("hermanos-de-sangre.UI.PenalizacionDePenATodasSus", { pen: g.pen, extra })}</p></div>`,
    flags: { [SYS]: { tipo: "nota", actor: actor.uuid, tema: actor.tema } }
  });
  return r;
}

export async function controlEpisodioDesde(message, itemId) {
  const d = flags(message);
  const actor = await obtenerActor(d.actor);
  const p = actor?.items.get(itemId);
  if (p) return controlEpisodio(actor, p);
}

/** ¡Arriba, soldado, esto no ha acabado! Un aliado intenta sacarlo de la crisis. */
export async function arribaSoldado(objetivo) {
  const yo = game.user.character ?? canvas.tokens?.controlled.find(t => t.actor !== objetivo)?.actor;
  if (!yo || !objetivo) return aviso(tr("hermanos-de-sangre.UI.NecesitasTuPersonajeAsignadoOSu"), "warn");
  const marcadas = objetivo.system.estres.value;
  const r = await rls(yo, { capacidad: "persuadir", dificultad: 12 + marcadas, titulo: tr("hermanos-de-sangre.UI.ArribaSoldadoName", { name: objetivo.name }), objetivos: [] });
  if (!r?.exito) return;
  if (marcadas >= 8 && objetivo.system.psique.crisis) {
    await comoGM("actualizarActor", { uuid: objetivo.uuid, upd: { "system.psique.crisis": "" } });
    aviso(tr("hermanos-de-sangre.UI.NameSaleDeLaCrisisSigue", { name: objetivo.name }));
  } else {
    await comoGM("actualizarActor", { uuid: objetivo.uuid, upd: { "system.estres.value": Math.max(0, marcadas - 1) } });
  }
}
registrarAccionGM("actualizarActor", async ({ uuid, upd }) => (await obtenerActor(uuid))?.update(upd));

/** Tranquilizantes: −2 Estrés y efectos secundarios. */
export async function tomarTranquilizantes(actor) {
  await actor.update({ "system.estres.value": Math.max(0, actor.system.estres.value - 2), "system.psique.sedado": true });
  return ChatMessage.create({ speaker: hablante(actor), content: `<div class="hds-card hds-nota tema-${actor.tema}"><p><b>${html(actor.name)}</b> ${tr("hermanos-de-sangre.UI.TomaTranquilizantes2EstresSomnolencia1")}</p></div>` });
}

/** Tiempo de recuperación del Estrés (mitad con tratamiento). */
export function tiempoRecuperacion(marcadas, tratamiento = false) {
  const m = tratamiento ? 0.5 : 1;
  let min = 0;
  for (let i = 1; i <= marcadas; i++) min += i <= 4 ? 15 : i <= 6 ? 60 : i === 7 ? 1440 : 10080;
  min *= m;
  const dias = Math.floor(min / 1440), horas = Math.floor((min % 1440) / 60), mins = Math.round(min % 60);
  return [dias && `${dias} d`, horas && `${horas} h`, mins && `${mins} min`].filter(Boolean).join(" ") || "—";
}
