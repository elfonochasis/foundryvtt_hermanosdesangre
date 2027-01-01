import { SYS } from "./config.mjs";
import { AMBIENTACIONES, REGLAS } from "./ambientaciones.mjs";
import { t } from "./i18n.mjs";

export function registrarAjustes() {
  game.settings.register(SYS, "ambientacion", {
    name: t("hermanos-de-sangre.UI.AmbientacionDelMundo2"),
    hint: t("hermanos-de-sangre.UI.JuegoBaseOHackCambiaEl"),
    scope: "world", config: true, type: String, default: "base",
    choices: Object.fromEntries(Object.values(AMBIENTACIONES).map(a => [a.id, `${a.label} — ${a.sub}`])),
    requiresReload: true
  });

  for (const [id, r] of Object.entries(REGLAS)) {
    game.settings.register(SYS, `regla-${id}`, {
      name: r.base, hint: r.desc, scope: "world", config: true, type: String, default: "auto",
      choices: { auto: t("hermanos-de-sangre.UI.SegunLaAmbientacion"), si: t("hermanos-de-sangre.UI.Activada"), no: t("hermanos-de-sangre.UI.Desactivada") },
      onChange: () => { for (const app of foundry.applications.instances.values()) if (app.document?.documentName === "Actor") app.render(); }
    });
  }

  game.settings.register(SYS, "kagAuto", {
    name: t("hermanos-de-sangre.UI.KagAutomatico"), hint: t("hermanos-de-sangre.UI.CalculaElKagDeCadaPj"),
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(SYS, "efectosAuto", {
    name: t("hermanos-de-sangre.UI.AplicarEfectosYEstadosAutomaticamente"), hint: t("hermanos-de-sangre.UI.LosEfectosDeLosAtaquesAturdir"),
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(SYS, "figurantesCaen", {
    name: t("hermanos-de-sangre.UI.LosFigurantesCaenAlPrimerDano"), hint: t("hermanos-de-sangre.UI.UnPnjFiguranteQuedaIncapacitadoCon"),
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(SYS, "ocultarDificultad", {
    name: t("hermanos-de-sangre.UI.OcultarLaDificultadALosJugadores"), hint: t("hermanos-de-sangre.UI.LasTarjetasDeChatMuestranEl"),
    scope: "world", config: true, type: Boolean, default: false
  });
  game.settings.register(SYS, "temaInterfaz", {
    name: t("hermanos-de-sangre.UI.TematizarLaInterfaz"), hint: t("hermanos-de-sangre.UI.AplicaLaAmbientacionALaPausa"),
    scope: "client", config: true, type: Boolean, default: true, requiresReload: true
  });
  game.settings.register(SYS, "persecucion", { scope: "world", config: false, type: Object, default: {} });
  game.settings.register(SYS, "version-mundo", { scope: "world", config: false, type: String, default: "" });
}
