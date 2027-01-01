import { modosMensaje, aplicarModo } from "../compat.mjs";
import {
  SYS, CAPACIDADES, ENFRENTADA, ALCANCES, COBERTURAS, VISIBILIDAD, MOV_TIRADOR, TAMANOS, LOCALIZACIONES,
  ARMAS_DOS_MANOS, etiquetaDificultad, GRADOS
} from "../config.mjs";
import { reglaActiva, nombreRegla, ambientacionDe, amb } from "../ambientaciones.mjs";
import { lanzar, resolver, probabilidad, caraDado, fmt, hablante } from "./motor.mjs";
import { renderizar, datosForm, DialogV2, raizDialogo, aviso, html } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

export const TEMA_A_AMB = { expediente: "base", kowloon: "hardboiled", irezumi: "yakuza" };

/* -------------------------------------------------------------------------- */
/*  Contexto                                                                   */
/* -------------------------------------------------------------------------- */

function objetivosActuales() {
  return [...game.user.targets].map(t => ({ uuid: t.document.uuid, nombre: t.name, actor: t.actor, img: t.document.texture?.src }));
}

function tipoAtaque(arma) {
  if (!arma || arma.type !== "arma") return null;
  return arma.system.familia === "cac" ? "cac" : arma.system.familia === "explosivo" ? "explosivo" : "distancia";
}

/** Modificadores automáticos aplicables (el jugador puede desmarcarlos en el diálogo). */
function modificadoresAuto(actor, capacidad, arma, ataque, opts = {}) {
  const s = actor.system;
  const mods = [];
  const add = (id, label, tipo, valor, activo = true, nota = "") => mods.push({ id, label, tipo, valor, activo, nota });
  if (s.difHeridas) add("heridas", s.salud.estado.label, "dif", s.difHeridas);
  const st = id => actor.statuses?.has(id);
  if (st("aturdido")) add("aturdido", "Aturdido", "dif", 2);
  if (st("cegado")) add("cegado", "Cegado", "dif", 2, ["detectar", "disparar", "luchar", "operar", "moverse"].includes(capacidad), "si necesitas la vista");
  if (st("desjarretado") && capacidad === "moverse") add("desjarretado", "Desjarretado", "dif", 2);
  if (st("tullido")) add("tullido", "Tullido", "dif", 2, !!(arma && ARMAS_DOS_MANOS.includes(arma.system.tipo)), "si necesitas ambos brazos");
  if (s.impulso > 0) add("impulso", `Impulso de moral ×${s.impulso}`, "dif", -s.impulso);
  if (s.bonoProximo) add("bonoProximo", "Bonificación pendiente", "rls", s.bonoProximo);
  if (reglaActiva("estres") && actor.type === "personaje") {
    const e = s.estres.estado;
    if (e.pen && !opts.sinEstres) add("estres", `Estrés: ${e.label}`, "rls", -e.pen);
    for (const p of actor.items.filter(i => i.type === "patologia" && i.system.episodio)) {
      const g = GRADOS[p.system.grado];
      add(`pat-${p.id}`, `Episodio: ${p.name}`, "rls", -g.pen);
    }
    if (s.psique.sedado) add("sedado", "Tranquilizantes", "rls", -1, ["operar", "disparar", "moverse", "luchar"].includes(capacidad), "si requiere atención y coordinación");
    if (s.psique.abstinencia) add("abstinencia", "Abstinencia", "rls", -2);
    if (s.psique.medicado) add("medicado", "Medicación", "rls", -1, ["persuadir", "conocer", "hackear", "detectar"].includes(capacidad), "actividad social o mental");
  }
  if (ataque && s.furia) add("furia", "Furia", "rls", 2);
  const claves = s.claves ?? new Set();
  if (arma?.system.esCorta && claves.has("pistolero")) add("pistolero", "Pistolero", "rls", 1);
  if (arma && arma.system.listaEtiquetas?.includes("espada-japonesa") && claves.has("caminoEspada")) add("caminoEspada", "El camino de la espada", "rls", 1);
  // Situacionales de las Habilidades Especiales (condicionales: desmarcadas por defecto)
  for (const h of actor.items.filter(i => i.type === "habilidad")) {
    for (const [n, sit] of (h.system.situacionales ?? []).entries()) {
      const caps = sit.capacidades.split(",").map(x => x.trim()).filter(Boolean);
      if (caps.length && !caps.includes(capacidad)) continue;
      add(`sit-${h.id}-${n}`, h.name, sit.tipo, sit.valor, false, sit.condicion);
    }
  }
  return mods;
}

export function construirContexto(actor, opts = {}) {
  const arma = opts.arma ?? null;
  const ataque = tipoAtaque(arma);
  const capacidad = opts.capacidad ?? (arma ? arma.system.capacidad : "esforzarse");
  const objetivos = opts.objetivos ?? objetivosActuales();
  const rivalActor = objetivos[0]?.actor;
  const capRival = opts.capRival ?? (ataque === "cac" ? "luchar" : ataque ? null : ENFRENTADA[capacidad]);
  const rival = rivalActor && capRival && rivalActor.system?.valorCapacidad ? { cap: capRival, valor: rivalActor.system.valorCapacidad(capRival), nombre: rivalActor.name } : null;
  const s = actor.system;
  const claves = s.claves ?? new Set();
  const ambId = ambientacionDe(actor);
  const armasCortas = actor.items.filter(i => i.type === "arma" && i.system.esCorta && i.system.equipada && i.id !== arma?.id);
  const objetivoCobertura = rivalActor?.system?.claves?.has?.("aprovecharCobertura");
  const ctx = {
    actor, arma, ataque, capacidad, objetivos, rival, opts,
    titulo: opts.titulo ?? (arma ? arma.name : CAPACIDADES[capacidad]?.label ?? capacidad),
    tema: amb(ambId).tema,
    capValor: k => s.valorCapacidad(k),
    mods: modificadoresAuto(actor, capacidad, arma, !!ataque, opts),
    reglas: {
      rafagaSA: reglaActiva("rafagaSA") && ataque === "distancia" && arma?.system.modos.sa,
      multiCaC: reglaActiva("multiCaC") && ataque === "cac",
      dosArmas: reglaActiva("dosArmas") && arma?.system.esCorta && armasCortas.length > 0,
      recargaTeatral: reglaActiva("recargaTeatral") && arma?.system.tipo === "escopeta",
      fueraDeCamara: reglaActiva("fueraDeCamara")
    },
    armasCortas, claves, objetivoCobertura,
    maxApuntar: claves.has("paciencia") ? 5 : 3
  };
  ctx.difInicial = opts.dificultad ?? (rival ? 12 + rival.valor : 12);
  ctx.modoDif = opts.dificultad != null ? "fija" : rival ? "enfrentada" : "fija";
  return ctx;
}

/* -------------------------------------------------------------------------- */
/*  Cálculo                                                                    */
/* -------------------------------------------------------------------------- */

/** Calcula Dificultad, bono, filas y extras a partir del contexto y del formulario. */
export function calcular(ctx, f = {}) {
  const desglose = [];
  const a = ctx.arma?.system;
  const cap = f.capacidad ?? ctx.capacidad;
  const capValor = ctx.capValor(cap);
  const res = { capacidad: cap, capValor, desglose, filas: 1, danoExtra: [], efectosGratis: [], efectosLocal: [], municion: 0, avisos: [], apuntar: 0 };
  const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

  // Dificultad base
  let dif;
  const modo = f.modoDif ?? ctx.modoDif;
  if (ctx.ataque === "distancia" || (ctx.ataque === "explosivo" && f.alcance)) {
    const al = ALCANCES[f.alcance ?? a.ae ?? "corto"] ?? ALCANCES.corto;
    dif = al.dif;
    desglose.push({ label: tr("hermanos-de-sangre.UI.AlcanceLabel", { label: al.label }), valor: dif, base: true });
    let reduccion = 0;
    if (a.accesorios.holografica) { reduccion += 1; desglose.push({ label: tr("hermanos-de-sangre.UI.MiraHolografica"), valor: -1 }); }
    if (a.accesorios.laser) { reduccion += 1; desglose.push({ label: tr("hermanos-de-sangre.UI.PunteroLaser"), valor: -1 }); }
    const apuntar = Math.min(num(f.apuntar), ctx.maxApuntar);
    if (apuntar > 0 && a.accesorios.mira) { reduccion += a.accesorios.mira; desglose.push({ label: tr("hermanos-de-sangre.UI.MiraTelescopicaMira", { mira: a.accesorios.mira }), valor: -a.accesorios.mira }); }
    dif -= reduccion;
    const cob = num(f.cobertura);
    if (cob) {
      desglose.push({ label: COBERTURAS[cob], valor: cob });
      dif += cob;
      if (ctx.objetivoCobertura) { desglose.push({ label: tr("hermanos-de-sangre.UI.AprovecharLaCoberturaBlanco"), valor: 2 }); dif += 2; }
    }
    if (f.movObjetivo) { dif += 1; desglose.push({ label: tr("hermanos-de-sangre.UI.ObjetivoEnMovimiento"), valor: 1 }); }
    const mt = num(f.movTirador);
    if (mt) { dif += mt; desglose.push({ label: MOV_TIRADOR[mt], valor: mt }); }
    let vis = num(f.visibilidad);
    if (vis && a.accesorios.nocturna) { desglose.push({ label: tr("hermanos-de-sangre.UI.VisionNocturna"), valor: 0 }); vis = 0; }
    if (vis && a.accesorios.linterna && (f.alcance === "corto" || f.alcance === "bocajarro")) vis = 0;
    if (vis) { dif += vis; desglose.push({ label: VISIBILIDAD[vis], valor: vis }); }
    const tam = num(f.tamano);
    if (tam) { dif += tam; desglose.push({ label: TAMANOS[tam], valor: tam }); }
    const autoModo = f.modo === "r3" || f.modo === "rociada" || f.modo === "zona";
    if (f.localizacion && !autoModo) {
      dif += 2; desglose.push({ label: tr("hermanos-de-sangre.UI.DisparoLocalizadoLabel", { label: LOCALIZACIONES[f.localizacion].label }), valor: 2 });
      res.efectosLocal = LOCALIZACIONES[f.localizacion].efectos;
    }
    if (apuntar > 0 && !autoModo) {
      let red = apuntar + (a.accesorios.agarre ? 1 : 0);
      red = Math.min(red, Math.max(0, dif - 10));
      if (red) { dif -= red; desglose.push({ label: tr("hermanos-de-sangre.UI.ApuntarApuntarAsaltoSP", { apuntar, p: a.accesorios.agarre ? " + agarre" : "" }), valor: -red }); }
      res.apuntar = apuntar;
    }
    // Modos de disparo
    if (f.modo === "r3") { res.danoExtra.push({ label: tr("hermanos-de-sangre.UI.RafagaDeTres"), d: 1 }); res.municion = 3; }
    else if (f.modo === "rociada") {
      dif -= 1; desglose.push({ label: tr("hermanos-de-sangre.UI.Rociada"), valor: -1 });
      const extra = Math.min(4, Math.floor(num(f.balasExtra) / 5));
      res.danoExtra.push({ label: tr("hermanos-de-sangre.UI.RociadaPBalas", { p: 5 + extra * 5 }), d: 1 + extra });
      res.municion = 5 + extra * 5;
    } else if (f.modo === "zona") {
      const n = Math.max(1, Math.min(num(f.blancos, 1), 10));
      res.filas = n;
      res.zona = true;
      res.municion = n * (f.zonaDoble ? 10 : 5);
      if (f.zonaDoble) res.danoExtra.push({ label: tr("hermanos-de-sangre.UI.ZonaMortalDoble"), d: 1 });
    } else {
      const disparos = ctx.reglas.rafagaSA ? Math.max(1, Math.min(num(f.disparos, 1), Math.max(1, capValor))) : 1;
      res.filas = disparos;
      res.municion = disparos;
    }
    if (f.vehiculoMov) { dif += 2; desglose.push({ label: tr("hermanos-de-sangre.UI.DesdeVehiculoEnMovimiento"), valor: 2 }); }
  } else if (ctx.ataque === "cac") {
    if (modo === "sorpresa") { dif = 10; desglose.push({ label: tr("hermanos-de-sangre.UI.BlancoDesprevenido"), valor: 10, base: true }); }
    else {
      const rv = num(f.rival, ctx.rival?.valor ?? 0);
      dif = 12 + rv; desglose.push({ label: tr("hermanos-de-sangre.UI.N12LucharDelRivalRv", { rv }), valor: dif, base: true });
    }
    if (f.localizacion) { dif += 2; desglose.push({ label: tr("hermanos-de-sangre.UI.ImpactoLocalizadoLabel", { label: LOCALIZACIONES[f.localizacion].label }), valor: 2 }); res.efectosLocal = LOCALIZACIONES[f.localizacion].efectos; }
    if (ctx.reglas.multiCaC) res.filas = Math.max(1, Math.min(num(f.ataques, 1), Math.ceil(capValor / 2) || 1));
  } else {
    if (modo === "enfrentada") {
      const rv = num(f.rival, ctx.rival?.valor ?? 0);
      dif = 12 + rv; desglose.push({ label: tr("hermanos-de-sangre.UI.Enfrentada12Rv", { rv }), valor: dif, base: true });
    } else { dif = num(f.dif, ctx.difInicial); desglose.push({ label: etiquetaDificultad(dif), valor: dif, base: true }); }
  }

  // Ataque sigiloso y Habilidades
  if (ctx.ataque && f.sigilo && ctx.claves.has("matarEnSilencio")) res.efectosGratis.push({ id: "puntoVital", label: tr("hermanos-de-sangre.UI.MatarEnSilencio") });
  if (ctx.ataque === "distancia" && a?.esFuego && ctx.claves.has("tiradorLetal")) res.efectosGratis.push({ id: "puntoVital", label: tr("hermanos-de-sangre.UI.TiradorLetal") });
  if (a?.esCorta && ctx.claves.has("pistolero")) res.danoExtra.push({ label: tr("hermanos-de-sangre.UI.Pistolero"), d: 1 });
  if (a?.listaEtiquetas?.includes("espada-japonesa") && ctx.claves.has("caminoEspada")) res.danoExtra.push({ label: tr("hermanos-de-sangre.UI.ElCaminoDeLaEspada"), d: 1 });
  if (ctx.reglas.dosArmas && f.segundaArma) {
    const otra = ctx.actor.items.get(f.segundaArma);
    if (otra) { res.danoExtra.push({ label: `${nombreRegla("dosArmas")}: ${otra.name}`, d: 2 }); res.segundaArma = otra; res.danoBaseAlt = otra.system.danoTotal; }
  }
  if (ctx.reglas.recargaTeatral && (f.cargaTeatral || a?.cargaTeatral)) res.danoExtra.push({ label: nombreRegla("recargaTeatral"), d: 1 });

  // Modificadores automáticos
  let bono = 0;
  for (const m of ctx.mods) {
    const activo = f[`auto-${m.id}`] ?? m.activo;
    if (!activo) continue;
    if (m.tipo === "dif") { dif += m.valor; desglose.push({ label: m.label, valor: m.valor }); }
    else { bono += m.valor; desglose.push({ label: m.label, valor: m.valor, rls: true }); }
  }
  const ayudantes = num(f.ayudantes);
  if (ayudantes) { dif -= ayudantes; desglose.push({ label: tr("hermanos-de-sangre.UI.CooperarAyudantes", { ayudantes }), valor: -ayudantes }); }
  const difLibre = num(f.difLibre);
  if (difLibre) { dif += difLibre; desglose.push({ label: tr("hermanos-de-sangre.UI.OtrosDificultad"), valor: difLibre }); }
  const bonoLibre = num(f.bonoLibre);
  if (bonoLibre) { bono += bonoLibre; desglose.push({ label: tr("hermanos-de-sangre.UI.OtrosTirada"), valor: bonoLibre, rls: true }); }

  res.dif = dif;
  res.bono = bono;
  res.apoyo = !!f.apoyo;
  res.prob = probabilidad(capValor + bono, dif);
  if (res.filas > 1) res.probs = Array.from({ length: res.filas }, (_, i) => probabilidad(capValor + bono, dif + i));
  if (dif < 3) res.avisos.push(tr("hermanos-de-sangre.UI.DificultadMenorQue3ExitoAutomatico"));
  if (dif > 23) res.avisos.push(tr("hermanos-de-sangre.UI.DificultadMayorQue23FracasoAutomatico"));
  if (a?.usaMunicion && !ctx.reglas.fueraDeCamara && res.municion > a.cap.valor && ctx.ataque === "distancia") res.avisos.push(tr("hermanos-de-sangre.UI.MunicionInsuficienteValorMax", { valor: a.cap.valor, max: a.cap.max }));
  return res;
}

/* -------------------------------------------------------------------------- */
/*  Diálogo                                                                    */
/* -------------------------------------------------------------------------- */

async function dialogo(ctx) {
  const a = ctx.arma?.system;
  const aeOrden = a?.ae ? ALCANCES[a.ae].orden : 4;
  const datos = {
    ...ctx,
    capacidades: Object.entries(CAPACIDADES).map(([k, v]) => ({ k, label: v.label, valor: ctx.capValor(k), sel: k === ctx.capacidad })),
    alcances: Object.entries(ALCANCES).map(([k, v]) => ({ k, label: `${v.label} (${v.dif}) · ${v.dist}`, fuera: v.orden > aeOrden, sel: k === (a?.ae ?? "corto") })),
    coberturas: COBERTURAS, visibilidades: VISIBILIDAD, movTirador: MOV_TIRADOR, tamanos: TAMANOS,
    localizaciones: Object.entries(LOCALIZACIONES).map(([k, v]) => ({ k, label: v.label })),
    modos: a ? [
      a.modos.sa ? { k: "sa", label: tr("hermanos-de-sangre.UI.Semiautomatico") } : null,
      a.modos.r3 ? { k: "r3", label: tr("hermanos-de-sangre.UI.RafagaDeTres1d3Balas") } : null,
      a.modos.fa ? { k: "rociada", label: tr("hermanos-de-sangre.UI.FuegoAutomaticoRociada11d") } : null,
      a.modos.fa ? { k: "zona", label: tr("hermanos-de-sangre.UI.FuegoAutomaticoZonaMortal") } : null
    ].filter(Boolean) : [],
    apuntarActual: ctx.actor.system.apuntar ?? 0,
    dificultades: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(v => ({ v, label: `${v} · ${etiquetaDificultad(v)}`, sel: v === ctx.difInicial })),
    nombres: { rafagaSA: nombreRegla("rafagaSA"), multiCaC: nombreRegla("multiCaC"), dosArmas: nombreRegla("dosArmas"), recargaTeatral: nombreRegla("recargaTeatral") },
    maxDisparos: Math.max(1, ctx.capValor("disparar")),
    maxAtaques: Math.max(1, Math.ceil(ctx.capValor("luchar") / 2)),
    sigiloso: ctx.claves.has("matarEnSilencio"),
    objetivosTxt: ctx.objetivos.map(o => o.nombre).join(", "),
    modosRoll: modosMensaje()
  };
  const content = await renderizar("dialogs/rls.hbs", datos);
  return DialogV2().wait({
    window: { title: tr("hermanos-de-sangre.UI.ResolverLaSituacionTitulo", { titulo: ctx.titulo }), icon: "fa-solid fa-dice" },
    classes: ["hds", "hds-dialogo", `tema-${ctx.tema}`],
    position: { width: 560 },
    content,
    rejectClose: false,
    buttons: [
      { action: "tirar", label: tr("hermanos-de-sangre.UI.Resolver"), icon: "fa-solid fa-dice-d6", default: true, callback: (ev, btn) => datosForm(btn.form) },
      { action: "cancelar", label: tr("hermanos-de-sangre.UI.Cancelar"), icon: "fa-solid fa-xmark" }
    ],
    render: (event, arg2) => {
      const root = raizDialogo(event, arg2);
      const form = root?.querySelector("form") ?? root;
      if (!form) return;
      const refrescar = () => {
        const f = datosForm(form.tagName === "FORM" ? form : form.closest("form") ?? form);
        const r = calcular(ctx, f);
        const out = form.querySelector(".hds-resumen");
        if (out) {
          out.querySelector(".r-dif").textContent = r.dif;
          out.querySelector(".r-mod").textContent = fmt(r.capValor + r.bono);
          out.querySelector(".r-prob").textContent = r.probs ? r.probs.map(p => `${p}%`).join(" · ") : `${r.prob}%`;
          out.querySelector(".r-desglose").innerHTML = r.desglose.map(d => `<li class="${d.base ? "base" : ""}${d.rls ? " rls" : ""}"><span>${html(d.label)}</span><b>${d.base ? d.valor : fmt(d.valor)}</b></li>`).join("");
          out.querySelector(".r-avisos").innerHTML = r.avisos.map(t => `<p>${html(t)}</p>`).join("");
        }
        form.querySelectorAll("[data-modo-dif]").forEach(el => el.hidden = el.dataset.modoDif !== (f.modoDif ?? ctx.modoDif));
        form.querySelectorAll("[data-solo-modo]").forEach(el => { el.hidden = !el.dataset.soloModo.split(" ").includes(f.modo ?? "sa"); });
      };
      form.addEventListener("input", refrescar);
      form.addEventListener("change", refrescar);
      refrescar();
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Ejecución                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Resolver la Situación. Devuelve el resumen de la tirada (o null si se cancela).
 * opts: capacidad, arma, dificultad, titulo, rapido (sin diálogo), objetivos, alcance, callback
 */
export async function rls(actor, opts = {}) {
  if (!actor) return null;
  const ctx = construirContexto(actor, opts);
  let f;
  if (opts.rapido) f = { capacidad: ctx.capacidad, dif: ctx.difInicial, modoDif: ctx.modoDif, alcance: opts.alcance ?? ctx.arma?.system.ae, modo: "sa", ...(opts.form ?? {}) };
  else {
    f = await dialogo(ctx);
    if (!f || f === "cancelar") return null;
  }
  const r = calcular(ctx, f);
  const a = ctx.arma;

  // Munición
  if (a?.system.usaMunicion && ctx.ataque === "distancia" && !ctx.reglas.fueraDeCamara) {
    if (a.system.cap.valor <= 0) { aviso(tr("hermanos-de-sangre.UI.NameSinMunicionRecargaPrimero", { name: a.name }), "warn"); return null; }
    if (r.municion > a.system.cap.valor) {
      // Dispara lo que quede (en disparos sueltos se recortan las filas)
      if (!r.zona && f.modo !== "rociada" && f.modo !== "r3") r.filas = a.system.cap.valor;
      else { aviso(tr("hermanos-de-sangre.UI.NameMunicionInsuficienteValor", { name: a.name, valor: a.system.cap.valor }), "warn"); return null; }
      r.municion = Math.min(r.municion, a.system.cap.valor);
    }
  }

  const { roll, dados } = await lanzar(3 * r.filas, { mostrar: false });
  const filas = [];
  for (let i = 0; i < r.filas; i++) {
    const d = dados.slice(i * 3, i * 3 + 3);
    const dif = r.dif + i;
    const res = resolver(d, r.capValor, r.bono, dif);
    const obj = r.zona ? ctx.objetivos[i] : null;
    filas.push({ dados: d, dif, ...res, efectos: res.seises + (res.exito && r.apoyo ? 1 : 0), objetivo: obj ? { uuid: obj.uuid, nombre: obj.nombre } : null, danoHecho: false, efectosUsados: false });
  }

  // Consumos
  const upd = {};
  if (actor.system.impulso && (f["auto-impulso"] ?? true)) upd["system.impulso"] = 0;
  if (actor.system.bonoProximo && (f["auto-bonoProximo"] ?? true)) upd["system.bonoProximo"] = 0;
  if (ctx.ataque) {
    if (actor.system.furia && (f["auto-furia"] ?? true)) upd["system.furia"] = false;
    if (actor.system.apuntar) upd["system.apuntar"] = 0;
  }
  if (Object.keys(upd).length) await actor.update(upd);
  if (ctx.ataque && actor.statuses?.has("apuntando")) await actor.toggleStatusEffect("apuntando", { active: false });
  if (a) {
    const ia = {};
    if (a.system.usaMunicion && !ctx.reglas.fueraDeCamara && ctx.ataque === "distancia") ia["system.cap.valor"] = Math.max(0, a.system.cap.valor - r.municion);
    if (a.system.cargaTeatral) ia["system.cargaTeatral"] = false;
    if (["granada", "arrojadiza"].includes(a.system.tipo) && a.system.cantidad > 0 && !a.system.usaMunicion) ia["system.cantidad"] = a.system.cantidad - 1;
    if (Object.keys(ia).length) await a.update(ia);
  }

  // Episodios (A la deriva): dobles o simples unos
  const episodios = [];
  if (reglaActiva("estres")) {
    for (const p of actor.items.filter(i => i.type === "patologia" && !i.system.episodio)) {
      const g = p.system.grado;
      const unos = filas.reduce((m, fi) => Math.max(m, fi.dados.filter(x => x === 1).length), 0);
      if ((g === "moderado" && unos >= 2) || (g === "agudo" && unos >= 1)) episodios.push({ id: p.id, nombre: p.name });
    }
  }

  const ataque = a && ctx.ataque ? {
    armaId: a.id, nombre: a.name, img: a.img,
    dano: Math.max(a.system.danoTotal, r.danoBaseAlt ?? 0),
    extras: r.danoExtra,
    efectos: [...new Set([...(a.system.efectos ?? []), ...r.efectosLocal])],
    gratis: r.efectosGratis,
    mitad: a.system.desarmado && !ctx.claves.has("artesMarciales"),
    explosivo: a.system.explosivo,
    aturdeAuto: a.system.aturdeAuto,
    tipo: a.system.tipo
  } : null;

  const datos = {
    tipo: "rls", v: 1, actor: actor.uuid, tema: ctx.tema, titulo: ctx.titulo,
    capacidad: r.capacidad, capLabel: CAPACIDADES[r.capacidad]?.label ?? r.capacidad, cap: r.capValor, bono: r.bono,
    desglose: r.desglose, filas, ataque, episodios,
    objetivos: ctx.objetivos.map(o => ({ uuid: o.uuid, nombre: o.nombre, img: o.img })),
    municion: r.municion && a?.system.usaMunicion && !ctx.reglas.fueraDeCamara ? { gastada: r.municion, queda: Math.max(0, a.system.cap.valor - r.municion), max: a.system.cap.max } : null,
    modo: f.modo ?? null, nota: opts.nota ?? null, origen: opts.origen ?? null
  };
  const content = await tarjetaRlS(datos);
  const msg = {
    speaker: hablante(actor), content, rolls: [roll], sound: CONFIG.sounds.dice,
    flags: { [SYS]: datos }
  };
  aplicarModo(msg, f.rollMode);
  const mensaje = await ChatMessage.create(msg);
  return { mensaje, filas, datos, exito: filas[0]?.exito, clase: filas[0]?.clase, total: filas[0]?.total, dif: filas[0]?.dif, margen: filas[0]?.margen };
}

/** HTML de la tarjeta (se regenera tras repetir dados con Drama o gastar Efectos). */
export async function tarjetaRlS(d) {
  const ambText = amb(TEMA_A_AMB[d.tema] ?? "base").textos;
  const filas = d.filas.map((f, i) => ({
    ...f, i,
    dadosHtml: f.dados.map((v, j) => caraDado(v, { clases: v === 6 && f.exito ? "seis" : v === 1 ? "uno" : "", fila: i, idx: j })).join(""),
    etiqueta: { exito: ambText.exito, fallo: ambText.fallo, parcial: ambText.parcial, critico: ambText.critico }[f.clase],
    margenTxt: fmt(f.margen),
    puedeDano: !!d.ataque && f.exito && !f.danoHecho,
    puedeEfectos: !d.ataque && f.exito && f.efectos > 0 && !f.efectosUsados,
    efectosTxt: f.efectos ? tr("hermanos-de-sangre.UI.EfectosPuntoPDeEfecto", { efectos: f.efectos, p: f.efectos > 1 ? "s" : "" }) : ""
  }));
  return renderizar("chat/rls.hbs", { ...d, filas, multi: filas.length > 1, desgloseTxt: d.desglose });
}
