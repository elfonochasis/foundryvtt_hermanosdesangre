import { t, registraDatos } from "./i18n.mjs";
// Constantes de reglas de Hermanos de Sangre y sus hacks.
export const SYS = "hermanos-de-sangre";
export const RUTA = `systems/${SYS}`;

export const CAPACIDADES = {
  acechar: { label: "Acechar", abbr: "ACE", kanji: "潜", hanzi: "潛" },
  conocer: { label: "Conocer", abbr: "CON", kanji: "知", hanzi: "知" },
  construir: { label: "Construir", abbr: "CNS", kanji: "工", hanzi: "工" },
  detectar: { label: "Detectar", abbr: "DET", kanji: "察", hanzi: "察" },
  disparar: { label: "Disparar", abbr: "DIS", kanji: "銃", hanzi: "槍" },
  esforzarse: { label: "Esforzarse", abbr: "ESF", kanji: "忍", hanzi: "忍" },
  hackear: { label: "Hackear", abbr: "HAC", kanji: "電", hanzi: "電" },
  luchar: { label: "Luchar", abbr: "LUC", kanji: "拳", hanzi: "拳" },
  moverse: { label: "Moverse", abbr: "MOV", kanji: "走", hanzi: "走" },
  operar: { label: "Operar", abbr: "OPE", kanji: "車", hanzi: "車" },
  persuadir: { label: "Persuadir", abbr: "PER", kanji: "話", hanzi: "話" },
  tratar: { label: "Tratar", abbr: "TRA", kanji: "医", hanzi: "醫" }
};
export const CAPS_BASICAS = ["acechar", "detectar", "disparar", "esforzarse", "luchar", "moverse"];

export const ESTIMACION = ["Incompetente", "Novato", "Profesional", "Experto", "Maestro", "Gran Maestro"];

/** Capacidad enfrentada por defecto (activa → pasiva del rival). */
export const ENFRENTADA = {
  luchar: "luchar", acechar: "detectar", moverse: "moverse", operar: "operar",
  hackear: "hackear", construir: "construir", persuadir: "esforzarse", detectar: "acechar"
};

export const DIFICULTADES = [
  { valor: 8, label: "Muy fácil" }, { valor: 10, label: "Fácil" }, { valor: 12, label: "Normal" },
  { valor: 14, label: "Difícil" }, { valor: 16, label: "Muy difícil" }, { valor: 18, label: "Prácticamente imposible" }
];
export const etiquetaDificultad = d => d <= 9 ? t("hermanos-de-sangre.UI.MuyFacil") : d <= 11 ? t("hermanos-de-sangre.UI.Facil") : d <= 13 ? "Normal" : d <= 15 ? t("hermanos-de-sangre.UI.Dificil") : d <= 17 ? t("hermanos-de-sangre.UI.MuyDificil") : t("hermanos-de-sangre.UI.PracticamenteImposible");

export const ALCANCES = {
  bocajarro: { label: "Bocajarro", dif: 10, dist: "< 2 m", orden: 0 },
  corto: { label: "Corto", dif: 12, dist: "2–20 m", orden: 1 },
  medio: { label: "Medio", dif: 14, dist: "21–100 m", orden: 2 },
  largo: { label: "Largo", dif: 16, dist: "101–300 m", orden: 3 },
  extremo: { label: "Extremo", dif: 18, dist: "301–600 m", orden: 4 }
};

/** Tipos de arma: alcance efectivo por defecto y familia. */
export const TIPOS_ARMA = {
  desarmado: { label: "Desarmado", familia: "cac", ae: null },
  cac: { label: "Cuerpo a cuerpo", familia: "cac", ae: null },
  arrojadiza: { label: "Arrojadiza", familia: "distancia", ae: "corto", capacidad: "disparar" },
  tiro: { label: "Arco / ballesta", familia: "distancia", ae: "medio", capacidad: "disparar" },
  corta: { label: "Pistola / revólver", familia: "fuego", ae: "corto", capacidad: "disparar" },
  subfusil: { label: "Subfusil", familia: "fuego", ae: "medio", capacidad: "disparar" },
  escopeta: { label: "Escopeta", familia: "fuego", ae: "medio", capacidad: "disparar" },
  fusil: { label: "Fusil", familia: "fuego", ae: "largo", capacidad: "disparar" },
  francotirador: { label: "Fusil de francotirador", familia: "fuego", ae: "extremo", capacidad: "disparar" },
  ametralladora: { label: "Ametralladora", familia: "fuego", ae: "extremo", capacidad: "disparar" },
  lanzagranadas: { label: "Lanzagranadas", familia: "fuego", ae: "largo", capacidad: "disparar" },
  pesada: { label: "Arma pesada", familia: "fuego", ae: "extremo", capacidad: "disparar" },
  granada: { label: "Granada", familia: "distancia", ae: "corto", capacidad: "disparar" },
  explosivo: { label: "Explosivo / mina", familia: "explosivo", ae: null, capacidad: "construir" },
  vehiculo: { label: "Arma de vehículo", familia: "fuego", ae: "extremo", capacidad: "operar" }
};
export const ARMAS_DOS_MANOS = ["fusil", "francotirador", "ametralladora", "escopeta", "lanzagranadas", "pesada"];

/** Efectos (Táctica, cap. 3). r = repetible. */
export const EFECTOS = {
  impulsoMoral: { label: "Impulso de moral", r: true, basico: true, desc: "−1 a la Dificultad de tu próxima RlS en esta escena." },
  danoCritico: { label: "Daño crítico", r: true, basico: true, ataque: true, desc: "+1D de daño." },
  refuerzoDramatico: { label: "Refuerzo dramático", r: true, basico: true, desc: "Ganas 1 punto de Drama." },
  agarrar: { label: "Agarrar", estado: "agarrado", desc: "No puede alejarse de quien lo sujeta ni usar objetos a dos manos." },
  aturdir: { label: "Aturdir", estado: "aturdido", desc: "Aturdido 1d6 asaltos: +2 a la Dificultad de todo." },
  cegar: { label: "Cegar", estado: "cegado", desc: "+2 a la Dificultad de lo que necesite la vista." },
  derribar: { label: "Derribar", estado: "derribado", desc: "Al suelo o empujado hasta dos metros." },
  desarmar: { label: "Desarmar", r: true, desc: "Le quitas el arma; con un segundo punto te la quedas." },
  destrozar: { label: "Destrozar", r: true, desc: "Elimina 1 punto de Blindaje o cobertura del blanco." },
  desjarretar: { label: "Desjarretar", estado: "desjarretado", desc: "+2 a la Dificultad de Moverse (o −1 Velocidad a un vehículo)." },
  hemorragia: { label: "Hemorragia", estado: "hemorragia", desc: "1 punto de daño sin Blindaje cada cinco asaltos." },
  incendiar: { label: "Incendiar", estado: "incendiado", desc: "1 punto de daño sin Blindaje cada dos asaltos." },
  luxar: { label: "Luxar", estado: "agarrado", desc: "Agarra y además causa el daño desarmado habitual." },
  puntoDebil: { label: "Punto débil", ataque: true, desc: "El ataque ignora el Blindaje." },
  puntoVital: { label: "Punto vital", r: true, ataque: true, desc: "+4D de daño." },
  tullir: { label: "Tullir", estado: "tullido", desc: "Un brazo inutilizado: +2 a lo que requiera ambos brazos." }
};

export const LOCALIZACIONES = {
  "": { label: "Sin localizar", efectos: [] },
  cabeza: { label: "Cabeza", efectos: ["aturdir", "puntoVital"] },
  brazo: { label: "Brazo", efectos: ["tullir"] },
  pierna: { label: "Pierna", efectos: ["desjarretar", "derribar"] },
  torso: { label: "Torso", efectos: ["puntoVital"] },
  puntoDebil: { label: "Punto débil", efectos: ["puntoDebil"] }
};

export const COBERTURAS = { 0: "Sin cobertura", 1: "1/4 de cuerpo (+1)", 2: "1/2 cuerpo (+2)", 3: "3/4 de cuerpo (+3)" };
export const VISIBILIDAD = { 0: "Diurna / bien iluminado", 1: "Penumbra, humo, niebla (+1)", 2: "Oscuridad, humo denso (+2)" };
export const MOV_TIRADOR = { 0: "Tirador quieto", 2: "Caminando o en vehículo (+2)", 3: "A la carrera (+3)" };
export const TAMANOS = { 0: "Humano o mayor", 1: "Menor de 1 m (+1)", 2: "Menor de 50 cm (+2)", 3: "Menor de 10 cm (+3)", 4: "Menor de 2 cm (+4)" };

/** Monitor de Estado: 8 casillas. */
export const MONITOR = [
  { id: "sano", label: "Sano", corto: "Sano" }, { id: "sano", label: "Sano" }, { id: "sano", label: "Sano" }, { id: "sano", label: "Sano" },
  { id: "herido", label: "Herido", corto: "Herido", dif: 1 }, { id: "grave", label: "Herido grave", corto: "Grave", dif: 2 },
  { id: "incapacitado", label: "Incapacitado", corto: "KO" }, { id: "muerto", label: "Muerto", corto: "Muerto" }
];
export const MONITOR_ESTRES = [
  { id: "tranquilo", label: "Tranquilo", corto: "Tranquilo" }, { id: "tranquilo", label: "Tranquilo" }, { id: "tranquilo", label: "Tranquilo" }, { id: "tranquilo", label: "Tranquilo" },
  { id: "inquieto", label: "Inquieto", corto: "Inquieto", pen: 1 }, { id: "inquieto", label: "Inquieto", pen: 1 },
  { id: "nervioso", label: "Nervioso", corto: "Nerv.", pen: 2 }, { id: "crisis", label: "Crisis", corto: "Crisis", pen: 4 }
];

export const ESTADOS_SALUD = {
  0: { id: "sano", label: "Sano", dif: 0 },
  5: { id: "herido", label: "Herido", dif: 1 },
  6: { id: "grave", label: "Herido grave", dif: 2 },
  7: { id: "incapacitado", label: "Incapacitado", dif: 0 },
  8: { id: "muerto", label: "Muerto", dif: 0 }
};
export function estadoSalud(marcadas) {
  if (marcadas >= 8) return ESTADOS_SALUD[8];
  if (marcadas >= 7) return ESTADOS_SALUD[7];
  if (marcadas >= 6) return ESTADOS_SALUD[6];
  if (marcadas >= 5) return ESTADOS_SALUD[5];
  return ESTADOS_SALUD[0];
}
export function estadoEstres(marcadas) {
  if (marcadas >= 8) return { id: "crisis", label: t("hermanos-de-sangre.UI.Crisis"), pen: 4 };
  if (marcadas >= 7) return { id: "nervioso", label: t("hermanos-de-sangre.UI.Nervioso"), pen: 2 };
  if (marcadas >= 5) return { id: "inquieto", label: t("hermanos-de-sangre.UI.Inquieto"), pen: 1 };
  return { id: "tranquilo", label: t("hermanos-de-sangre.UI.Tranquilo"), pen: 0 };
}

/** Recuperación (tiempos por casilla). */
export const CURACION = { sano: "1 día", herido: "2 días", grave: "4 días", incapacitado: "8 días" };
export const RECUPERA_ESTRES = { tranquilo: "15 minutos", inquieto: "1 hora", nervioso: "1 día", crisis: "1 semana" };

/** Vehículos. */
export const TIPOS_VEHICULO = { terrestre: "Terrestre", acuatico: "Acuático", aereo: "Aéreo" };
export const VEL_UNIDAD = { terrestre: 50, acuatico: 10, aereo: 200 };
export const ESTADOS_VEHICULO = [
  { id: "leve", corto: "Leve", label: "Daños leves", desc: "−1 Velocidad y Blindaje" },
  { id: "grave", corto: "Grave", label: "Daños graves", desc: "−2 Velocidad y Blindaje" },
  { id: "inmovilizado", corto: "Inmóvil", label: "Inmovilizado", desc: "Se detiene y no arranca" },
  { id: "destruido", corto: "Destr.", label: "Destruido", desc: "Irreparable" }
];
export const REPARAR = { sin: { dif: 10, horas: 1 }, leve: { dif: 12, horas: 2 }, grave: { dif: 14, horas: 4 }, inmovilizado: { dif: 16, horas: 8 } };
export const MOD_TERRENO = { 0: "Carretera, llano", 1: "Pista forestal (+1)", 2: "Terreno agreste (+2)", 3: "Campo a través (+3)" };
export const MOD_TRAFICO = { 0: "Sin tráfico", 1: "Moderado (+1)", 2: "Denso (+2)", 3: "Muy denso (+3)" };
export const MOD_VISIBILIDAD_V = { 0: "Buena", 1: "Mala (+1)", 2: "Muy mala (+2)", 3: "Sin visibilidad (+3)" };
export const MOD_CLIMA = { 0: "Despejado", 1: "Tormenta (+1)", 2: "Tormenta tropical (+2)", 3: "Huracán (+3)" };

export const MANIOBRAS = {
  perseguir: { label: "Perseguir", comp: "vel", desc: "Reduce la Distancia un escalón." },
  evadir: { label: "Evadir", comp: "vel", desc: "Aumenta la Distancia un escalón." },
  adelantar: { label: "Adelantar", comp: "vel", corta: true, desc: "Ponerse en paralelo o rebasar." },
  empujar: { label: "Empujar", comp: "est", corta: true, desc: "Sacar al rival de la vía; ambos sufren 1D/2." },
  cerrar: { label: "Cerrar el paso", comp: "est", corta: true, desc: "Obliga a detenerse o accidentarse." },
  cola: { label: "Ponerse a la cola", comp: "vel", aereo: true, desc: "Posición de tiro ventajosa." },
  zafarse: { label: "Zafarse", comp: "vel", aereo: true, desc: "Quitarse a quien está a tu cola." },
  fijar: { label: "Fijar blanco", aereo: true, desc: "+2 si el blanco tiene contramedidas." }
};

export const DISTANCIAS = [
  { id: "corta", label: "Corta", desc: "unos pocos metros" },
  { id: "media", label: "Media", desc: "unas decenas de metros" },
  { id: "larga", label: "Larga", desc: "un centenar de metros" },
  { id: "extrema", label: "Extrema", desc: "varios cientos de metros" }
];

/** Explosiones: área según dados. */
export function areaExplosion(d) {
  if (d <= 5) return t("hermanos-de-sangre.UI.Bocajarro2M");
  if (d <= 10) return t("hermanos-de-sangre.UI.CortoHasta20M");
  if (d <= 20) return t("hermanos-de-sangre.UI.MedioHasta100M");
  if (d <= 30) return t("hermanos-de-sangre.UI.LargoHasta300M");
  if (d <= 40) return t("hermanos-de-sangre.UI.ExtremoHasta600M");
  return t("hermanos-de-sangre.UI.VariosKilometrosACriterioDelDj");
}

/** Tablas de rasgos (2d6). */
export const TABLA_MOTIVACIONES = {
  base: [[2, 3, "Patriotismo"], [4, 5, "Sentido del deber"], [6, 7, "Ansia de emociones"], [8, 9, "Sentido de la justicia"], [10, 10, "Dinero"], [11, 11, "Poder"], [12, 12, "Ansia de violencia"]],
  cine: [[2, 3, "Lealtad (a una persona o grupo)"], [4, 5, "Honor"], [6, 7, "Ansia de emociones"], [8, 9, "Sentido de la justicia"], [10, 10, "Dinero"], [11, 11, "Poder"], [12, 12, "Ansia de violencia"]]
};
export const TABLA_VIRTUDES = [[2, 3, "Autocontrol"], [4, 5, "Discreto"], [6, 7, "Optimista"], [8, 9, "Adaptable"], [10, 10, "Prudente"], [11, 11, "Pulcro"], [12, 12, "Confiable"]];
export const TABLA_DEFECTOS = [[2, 3, "Cruel"], [4, 5, "Terco"], [6, 7, "Pesimista"], [8, 9, "Arrogante"], [10, 10, "Vago"], [11, 11, "Mezquino"], [12, 12, "Corrupto"]];
export const buscarTabla = (tabla, n) => tabla.find(([a, b]) => n >= a && n <= b)?.[2] ?? "";

/** KAG: contactos por número de PJ. */
export const kagPorPJ = n => n >= 4 ? 1 : n >= 2 ? 2 : 4;
export const KAG_MODALIDAD = {
  generalista: { label: "Generalista", desc: "Nivel 2" },
  concentrado: { label: "Concentrado", desc: "Nivel 1 con tres Capacidades a 3" },
  especialista: { label: "Especialista", desc: "Nivel 1 con una Capacidad a 4" }
};
export const KAG_TABLAS = {
  deQue: { label: "¿De qué lo conoces?", filas: ["Os criasteis juntos.", "Estudiasteis juntos.", "Habéis trabajado juntos.", "Tuvisteis una relación personal (amistad o romance).", "Es amigo de un amigo.", "Sale con una de tus exparejas."] },
  relacion: { label: "¿Cómo es vuestra relación?", filas: ["Muy mala: acabaréis a golpes.", "Mala: no podéis compartir sala sin discutir.", "Regular: os toleráis entre pullas.", "Buena: os caéis bien.", "Muy buena: amistad o algo más íntimo.", "Uña y carne."] },
  ultimaVez: { label: "¿Cómo acabó la última vez?", filas: ["Muy mal: acabó en muy malos términos.", "Mal: la cosa no fue bien.", "Normal: ni más ni menos.", "Bien: os despedisteis en sintonía.", "Muy bien: algo para recordar.", "Especialmente bien: conectasteis de verdad."] },
  obligado: { label: "¿Quién está obligado?", filas: ["Le debes una muy gorda: sacrificó algo por ti.", "Le debes una.", "Estáis en paz.", "Te debe una.", "Te debe una muy gorda: sacrificaste algo por él.", "¿Quién lleva la cuenta?"] },
  quePuede: { label: "¿Qué puede hacer por ti?", filas: ["Lo hará, pero pedirá algo muy importante o peligroso a cambio.", "Lo hará, pero necesita garantías, compensación, información o tiempo.", "Puede, pero no quiere: tendrás que convencerle.", "No está seguro de poder, pero lo intentará.", "Lo hará. Sin preguntas.", "Lo hará, pero te pedirá algo personal o complicado."] }
};

/** A la deriva: situaciones estresantes. */
export const SITUACIONES_ESTRES = [
  { id: "moral", label: "Actuar contra la propia moralidad", dif: 10, estres: "1" },
  { id: "plan", label: "El plan se ha ido al garete", dif: 12, estres: "1D" },
  { id: "sangreFria", label: "Matar a sangre fría", dif: 12, estres: "2" },
  { id: "masacre", label: "Participar en una masacre", dif: 14, estres: "3D" },
  { id: "humillado", label: "Ser humillado", dif: 12, estres: "2" },
  { id: "herido", label: "Ser herido en combate", dif: 12, estres: "2D" },
  { id: "tortura", label: "Ser torturado", dif: 16, estres: "3D" },
  { id: "vidaMuerte", label: "Situación de vida o muerte", dif: 12, estres: "1D" },
  { id: "anormal", label: "Situación anormal, sobrenatural o alienígena", dif: 14, estres: "1D" },
  { id: "horror", label: "Contemplar un horror cósmico", dif: 18, estres: "6D" },
  { id: "companeroMuere", label: "Ver morir a un compañero en combate", dif: 14, estres: "2D" },
  { id: "companeroHerido", label: "Ver a un compañero herido de gravedad", dif: 12, estres: "1D" },
  { id: "serQuerido", label: "Ver morir a un ser querido", dif: 12, estres: "2D" }
];
export const TABLA_CRISIS = [
  { n: 1, id: "catatonia", label: "Catatonia", desc: "Rígido y paralizado por el terror durante 1d6 minutos." },
  { n: 2, id: "desmayo", label: "Desmayo", desc: "Pierde el sentido 1d6 minutos. Si al despertar la causa sigue ahí, nueva crisis." },
  { n: 3, id: "histeria", label: "Histeria", desc: "Grita, llora o ríe sin control durante 1d6 minutos; no puede hacer otra cosa." },
  { n: 4, id: "huida", label: "Huida", desc: "Escapa por la vía más directa, sin medir el peligro, durante 1d6 minutos. Acorralado: repite la tabla." },
  { n: 5, id: "furia", label: "Furia", desc: "Ataca salvajemente la causa hasta que desaparezca o pasen 1d6 minutos." },
  { n: 6, id: "delirio", label: "Delirio", desc: "Durante 1d6 minutos actúa como si la causa no existiera, con peligro evidente." }
];
export const PATOLOGIAS = [
  { n: 1, id: "ansiedad", label: "Ansiedad libre flotante" },
  { n: 2, id: "depresion", label: "Depresión" },
  { n: 3, id: "paranoia", label: "Paranoia" },
  { n: 4, id: "amnesia", label: "Amnesia / Delirios" },
  { n: 5, id: "fobia", label: "Fobia" },
  { n: 6, id: "fatiga", label: "Fatiga crónica" }
];
export const GRADOS = {
  leve: { label: "Leve", dif: 12, pen: 1, duracion: "1d6 horas", formula: "1d6", unidad: "horas", recuperar: { meses: 1, dif: 10 } },
  moderado: { label: "Moderado", dif: 14, pen: 2, duracion: "2d6 horas", formula: "2d6", unidad: "horas", recuperar: { meses: 3, dif: 12 } },
  agudo: { label: "Agudo", dif: 18, pen: 5, duracion: "1d6 días", formula: "1d6", unidad: "días", recuperar: { meses: 6, dif: 14 } }
};

/** Estados de token (iconos game-icons). */
export const ESTADOS = [
  { id: "aturdido", name: "Aturdido", img: `${RUTA}/icons/estados/aturdido.svg` },
  { id: "agarrado", name: "Agarrado", img: `${RUTA}/icons/estados/agarrado.svg` },
  { id: "cegado", name: "Cegado", img: `${RUTA}/icons/estados/cegado.svg` },
  { id: "derribado", name: "Derribado", img: `${RUTA}/icons/estados/derribado.svg` },
  { id: "desjarretado", name: "Desjarretado", img: `${RUTA}/icons/estados/desjarretado.svg` },
  { id: "tullido", name: "Tullido", img: `${RUTA}/icons/estados/tullido.svg` },
  { id: "hemorragia", name: "Hemorragia", img: `${RUTA}/icons/estados/hemorragia.svg` },
  { id: "incendiado", name: "Incendiado", img: `${RUTA}/icons/estados/incendiado.svg` },
  { id: "apuntando", name: "Apuntando", img: `${RUTA}/icons/estados/apuntando.svg` },
  { id: "acubierto", name: "A cubierto", img: `${RUTA}/icons/estados/acubierto.svg` },
  { id: "incapacitado", name: "Incapacitado", img: `${RUTA}/icons/estados/incapacitado.svg` },
  { id: "muerto", name: "Muerto", img: `${RUTA}/icons/estados/muerto.svg` },
  { id: "crisis", name: "Crisis", img: `${RUTA}/icons/estados/crisis.svg` }
];

registraDatos({ CAPACIDADES, ESTIMACION, DIFICULTADES, ALCANCES, TIPOS_ARMA, EFECTOS, LOCALIZACIONES, COBERTURAS, VISIBILIDAD, MOV_TIRADOR, TAMANOS, MONITOR, MONITOR_ESTRES, ESTADOS_SALUD, CURACION, RECUPERA_ESTRES, TIPOS_VEHICULO, ESTADOS_VEHICULO, MOD_TERRENO, MOD_TRAFICO, MOD_VISIBILIDAD_V, MOD_CLIMA, MANIOBRAS, DISTANCIAS, TABLA_MOTIVACIONES, KAG_MODALIDAD, KAG_TABLAS, SITUACIONES_ESTRES, TABLA_CRISIS, PATOLOGIAS, GRADOS, ESTADOS });
