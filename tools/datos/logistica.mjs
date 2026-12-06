// Logística (cap. 4): armas, blindaje, equipo, patógenos y vehículos. Valores de juego; descripciones propias.
import { item, actor, p, icono, iconoActor } from "./comun.mjs";

const arma = (pack, name, tipo, dano, extra = {}, img = "pistola", desc = "") => item(pack, {
  name, type: "arma", img: icono(`arma-${img}`),
  system: {
    tipo, dano, efectos: extra.efectos ?? [], modos: { sa: true, r3: false, fa: false, ...(extra.modos ?? {}) },
    cap: { valor: extra.cap?.[0] ?? 0, max: extra.cap?.[0] ?? 0, tipo: extra.cap?.[1] ?? "C" },
    explosivo: !!extra.explosivo, porKg: !!extra.porKg, kg: 1, aturdeAuto: !!extra.aturde, etiquetas: extra.etiquetas ?? "",
    alcance: extra.alcance ?? "", cantidad: extra.cantidad ?? 1, equipada: true, cargaTeatral: false,
    accesorios: { mira: 0, holografica: false, laser: false, nocturna: false, silenciador: false, agarre: false, linterna: false, lanzagranadas: false },
    descripcion: desc ? p(desc) : ""
  }
});

const H = "hemorragia", A = "aturdir", D = "derribar", G = "agarrar", PV = "puntoVital", DZ = "destrozar", I = "incendiar";

export function armasCaC(pack, { japonesas = false } = {}) {
  const tag = japonesas ? "espada-japonesa" : "";
  const l = [
    ["Bastón largo / Bō", "cac", 2, [A, D], "baston", "Bastón de cerca de 1,8 m usado en muchas artes marciales."],
    ["Cadena", "cac", 1, [A, D, G], "cadena"],
    ["Cuchillo de cocina", "cac", 2, [H], "cuchillo"],
    ["Cuchillo de combate", "cac", 3, [H, PV], "cuchillo"],
    ["Desarmado", "desarmado", 1, [A, D], "puno", "El daño desarmado se divide a la mitad (redondeando abajo) salvo con Artes marciales o Puños de acero."],
    ["Hacha", "cac", 3, [H, DZ], "hacha"],
    ["Katana", "cac", 4, [H, PV], "katana", "Sable japonés de filo extremo, a una o dos manos.", tag || "espada-japonesa"],
    ["Látigo", "cac", 1, [A, D, G], "latigo"],
    ["Motosierra", "cac", 4, [H, DZ, PV], "motosierra"],
    ["Navaja", "cac", 1, [H], "cuchillo"],
    ["Nudillera", "cac", 1, [A, D, PV], "nudillera"],
    ["Nunchaku", "cac", 2, [A, G], "nunchaku", "Dos palos cortos unidos por una cadena que se hacen girar a gran velocidad."],
    ["Palo / Jo / Tambo", "cac", 2, [A, D], "baston"],
    ["Taser", "cac", 0, [], "taser", "Aturde sin necesidad de gastar puntos de Efecto."],
    ["Tonfa / Porra policial", "cac", 2, [A, D], "porra"]
  ];
  if (japonesas) {
    l.push(["Tanto", "cac", 2, [H, PV], "tanto", "Cuchillo largo, ligeramente curvo; el de la ceremonia del yubitsume.", "espada-japonesa"]);
    l.push(["Wakizashi", "cac", 3, [H, PV], "katana", "Katana corta, símbolo de estatus y fácil de ocultar.", "espada-japonesa"]);
  } else {
    l.push(["Bayoneta", "cac", 3, [H, PV], "cuchillo"]);
    l.push(["Espada", "cac", 4, [H, DZ], "espada"]);
  }
  return l.map(([n, t, d, ef, img, desc, et]) => arma(pack, n, t, d, { efectos: ef, aturde: n === "Taser", etiquetas: et ?? "" }, img, desc));
}

export function armasFuego(pack) {
  return [
    arma(pack, "Arco de poleas", "tiro", 3, { efectos: [H], cap: [1, "I"] }, "arco"),
    arma(pack, "Ballesta automática", "tiro", 4, { efectos: [H], cap: [6, "I"] }, "ballesta"),
    arma(pack, "Revólver (bajo calibre)", "corta", 3, { efectos: [H], cap: [6, "I"] }, "revolver", ".22, 9 mm, .38"),
    arma(pack, "Revólver (alto calibre)", "corta", 4, { efectos: [H], cap: [6, "I"] }, "revolver", ".357, .44, .45"),
    arma(pack, "Pistola (bajo calibre)", "corta", 3, { efectos: [H], cap: [15, "C"] }, "pistola", ".22, 9 mm, .38"),
    arma(pack, "Pistola (alto calibre)", "corta", 4, { efectos: [H], cap: [7, "C"] }, "pistola", ".357, .44, .45"),
    arma(pack, "Pistola taser", "corta", 0, { cap: [4, "I"], aturde: true }, "taser", "Aturde sin necesidad de gastar puntos de Efecto."),
    arma(pack, "Subfusil (bajo calibre)", "subfusil", 3, { efectos: [H], cap: [32, "C"], modos: { r3: true, fa: true } }, "subfusil", "9 mm, 7,65 mm"),
    arma(pack, "Subfusil (alto calibre)", "subfusil", 4, { efectos: [H], cap: [20, "C"], modos: { r3: true, fa: true } }, "subfusil", ".45, 10 mm"),
    arma(pack, "Fusil de asalto (5,56)", "fusil", 5, { efectos: [H], cap: [24, "C"], modos: { fa: true } }, "fusil"),
    arma(pack, "Fusil de asalto (7,62)", "fusil", 6, { efectos: [H], cap: [20, "C"], modos: { fa: true } }, "fusil"),
    arma(pack, "Fusil de caza", "fusil", 4, { efectos: [H], cap: [6, "I"] }, "rifle", ".22, .300"),
    arma(pack, "Fusil de francotirador (12,7 mm)", "francotirador", 6, { efectos: [H], cap: [5, "C"] }, "francotirador"),
    arma(pack, "Escopeta de caza", "escopeta", 3, { efectos: [H, DZ], cap: [2, "I"] }, "escopeta", "Calibre 12."),
    arma(pack, "Escopeta de asalto (corredera)", "escopeta", 4, { efectos: [H, DZ], cap: [6, "I"] }, "escopeta", "Calibre 12. La de las recargas con estilo."),
    arma(pack, "Ametralladora ligera (7,62)", "ametralladora", 7, { efectos: [H, DZ], cap: [100, "L"], modos: { sa: false, fa: true } }, "ametralladora"),
    arma(pack, "Ametralladora pesada (12,7 mm)", "ametralladora", 8, { efectos: [H, DZ], cap: [100, "L"], modos: { sa: false, fa: true } }, "ametralladora"),
    arma(pack, "Lanzagranadas (40 mm)", "lanzagranadas", 5, { efectos: [DZ, H], cap: [6, "I"], explosivo: true }, "lanzagranadas", "El daño depende de la granada: por defecto, explosiva (5D)."),
    arma(pack, "Lanzagranadas acoplado (40 mm)", "lanzagranadas", 5, { efectos: [DZ, H], cap: [1, "I"], explosivo: true }, "lanzagranadas", "Bajo el cañón de un arma larga. Daño según la granada.")
  ];
}

export function explosivos(pack) {
  return [
    arma(pack, "Granada explosiva", "granada", 5, { efectos: [DZ, H], explosivo: true, cantidad: 2 }, "granada"),
    arma(pack, "Granada incendiaria", "granada", 4, { efectos: [I, DZ], explosivo: true, cantidad: 1 }, "granada", "Incendiar y Destrozar."),
    arma(pack, "Granada aturdidora", "granada", 0, { aturde: true, cantidad: 2 }, "aturdidora", "Aturde 1d6 asaltos a todo el que esté a tres metros."),
    arma(pack, "Granada de gas lacrimógeno", "granada", 0, { cantidad: 1 }, "humo", "Llena de gas CS unos doce metros: quien esté dentro queda expuesto."),
    arma(pack, "Granada de humo", "granada", 0, { cantidad: 2 }, "humo", "Humo denso en unos doce metros: +3 a la Dificultad de disparar a través."),
    arma(pack, "Mina antipersona", "explosivo", 4, { efectos: [DZ, H, PV], explosivo: true }, "mina", "Encontrarla enterrada: RlS (Detectar) 14. Un fallo crítico la activa."),
    arma(pack, "Mina antivehículo", "explosivo", 9, { efectos: [DZ, I, PV], explosivo: true }, "mina"),
    arma(pack, "Lanzacohetes (ojiva HEAT)", "pesada", 10, { efectos: [DZ, PV], explosivo: true, cap: [1, "I"] }, "lanzacohetes"),
    arma(pack, "Lanzacohetes (fragmentación)", "pesada", 8, { efectos: [DZ, H, PV], explosivo: true, cap: [1, "I"] }, "lanzacohetes"),
    arma(pack, "Lanzacohetes (termobárica)", "pesada", 8, { efectos: [DZ, I, PV], explosivo: true, cap: [1, "I"] }, "lanzacohetes"),
    arma(pack, "Explosivo plástico", "explosivo", 6, { efectos: [DZ, PV], explosivo: true, porKg: true }, "c4", "6D por kilo. Necesita detonador; uno remoto llega a unos 2 km (o más con un móvil)."),
    arma(pack, "Explosivo casero", "explosivo", 2, { efectos: [DZ, PV], explosivo: true, porKg: true }, "c4", "2D por kilo. Productos de limpieza o agrícolas y un cebador."),
    arma(pack, "Cañón automático", "vehiculo", 10, { efectos: [DZ, H], cap: [1000, "I"] }, "ametralladora"),
    arma(pack, "Ametralladora pesada de vehículo", "vehiculo", 9, { efectos: [DZ, H], cap: [500, "L"], modos: { sa: false, fa: true } }, "ametralladora"),
    arma(pack, "Lanzacohetes de vehículo", "vehiculo", 10, { efectos: [DZ, H], cap: [30, "I"], explosivo: true }, "lanzacohetes"),
    arma(pack, "Misil", "vehiculo", 10, { efectos: [DZ, PV], explosivo: true, cap: [1, "I"] }, "misil", "Guiado: requiere Fijar blanco."),
    arma(pack, "Bomba", "vehiculo", 20, { efectos: [DZ, I, H, PV], explosivo: true, cap: [1, "I"] }, "bomba")
  ];
}

export function blindajes(pack) {
  return [["Escudo antidisturbios", 1, "escudo"], ["Chaleco de kevlar", 1, "chaleco"], ["Armadura balística", 2, "chaleco"], ["Traje antiexplosivos", 3, "traje"]]
    .map(([n, v, img]) => item(pack, { name: n, type: "blindaje", img: icono(`eq-${img}`), system: { valor: v, equipado: true, descripcion: "" } }));
}

const EQUIPO = [
  ["Botiquín de campaña", "botiquin", "Material para emergencias e intervenciones sencillas."],
  ["Botiquín portátil", "botiquin", "Lo básico para atender una emergencia."],
  ["Cámara de fibra óptica", "camara", "Microcámara que se cuela por ranuras para ver al otro lado."],
  ["Comunicador militar", "radio", "Hasta 10 km, varios canales, rastreo de banda y canal cifrado."],
  ["Desfibrilador portátil", "desfibrilador", "Con «Quédate conmigo», la Dificultad baja de 18 a 16.", "desfibrilador"],
  ["Dron de vigilancia", "dron", "Una hora de autonomía, 10 km de alcance, cámara HD con visión nocturna y vuelta a casa automática."],
  ["Dron profesional", "dron", "Media hora de autonomía, 3 km, cámara HD y GPS."],
  ["Equipo de escalada", "cuerda", "Unos 40 m de cuerda, arneses, mosquetones, bloqueadores y anclajes."],
  ["Equipo de supervivencia", "supervivencia", "Manta térmica, luces químicas, calor químico, pastillas potabilizadoras, navaja y brújula."],
  ["GPS", "gps", "Geolocalización precisa por satélite."],
  ["Lanzador de bengalas", "bengala", "Dispara una bengala de emergencia."],
  ["Manos libres", "radio", "Auriculares y micro; los subvocales captan hasta los susurros."],
  ["Menaje de campaña", "mochila", "Cantimplora, marmita y cubiertos."],
  ["Ordenador portátil", "portatil", "Uno corriente; la batería dura unas tres horas."],
  ["Ordenador portátil militar", "portatil", "Maletín a prueba de golpes; la batería aguanta un día."],
  ["Prismáticos", "prismaticos", "Para ver de lejos."],
  ["Ración MRE", "racion", "Comida de campaña que se calienta sin llama."],
  ["Rastreador GPS", "gps", "Del tamaño de un botón, adhesivo o magnético; unas doce horas de batería."],
  ["Teléfono satélite", "telefono", "Línea segura con alcance global donde haya cobertura."],
  ["Transceptor militar", "radio", "Mochila con unos 500 km de alcance, cifrado, saltos de frecuencia y baliza."],
  ["Transceptor portátil", "radio", "Unos 300 km de alcance, varios canales."],
  ["Visor nocturno", "nocturno", "Elimina las penalizaciones por mala iluminación."],
  ["Walkie talkie", "radio", "Hasta 5 km, varios canales."],
  ["Mira telescópica", "mira", "Apuntando: −1, −2 o −3 a la Dificultad por alcance (según aumentos). Márcala en el arma."],
  ["Mira holográfica", "mira", "−1 a la Dificultad por alcance. Márcala en el arma."],
  ["Puntero láser", "mira", "−1 a la Dificultad por alcance. Márcalo en el arma."],
  ["Silenciador / supresor", "silenciador", "Detectar el disparo tiene +3 a la Dificultad. Los supresores se recalientan con tres asaltos de fuego automático por minuto."],
  ["Agarre, bípode o trípode", "bipode", "Apuntando con él, −1 adicional a la Dificultad."],
  ["Linterna táctica", "linterna", "A alcance Corto, elimina hasta 2 puntos de penalización por luz."],
  ["Tranquilizantes", "pastillas", "A la deriva: una dosis elimina 2 de Estrés, con somnolencia (−1) y riesgo de adicción.", "tranquilizantes"]
];

export function equipo(pack) {
  return EQUIPO.map(([n, img, d, et]) => item(pack, { name: n, type: "equipo", img: icono(`eq-${img}`), system: { cantidad: 1, etiquetas: et ?? "", descripcion: p(d) } }));
}

export function patogenos(pack) {
  return [
    ["Gas CS", "Contacto, respirado", 3, "Irritación de ojos y dificultad para respirar al menos 3d6 minutos: Aturdido mientras dure."],
    ["Veneno de serpiente cascabel", "Intravenoso (mordedura)", 4, "Inflamación y fiebre 2d6 horas: una casilla del Monitor de Estado por hora."],
    ["Gas neurotóxico", "Contacto, respirado", 6, "Muerte en 2d6 asaltos por fallo multiorgánico."]
  ].map(([n, t, v, d]) => item(pack, { name: n, type: "patogeno", img: icono("patogeno"), system: { transmisor: t, virulencia: v, efectoMecanico: "", descripcion: p(d) } }));
}

const VEH = [
  // nombre, tipo, vel, est, tri, pas, bli, rasgos, icono
  ["Automóvil utilitario biplaza", "terrestre", 2, 2, 1, 1, 0, "Puede ser eléctrico.", "coche"],
  ["Autobús", "terrestre", 2, 6, 1, 32, 1, "", "autobus"],
  ["Automóvil familiar", "terrestre", 2, 3, 1, 4, 1, "Puede ser eléctrico.", "coche"],
  ["Automóvil utilitario", "terrestre", 2, 3, 1, 3, 0, "Puede ser eléctrico.", "coche"],
  ["Camión pequeño", "terrestre", 2, 5, 1, 2, 1, "Carga hasta 9000 kg.", "camion"],
  ["Camión grande", "terrestre", 2, 6, 1, 2, 1, "Carga hasta 30 000 kg.", "camion"],
  ["Camioneta", "terrestre", 2, 4, 1, 6, 1, "Puede cambiar plazas por carga.", "camioneta"],
  ["Ciclomotor", "terrestre", 1, 0, 1, 1, 0, "", "moto"],
  ["Furgón blindado", "terrestre", 3, 5, 1, 2, 3, "", "furgon"],
  ["HUMVEE", "terrestre", 3, 5, 1, 6, 2, "Anclaje para un arma pesada en el techo.", "jeep"],
  ["Monovolumen", "terrestre", 2, 5, 1, 7, 1, "Puede cambiar plazas por carga.", "furgon"],
  ["Motocicleta (alta cilindrada)", "terrestre", 4, 2, 1, 1, 0, "", "moto"],
  ["Motocicleta (baja cilindrada)", "terrestre", 2, 1, 1, 1, 0, "", "moto"],
  ["Motocicleta (todoterreno)", "terrestre", 3, 1, 1, 1, 0, "Reduce en 2 las penalizaciones por terreno difícil.", "moto", 2],
  ["SUV", "terrestre", 3, 5, 1, 5, 1, "Reduce en 1 las penalizaciones por terreno difícil.", "jeep", 1],
  ["Todoterreno", "terrestre", 3, 4, 1, 4, 1, "Reduce en 2 las penalizaciones por terreno difícil.", "jeep", 2],
  ["Barco de pesca pequeño", "acuatico", 1, 6, 1, 8, 1, "", "barco"],
  ["Planeadora", "acuatico", 3, 5, 1, 3, 1, "", "lancha"],
  ["Transporte de contenedores", "acuatico", 1, 10, 8, 0, 2, "Cientos de contenedores de carga.", "carguero"],
  ["Yate (motor)", "acuatico", 2, 6, 1, 12, 1, "Lujoso.", "yate"],
  ["Yate (vela)", "acuatico", 1, 6, 1, 12, 1, "Lujoso.", "velero"],
  ["Zódiac", "acuatico", 2, 3, 1, 12, 0, "Desmontable y portátil entre varias personas.", "lancha"],
  ["Avión de ataque a tierra", "aereo", 2, 7, 2, 0, 2, "Cañón automático y hasta 6 misiles.", "caza"],
  ["Avión de pasajeros", "aereo", 2, 9, 3, 242, 1, "", "avion"],
  ["Avión de transporte militar", "aereo", 1, 10, 3, 60, 2, "Transporta vehículos y tropas.", "avion"],
  ["Avioneta biplaza", "aereo", 1, 6, 1, 3, 1, "", "avioneta"],
  ["Avioneta chárter", "aereo", 2, 7, 1, 19, 1, "", "avioneta"],
  ["Bombardero", "aereo", 1, 8, 2, 2, 2, "Dos ametralladoras pesadas y hasta 20 bombas.", "avion"],
  ["Caza de 4.ª generación", "aereo", 4, 7, 2, 0, 1, "Cañón automático y hasta 4 misiles.", "caza"],
  ["Caza de 5.ª generación", "aereo", 5, 7, 2, 0, 2, "Cañón automático, hasta 4 misiles y contramedidas.", "caza", 0, true],
  ["Helicóptero civil", "aereo", 2, 6, 1, 6, 1, "", "helicoptero"],
  ["Helicóptero de ataque", "aereo", 3, 6, 1, 1, 3, "Cañón automático y lanzacohetes.", "helicoptero"],
  ["Helicóptero de transporte", "aereo", 2, 6, 1, 12, 2, "Dos ametralladoras pesadas.", "helicoptero"]
];

export function vehiculos(pack, armasVeh) {
  const buscar = n => armasVeh.find(a => a.name === n);
  return VEH.map(([n, tipo, vel, est, tri, pas, bli, rasgos, ic, terr = 0, cm = false]) => {
    const its = [];
    if (/Cañón automático/.test(rasgos)) its.push(buscar("Cañón automático"));
    if (/misiles/i.test(rasgos)) its.push(buscar("Misil"));
    if (/Dos ametralladoras/.test(rasgos)) its.push(buscar("Ametralladora pesada de vehículo"));
    if (/lanzacohetes/i.test(rasgos)) its.push(buscar("Lanzacohetes de vehículo"));
    if (/bombas/.test(rasgos)) its.push(buscar("Bomba"));
    const items = its.filter(Boolean).map(a => { const c = structuredClone(a); delete c._id; delete c._key; return c; });
    return actor(pack, {
      name: n, type: "vehiculo", img: iconoActor(`veh-${ic}`),
      system: { ambientacion: "", tipo, vel, est, tri, pas, bli, velActual: null, estructura: { value: est + 8 }, contramedidas: cm, terrenoReduce: terr, mejoras: { blindaje: 0, potencia: 0, chapuza: false }, piloto: "", artillero: "", ocupantes: [], rasgos, notas: "" }
    }, items);
  });
}
