import { SYS, MANIOBRAS, MOD_TERRENO, MOD_TRAFICO, MOD_VISIBILIDAD_V, MOD_CLIMA, REPARAR, areaExplosion } from "../config.mjs";
import { rls } from "../dice/rls.mjs";
import { lanzar, valorDano, mitadArriba, hablante, obtenerActor, obtenerActorSync, caraDado } from "../dice/motor.mjs";
import { tarjetaDano } from "../dice/dano.mjs";
import { DialogV2, datosForm, aviso, html } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

export function pilotoDe(veh) {
  return obtenerActorSync(veh.system.piloto) ?? game.user.character ?? null;
}

function velDe(veh, piloto) {
  return veh.system.velEf + (piloto?.system?.claves?.has("conductorExperto") || piloto?.system?.claves?.has("sacarMaximo") ? 1 : 0);
}
function estDe(veh, piloto) {
  return veh.system.est + (piloto?.system?.claves?.has("conduccionCombate") ? 1 : 0);
}

const select = (name, opts) => `<select name="${name}">${Object.entries(opts).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>`;

/** Maniobras de persecución con vehículos (Operar vs. Operar ± diferencias de Velocidad o Estructura). */
export async function maniobra(veh, id, { rival = null, onResultado = null } = {}) {
  const m = MANIOBRAS[id];
  const piloto = pilotoDe(veh);
  if (!piloto) return aviso(tr("hermanos-de-sangre.UI.AsignaUnPilotoAlVehiculoArrastra"), "warn");
  rival ??= [...game.user.targets].map(t => t.actor).find(a => a?.type === "vehiculo") ?? null;
  const pilRival = rival ? obtenerActorSync(rival.system.piloto) : null;
  const tierra = veh.system.tipo === "terrestre";
  const f = await DialogV2().wait({
    window: { title: `${m.label} · ${veh.name}`, icon: "fa-solid fa-car-side" }, classes: ["hds", "hds-dialogo", `tema-${veh.tema}`], position: { width: 460 }, rejectClose: false,
    content: `<p class="hds-nota-dialogo">${m.desc}${m.corta ? tr("hermanos-de-sangre.UI.SoloADistanciaCorta") : ""}</p>
      <div class="hds-rejilla2">
        <label>${tr("hermanos-de-sangre.UI.VehiculoRival")} <input type="text" disabled value="${html(rival?.name ?? "— marca uno como objetivo —")}"></label>
        <label>${tr("hermanos-de-sangre.UI.OperarDelPilotoRival")} <input type="number" name="opRival" value="${pilRival?.system.valorCapacidad?.("operar") ?? 1}" min="0" max="6"></label>
        ${m.comp ? `<label>${m.comp === "vel" ? "Velocidad" : "Estructura"} rival <input type="number" name="compRival" value="${rival ? (m.comp === "vel" ? rival.system.velEf : rival.system.est) : 2}" min="0" max="12"></label>` : ""}
        ${tierra ? `<label>${tr("hermanos-de-sangre.UI.TerrenoModTerreno", { MOD_TERRENO: select("terreno", MOD_TERRENO) })}</label><label>${tr("hermanos-de-sangre.UI.TraficoModTrafico", { MOD_TRAFICO: select("trafico", MOD_TRAFICO) })}</label>` : ""}
        <label>${tr("hermanos-de-sangre.UI.VisibilidadModVisibilidadV", { MOD_VISIBILIDAD_V: select("vis", MOD_VISIBILIDAD_V) })}</label>
        <label>${tr("hermanos-de-sangre.UI.CondicionesModClima", { MOD_CLIMA: select("clima", MOD_CLIMA) })}</label>
      </div>`,
    buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Continuar"), default: true, callback: (e, b) => datosForm(b.form) }]
  });
  if (!f || f === "ok") return;
  const propio = m.comp === "vel" ? velDe(veh, piloto) : m.comp === "est" ? estDe(veh, piloto) : 0;
  const compRival = Number(f.compRival) || 0;
  let dif = 12 + (Number(f.opRival) || 0);
  const partes = [tr("hermanos-de-sangre.UI.N12OperarRivalP", { p: Number(f.opRival) || 0 })];
  if (m.comp) {
    const diff = compRival - propio;
    dif += diff;
    partes.push(`${m.comp === "vel" ? "Velocidad" : "Estructura"} ${compRival} vs. ${propio} (${diff >= 0 ? "+" : ""}${diff})`);
  }
  if (id === "fijar" && rival?.system.contramedidas) { dif += 2; partes.push(tr("hermanos-de-sangre.UI.Contramedidas2")); }
  let terr = Math.max(0, (Number(f.terreno) || 0) - veh.system.terrenoReduce);
  for (const [k, l] of [["trafico", tr("hermanos-de-sangre.UI.Trafico")], ["vis", "Visibilidad"], ["clima", "Condiciones"]]) { const v = Number(f[k]) || 0; if (v) { dif += v; partes.push(`${l} +${v}`); } }
  if (terr) { dif += terr; partes.push(tr("hermanos-de-sangre.UI.TerrenoTerr", { terr })); }
  const r = await rls(piloto, { capacidad: "operar", dificultad: dif, titulo: `${m.label} · ${veh.name}`, objetivos: [], nota: partes.join(" · ") });
  if (!r) return;
  if (id === "empujar") await danoEmpujar(veh, rival, piloto);
  onResultado?.(r);
  return r;
}

async function danoEmpujar(veh, rival, piloto) {
  const lista = [veh, rival].filter(Boolean);
  for (const v of lista) {
    const otro = v === veh ? rival : veh;
    const n = 1 + (otro && v.system.est < otro.system.est ? 1 : 0);
    const { dados } = await lanzar(n);
    const val = mitadArriba(valorDano(dados).valor);
    await v.recibirDano(val, { fuente: "Empujar (colisión)" });
  }
}

/** Accidente: vehículo y ocupantes sufren Velocidad +1 dados (los ocupantes sin el Blindaje del vehículo). */
export async function accidente(veh) {
  const piloto = pilotoDe(veh);
  const v = await DialogV2().wait({
    window: { title: tr("hermanos-de-sangre.UI.AccidenteName", { name: veh.name }) }, classes: ["hds", "hds-dialogo", `tema-${veh.tema}`], rejectClose: false,
    content: `<label>${tr("hermanos-de-sangre.UI.VelocidadEnElMomentoDelAccidente")} <input type="number" name="v" value="${veh.system.velActual ?? veh.system.velEf}" min="0" max="6"></label>
      <label>${tr("hermanos-de-sangre.UI.TipoP", { p: select("tipo", { vuelco: tr("hermanos-de-sangre.UI.VuelcoOSalidaDeLaVia"), choque: tr("hermanos-de-sangre.UI.ColisionConOtroVehiculoSumaDe") }) })}</label>
      <label>${tr("hermanos-de-sangre.UI.VelocidadDelOtroVehiculoColision")} <input type="number" name="v2" value="0" min="0" max="6"></label>`,
    buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.CalcularDano"), default: true, callback: (e, b) => datosForm(b.form) }]
  });
  if (!v || v === "ok") return;
  const n = v.tipo === "choque" ? (Number(v.v) || 0) + (Number(v.v2) || 0) : (Number(v.v) || 0) + 1;
  const contencion = piloto?.system?.claves?.has("contencion");
  const ocupantes = [veh.system.piloto, ...veh.system.ocupantes].filter(Boolean).map(u => ({ uuid: u, nombre: obtenerActorSync(u)?.name ?? tr("hermanos-de-sangre.UI.Ocupante") }));
  await postDano(veh, tr("hermanos-de-sangre.UI.AccidenteName2", { name: veh.name }), n, [{ uuid: veh.uuid, nombre: veh.name }, ...ocupantes], { mitad: contencion, nota: contencion ? tr("hermanos-de-sangre.UI.ContencionElPilotoYSusPasajeros") : tr("hermanos-de-sangre.UI.LosOcupantesNoSeBeneficianDel") });
}

export async function atropellar(veh) {
  const objetivos = [...game.user.targets].map(t => ({ uuid: t.document.uuid, nombre: t.name }));
  await postDano(veh, tr("hermanos-de-sangre.UI.AtropelloName", { name: veh.name }), veh.system.est, objetivos, { ignorarBlindaje: true, nota: tr("hermanos-de-sangre.UI.ElBlindajeNoReduceElDano") });
}

export async function saltar(veh) {
  const quien = game.user.character ?? canvas.tokens?.controlled[0]?.actor;
  if (!quien) return aviso(tr("hermanos-de-sangre.UI.AsignaTuPersonajeOSeleccionaSu"), "warn");
  const vel = veh.system.velActual ?? veh.system.velEf;
  const r = await rls(quien, { capacidad: "moverse", dificultad: 12 + vel, titulo: tr("hermanos-de-sangre.UI.SaltarDeName", { name: veh.name }), objetivos: [], nota: tr("hermanos-de-sangre.UI.SiFallaVelDAguaO", { vel }) });
  if (r && !r.exito) await postDano(veh, tr("hermanos-de-sangre.UI.SaltoDeName", { name: veh.name }), Math.max(1, vel), [{ uuid: quien.uuid, nombre: quien.name }]);
}

async function postDano(veh, nombre, n, objetivos, { mitad = false, ignorarBlindaje = false, nota = "" } = {}) {
  const { roll, dados } = await lanzar(n, { mostrar: false });
  const v = valorDano(dados);
  const d = {
    tipo: "dano", v: 1, actor: veh.uuid, tema: veh.tema, nombre, img: veh.img, dados, n, desglose: [{ label: nombre, d: n }],
    mitad: false, explosivo: false, ignorarBlindaje, estados: [], narrativos: nota ? [nota] : [], objetivos, aplicados: {},
    bruto: v.valor, grupo: v.grupo, valor: mitad ? mitadArriba(v.valor) : v.valor, efectosTxt: []
  };
  return ChatMessage.create({ speaker: hablante(veh), content: await tarjetaDano(d), rolls: [roll], flags: { [SYS]: d } });
}

/** Reparar (Construir según el peor estado) y modificar. */
export async function taller(veh, accion) {
  const mec = game.user.character ?? canvas.tokens?.controlled[0]?.actor;
  if (!mec) return aviso(tr("hermanos-de-sangre.UI.AsignaTuPersonajeOSeleccionaSu"), "warn");
  const s = veh.system;
  if (accion === "reparar") {
    if (!s.marcadas) return aviso(tr("hermanos-de-sangre.UI.NameNoTieneDanos", { name: veh.name }), "info");
    const peor = s.estado === "destruido" ? null : s.estado === "inmovilizado" ? "inmovilizado" : s.estado === "grave" ? "grave" : s.estado === "leve" ? "leve" : "sin";
    if (!peor) return aviso(tr("hermanos-de-sangre.UI.UnVehiculoDestruidoNoSePuede"), "warn");
    const sinMarc = Math.min(s.marcadas, s.casillasSin);
    const horas = sinMarc * 1 + (s.marcadas > s.casillasSin ? 2 : 0) + (s.marcadas > s.casillasSin + 1 ? 4 : 0) + (s.marcadas > s.casillasSin + 2 ? 8 : 0);
    const mecanico = mec.system.claves?.has("mecanicoExperto");
    const r = await rls(mec, { capacidad: "construir", dificultad: REPARAR[peor].dif - (mecanico ? 2 : 0), titulo: tr("hermanos-de-sangre.UI.RepararName", { name: veh.name }), objetivos: [], nota: tr("hermanos-de-sangre.UI.HorasHorasYRepuestosAdecuadosP", { horas: mecanico ? Math.ceil(horas / 2) : horas, p: mecanico ? tr("hermanos-de-sangre.UI.MecanicoExperto") : "" }) });
    if (!r) return;
    if (r.exito) await veh.update({ "system.estructura.value": s.estructura.max });
    else if (r.clase === "parcial") await veh.update({ "system.estructura.value": s.estructura.value + Math.ceil(s.marcadas / 2), "system.mejoras.chapuza": true });
  } else if (accion === "blindar") {
    const r = await rls(mec, { capacidad: "construir", dificultad: 12, titulo: tr("hermanos-de-sangre.UI.BlindarName", { name: veh.name }), objetivos: [] });
    if (!r || !(r.exito || r.clase === "parcial")) return;
    const op = await DialogV2().wait({
      window: { title: tr("hermanos-de-sangre.UI.BlindarElVehiculo") }, classes: ["hds", "hds-dialogo"], rejectClose: false,
      content: `<label class="hds-opcion"><input type="radio" name="op" value="2" checked> ${tr("hermanos-de-sangre.UI.N2Blindaje")}</label><label class="hds-opcion"><input type="radio" name="op" value="3"> ${tr("hermanos-de-sangre.UI.N3BlindajeY1Velocidad")}</label>`,
      buttons: [{ action: "ok", label: tr("hermanos-de-sangre.UI.Aplicar"), default: true, callback: (e, b) => b.form.elements.op.value }]
    });
    if (!op) return;
    await veh.update({ "system.mejoras.blindaje": s.mejoras.blindaje + Number(op), "system.mejoras.potencia": s.mejoras.potencia - (op === "3" ? 1 : 0), "system.mejoras.chapuza": r.clase === "parcial" });
  } else if (accion === "potencia") {
    const r = await rls(mec, { capacidad: "construir", dificultad: 14, titulo: tr("hermanos-de-sangre.UI.MasPotenciaName", { name: veh.name }), objetivos: [] });
    if (r && (r.exito || r.clase === "parcial")) await veh.update({ "system.mejoras.potencia": s.mejoras.potencia + 1, "system.mejoras.chapuza": r.clase === "parcial" });
  }
}
