import { SYS, EFECTOS, CAPACIDADES } from "../config.mjs";
import { rls } from "../dice/rls.mjs";
import { tarjetaAplicado } from "../dice/dano.mjs";
import { hablante } from "../dice/motor.mjs";
import { ambientacionDe, amb, reglaActiva } from "../ambientaciones.mjs";

export class ActorHdS extends Actor {
  get ambientacion() { return ambientacionDe(this); }
  get tema() { return amb(this.ambientacion).tema; }

  async _preCreate(data, options, user) {
    if ((await super._preCreate(data, options, user)) === false) return false;
    const proto = { bar1: { attribute: this.type === "vehiculo" ? "estructura" : "salud" } };
    if (this.type === "personaje") Object.assign(proto, { actorLink: true, disposition: 1, sight: { enabled: true }, bar2: { attribute: "drama" } });
    if (!data.img || data.img === "icons/svg/mystery-man.svg") {
      const img = { personaje: "operativo", pnj: "pnj", vehiculo: "vehiculo" }[this.type];
      this.updateSource({ img: `systems/${SYS}/icons/actores/${img}.svg` });
    }
    this.updateSource({ prototypeToken: proto });
  }

  getRollData() {
    const s = this.system;
    const d = { nombre: this.name, iniciativa: s.iniciativa ?? 0, reaccion: s.reaccion ?? 0, nivel: s.nivel ?? 0 };
    if (s.valorCapacidad) for (const k of Object.keys(CAPACIDADES)) d[k] = s.valorCapacidad(k);
    return d;
  }

  /* ---------------- Tiradas ---------------- */

  rls(capacidad, opts = {}) { return rls(this, { capacidad, ...opts }); }

  atacar(itemId, opts = {}) {
    const arma = this.items.get(itemId);
    if (!arma) return null;
    if (arma.system.familia === "explosivo") return arma.detonar();
    return rls(this, { arma, ...opts });
  }

  /* ---------------- Daño y estados ---------------- */

  get blindajeActual() {
    if (this.type === "vehiculo") return this.system.bliEf;
    return this.system.blindaje ?? 0;
  }

  /**
   * Aplica puntos de Daño al Monitor (restando Blindaje salvo que se ignore).
   * Crea la tarjeta de daño aplicado con deshacer y «No es tan grave».
   */
  async recibirDano(puntos, { ignorarBlindaje = false, estados = [], fuente = "", sinTarjeta = false } = {}) {
    const veh = this.type === "vehiculo";
    const ruta = veh ? "system.estructura.value" : "system.salud.value";
    const antes = veh ? this.system.estructura.value : this.system.salud.value;
    const bl = ignorarBlindaje ? 0 : this.blindajeActual;
    let neto = Math.max(0, puntos - bl);
    let figurante = false;
    if (this.type === "pnj" && this.system.categoria === "figurante" && neto > 0 && game.settings.get(SYS, "figurantesCaen")) {
      neto = Math.max(neto, antes - 1);
      figurante = true;
    }
    const despues = Math.max(0, antes - neto);
    const upd = { [ruta]: despues };
    if (!veh && neto > 0 && this.system.claves?.has("furia")) upd["system.furia"] = true;
    await this.update(upd);
    const aplicados = [];
    if (estados?.length && neto >= 0 && game.settings.get(SYS, "efectosAuto")) {
      for (const e of estados) {
        const est = EFECTOS[e]?.estado;
        if (!est) continue;
        await this.aplicarEstado(est, { fuente });
        aplicados.push(EFECTOS[e].label);
      }
    }
    if (sinTarjeta) return { antes, despues, neto };
    const d = {
      tipo: "aplicado", actor: this.uuid, nombre: this.name, img: this.img, tema: this.tema, fuente,
      puntos, blindaje: bl, ignorarBlindaje, neto, antes, despues, veh, figurante,
      estado: veh ? this.system.estado : this.system.salud.estado.label,
      estados: aplicados, pj: this.type === "personaje",
      furia: !!upd["system.furia"]
    };
    await ChatMessage.create({ speaker: hablante(this), content: await tarjetaAplicado(d), flags: { [SYS]: d } });
    return { antes, despues, neto };
  }

  async curar(n = 1) {
    if (this.type === "vehiculo") return this.update({ "system.estructura.value": Math.min(this.system.estructura.max, this.system.estructura.value + n) });
    return this.update({ "system.salud.value": Math.min(8, this.system.salud.value + n) });
  }

  /** Activa un estado de token y guarda cuándo empezó (para hemorragia, fuego y aturdimiento). */
  async aplicarEstado(id, { fuente = "", rondas = null } = {}) {
    const combate = game.combat;
    if (id === "aturdido" && rondas === null) rondas = (await new Roll("1d6").evaluate()).total;
    if (this.statuses.has(id)) {
      const ef = this.effects.find(e => e.statuses.has(id));
      if (ef && rondas) await ef.setFlag(SYS, "hasta", (combate?.round ?? 0) + rondas);
      return ef;
    }
    const ef = await this.toggleStatusEffect(id, { active: true });
    const doc = ef instanceof ActiveEffect ? ef : this.effects.find(e => e.statuses.has(id));
    if (doc) {
      const f = { inicio: combate?.started ? combate.round : null, combate: combate?.id ?? null, fuente };
      if (rondas) f.hasta = (combate?.round ?? 0) + rondas;
      await doc.update({ [`flags.${SYS}`]: f });
    }
    return doc;
  }

  async quitarEstado(id) {
    if (this.statuses.has(id)) await this.toggleStatusEffect(id, { active: false });
  }

  /* ---------------- Sincronización de estados ---------------- */

  async _onUpdate(changed, options, userId) {
    super._onUpdate(changed, options, userId);
    if (game.user.id !== userId) return;
    const sal = foundry.utils.getProperty(changed, "system.salud.value");
    const estr = foundry.utils.getProperty(changed, "system.estructura.value");
    if (sal !== undefined && this.type !== "vehiculo") {
      const m = this.system.salud.marcadas;
      await this._sincronizar("incapacitado", m === 7);
      await this._sincronizar("muerto", m >= 8, true);
    }
    if (estr !== undefined && this.type === "vehiculo") await this._sincronizar("muerto", this.system.estado === "destruido", true);
    const es = foundry.utils.getProperty(changed, "system.estres.value");
    if (es !== undefined && reglaActiva("estres")) await this._sincronizar("crisis", es >= 8);
  }

  async _sincronizar(id, activo, overlay = false) {
    if (this.statuses.has(id) === activo) return;
    try { await this.toggleStatusEffect(id, { active: activo, overlay }); } catch (e) { console.warn(e); }
  }
}
