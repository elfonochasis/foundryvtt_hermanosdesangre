[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B83H7BQ)

# Hermanos de Sangre · Foundry VTT

> **No oficial.** Sistema hecho por un aficionado, sin relación con la editorial. *Hermanos de Sangre* y sus textos pertenecen a sus autores y editoriales; para jugar necesitas los manuales originales. El sistema lo recuerda al iniciar un mundo.

[![Última versión](https://img.shields.io/github/v/release/elfonochasis/foundryvtt_hermanosdesangre?label=versi%C3%B3n)](https://github.com/elfonochasis/foundryvtt_hermanosdesangre/releases/latest)
![Foundry v13–v14](https://img.shields.io/badge/Foundry-v13%20%E2%80%93%20v14-orange)
[![Descargas](https://img.shields.io/github/downloads/elfonochasis/foundryvtt_hermanosdesangre/total?label=descargas)](https://github.com/elfonochasis/foundryvtt_hermanosdesangre/releases)

<p align="center"><img src="docs/capturas/pj-expediente.webp" alt="Puesto de mando del juego base con tarjetas de tirada, daño y daño aplicado" width="900"></p>

Sistema para jugar a **Hermanos de Sangre** (The Hills Press), el juego de rol de operaciones especiales, y a sus hacks **Hard Boiled** (cine de acción de Hong Kong), **Blood of the Yakuza** y **A la deriva** (estrés y trauma) en [Foundry Virtual Tabletop](https://foundryvtt.com).

Cada ambientación tiene su propia identidad en hojas, chat, diálogos y pausa: un **puesto de mando** para el juego base (tu personaje en la cámara de seguimiento, monitor de estado por segmentos y las armas empuñadas a mano), un **cartel de cine** a tres tintas para Hard Boiled (tu retrato en rojo y negro, las Capacidades como títulos de crédito y palomas que se van con cada herida) y un **grabado de irezumi** para Blood of the Yakuza (el retrato a todo el alto, kanji en cada Capacidad y escamas que se tiñen de bermellón).

- **Foundry:** v13 y v14 (verificado en 14) · **Idioma:** español · **ID:** `hermanos-de-sangre`

## Instalación

En Foundry, *Configuración → Sistemas de juego → Instalar sistema* y pega el manifiesto:

```
https://github.com/elfonochasis/foundryvtt_hermanosdesangre/releases/latest/download/system.json
```

Instalación manual: descarga [`hermanos-de-sangre.zip`](https://github.com/elfonochasis/foundryvtt_hermanosdesangre/releases/latest/download/hermanos-de-sangre.zip) y descomprímelo en `Data/systems/hermanos-de-sangre/`.

Después, en *Configuración del juego → Hermanos de Sangre*, elige la **ambientación del mundo**.

La [wiki](https://github.com/elfonochasis/foundryvtt_hermanosdesangre/wiki) explica cómo se usa el sistema en Foundry: la hoja, las tiradas, las herramientas del director y los ajustes.

## Ambientaciones

| | Juego base | Hard Boiled | Blood of the Yakuza |
|---|---|---|---|
| Tema | Puesto de mando | Cartel de cine | Irezumi y grabado |
| Entrenamientos | Tirador, CQC, Reconocimiento, Inteligencia, Apoyo, Piloto, Instructor K9 | Policía, Agente Encubierto, Pandillero, Gángster, Ejecutor, Artista Marcial | Chimpira, Heiho, Ijime, Kuromaku, Yojimbo |
| Motivaciones | Tabla base | Lealtad, honor… | Lealtad, honor… |
| Reglas activas por defecto | ninguna | John Woo, Jackie Chan, Chow Yun Fat, Johnny Wong, Tsui Hark, Ringo Lam | John Woo, «Beat» Takeshi, Takashi Miike |

Todas las reglas opcionales se pueden forzar a *activada* o *desactivada* en los ajustes. **A la deriva** se activa aparte y funciona con cualquier ambientación. Cada actor puede usar una ambientación distinta a la del mundo (desde su pestaña Historia/Notas), útil para crossovers.

<p align="center">
  <img src="docs/capturas/pj-kowloon.webp" alt="Hard Boiled: ficha de cartel de cine y tarjetas con la regla de John Woo" width="440">
  <img src="docs/capturas/pj-irezumi.webp" alt="Blood of the Yakuza: ficha con grabado de Kuniyoshi" width="440">
</p>

## Qué incluye

### Una hoja propia para cada ambientación
- **Juego base en una sola pantalla:** retrato en el centro, las doce Capacidades a la izquierda (las de tu entrenamiento, en vídeo inverso) y Reacción, Blindaje, Drama, KAG, Avance, rasgos y especialización a la derecha. Debajo, el Monitor de estado (y el de estrés con *A la deriva*) y las armas empuñadas con alcance, modos, munición y daño: un clic para disparar. Sin retrato propio se ve una silueta.
- **Hard Boiled:** el cartel de tu película a la izquierda, con cualquier retrato pasado a rojo y negro, y la ficha técnica a la derecha. El cartel sigue a la vista en las demás pestañas.
- **Blood of the Yakuza:** el retrato a todo color y a todo el alto (o un grabado de Kuniyoshi si no hay), kanji en cada Capacidad y pestañas verticales de papel.
- **Personaje:** Ficha (12 Capacidades con tirada al clic, Monitor de Estado de 8 casillas, rasgos con tirada 2d6, KAG, Avance, Impulso), Combate (armas con munición, apuntar, iniciativa, blindaje, estados), Habilidades (entrenamiento y Habilidades Especiales), Logística, Contactos, Psique (con A la deriva) e Historia.
- **PNJ:** figurante, secundario o principal. Nivel + especialidades (vacío = usa el Nivel) o Capacidades completas con rango (importante, élite, superior). Notas confidenciales solo para el DJ.
- **Vehículo:** VEL/EST/TRI/PAS/BLI con valores efectivos por daño, monitor de Estructura + 4 y estados, tripulación por arrastre, maniobras, incidentes, taller y armamento integrado.
- **Objetos:** arma, blindaje, equipo, Habilidad Especial (con automatización configurable), entrenamiento, contacto, patología y patógeno.
- **Fotos reales** de las 125 armas, equipos, blindajes y vehículos de los compendios, recortadas sobre fondo transparente (también sirven de token para los vehículos).
- Las hojas se reordenan en ventanas estrechas. Arrastra Capacidades u objetos a la barra de macros.

<p align="center">
  <img src="docs/capturas/combate-expediente.webp" alt="Pestaña Combate del juego base" width="440">
  <img src="docs/capturas/equipo-expediente.webp" alt="Pestaña Logística del juego base" width="440">
</p>

<p align="center">
  <img src="docs/capturas/combate-kowloon.webp" alt="Pestaña Combate en Hard Boiled" width="440">
  <img src="docs/capturas/especial-irezumi.webp" alt="Pestaña Habilidades en Blood of the Yakuza" width="440">
</p>

<p align="center"><img src="docs/capturas/fotos.webp" alt="Muestra de las fotos de armas, equipo y vehículos de los compendios" width="900"></p>

### Resolver la Situación
- 3d6 + Capacidad contra Dificultad; éxito parcial (falla por 1-3), fallo crítico (tres unos), puntos de Efecto por cada 6.
- El diálogo calcula en vivo la **Dificultad final y la probabilidad de éxito** y desglosa cada modificador: heridas, aturdimiento, ceguera, desjarretado, tullido, impulso de moral, estrés, episodios, medicación, Furia, Pistolero, El camino de la espada y los modificadores situacionales de cada Habilidad (desmarcados: decide el jugador).
- Con objetivo marcado: Dificultad enfrentada (12 + Capacidad del rival) y Aprovechar la cobertura del blanco.
- Disparos: alcance limitado al AE del arma, cobertura, movimiento, visibilidad (visión nocturna y linterna), tamaño, disparo localizado, apuntar (Paciencia hasta 5), miras, láser, agarre, R3, rociada, zona mortal (una fila por blanco) y munición.
- Mayúsculas + clic: tirada directa con Dificultad 12.

<p align="center"><img src="docs/capturas/dialogo-rls.webp" alt="Diálogo de Resolver la Situación en el juego base y en Hard Boiled" width="900"></p>

### Efectos, daño y Drama
- Gasta los puntos de Efecto en un diálogo (Daño crítico, Punto vital, Punto débil, Aturdir, Hemorragia…) con los Efectos del arma y los de la localización.
- Daño con la regla de **agrupar dados repetidos**, desarmado a la mitad, Tirador letal y Matar en silencio automáticos, área de explosión.
- Aplicar a objetivos o tokens seleccionados (por socket si el jugador no es dueño), restando Blindaje y aplicando estados.
- **Drama:** pulsa los dados de la tarjeta y repítelos (también en daño). En el daño recibido: *No es tan grave como parece* o la regla de Tsui Hark / «Beat» Takeshi, y *deshacer*.
- Yojimbo: botón **Interponerse** (En la línea de fuego).
- Hemorragia (cada 5 asaltos), Fuego (cada 2) y Aturdimiento (1d6 asaltos) se resuelven solos al pasar los turnos. Figurantes fuera de combate al primer daño.

### Combate y persecuciones
- Iniciativa 1d6 + Reacción (PNJ: Nivel ×3); en empate, los PJ primero.
- **Seguimiento de persecución:** a pie, vehículos o aire, Distancia Corta → Extrema, fatiga desde el 5.º asalto, parkour con Ventaja, Experto en evasión y Parkour extremo.
- Maniobras de vehículos con comparación automática de Velocidad o Estructura (Conductor experto, Conducción de combate), terreno, tráfico, visibilidad y clima; Empujar daña a ambos; accidentes con Contención; atropellos; saltar en marcha; reparar, blindar y más potencia con chapuza.

<p align="center"><img src="docs/capturas/vehiculo-expediente.webp" alt="Hoja de vehículo y seguimiento de persecución" width="900"></p>

### QoL para jugadores y DJ
- **Manejo con teclado:** todos los controles de hojas, diálogos y tarjetas de chat se alcanzan con Tab y se activan con Intro o Espacio, con foco visible en los tres temas; se respeta *reducir movimiento* del sistema operativo.
- **Importar bloque de PNJ:** pega el bloque de estadísticas de un manual o PDF (Capacidades, Nivel, Reacción, Blindaje, armas…) y la hoja se rellena sola; botón de Iniciativa en la misma barra.
- **Reclutamiento:** asistente paso a paso (Básico 8 · Avanzado 6 · Vida civil 10) con límites, entrenamientos de la ambientación, Habilidad gratuita, segunda Habilidad de pago, idiomas y rasgos.
- **Modo Avance:** mejora Capacidades con los costes del manual y compra Habilidades al soltarlas.
- **Conozco a un tipo…:** crea contactos generalista, concentrado o especialista tirando las cinco tablas; KAG automático según el número de PJ y contador por sesión.
- **Primeros auxilios** (Sanitario experto) y **¡Quédate conmigo!** (desfibrilador incluido).
- **Mesa del DJ** (controles de token): pedir tiradas, Drama, misión cumplida (+1 Avance), nueva sesión, situaciones estresantes y «sin balas» de Ringo Lam / Takashi Miike.
- Dice So Nice!: colores de cada ambientación (opcional).

<p align="center">
  <img src="docs/capturas/reclutamiento.webp" alt="Asistente de reclutamiento en Blood of the Yakuza" width="440">
  <img src="docs/capturas/reclutamiento-expediente.webp" alt="Asistente de reclutamiento del juego base" width="440">
  <img src="docs/capturas/contactos-irezumi.webp" alt="Conozco a un tipo… en Blood of the Yakuza" width="440">
</p>

<p align="center"><img src="docs/capturas/pnj.webp" alt="PNJ principales con Importar bloque en Blood of the Yakuza y Hard Boiled" width="900"></p>
<p align="center">
  <img src="docs/capturas/pnj-expediente.webp" alt="PNJ del juego base" width="440">
  <img src="docs/capturas/objetos.webp" alt="Hojas de objeto" width="440">
</p>

### A la deriva
Monitor de Estrés (Tranquilo, Inquieto −1, Nervioso −2, Crisis −4), situaciones estresantes, *Frío como el acero*, tabla de Crisis, chequeo de Trauma, patologías por grados con controles de episodio automáticos (al ganar estrés o con unos en las tiradas), fármacos, tranquilizantes, *¡Arriba, soldado!* y tiempos de recuperación.

<p align="center">
  <img src="docs/capturas/psique-expediente.webp" alt="Pestaña Psique de A la deriva" width="440">
  <img src="docs/capturas/avance-expediente.webp" alt="Modo Avance: gastar puntos para mejorar Capacidades" width="440">
</p>

## Compatibilidad con Foundry v14
El mismo paquete funciona en v13 y v14; las diferencias se resuelven en `module/compat.mjs`:
- **Visibilidad de las tiradas:** en v14 el diálogo de Resolver la Situación usa los nuevos modos de mensaje (público, DJ, a ciegas, solo yo, en personaje) y `ChatMessage.applyMode`; en v13, los modos de tirada clásicos.
- **Estados de token** registrados con el formato de v14 (objeto por id).
- **Ventanas separadas:** hojas, diálogos y chat conservan el tema de la ambientación cuando se sacan a otra ventana.
- Soltar en las hojas lanza `dropActorSheetData`, como las hojas de core, para que los módulos puedan intervenir.
- Iconos revisados con Font Awesome 7.

Las pruebas (`npm run prueba`) se ejecutan dos veces, simulando la API de v13 y la de v14.

## Compendios

| Carpeta | Contenido |
|---|---|
| Hermanos de Sangre | Entrenamientos (7), Habilidades especiales, Armas y explosivos, Blindaje/equipo/patógenos, Vehículos (33), PNJ y K9, Tablas (rasgos y KAG), Referencia rápida, Macros |
| Hard Boiled | Entrenamientos, Habilidades, Matones/polis/jefes, Referencia y tablas |
| Blood of the Yakuza | Entrenamientos, Habilidades, Armas japonesas, Clan/policía/bosozoku, El mundo de la Yakuza (jerarquía, rituales, clanes, pronunciación), Tablas y nombres |
| A la deriva | Patologías, Crisis y patologías, Referencia |

Las descripciones son resúmenes propios para consultar en mesa: **no sustituyen a los manuales**.

## Traducir

Todo el texto del sistema está en `lang/es.json`. Para traducirlo, copia ese archivo como `lang/xx.json` (con el código del idioma), traduce los textos sin tocar las claves ni lo que va entre llaves, como `{nombre}`, y añádelo a `languages` en `system.json`. Los pasos y detalles están en la [wiki](https://github.com/elfonochasis/foundryvtt_hermanosdesangre/wiki/Traducir). Las traducciones son bienvenidas como *pull request*.

## Soporte y otros sistemas

Dentro de Foundry, en **Configurar ajustes → Hermanos de Sangre → Soporte y otros sistemas** o con los botones de la sección **Soporte y comunidad** de la pestaña de ajustes, tienes:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/foundryvtt_hermanosdesangre/issues) o un correo a [elfonochasis@gmail.com](mailto:elfonochasis@gmail.com) con el diagnóstico ya rellenado (versiones, módulos activos y últimos errores de la consola). También puedes copiarlo para pegarlo donde quieras.
- **Más sistemas y módulos:** el catálogo del [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt), con lo que ya usas marcado, aviso cuando hay una versión nueva y el manifiesto de cada uno listo para copiar.
- **Apoyar el proyecto** en [Ko-fi](https://ko-fi.com/elfonochasis): todo esto se hace en ratos libres y es gratis.

## Desarrollo

```
cd tools && npm install
npm run datos       # regenera src/packs y la lista de compendios de system.json
npm run comprobar   # sintaxis, plantillas, manifiesto, compendios y rutas
npm run prueba      # ejecuta el código real en un Foundry simulado, con la API de v13 y la de v14
npm run packs       # compila src/packs → packs (LevelDB)
npm run capturas    # renderiza las plantillas reales y hace las capturas de docs/
node iconos.mjs /ruta/a/game-icons   # regenera los iconos
node fotos.mjs      # descarga y recorta las fotos de fotos.json que falten (instrucciones en su cabecera)
```

Cada commit en `main` publica una release automáticamente (versión `1.0.<n.º de ejecución>`). Para saltarla, añade `[skip release]` al mensaje.

## Créditos y licencia
Hermanos de Sangre © 2020 The Hills Press; hacks de José Manuel Palacios Rodrigo. Proyecto de aficionado sin ánimo de lucro. Iconos de [game-icons.net](https://game-icons.net) (CC BY 3.0), fotos de [Wikimedia Commons](https://commons.wikimedia.org) ([autores y licencias](icons/fotos/CREDITOS.md)), tipografías OFL; detalle en [CREDITS.md](CREDITS.md). Código bajo licencia MIT.
