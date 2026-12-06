// Diarios de referencia: resúmenes propios para consultar en mesa (no sustituyen a los manuales).
import { diario, tabla, macro, tablaHtml, RUTA } from "./comun.mjs";

const P = t => `<p>${t}</p>`;
const UL = l => `<ul>${l.map(x => `<li>${x}</li>`).join("")}</ul>`;

export function diariosBase(pack) {
  return [
    diario(pack, "Hermanos de Sangre · Cómo usar el sistema", [
      ["Primeros pasos", P("Elige la <b>ambientación del mundo</b> en <i>Configuración del juego → Hermanos de Sangre</i>: juego base, Hard Boiled o Blood of the Yakuza. Cambia el aspecto de hojas, chat, pausa y diálogos, los entrenamientos que ofrece el asistente y las reglas opcionales activas por defecto. Cada regla se puede forzar a mano. «A la deriva» (estrés) se activa aparte y funciona con cualquiera.") +
        P("Crea un actor <b>Personaje</b> y pulsa <b>Reclutamiento</b>: el asistente reparte los 8 + 6 + 10 puntos, controla los máximos, ofrece los entrenamientos del compendio de tu ambientación, la Habilidad gratuita y la segunda de pago, y tira los rasgos.")],
      ["Tiradas", P("Haz clic en una Capacidad para <b>Resolver la Situación</b>. El diálogo muestra la Dificultad final, el modificador y la probabilidad de éxito, y aplica solo lo que está en la ficha: heridas, aturdimiento, estrés, impulso de moral, Habilidades… Los modificadores condicionales de las Habilidades aparecen desmarcados. Mayúsculas + clic tira con Dificultad 12 sin diálogo.") +
        P("Con un objetivo marcado, la Dificultad pasa a ser enfrentada (12 + Capacidad del rival). Con armas, el diálogo calcula alcance, cobertura, movimiento, visibilidad, tamaño, disparo localizado, apuntar, modos de disparo y las reglas opcionales activas (John Woo, Jackie Chan, Chow Yun Fat, Johnny Wong).") +
        P("En la tarjeta: <b>Drama</b> (pulsa los dados que quieras repetir y el botón; 1 Drama por dado), <b>Daño</b> (gasta los puntos de Efecto y tira) y <b>Efectos</b> en tiradas que no son ataques.")],
      ["Daño", P("La tarjeta de daño agrupa los dados repetidos (el valor más uno por cada repetición) y se aplica con un clic a los objetivos o a los tokens seleccionados, restando el Blindaje salvo Punto débil. Los Efectos de estado (Aturdir, Hemorragia…) se aplican como estados del token.") +
        P("La tarjeta del daño aplicado permite <b>deshacer</b> y, a los PJ, gastar Drama en «No es tan grave como parece» (o la regla de Tsui Hark / «Beat» Takeshi si está activa). Los figurantes caen al primer daño (ajustable).")],
      ["Combate", P("Iniciativa: 1d6 + Reacción (PNJ: Nivel ×3). En empate, los PJ primero. Al empezar el turno de cada combatiente se aplica la Hemorragia (cada 5 asaltos), el Fuego (cada 2) y se retira el Aturdimiento cuando acaba. Munición: se descuenta al disparar y se recarga con el icono de balas; con la regla de Ringo Lam / Takashi Miike no se cuenta.")],
      ["Mesa del DJ", P("En los controles de token: pedir tiradas al grupo, dar o quitar Drama, misión cumplida (+1 Avance), nueva sesión (KAG disponibles), situaciones estresantes, dejar un arma sin balas pagando Drama y abrir el <b>seguimiento de persecución</b> (Distancia, fatiga desde el 5.º asalto, parkour y maniobras de vehículos).")],
      ["Macros", P("Arrastra Capacidades o armas de la hoja a la barra de macros. También: <code>game.hds.tirar(\"disparar\")</code>, <code>game.hds.MesaDJ.abrir()</code>, <code>game.hds.Persecucion.abrir()</code>.")]
    ]),
    diario(pack, "Hermanos de Sangre · Referencia rápida", [
      ["Resolver la Situación", P("3d6 + Capacidad ≥ Dificultad. Normal 12. Falla por 1-3: el DJ puede dar un éxito parcial o un éxito con precio. Tres unos: fallo crítico. Cada 6 en un éxito: 1 punto de Efecto. Enfrentada: 12 + Capacidad del rival. Competición: gana el mayor margen. Cooperar: −1 por ayudante con nivel 2 o más.") +
        tablaHtml(["Dificultad", "Estimación"], [["8-9", "Muy fácil"], ["10-11", "Fácil"], ["12-13", "Normal"], ["14-15", "Difícil"], ["16-17", "Muy difícil"], ["18", "Prácticamente imposible"]])],
      ["Disparos", tablaHtml(["Alcance", "Dificultad", "Distancia"], [["Bocajarro", 10, "< 2 m"], ["Corto", 12, "2-20 m"], ["Medio", 14, "21-100 m"], ["Largo", 16, "101-300 m"], ["Extremo", 18, "301-600 m"]]) +
        P("Cobertura +1/+2/+3 · Blanco a la carrera +1 · Tirador caminando o en vehículo +2, corriendo +3 · Penumbra +1, oscuridad +2 · Blanco pequeño +1 a +4 · Localizado +2 · Apuntar −1 por asalto (máx. 3, mínimo 10).") +
        P("Ráfaga de tres: +1D. Rociada: mín. 5 balas, −1 y +1D, +1D por cada 5 balas más (máx. 5D). Zona mortal: 5 balas por blanco, +1 acumulativo por blanco; con 10 balas, +1D.")],
      ["Localizaciones", tablaHtml(["Zona", "Efectos"], [["Cabeza", "Aturdir, Punto vital"], ["Brazo", "Tullir"], ["Pierna", "Desjarretar, Derribar"], ["Torso", "Punto vital"]])],
      ["Monitor de Estado", tablaHtml(["Casillas", "Estado", "Efecto"], [["1-4", "Sano", "—"], ["5", "Herido", "+1 Dificultad"], ["6", "Herido grave", "+2 Dificultad"], ["7", "Incapacitado", "Fuera de combate (Esforzarse 12 para seguir consciente)"], ["8", "Muerto", "—"]]) +
        P("Curación por casilla: Sano 1 día · Herido 2 · Grave 4 · Incapacitado 8. Sin reposo, el doble; con médico, la mitad. Primeros auxilios: Tratar 12 + casillas tachadas; cura un nivel o un estado.")],
      ["Otros daños", tablaHtml(["Fuente", "Daño"], [["Caída", "1D cada 2 m a partir de 2 m"], ["Fuego", "1D (cocina) a 5D (lava, químico)"], ["Electricidad", "2D (batería) a 6D (rayo, alta tensión) por asalto"], ["Sin comida / sin agua", "1 / 2 casillas por día"], ["Asfixia", "15 asaltos; luego Esforzarse desde 8 y +1 cada 5; 1 punto por asalto"]]) +
        tablaHtml(["Explosivo", "Área"], [["Hasta 5D", "Bocajarro"], ["6D-10D", "Corto"], ["11D-20D", "Medio"], ["21D-30D", "Largo"], ["31D-40D", "Extremo"], ["41D+", "Kilómetros"]])],
      ["Persecuciones", P("Distancia: Corta, Media, Larga, Extrema. Perseguir/Evadir: Moverse (a pie) u Operar (vehículos) enfrentado. Desde el 5.º asalto a pie, la diferencia de Esforzarse ajusta la Dificultad; en vehículos, la de Velocidad. Adelantar, Empujar y Cerrar el paso solo a Distancia Corta (Empujar y Cerrar comparan Estructura).") +
        tablaHtml(["Modificador", "+0", "+1", "+2", "+3"], [["Terreno", "Carretera", "Pista", "Agreste", "Campo a través"], ["Tráfico", "Ligero", "Moderado", "Denso", "Muy denso"], ["Visibilidad", "Buena", "Mala", "Muy mala", "Nula"], ["Clima", "Despejado", "Tormenta", "Tropical", "Huracán"]])],
      ["Drama, KAG y Avance", P("Drama (máx. 3): repetir un dado por punto (también daño e iniciativa) o cancelar un punto de Daño por punto. KAG: contactos por sesión (4+ PJ: 1, 2-3: 2, 1: 4). Avance por misión: +1 Capacidad (hasta 4) 1 punto, de 4 a 5 2 puntos, idioma 2, Habilidad de tu entrenamiento 3, de otro 6.")]
    ])
  ];
}

export function diarioHardBoiled(pack) {
  return [diario(pack, "Hard Boiled · Cine de acción de Hong Kong", [
    ["El género", P("Tiroteos coreografiados como un ballet (gun fu), peleas acrobáticas que usan todo el escenario, tríadas con ejércitos de matones sin cara y héroes con códigos de honor que acaban en un baño de sangre por amistad o redención.") +
      UL(["La ciudad es el telón de fondo: callejones con neón, almacenes, clubes, áticos de lujo, puestos callejeros.", "Las armas pesadas escasean al principio; la escalada llega con la historia.", "Nadie está a salvo cuando silban las balas.", "Los héroes también mueren: una muerte heroica puede cerrar la historia."])],
    ["Reglas activas", P("Con la ambientación Hard Boiled se activan por defecto todas las reglas del cine de Hong Kong; puedes cambiar cada una en los ajustes.") +
      tablaHtml(["Regla", "Efecto"], [["John Woo", "Disparos SA hasta tu Disparar; +1 a la Dificultad tras el primero"], ["Jackie Chan", "Ataques CaC hasta la mitad de Luchar (arriba); +1 tras el primero"], ["Chow Yun Fat", "Dos armas cortas: una tirada, +2D al daño mayor"], ["Johnny Wong", "Imita la corredera: +1D al siguiente disparo de escopeta"], ["Tsui Hark", "1 Drama cancela todo el daño menos 1, que el Blindaje no para"], ["Ringo Lam", "Recarga fuera de cámara; el DJ paga 1 Drama para dejarte sin balas (o +2 si estás a tope)"]])],
    ["Filmografía", UL(["Hard Boiled · The Killer · A Better Tomorrow I y II (John Woo)", "A Better Tomorrow III (Tsui Hark)", "Ciudad en llamas · Prisión en llamas · Full Contact (Ringo Lam)", "Cara a cara · Amenaza final II (John Woo)", "Asesinos de reemplazo (Antoine Fuqua)", "John Wick I-III (Chad Stahelski)"])]
  ])];
}

export function diarioYakuza(pack) {
  return [diario(pack, "Blood of the Yakuza · El mundo de la Yakuza", [
    ["El camino extremo", P("La Yakuza (gokudō) nace de samuráis desmovilizados en el periodo Edo y se convierte en una red de clanes con disciplina férrea, códigos de honor y negocios legales e ilegales. Se ven a sí mismos como una «organización caballerosa» (ninkyō dantai); la policía los llama bōryokudan, «grupo violento».") +
      P("Cada clan es una familia: el <b>oyabun</b> (padre) y sus <b>kobun</b> (hijos), atados por el <b>giri</b>, la deuda de lealtad.")],
    ["Jerarquía", tablaHtml(["Rango", "Papel"], [["Kumichō / Oyabun", "Jefe del clan"], ["Wakagashira", "Número dos; transmite las órdenes para proteger al jefe"], ["Saikō-kanbu", "Ejecutivos sénior con regiones a su cargo"], ["Kanbu", "Jefes de grupo, sargentos"], ["Wakashu", "Soldados (la gran mayoría)"], ["Jiyunkouseiin", "Hermanos menores, aspirantes"]])],
    ["Negocios", UL(["Impuesto de protección (mikajime-ryō, cobrado por costumbre el día 3) y extorsión a grandes empresas.", "Konbini y máquinas expendedoras «protegidas».", "Metanfetamina, contrabando y tráfico de armas (muy escasas: los yakuza no las llevan encima).", "Pachinko y apuestas que esquivan la ley con premios canjeables.", "Clubes de hostess, prostitución y pornografía, con chantajes incluidos.", "Préstamos usureros (yamikin, sara-kin) y tapaderas legales."])],
    ["Rituales", tablaHtml(["Ritual", "Qué es"], [["Irezumi", "Tatuaje tradicional de cuerpo completo, oculto bajo la ropa; se muestra al apostar"], ["Sakazukigoto", "Intercambio de copas de sake que sella el vínculo oyabun-kobun"], ["Yubitsume", "Cortarse una falange del meñique como disculpa"], ["Hamonjo", "Expulsión del clan"], ["Zetsuenjo", "Expulsión irreversible; entre clanes, declaración de guerra"]])],
    ["Clanes", tablaHtml(["Clan", "Rasgos"], [["Yamaguchi-gumi", "El mayor; Kobe; muy internacional; prohíbe la droga"], ["Sumiyoshi-kai", "Federación de Tokio con disputas internas"], ["Inagawa-kai", "Tokio; pirámide disciplinada; préstamos y construcción"], ["Aizukotetsu-kai", "Kioto; federación de Kansai, frente unido ante el exterior"], ["Kokuryū-kai", "Dragón Negro: ultranacionalista y violento"]]) + P("Crea tus propios clanes: los sufijos -gumi, -kai, -ikka y -rengō indican grupo, asociación, familia o federación.")],
    ["Pronunciación", UL(["Las vocales suenan como en castellano.", "La «r» siempre suave (como en «amarillo»).", "«sh» como en inglés; «j» parecida a «ll»; «z» como una «s» sonora; «h» ligeramente aspirada."])],
    ["Reglas activas", tablaHtml(["Regla", "Efecto"], [["John Woo", "Disparos SA hasta tu Disparar; +1 a la Dificultad tras el primero"], ["«Beat» Takeshi", "1 Drama cancela todo el daño menos 1, que el Blindaje no para"], ["Takashi Miike", "Recarga fuera de cámara; el DJ paga 1 Drama para dejarte sin balas"]])],
    ["Filmografía", UL(["Outrage I-III · Sonatine · Brother (Takeshi Kitano)", "Shinjuku Outlaw · Bodyguard Kiba · Full Metal Yakuza (Takashi Miike)", "Onibi (Rokuro Mochizuki)", "Drunken Angel (Akira Kurosawa)", "Youth of the Beast (Seijun Suzuki)", "Giri/Haji (serie)", "La saga de videojuegos Yakuza / Like a Dragon"])]
  ])];
}

export function diarioDeriva(pack) {
  return [diario(pack, "A la deriva · Estrés y trauma", [
    ["Antes de jugar", P("Estas reglas representan de forma muy simplificada problemas de salud mental. Úsalas con empatía y con el acuerdo de toda la mesa. Si necesitas ayuda de verdad, habla con un profesional.")],
    ["El estrés", P("Ante una situación estresante, RlS (Esforzarse) contra su Dificultad; si falla, recibe Estrés (los dados se leen como los de Daño). Una tirada por tipo de situación y escena; si se solapan, solo la peor.") +
      tablaHtml(["Casillas", "Estado", "Efecto"], [["1-4", "Tranquilo", "—"], ["5-6", "Inquieto", "−1 a las RlS"], ["7", "Nervioso", "−2"], ["8", "Crisis", "Tabla de Crisis, chequeo de Trauma, −4"]]) +
      P("<b>Frío como el acero:</b> 1 Drama cancela 1 punto de Estrés. <b>Tranquilizantes:</b> −2 Estrés, somnolencia y riesgo de adicción. <b>¡Arriba, soldado!:</b> un aliado RlS (Persuadir) 12 + casillas para sacarlo de la crisis o quitarle una casilla.")],
    ["Trauma y patologías", P("Al entrar en Crisis: chequeo de Trauma, RlS (Esforzarse) 14 sin el −4. Si falla, gana una patología Leve (1d6) o agrava una existente.") +
      tablaHtml(["Grado", "Control", "Cuándo", "Episodio"], [["Leve", "12", "Al ganar Estrés", "1d6 horas, −1"], ["Moderado", "14", "Al ganar Estrés o con dos unos en una RlS", "2d6 horas, −2"], ["Agudo", "18", "Al ganar Estrés o con cualquier uno", "1d6 días, incapacitado"]]) +
      P("Fármacos específicos: +4 al control y −1 a lo social o mental. Recuperación en terapia: Agudo 6 meses (14), Moderado 3 meses (12), Leve 1 mes (10).")],
    ["Recuperar estrés", tablaHtml(["Casilla", "Tiempo"], [["Tranquilo", "15 minutos"], ["Inquieto", "1 hora"], ["Nervioso", "1 día"], ["Crisis", "1 semana"]]) + P("Con tratamiento, la mitad.")]
  ])];
}

export function tablasBase(pack) {
  const K = (n, filas) => tabla(pack, n, "1d6", filas.map((t, i) => [i + 1, i + 1, t]), { img: `${RUTA}/icons/ui/contactos.svg` });
  return [
    tabla(pack, "Motivaciones", "2d6", [[2, 3, "Patriotismo"], [4, 5, "Sentido del deber"], [6, 7, "Ansia de emociones"], [8, 9, "Sentido de la justicia"], [10, 10, "Dinero"], [11, 11, "Poder"], [12, 12, "Ansia de violencia"]]),
    tabla(pack, "Virtudes", "2d6", [[2, 3, "Autocontrol: siempre templado"], [4, 5, "Discreto: perfil bajo"], [6, 7, "Optimista: ve el lado bueno"], [8, 9, "Adaptable: los cambios no le hunden"], [10, 10, "Prudente: evalúa antes de lanzarse"], [11, 11, "Pulcro: busca la perfección"], [12, 12, "Confiable: cumple lo que promete"]]),
    tabla(pack, "Defectos", "2d6", [[2, 3, "Cruel: disfruta haciendo daño"], [4, 5, "Terco: no atiende a razones"], [6, 7, "Pesimista: espera lo peor"], [8, 9, "Arrogante: se cree mejor que nadie"], [10, 10, "Vago: el mínimo esfuerzo"], [11, 11, "Mezquino: poco noble"], [12, 12, "Corrupto: cae en los vicios"]]),
    K("KAG · ¿De qué lo conoces?", ["Os criasteis juntos.", "Estudiasteis juntos.", "Habéis trabajado juntos.", "Tuvisteis una relación personal.", "Es amigo de un amigo.", "Sale con una de tus exparejas."]),
    K("KAG · ¿Cómo es vuestra relación?", ["Muy mala.", "Mala.", "Regular.", "Buena.", "Muy buena.", "Uña y carne."]),
    K("KAG · ¿Cómo acabó la última vez?", ["Muy mal.", "Mal.", "Normal.", "Bien.", "Muy bien.", "Especialmente bien."]),
    K("KAG · ¿Quién está obligado?", ["Le debes una muy gorda.", "Le debes una.", "Estáis en paz.", "Te debe una.", "Te debe una muy gorda.", "¿Quién lleva la cuenta?"]),
    K("KAG · ¿Qué puede hacer por ti?", ["Lo hará, a cambio de algo muy importante o peligroso.", "Lo hará, con garantías, compensación o tiempo.", "Puede, pero no quiere.", "No sabe si podrá, pero lo intentará.", "Lo hará sin preguntas.", "Lo hará, pero te pedirá algo personal."])
  ];
}

export function tablasCine(pack, conNombres = false) {
  const out = [tabla(pack, "Motivaciones (cine)", "2d6", [[2, 3, "Lealtad (a una persona o grupo)"], [4, 5, "Honor"], [6, 7, "Ansia de emociones"], [8, 9, "Sentido de la justicia"], [10, 10, "Dinero"], [11, 11, "Poder"], [12, 12, "Ansia de violencia"]])];
  if (conNombres) {
    const lista = (n, arr) => tabla(pack, n, `1d${arr.length}`, arr.map((t, i) => [i + 1, i + 1, t]), { img: `${RUTA}/icons/ui/historia.svg` });
    out.push(lista("Nombres japoneses (masculinos)", ["Akira", "Hayato", "Hiroki", "Hotaru", "Kaito", "Kazuo", "Kazuma", "Ken", "Kenji", "Kentaro", "Ren", "Rin", "Rintaro", "Ryu", "Ryunosuke", "Sasuke", "Shin", "Shun", "Tadashi", "Taiga", "Takeshi", "Takumi", "Tsubasa", "Yamato", "Yuri"]));
    out.push(lista("Nombres japoneses (femeninos)", ["Aiko", "Akane", "Ayame", "Hanako", "Haruka", "Hikari", "Hinata", "Kaede", "Kaori", "Kazumi", "Nanami", "Nami", "Naomi", "Natsuki", "Nozomi", "Megumi", "Mei", "Mika", "Mizuki", "Momoka", "Ran", "Sakura", "Shizuka", "Yoshimi", "Yuki"]));
    out.push(lista("Apellidos japoneses", ["Abe", "Fujimoto", "Fujita", "Hamasaki", "Hayashi", "Himura", "Ikeda", "Inoue", "Kawaguchi", "Kimura", "Maeda", "Maki", "Matsushita", "Minami", "Miyamoto", "Mizushima", "Nakano", "Oshiro", "Saito", "Takashi", "Takenaka", "Ueda", "Watanabe", "Yamaguchi", "Yamamoto"]));
  }
  return out;
}

export function tablasDeriva(pack) {
  return [
    tabla(pack, "Crisis", "1d6", [[1, 1, "Catatonia: paralizado 1d6 minutos"], [2, 2, "Desmayo: 1d6 minutos; si la causa sigue, nueva crisis"], [3, 3, "Histeria: 1d6 minutos sin poder hacer otra cosa"], [4, 4, "Huida: escapa sin medir el peligro 1d6 minutos"], [5, 5, "Furia: ataca la causa hasta que desaparezca o 1d6 minutos"], [6, 6, "Delirio: actúa como si la causa no existiera 1d6 minutos"]], { img: `${RUTA}/icons/ui/psique.svg` }),
    tabla(pack, "Patologías", "1d6", [[1, 1, "Ansiedad libre flotante"], [2, 2, "Depresión"], [3, 3, "Paranoia"], [4, 4, "Amnesia / Delirios"], [5, 5, "Fobia"], [6, 6, "Fatiga crónica"]], { img: `${RUTA}/icons/ui/psique.svg` })
  ];
}

export function macros(pack) {
  const I = n => `${RUTA}/icons/ui/${n}.svg`;
  return [
    macro(pack, "Mesa del DJ", "game.hds.MesaDJ.abrir();", I("mesa")),
    macro(pack, "Persecución", "game.hds.Persecucion.abrir();", I("maniobras")),
    macro(pack, "RlS rápida", `const caps = { acechar: "Acechar", conocer: "Conocer", construir: "Construir", detectar: "Detectar", disparar: "Disparar", esforzarse: "Esforzarse", hackear: "Hackear", luchar: "Luchar", moverse: "Moverse", operar: "Operar", persuadir: "Persuadir", tratar: "Tratar" };
const cap = await foundry.applications.api.DialogV2.wait({
  window: { title: "Resolver la Situación" },
  content: \`<select name="c">\${Object.entries(caps).map(([k, v]) => \`<option value="\${k}">\${v}</option>\`).join("")}</select>\`,
  buttons: [{ action: "ok", label: "Tirar", default: true, callback: (e, b) => b.form.elements.c.value }]
});
if (cap) game.hds.tirar(cap);`, I("dado")),
    macro(pack, "Recargar armas del token", `const actor = canvas.tokens.controlled[0]?.actor ?? game.user.character;
if (!actor) return ui.notifications.warn("Selecciona un token.");
for (const a of actor.items.filter(i => i.type === "arma" && i.system.cap.max && i.system.equipada)) await a.recargar();`, I("combate")),
    macro(pack, "+1 Drama a los seleccionados", `for (const t of canvas.tokens.controlled) {
  const a = t.actor; if (a?.type !== "personaje") continue;
  await a.update({ "system.drama.value": Math.min(3, a.system.drama.value + 1) });
}`, I("drama"))
  ];
}
