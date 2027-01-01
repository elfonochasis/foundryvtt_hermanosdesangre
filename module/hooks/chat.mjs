import { SYS } from "../config.mjs";
import { flags, obtenerActorSync } from "../dice/motor.mjs";
import { tirarDanoDesde, usarEfectosDesde, repetirConDrama, aplicarDanoDesde, aplicarDanoSeleccionados, interponerse, deshacer, noEsTanGrave } from "../dice/dano.mjs";
import { resistirEstres, controlEpisodio, controlEpisodioDesde, arribaSoldado, rollTrauma } from "../estres.mjs";
import { rls } from "../dice/rls.mjs";
import { aviso, teclado } from "../util.mjs";
import { t as tr } from "../i18n.mjs";

function puede(actor) { return game.user.isGM || !!actor?.isOwner; }

export function registrarChat() {
  Hooks.on("renderChatMessageHTML", (message, el) => {
    const d = flags(message);
    if (!d) return;
    const root = el.querySelector(".hds-card");
    if (!root) return;
    el.classList.add("hds-mensaje", `tema-${d.tema ?? "expediente"}`);
    const ocultar = game.settings.get(SYS, "ocultarDificultad");
    if (!game.user.isGM) {
      el.querySelectorAll(".hds-solo-dj").forEach(n => n.remove());
      if (ocultar) el.querySelectorAll(".hds-dif").forEach(n => n.classList.add("oculta"));
    }
    const actor = obtenerActorSync(d.actor);
    if (!puede(actor)) el.querySelectorAll(".hds-solo-dueno").forEach(n => n.remove());
    if (actor?.type !== "personaje") el.querySelectorAll(".hds-solo-pj").forEach(n => n.remove());

    // Selección de dados para repetir con Drama
    el.querySelectorAll(".hds-dado[data-fila]").forEach(dado => {
      if (!puede(actor) || actor?.type !== "personaje") return;
      dado.classList.add("seleccionable");
      dado.setAttribute("aria-pressed", "false");
      dado.addEventListener("click", ev => {
        ev.preventDefault();
        dado.setAttribute("aria-pressed", dado.classList.toggle("elegido"));
        const fila = dado.closest("[data-fila-wrap]") ?? root;
        const n = fila.querySelectorAll(".hds-dado.elegido").length;
        const b = fila.querySelector("[data-accion=drama] .n");
        if (b) b.textContent = n;
      });
    });

    teclado(el);

    // Resaltar token al pasar por el nombre del objetivo
    el.querySelectorAll("[data-token]").forEach(n => {
      const tok = () => fromUuidSync(n.dataset.token)?.object;
      n.addEventListener("mouseenter", () => tok()?._onHoverIn?.(new Event("mouseenter"), { hoverOutOthers: true }));
      n.addEventListener("mouseleave", () => tok()?._onHoverOut?.(new Event("mouseleave")));
      n.addEventListener("focus", () => tok()?._onHoverIn?.(new Event("mouseenter"), { hoverOutOthers: true }));
      n.addEventListener("blur", () => tok()?._onHoverOut?.(new Event("mouseleave")));
    });

    el.querySelectorAll("[data-accion]").forEach(btn => btn.addEventListener("click", async ev => {
      ev.preventDefault();
      ev.stopPropagation();
      const a = btn.dataset.accion;
      const fila = Number(btn.dataset.fila ?? 0);
      btn.disabled = true;
      try {
        switch (a) {
          case "dano": return await tirarDanoDesde(message, fila);
          case "efectos": return await usarEfectosDesde(message, fila);
          case "drama": {
            const wrap = btn.closest("[data-fila-wrap]") ?? root;
            const idx = [...wrap.querySelectorAll(".hds-dado.elegido")].map(x => Number(x.dataset.dado));
            return await repetirConDrama(message, fila, idx);
          }
          case "aplicar": return await aplicarDanoDesde(message, btn.dataset.uuid);
          case "aplicar-sel": return await aplicarDanoSeleccionados(message);
          case "interponer": return await interponerse(message);
          case "deshacer": return await deshacer(message);
          case "no-grave": return await noEsTanGrave(message);
          case "estres": return await resistirEstres(message, btn.dataset.uuid);
          case "trauma": return await rollTrauma(obtenerActorSync(btn.dataset.uuid), message);
          case "episodio": return await controlEpisodioDesde(message, btn.dataset.item);
          case "arriba": return await arribaSoldado(obtenerActorSync(btn.dataset.uuid));
          case "pedida": {
            const yo = game.user.character ?? canvas.tokens?.controlled[0]?.actor;
            if (!yo) return aviso(tr("hermanos-de-sangre.UI.AsignaUnPersonajeATuUsuario"), "warn");
            return await rls(yo, { capacidad: btn.dataset.cap, dificultad: Number(btn.dataset.dif) || 12, titulo: btn.dataset.titulo, rapido: ev.shiftKey });
          }
          case "seleccionar": {
            const t = fromUuidSync(btn.dataset.token)?.object;
            if (t) { t.control({ releaseOthers: !ev.shiftKey }); canvas.animatePan({ x: t.center.x, y: t.center.y }); }
            return;
          }
        }
      } finally { btn.disabled = false; }
    }));
  });
}
