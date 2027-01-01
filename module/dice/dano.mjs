import { SYS, EFECTOS, areaExplosion } from "../config.mjs";
import { reglaActiva, nombreRegla } from "../ambientaciones.mjs";
import { lanzar, valorDano, caraDado, resolver, hablante, obtenerActor, obtenerActorSync, flags, fmt } from "./motor.mjs";
import { tarjetaRlS } from "./rls.mjs";
import { renderizar, DialogV2, datosForm, raizDialogo, aviso, comoGM, registrarAccionGM, html } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

/* -------------------------------------------------------------------------- */
/*  Actualizar tarjetas (el autor, o el DJ por socket)                         */
/* -------------------------------------------------------------------------- */

export async function actualizarTarjeta(message, datos) {
  const content = datos.tipo === "rls" ? await tarjetaRlS(datos) : datos.tipo === "dano" ? await tarjetaDano(datos) : datos.tipo === "aplicado" ? await tarjetaAplicado(datos) : null;
  const upd = { [`flags.${SYS}`]: datos };
  if (content) upd.content = content;
  if (message.isOwner) return message.update(upd);
  return comoGM("actualizarMensaje", { id: message.id, upd });
}
registrarAccionGM("actualizarMensaje", async ({ id, upd }) => game.messages.get(id)?.update(upd));

/* -------------------------------------------------------------------------- */
/*  Gastar puntos de Efecto y tirar daño                                       */
/* -------------------------------------------------------------------------- */

function opcionesEfectos(datos, fila) {
  const at = datos.ataque;
  const ids = at ? ["danoCritico", ...at.efectos.filter(e => e !== "danoCritico"), "impulsoMoral", "refuerzoDramatico"] : ["impulsoMoral", "refuerzoDramatico"];
  return [...new Set(ids)].filter(id => EFECTOS[id]).map(id => ({ id, ...EFECTOS[id], max: EFECTOS[id].r || id === "desarmar" ? fila.efectos : 1 }));
}

async function dialogoEfectos(datos, fila, titulo) {
  const opciones = opcionesEfectos(datos, fila);
  const gratis = datos.ataque?.gratis ?? [];
  const content = await renderizar("dialogs/efectos.hbs", { puntos: fila.efectos, opciones, gratis, ataque: !!datos.ataque, extras: datos.ataque?.extras ?? [] });
  return DialogV2().wait({
    window: { title: titulo, icon: "fa-solid fa-burst" },
    classes: ["hds", "hds-dialogo", `tema-${datos.tema}`],
    position: { width: 440 },
    content, rejectClose: false,
    buttons: [{ action: "ok", label: datos.ataque ? tr("hermanos-de-sangre.UI.TirarDano") : tr("hermanos-de-sangre.UI.Aplicar"), icon: "fa-solid fa-check", default: true, callback: (ev, btn) => datosForm(btn.form) }],
    render: (event, arg2) => {
      const root = raizDialogo(event, arg2);
      const form = root?.querySelector("form");
      if (!form) return;
      const ref = () => {
        const f = datosForm(form);
        const gastados = opciones.reduce((s, o) => s + (Number(f[`ef-${o.id}`]) || 0), 0);
        const out = form.querySelector(".hds-puntos-restantes");
        if (out) { out.textContent = fila.efectos - gastados; out.classList.toggle("excedido", gastados > fila.efectos); }
        const btn = root.querySelector('button[data-action="ok"]');
        if (btn) btn.disabled = gastados > fila.efectos;
      };
      form.addEventListener("input", ref);
      form.addEventListener("change", ref);
      ref();
    }
  });
}

/** Botón «Daño» de una fila de ataque con éxito. */
export async function tirarDanoDesde(message, i) {
  const datos = foundry.utils.deepClone(flags(message));
  const fila = datos.filas[i];
  if (!fila || fila.danoHecho) return;
  const actor = await obtenerActor(datos.actor);
  let elegidos = {};
  if (fila.efectos > 0) {
    const f = await dialogoEfectos(datos, fila, tr("hermanos-de-sangre.UI.EfectosNombre", { nombre: datos.ataque.nombre }));
    if (!f || f === "ok") return;
    elegidos = Object.fromEntries(Object.entries(f).filter(([k, v]) => k.startsWith("ef-") && Number(v) > 0).map(([k, v]) => [k.slice(3), Number(v)]));
  }
  const at = datos.ataque;
  const desglose = [{ label: at.nombre, d: at.dano }];
  let n = at.dano;
  for (const e of at.extras) { n += e.d; desglose.push(e); }
  if (elegidos.danoCritico) { n += elegidos.danoCritico; desglose.push({ label: tr("hermanos-de-sangre.UI.DanoCriticoDanocritico", { danoCritico: elegidos.danoCritico }), d: elegidos.danoCritico }); }
  const vital = (elegidos.puntoVital ?? 0) + at.gratis.filter(g => g.id === "puntoVital").length;
  if (vital) { n += vital * 4; desglose.push({ label: tr("hermanos-de-sangre.UI.PuntoVitalVitalP", { vital, p: at.gratis.length ? " (" + at.gratis.map(g => g.label).join(", ") + ")" : "" }), d: vital * 4 }); }
  const estados = Object.keys(elegidos).filter(k => EFECTOS[k]?.estado).map(k => k);
  if (at.aturdeAuto && !estados.includes("aturdir")) estados.push("aturdir");
  const ignorarBlindaje = !!elegidos.puntoDebil;
  const narrativos = Object.keys(elegidos).filter(k => ["desarmar", "destrozar"].includes(k)).map(k => `${EFECTOS[k].label}${elegidos[k] > 1 ? ` ×${elegidos[k]}` : ""}`);

  // Efectos para el atacante
  if (actor) {
    const upd = {};
    if (elegidos.impulsoMoral) upd["system.impulso"] = (actor.system.impulso ?? 0) + elegidos.impulsoMoral;
    if (elegidos.refuerzoDramatico && actor.type === "personaje") upd["system.drama.value"] = Math.min(3, actor.system.drama.value + elegidos.refuerzoDramatico);
    if (Object.keys(upd).length) await actor.update(upd);
  }

  const { roll, dados } = await lanzar(n, { mostrar: false });
  const objetivos = fila.objetivo ? [fila.objetivo] : datos.objetivos;
  const d = {
    tipo: "dano", v: 1, actor: datos.actor, tema: datos.tema, nombre: at.nombre, img: at.img,
    dados, n, desglose, mitad: at.mitad, explosivo: at.explosivo, area: at.explosivo ? areaExplosion(n) : null,
    ignorarBlindaje, estados, narrativos, objetivos, aplicados: {}, origen: message.id, fila: i,
    efectosTxt: Object.entries(elegidos).map(([k, v]) => `${EFECTOS[k]?.label ?? k}${v > 1 ? ` ×${v}` : ""}`)
  };
  calcularValor(d);
  const msg = { speaker: message.speaker, content: await tarjetaDano(d), rolls: [roll], flags: { [SYS]: d }, sound: CONFIG.sounds.dice };
  if (message.whisper?.length) msg.whisper = message.whisper;
  await ChatMessage.create(msg);
  datos.filas[i].danoHecho = true;
  await actualizarTarjeta(message, datos);
}

function calcularValor(d) {
  const v = valorDano(d.dados);
  d.bruto = v.valor;
  d.grupo = v.grupo;
  d.valor = d.mitad ? Math.floor(v.valor / 2) : v.valor;
}

export async function tarjetaDano(d) {
  const dadosHtml = d.dados.map((v, j) => caraDado(v, { clases: v === d.grupo ? "grupo" : "", fila: 0, idx: j })).join("");
  const objetivos = (d.objetivos ?? []).map(o => ({ ...o, hecho: !!d.aplicados?.[o.uuid] }));
  return renderizar("chat/dano.hbs", {
    ...d, dadosHtml, objetivos,
    estadosTxt: (d.estados ?? []).map(e => EFECTOS[e]?.label).filter(Boolean),
    agrupado: d.grupo && d.dados.filter(x => x === d.grupo).length > 1,
    repes: d.dados.filter(x => x === d.grupo).length,
    interponer: !d.interceptado && Object.keys(d.aplicados ?? {}).length === 0
  });
}

/** Efectos sin ataque: Impulso de moral y Refuerzo dramático. */
export async function usarEfectosDesde(message, i) {
  const datos = foundry.utils.deepClone(flags(message));
  const fila = datos.filas[i];
  const actor = await obtenerActor(datos.actor);
  if (!actor || !fila?.efectos) return;
  const f = await dialogoEfectos(datos, fila, tr("hermanos-de-sangre.UI.PuntosDeEfecto2"));
  if (!f || f === "ok") return;
  const imp = Number(f["ef-impulsoMoral"]) || 0, ref = Number(f["ef-refuerzoDramatico"]) || 0;
  const upd = {};
  if (imp) upd["system.impulso"] = (actor.system.impulso ?? 0) + imp;
  if (ref && actor.type === "personaje") upd["system.drama.value"] = Math.min(3, actor.system.drama.value + ref);
  if (Object.keys(upd).length) await actor.update(upd);
  datos.filas[i].efectosUsados = true;
  datos.filas[i].efectosNota = [imp ? tr("hermanos-de-sangre.UI.ImpulsoDeMoralImp", { imp }) : "", ref ? tr("hermanos-de-sangre.UI.RefuerzoDramaticoRef", { ref }) : ""].filter(Boolean).join(" · ");
  await actualizarTarjeta(message, datos);
}

/* -------------------------------------------------------------------------- */
/*  Drama: repetir dados                                                       */
/* -------------------------------------------------------------------------- */

export async function repetirConDrama(message, fila, indices) {
  const datos = foundry.utils.deepClone(flags(message));
  const actor = await obtenerActor(datos.actor);
  if (!actor || actor.type !== "personaje") return aviso(tr("hermanos-de-sangre.UI.SoloLosPjTienenPuntosDe"), "warn");
  if (!indices.length) return aviso(tr("hermanos-de-sangre.UI.SeleccionaPrimeroLosDadosQueQuieres"), "info");
  const coste = indices.length;
  if (actor.system.drama.value < coste) return aviso(tr("hermanos-de-sangre.UI.NoTienesDramaSuficienteValueCoste", { value: actor.system.drama.value, coste }), "warn");
  const { dados: nuevos } = await lanzar(coste, { mostrar: true });
  if (datos.tipo === "rls") {
    const f = datos.filas[fila];
    if (f.danoHecho) return;
    const antes = [...f.dados];
    indices.forEach((idx, k) => { f.dados[idx] = nuevos[k]; });
    const res = resolver(f.dados, datos.cap, datos.bono, f.dif);
    const apoyo = f.efectos > f.seises && f.exito;
    Object.assign(f, res, { efectos: res.seises + (res.exito && apoyo ? 1 : 0), drama: (f.drama ?? 0) + coste, antes });
  } else if (datos.tipo === "dano") {
    if (Object.keys(datos.aplicados ?? {}).length) return aviso(tr("hermanos-de-sangre.UI.ElDanoYaSeHaAplicado"), "warn");
    indices.forEach((idx, k) => { datos.dados[idx] = nuevos[k]; });
    calcularValor(datos);
    datos.drama = (datos.drama ?? 0) + coste;
  }
  await actor.update({ "system.drama.value": actor.system.drama.value - coste });
  await actualizarTarjeta(message, datos);
}

/* -------------------------------------------------------------------------- */
/*  Aplicar daño                                                               */
/* -------------------------------------------------------------------------- */

registrarAccionGM("aplicarDano", async ({ uuid, puntos, ignorarBlindaje, estados, fuente, msgId }) => {
  const actor = await obtenerActor(uuid);
  if (!actor) return;
  await actor.recibirDano(puntos, { ignorarBlindaje, estados, fuente });
  if (msgId) {
    const m = game.messages.get(msgId);
    const d = foundry.utils.deepClone(flags(m));
    if (d) { d.aplicados = { ...(d.aplicados ?? {}), [uuid]: true }; await m.update({ content: await tarjetaDano(d), [`flags.${SYS}`]: d }); }
  }
});

export async function aplicarDanoDesde(message, uuid) {
  const d = flags(message);
  const datos = { uuid, puntos: d.valor, ignorarBlindaje: d.ignorarBlindaje, estados: d.estados, fuente: d.nombre, msgId: message.id };
  const actor = obtenerActorSync(uuid);
  if (game.user.isGM || (actor?.isOwner && message.isOwner)) {
    await actor.recibirDano(d.valor, { ignorarBlindaje: d.ignorarBlindaje, estados: d.estados, fuente: d.nombre });
    const nd = foundry.utils.deepClone(d);
    nd.aplicados = { ...(nd.aplicados ?? {}), [uuid]: true };
    await actualizarTarjeta(message, nd);
  } else await comoGM("aplicarDano", datos);
}

export async function aplicarDanoSeleccionados(message) {
  const tokens = canvas.tokens?.controlled ?? [];
  if (!tokens.length) return aviso(tr("hermanos-de-sangre.UI.SeleccionaUnoOMasTokens"), "info");
  for (const t of tokens) await aplicarDanoDesde(message, t.document.uuid);
}

/** Yojimbo: «En la línea de fuego». */
export async function interponerse(message) {
  const d = foundry.utils.deepClone(flags(message));
  const yo = game.user.character ?? canvas.tokens?.controlled[0]?.actor;
  if (!yo || !yo.system.claves?.has("enLaLineaDeFuego")) return aviso(tr("hermanos-de-sangre.UI.TuPersonajeNecesitaLaHabilidadEn"), "warn");
  if (yo.system.drama.value < 1) return aviso(tr("hermanos-de-sangre.UI.Necesitas1PuntoDeDrama"), "warn");
  await yo.update({ "system.drama.value": yo.system.drama.value - 1 });
  await yo.recibirDano(Math.max(0, d.valor - 1), { ignorarBlindaje: d.ignorarBlindaje, estados: d.estados, fuente: tr("hermanos-de-sangre.UI.NombreSeInterpone", { nombre: d.nombre }) });
  d.interceptado = yo.name;
  for (const o of d.objetivos ?? []) d.aplicados[o.uuid] = true;
  await actualizarTarjeta(message, d);
}

/* -------------------------------------------------------------------------- */
/*  Tarjeta de daño aplicado: deshacer, «No es tan grave», Furia               */
/* -------------------------------------------------------------------------- */

export async function tarjetaAplicado(d) {
  return renderizar("chat/aplicado.hbs", { ...d, tsui: reglaActiva("noEsTanGrave"), nombreRegla: nombreRegla("noEsTanGrave") });
}

export async function deshacer(message) {
  const d = foundry.utils.deepClone(flags(message));
  const actor = await obtenerActor(d.actor);
  if (!actor || d.deshecho) return;
  const ruta = actor.type === "vehiculo" ? "system.estructura.value" : "system.salud.value";
  await actor.update({ [ruta]: d.antes });
  d.deshecho = true;
  await actualizarTarjeta(message, d);
}

export async function noEsTanGrave(message) {
  const d = foundry.utils.deepClone(flags(message));
  const actor = await obtenerActor(d.actor);
  if (!actor || actor.type !== "personaje") return;
  const drama = actor.system.drama.value;
  if (drama < 1) return aviso(tr("hermanos-de-sangre.UI.NoTeQuedaDrama"), "warn");
  const sufrido = d.antes - d.despues;
  if (sufrido <= 0) return;
  let cancelar, gasto;
  if (reglaActiva("noEsTanGrave")) {
    gasto = 1;
    cancelar = Math.max(0, d.neto - 1);
    // El punto restante no lo absorbe el Blindaje: si el Blindaje lo había parado, se marca igualmente.
    const restante = 1;
    const nuevo = Math.clamp(d.antes - restante, 0, 8);
    await actor.update({ "system.salud.value": nuevo, "system.drama.value": drama - gasto });
    d.despues = nuevo;
    d.nota = tr("hermanos-de-sangre.UI.PSolo1PuntoDeDano", { p: nombreRegla("noEsTanGrave") });
  } else {
    const max = Math.min(drama, sufrido);
    const n = max === 1 ? 1 : await DialogV2().wait({
      window: { title: tr("hermanos-de-sangre.UI.NoEsTanGraveComoParece") }, classes: ["hds", "hds-dialogo"], rejectClose: false,
      content: `<p>${tr("hermanos-de-sangre.UI.CuantosPuntosDeDanoCancelas1")}</p><input type="number" name="n" value="${max}" min="1" max="${max}">`,
      buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.CancelarDano"), default: true, callback: (e, b) => Math.clamp(Number(b.form.elements.n.value) || 1, 1, max) }]
    });
    if (!Number.isFinite(n)) return;
    gasto = n; cancelar = n;
    const nuevo = Math.min(8, d.despues + n);
    await actor.update({ "system.salud.value": nuevo, "system.drama.value": drama - n });
    d.despues = nuevo;
    d.nota = tr("hermanos-de-sangre.UI.NoEsTanGraveComoParece2", { n, p: n > 1 ? "s" : "", n2: n });
  }
  d.drama = true;
  await actualizarTarjeta(message, d);
}
