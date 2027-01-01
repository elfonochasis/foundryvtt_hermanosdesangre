import { SYS, EFECTOS, TIPOS_ARMA, ALCANCES, areaExplosion, CAPACIDADES, GRADOS } from "../config.mjs";
import { ambientacionDe, amb, reglaActiva, nombreRegla } from "../ambientaciones.mjs";
import { lanzar, valorDano, hablante } from "../dice/motor.mjs";
import { tarjetaDano } from "../dice/dano.mjs";
import { rls } from "../dice/rls.mjs";
import { renderizar, enriquecer, aviso } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

const ICONOS_TIPO = {
  arma: "pistola", blindaje: "chaleco", equipo: "mochila", habilidad: "habilidad", entrenamiento: "entrenamiento",
  contacto: "contacto", patologia: "patologia", patogeno: "patogeno"
};

export class ItemHdS extends Item {
  async _preCreate(data, options, user) {
    if ((await super._preCreate(data, options, user)) === false) return false;
    if (!data.img || data.img === "icons/svg/item-bag.svg") {
      this.updateSource({ img: `systems/${SYS}/icons/items/${ICONOS_TIPO[this.type] ?? "mochila"}.svg` });
    }
  }

  get tema() { return amb(ambientacionDe(this.actor)).tema; }

  /** Uso principal del objeto (clic en la hoja o macro). */
  async usar(opts = {}) {
    const actor = this.actor;
    switch (this.type) {
      case "arma":
        if (!actor) return this.mostrar();
        if (this.system.familia === "explosivo") return this.detonar();
        return rls(actor, { arma: this, ...opts });
      case "patogeno": return this.exponer(opts);
      default: return this.mostrar();
    }
  }

  /** Publica la descripción en el chat. */
  async mostrar() {
    const s = this.system;
    const datos = {
      item: this, tema: this.tema, tipoLabel: game.i18n.localize(`TYPES.Item.${this.type}`),
      descripcion: await enriquecer(s.descripcion, { relativeTo: this }),
      lineas: this._lineasResumen()
    };
    return ChatMessage.create({ speaker: hablante(this.actor), content: await renderizar("chat/objeto.hbs", datos), flags: { [SYS]: { tipo: "objeto", item: this.uuid } } });
  }

  _lineasResumen() {
    const s = this.system;
    const l = [];
    if (this.type === "arma") {
      l.push([tr("hermanos-de-sangre.UI.Dano"), s.porKg ? `${s.dano}D/kg` : `${s.dano}D${s.desarmado ? " (÷2)" : ""}`]);
      if (s.ae) l.push([tr("hermanos-de-sangre.UI.AlcanceEfectivo"), ALCANCES[s.ae]?.label]);
      if (s.cap.max) l.push(["Capacidad", `${s.cap.max} ${s.cap.tipo}`]);
      const modos = [s.modos.sa && "SA", s.modos.r3 && "R3", s.modos.fa && "FA"].filter(Boolean).join(", ");
      if (modos && s.familia !== "cac") l.push(["Modo", modos]);
      if (s.efectos.length) l.push(["Efectos", s.efectos.map(e => EFECTOS[e]?.label).join(", ")]);
      if (s.explosivo) l.push([tr("hermanos-de-sangre.UI.Area"), areaExplosion(s.danoTotal)]);
    }
    if (this.type === "blindaje") l.push(["Blindaje", s.valor]);
    if (this.type === "entrenamiento") l.push(["Capacidades", s.capacidades.map(c => CAPACIDADES[c]?.label).join(", ")]);
    if (this.type === "habilidad" && s.entrenamiento) l.push(["Entrenamiento", s.entrenamiento]);
    if (this.type === "patologia") l.push(["Grado", GRADOS[s.grado].label]);
    if (this.type === "patogeno") { l.push(["Transmisor", s.transmisor]); l.push(["Virulencia", s.virulencia]); }
    if (this.type === "contacto") { l.push(["Nivel", s.nivel]); if (s.especialidades) l.push(["Especialidades", s.especialidades]); }
    return l;
  }

  async recargar() {
    if (this.type !== "arma" || !this.system.cap.max) return;
    await this.update({ "system.cap.valor": this.system.cap.max });
    const tiempo = { C: tr("hermanos-de-sangre.UI.UnaAccionCargador"), I: tr("hermanos-de-sangre.UI.UnaAccionCadaTresBalas"), L: "dos asaltos (cinta)" }[this.system.cap.tipo] ?? tr("hermanos-de-sangre.UI.UnaAccion");
    return ChatMessage.create({ speaker: hablante(this.actor), content: `<div class="hds-card hds-nota tema-${this.tema}"><p><b>${this.name}</b> ${tr("hermanos-de-sangre.UI.RecargadaMaxTiempoTiempo", { max: this.system.cap.max, tiempo })}</p></div>` });
  }

  /** Regla de Johnny Wong: la recarga teatral de la escopeta. */
  async cargaTeatral() {
    if (this.system.tipo !== "escopeta" || !reglaActiva("recargaTeatral")) return;
    await this.update({ "system.cargaTeatral": true });
    return ChatMessage.create({ speaker: hablante(this.actor), content: `<div class="hds-card hds-chk tema-${this.tema}"><p class="hds-onomatopeya">${tr("hermanos-de-sangre.UI.ChkChak")}</p><p>${tr("hermanos-de-sangre.UI.P1dAlProximoDisparoDe", { p: nombreRegla("recargaTeatral") })} <b>${this.name}</b>.</p></div>` });
  }

  /** Explosivos y minas: daño directo con área. */
  async detonar() {
    const s = this.system;
    const n = s.danoTotal;
    if (!n) return this.mostrar();
    const { roll, dados } = await lanzar(n, { mostrar: false });
    const v = valorDano(dados);
    const d = {
      tipo: "dano", v: 1, actor: this.actor?.uuid ?? null, tema: this.tema, nombre: this.name, img: this.img,
      dados, n, desglose: [{ label: s.porKg ? `${s.dano}D × ${s.kg} kg` : this.name, d: n }],
      mitad: false, explosivo: true, area: areaExplosion(n), ignorarBlindaje: false, estados: [], narrativos: (s.efectos ?? []).map(e => EFECTOS[e]?.label),
      objetivos: [...game.user.targets].map(t => ({ uuid: t.document.uuid, nombre: t.name })), aplicados: {},
      bruto: v.valor, grupo: v.grupo, valor: v.valor, efectosTxt: []
    };
    if (["granada", "explosivo"].includes(s.tipo) && s.cantidad > 0 && this.actor) await this.update({ "system.cantidad": s.cantidad - 1 });
    return ChatMessage.create({ speaker: hablante(this.actor), content: await tarjetaDano(d), rolls: [roll], flags: { [SYS]: d }, sound: CONFIG.sounds.dice });
  }

  /** Patógenos: RlS (Esforzarse) vs. Virulencia de quien queda expuesto. */
  async exponer() {
    const objetivos = [...game.user.targets].map(t => t.actor).filter(Boolean);
    const actores = objetivos.length ? objetivos : (canvas.tokens?.controlled ?? []).map(t => t.actor).filter(Boolean);
    if (!actores.length && this.actor) actores.push(this.actor);
    if (!actores.length) return aviso(tr("hermanos-de-sangre.UI.SeleccionaOMarcaComoObjetivoA"), "info");
    for (const a of actores) {
      await rls(a, { capacidad: "esforzarse", dificultad: 12 + this.system.virulencia, titulo: tr("hermanos-de-sangre.UI.ExposicionName", { name: this.name }), nota: tr("hermanos-de-sangre.UI.VirulenciaVirulenciaSiFallaSufreLos", { virulencia: this.system.virulencia }), objetivos: [] });
    }
  }
}
