import { SYS } from "../config.mjs";
import { hablante } from "../dice/motor.mjs";
import { t } from "../i18n.mjs";

/** Iniciativa: 1d6 + Reacción (PNJ: Nivel ×3). En empate los PJ actúan antes que los PNJ. */
export class CombatHdS extends Combat {
  _sortCombatants(a, b) {
    const ia = Number.isNumeric(a.initiative) ? a.initiative : -Infinity;
    const ib = Number.isNumeric(b.initiative) ? b.initiative : -Infinity;
    if (ib !== ia) return ib - ia;
    const pa = a.actor?.type === "personaje" ? 0 : 1;
    const pb = b.actor?.type === "personaje" ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return a.id > b.id ? 1 : -1;
  }
}

/**
 * Al empezar el turno de cada combatiente (solo el DJ activo):
 *  - Hemorragia: 1 punto sin Blindaje cada cinco asaltos.
 *  - Incendiado: 1 punto sin Blindaje cada dos asaltos.
 *  - Aturdido: se retira al terminar su duración.
 */
export function registrarCombate() {
  Hooks.on("updateCombat", async (combat, changed) => {
    if (!game.users.activeGM?.isSelf) return;
    if (!("turn" in changed || "round" in changed)) return;
    if (!game.settings.get(SYS, "efectosAuto")) return;
    const actor = combat.combatant?.actor;
    if (!actor) return;
    const ronda = combat.round;
    for (const ef of [...actor.effects]) {
      const f = ef.flags?.[SYS] ?? {};
      if (ef.statuses.has("aturdido") && f.hasta && ronda >= f.hasta) {
        await ef.delete();
        await nota(actor, t("hermanos-de-sangre.UI.SeRecuperaDelAturdimiento"));
        continue;
      }
      const cada = ef.statuses.has("hemorragia") ? 5 : ef.statuses.has("incendiado") ? 2 : 0;
      if (!cada) continue;
      if (f.inicio === null || f.inicio === undefined || f.combate !== combat.id) {
        await ef.update({ [`flags.${SYS}.inicio`]: ronda, [`flags.${SYS}.combate`]: combat.id, [`flags.${SYS}.ultimo`]: ronda });
        continue;
      }
      if (f.ultimo === ronda) continue;
      if ((ronda - f.inicio) > 0 && (ronda - f.inicio) % cada === 0) {
        await ef.update({ [`flags.${SYS}.ultimo`]: ronda });
        await actor.recibirDano(1, { ignorarBlindaje: true, fuente: ef.statuses.has("hemorragia") ? "Hemorragia" : "Fuego" });
      }
    }
  });
}

async function nota(actor, texto) {
  return ChatMessage.create({ speaker: hablante(actor), content: `<div class="hds-card hds-nota tema-${actor.tema}"><p><b>${actor.name}</b> ${texto}</p></div>`, whisper: ChatMessage.getWhisperRecipients("GM") });
}
