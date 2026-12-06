// Entrenamientos avanzados y Habilidades Especiales (resúmenes propios de las reglas).
import { item, p, icono } from "./comun.mjs";

const S = (capacidades, tipo, valor, condicion) => ({ capacidades, tipo, valor, condicion });

/** Catálogo de habilidades: nombre → { clave, resumen, situacionales } */
const HAB = {
  "Camuflaje": { resumen: "Escondido para disparar, quien te busque tiene +2 a la Dificultad.", icono: "camuflaje" },
  "Largo Alcance": { resumen: "Apuntando, dobla la distancia máxima del último rango de alcance de tu arma de fuego.", icono: "mira" },
  "Observador": { resumen: "Si ves al enemigo y guías a tus compañeros, su Dificultad para dispararle baja 1.", icono: "prismaticos" },
  "Paciencia": { clave: "paciencia", resumen: "Puedes apuntar hasta cinco asaltos en lugar de tres.", icono: "mira" },
  "Tirador Letal": { clave: "tiradorLetal", resumen: "Tus disparos con armas de fuego siempre añaden el Efecto Punto vital.", icono: "mira" },
  "Ataque Coordinado": { resumen: "Un aliado gana 1 punto de Efecto en su siguiente ataque con éxito.", icono: "coordinado" },
  "Manada de Lobos": { resumen: "Un aliado gana 1 punto de Efecto en su siguiente ataque con éxito.", icono: "coordinado" },
  "Artes Marciales": { clave: "artesMarciales", resumen: "Desarmado, no divides tu daño a la mitad.", icono: "puno" },
  "Puños de acero": { clave: "artesMarciales", resumen: "Desarmado, no divides tu daño a la mitad.", icono: "puno" },
  "Entrenamiento en Escalada": { resumen: "−2 a la Dificultad para trepar, descolgarte o rapelar.", sit: [S("moverse", "dif", -2, "trepar, descender por paredes o cuerdas")], icono: "cuerda" },
  "Protección": { clave: "proteccion", resumen: "Si llevas Blindaje, aumenta en 1.", icono: "chaleco" },
  "Aprovechar la Cobertura": { clave: "aprovecharCobertura", resumen: "A cubierto, los modificadores para atacarte o detectarte suben 2 puntos.", icono: "cobertura" },
  "Matar en Silencio": { clave: "matarEnSilencio", resumen: "Atacando con sigilo a un enemigo sorprendido, tus ataques (incluso desarmado) ganan Punto vital.", icono: "cuchillo" },
  "Siempre Alerta": { resumen: "Sorprenderte o evitar que detectes algo tiene +2 a la Dificultad.", icono: "ojo" },
  "Superviviente": { resumen: "Aguantas el doble de tiempo sin comida ni bebida antes de sufrir daño.", icono: "supervivencia" },
  "Experto en Evasión": { clave: "expertoEvasion", resumen: "Huyendo en una persecución a pie, −2 a la Dificultad (con parkour, solo para ti).", icono: "carrera" },
  "Parkour Extremo": { clave: "parkourExtremo", resumen: "En persecuciones a pie, −1 a la Dificultad de cualquier acción (con parkour, solo para ti).", icono: "carrera" },
  "Amigos en Todas Partes": { clave: "kag2", resumen: "Tu KAG sube en 2.", icono: "contacto" },
  "Contactos en el Infierno": { clave: "kag2", resumen: "Tu KAG sube en 2.", icono: "contacto" },
  "Experto Interrogador": { resumen: "−2 a la Dificultad para interrogar o sonsacar información.", sit: [S("persuadir", "dif", -2, "interrogar o sonsacar")], icono: "interrogatorio" },
  "Falsificador": { resumen: "−2 a la Dificultad de Construir o Hackear para crear documentación falsa.", sit: [S("construir, hackear", "dif", -2, "crear documentación falsa")], icono: "documento" },
  "Hacker Experto": { resumen: "−2 a la Dificultad para hackear un sistema y tardas la mitad.", sit: [S("hackear", "dif", -2, "obtener información o tomar el control (mitad de tiempo)")], icono: "portatil" },
  "Suplantador": { resumen: "Con una identidad falsa, −2 a la Dificultad para Persuadir de que eres quien dices.", sit: [S("persuadir", "dif", -2, "mantener una identidad falsa")], icono: "mascara" },
  "Artificiero": { resumen: "−2 para detectar o desactivar explosivos y tardas la mitad en desactivarlos.", sit: [S("detectar, construir", "dif", -2, "encontrar o desactivar explosivos")], icono: "bomba" },
  "Experto en Demoliciones": { resumen: "Al colocar un explosivo, su área puede ser una categoría mayor o menor de la que le toca.", icono: "bomba" },
  "Experto NBQ": { resumen: "RlS (Tratar) vs. Virulencia para reducir a la mitad la duración o el daño de un patógeno.", icono: "mascara-gas" },
  "Mecánico Experto": { clave: "mecanicoExperto", resumen: "−2 para reparar o modificar vehículos y en la mitad de tiempo.", icono: "llave" },
  "Sanitario Experto": { clave: "sanitarioExperto", resumen: "Primeros auxilios con éxito: dos niveles, un nivel y un estado, o dos estados.", icono: "botiquin" },
  "Quédate Conmigo": { clave: "quedateConmigo", resumen: "RlS (Tratar) 18 (16 con desfibrilador) para devolver a Incapacitado a quien acaba de morir, si la ficción lo permite.", icono: "corazon" },
  "Bueno en lo Suyo": { resumen: "Con el tipo de vehículo elegido, −2 a la Dificultad de cualquier maniobra.", sit: [S("operar", "dif", -2, "el tipo de vehículo que elegiste")], icono: "volante" },
  "Conducción de Combate": { clave: "conduccionCombate", resumen: "Pilotando, la Estructura del vehículo cuenta 1 punto más.", icono: "volante" },
  "Contención": { clave: "contencion", resumen: "En un accidente, tú y tus pasajeros recibís la mitad del daño.", icono: "volante" },
  "Grand Theft Auto": { resumen: "−2 para abrir o arrancar un vehículo sin llaves.", sit: [S("operar, construir", "dif", -2, "abrir o arrancar sin llaves")], icono: "llave-coche" },
  "Sacar el Máximo Partido": { clave: "conductorExperto", resumen: "Pilotando, la Velocidad del vehículo cuenta 1 punto más.", icono: "volante" },
  "Conductor experto": { clave: "conductorExperto", resumen: "Pilotando, la Velocidad del vehículo cuenta 1 punto más.", icono: "volante" },
  "Duro": { clave: "duro", resumen: "Si no llevas Blindaje, cuenta como Blindaje 1.", icono: "chaleco" },
  "Pistolero": { clave: "pistolero", resumen: "Con pistolas y revólveres: +1 a la tirada y +1D de daño.", icono: "pistola" },
  "Furia": { clave: "furia", resumen: "Si un enemigo te daña, +2 a tu siguiente ataque contra él.", icono: "furia" },
  "De cabeza sin pensar": { clave: "deCabeza", resumen: "Tu Reacción sube 3.", icono: "rayo" },
  "¿No sabes quién soy?": { resumen: "+2 a Persuadir cuando usas tu reputación para conseguir lo que quieres.", sit: [S("persuadir", "rls", 2, "usando tu reputación")], icono: "mascara" },
  "El camino de la espada": { clave: "caminoEspada", resumen: "Con katana, wakizashi o tanto: +1 a la tirada y +1D de daño.", icono: "katana" },
  "Fortaleza": { resumen: "+2 en proezas de fuerza bruta (echar una puerta abajo, empujar un coche…).", sit: [S("esforzarse", "rls", 2, "fuerza bruta")], icono: "puno" },
  "Imponente": { resumen: "+2 a Persuadir cuando intimidas con tu físico.", sit: [S("persuadir", "rls", 2, "intimidar con tu físico")], icono: "furia" },
  "Salud de hierro": { resumen: "+2 para resistir patógenos; tus aliados tienen +2 al tratar tus heridas.", sit: [S("esforzarse", "rls", 2, "resistir un patógeno")], icono: "corazon" },
  "Lengua de zorro": { resumen: "+2 a Persuadir con labia, carisma o pura charlatanería.", sit: [S("persuadir", "rls", 2, "labia y charlatanería")], icono: "zorro" },
  "Suplantador (Kuromaku)": { nombre: "Suplantador", resumen: "Con una identidad falsa, +2 a la tirada de Persuadir para hacerte pasar por otro.", sit: [S("persuadir", "rls", 2, "mantener una identidad falsa")], icono: "mascara" },
  "En la línea de fuego": { clave: "enLaLineaDeFuego", resumen: "Por 1 Drama te interpones en un ataque contra un aliado cercano y recibes 1 punto menos.", icono: "escudo" },
  "K9: Seguridad y Defensa": { resumen: "El K9 detecta intrusos y rastrea presas con −2 a la Dificultad.", sit: [S("detectar", "dif", -2, "el K9 detecta intrusos o rastrea")], icono: "perro" },
  "K9: Especialista en Detección": { resumen: "El K9 localiza explosivos o drogas con −2 a la Dificultad.", sit: [S("detectar", "dif", -2, "el K9 busca explosivos o drogas")], icono: "perro" },
  "K9: Especialista en Rescate": { resumen: "El K9 rastrea personas y pasa por sitios estrechos con −2 a la Dificultad.", sit: [S("detectar", "dif", -2, "el K9 rastrea a una persona"), S("moverse", "dif", -2, "el K9 cruza espacios estrechos")], icono: "perro" },
  "K9: Ataque Coordinado": { resumen: "Entrenamiento extra: tú y tu K9 podéis usar los puntos de Efecto del otro.", icono: "perro" },
  "K9: Vínculo": { resumen: "Entrenamiento extra: puedes gastar tus puntos de Drama en tu K9.", icono: "perro" }
};

const ENTRENAMIENTOS = {
  base: [
    ["Tirador", ["detectar", "disparar", "moverse"], "Abatir lo que otros ni siquiera ven.", "Experto en armas de largo alcance, capaz de acertar a distancias imposibles.", ["Camuflaje", "Largo Alcance", "Observador", "Paciencia", "Tirador Letal"], "francotirador"],
    ["CQC (Combate en Espacios Cerrados)", ["disparar", "esforzarse", "luchar"], "Puerta, granada, entrada.", "Especialista en asaltos y lucha urbana: rescate de rehenes, toma de instalaciones.", ["Ataque Coordinado", "Artes Marciales", "Entrenamiento en Escalada", "Protección", "Tirador Letal"], "cqc"],
    ["Reconocimiento", ["acechar", "detectar", "moverse"], "Entrar, ver y salir sin dejar rastro.", "Infiltración tras las líneas enemigas mediante sigilo y eliminación silenciosa.", ["Aprovechar la Cobertura", "Matar en Silencio", "Siempre Alerta", "Superviviente", "Experto en Evasión"], "reconocimiento"],
    ["Inteligencia", ["conocer", "hackear", "persuadir"], "La información también dispara.", "Obtención de información, desinformación, espionaje y ciberguerra.", ["Amigos en Todas Partes", "Experto Interrogador", "Falsificador", "Hacker Experto", "Suplantador"], "inteligencia"],
    ["Apoyo", ["construir", "operar", "tratar"], "Sin nosotros, nadie vuelve a casa.", "Especialistas, artificieros, mecánicos y sanitarios que brillan ayudando al resto.", ["Artificiero", "Experto en Demoliciones", "Experto NBQ", "Mecánico Experto", "Sanitario Experto", "Quédate Conmigo"], "apoyo"],
    ["Piloto", ["conocer", "detectar", "operar"], "Si tiene motor, lo llevo.", "Capaces de conducir o pilotar casi cualquier cosa al límite.", ["Bueno en lo Suyo", "Conducción de Combate", "Contención", "Grand Theft Auto", "Sacar el Máximo Partido"], "piloto"],
    ["Instructor K9", ["detectar", "persuadir", "tratar"], "Nunca trabajas solo.", "Especialista que opera con perros entrenados de seguridad, detección o rescate (extra opcional del manual).", ["K9: Seguridad y Defensa", "K9: Especialista en Detección", "K9: Especialista en Rescate", "K9: Ataque Coordinado", "K9: Vínculo"], "k9"]
  ],
  hardboiled: [
    ["Policía", ["detectar", "disparar", "conocer"], "A veces hay que cruzar la línea para cazarlos.", "Un poli duro que responde a la violencia con violencia.", ["Duro", "Experto Interrogador", "Conductor experto", "Pistolero", "Puños de acero"], "policia"],
    ["Agente Encubierto", ["acechar", "persuadir", "disparar"], "Te conviertes en ellos.", "Infiltrado en una banda para destruirla desde dentro; la línea entre bandos se difumina.", ["Suplantador", "Siempre Alerta", "Matar en Silencio", "Aprovechar la Cobertura", "Experto en Evasión"], "encubierto"],
    ["Pandillero", ["operar", "luchar", "moverse"], "Este barrio es nuestro.", "Miembro (o exmiembro) de una banda callejera que defiende su territorio.", ["Parkour Extremo", "Puños de acero", "Manada de Lobos", "Grand Theft Auto", "Furia"], "pandillero"],
    ["Gángster", ["disparar", "esforzarse", "operar"], "La familia es lo primero.", "Soldado de una tríada o de otra organización criminal que cumple órdenes.", ["Conductor experto", "Siempre Alerta", "Contactos en el Infierno", "Falsificador", "Pistolero"], "gangster"],
    ["Ejecutor", ["acechar", "disparar", "luchar"], "Pocos se atreven a mirarte a los ojos.", "Asesino profesional, brutal o sutil, capaz de acabar casi con cualquiera.", ["Pistolero", "Matar en Silencio", "Tirador Letal", "Suplantador", "Largo Alcance"], "ejecutor"],
    ["Artista Marcial", ["esforzarse", "luchar", "moverse"], "Cuerpo y mente, una sola arma.", "Toda una vida dedicada a perfeccionarse a través de las artes marciales.", ["Parkour Extremo", "Artes Marciales", "Duro", "Matar en Silencio", "Aprovechar la Cobertura"], "artista-marcial"]
  ],
  yakuza: [
    ["Chimpira (チンピラ)", ["luchar", "moverse", "persuadir"], "Todavía tienes que demostrar lo que vales.", "Aspirante joven e indisciplinado, tan violento como bravucón.", ["Furia", "Puños de acero", "Parkour Extremo", "De cabeza sin pensar", "¿No sabes quién soy?"], "chimpira"],
    ["Heiho (へいほ)", ["disparar", "esforzarse", "luchar"], "No eres un soldado: eres un arma.", "Especialista en violencia: ajustes de cuentas, palizas y asesinatos, en un mundo de honor y sangre.", ["Pistolero", "Matar en Silencio", "Tirador Letal", "El camino de la espada", "Largo Alcance"], "heiho"],
    ["Ijime (いじめ)", ["esforzarse", "luchar", "operar"], "Ser grande no basta… pero ayuda.", "El abusón de siempre, que usa su físico imponente para sacar ventaja.", ["Duro", "Puños de acero", "Fortaleza", "Imponente", "Salud de hierro"], "ijime"],
    ["Kuromaku (くろまく)", ["acechar", "conocer", "persuadir"], "La cortina negra detrás de todo.", "Embaucador, manipulador y hombre para todo con contactos en todas partes.", ["Suplantador (Kuromaku)", "Siempre Alerta", "Contactos en el Infierno", "Falsificador", "Lengua de zorro"], "kuromaku"],
    ["Yojimbo (ようじんぼう)", ["disparar", "luchar", "operar"], "Antes la muerte que perder a quien proteges.", "Guardaespaldas, mercenario eficaz y soldado leal que custodia personas, lugares y bienes.", ["Pistolero", "Duro", "Conductor experto", "Siempre Alerta", "En la línea de fuego"], "yojimbo"]
  ]
};

const ETIQUETA_AMB = { base: "Hermanos de Sangre", hardboiled: "Hard Boiled", yakuza: "Blood of the Yakuza" };

export function generarEntrenamientos(amb, pack) {
  return ENTRENAMIENTOS[amb].map(([name, caps, lema, desc, habs, ic]) => item(pack, {
    name, type: "entrenamiento", img: icono(`ent-${ic}`),
    system: {
      ambientacion: amb, capacidades: caps, habilidades: habs.map(h => HAB[h]?.nombre ?? h), lema,
      descripcion: p(desc) + p(`<b>Capacidades:</b> reparte 6 puntos de Avance entre ellas (máximo 5 por Capacidad). Elige una Habilidad Especial gratis de su lista.`) + p(`<i>${ETIQUETA_AMB[amb]}</i>`)
    }
  }));
}

export function generarHabilidades(amb, pack) {
  const out = [];
  for (const [ent, , , , habs] of ENTRENAMIENTOS[amb]) {
    for (const h of habs) {
      const d = HAB[h];
      if (!d) throw new Error(`Habilidad sin datos: ${h}`);
      out.push(item(pack, {
        name: d.nombre ?? h, type: "habilidad", img: icono(`hab-${d.icono ?? "habilidad"}`),
        system: {
          entrenamiento: ent, ambientacion: amb, clave: d.clave ?? "", resumen: d.resumen,
          situacionales: d.sit ?? [],
          descripcion: p(d.resumen) + (d.clave ? p("<i>Automatizada por el sistema.</i>") : d.sit ? p("<i>Aparece como modificador opcional en el diálogo de RlS.</i>") : "")
        }
      }));
    }
  }
  return out;
}
