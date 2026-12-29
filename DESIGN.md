# Diseño de Hermanos de Sangre

Cada ambientación tiene su propia composición. No se recolorea una para hacer otra.

| Tema | Ambientación | Objeto |
|---|---|---|
| `expediente` | Juego base | Puesto de mando |
| `kowloon` | Hard Boiled | Cartel de cine |
| `irezumi` | Blood of the Yakuza | Tatuaje y grabado |

Los id de tema no se cambian: están guardados en los mensajes de chat de los mundos.

## Cómo se reparte

- **Plantillas:** `personaje.hbs` elige `personaje-mando`, `-cartel` o `-tatuaje`. Las tres montan las mismas piezas (`partes/pj-*.hbs`), así que un cambio de lógica se hace una vez.
- **Estilos:** `comun.css` y `ficha.css` tienen la estructura; `expediente.css`, `kowloon.css` e `irezumi.css`, las variables y formas de cada tema; `mando.css`, `cartel.css` y `tatuaje.css`, la composición de cada ficha. El chat está en `chat.css`.
- **Variables clave:** `--inv` (vídeo inverso), `--alarma`, `--k` (escala de la letra), `--ks` (espaciado), `--caja` (mayúsculas), `--res-*` (franja de resultado), `--dado*`.
- **Sin retrato propio** se usa la imagen del tema: `silueta`, `cartel` o `tatuaje` en `icons/actores/`.

## Puesto de mando

**La ficha es** el monitor desde el que el mando sigue al operativo en directo: la cámara en el centro y los datos alrededor.

### Paleta

| Uso | Color |
|---|---|
| Fondo / superficie | `#0b0d0d` / `#121514` |
| Línea / línea suave | `#4a504c` / `#2c312e` |
| Texto / secundario / valor cero | `#d9ddd8` / `#a7ada8` / `#8b928d` |
| Rojo de fondo, con texto blanco | `#cf2a31` |
| Rojo de texto sobre negro | `#ff6167` |
| Éxito parcial y estrés | `#e9b44c` |

### Reglas

- **Rojo** solo para la acción principal, el daño y los avisos. Lo elegido o activo va en vídeo inverso (claro con texto negro).
- **Tipografía:** Oswald en rótulos y cifras, IBM Plex Sans Condensed en texto, Cinzel solo en el logotipo. Mínimo 12 px.
- **Bordes:** rectos y compartidos entre celdas. Sin esquinas redondeadas, sombras ni resplandor.
- **Imágenes:** en gris. Las fotos del inventario van sin fondo y aclaradas; el retrato lleva líneas de barrido y retícula.
- **Capacidad:** cifra, nombre y cinco marcas. La de entrenamiento, en vídeo inverso.
- **Monitor:** segmento claro = sano; trama roja diagonal = marcado. El estado siempre va también escrito.
- **Chat:** el resultado es una franja de lado a lado, legible sin desplegar nada.
- **Tamaño:** 980×840. Por debajo de 720 px la cámara sube y las columnas pasan debajo; por debajo de 480 px queda una columna.

### Arte

`icons/actores/silueta.webp`, para personajes sin retrato (dominio público, ver `CREDITS.md`). Lo demás es CSS.

### Descartado

- Expediente en papel con sellos (propuesta A) y equipo desplegado sobre una lona (propuesta C).
- La hoja del manual en blanco y rojo, que era la versión anterior.

## Cartel (Hard Boiled)

**La ficha es** el cartel de la película del personaje, con la ficha técnica al lado.

- **Tres tintas:** rojo `#c8171c`, negro `#16110f` y papel `#efe6d2`. Rojo oscuro `#b51217` para texto. Sin neón ni brillo.
- **Letra:** Bebas Neue; Noto Serif TC en el título chino.
- **Retrato:** en gris y multiplicado sobre el rojo, así que cualquier imagen queda a dos tintas. El nombre va encima, en varias líneas; al pulsarlo se edita.
- **Capacidades:** títulos de crédito, con el nombre a la derecha y el valor en rojo. Las del papel, sobre negro.
- **Monitor:** ocho palomas; las perdidas quedan en contorno rojo discontinuo. El estrés y los vehículos usan segmentos.
- **En las demás pestañas** el cartel se estrecha y sigue a la vista. Por debajo de 700 px pasa a ser una banda superior.
- **Descartado:** neón (versión anterior), película en la mesa de montaje, casa de té.

## Tatuaje (Blood of the Yakuza)

**La ficha es** un grabado de un hombre tatuado, con sus datos escritos sobre la noche de la estampa.

- **Paleta:** azul `#1d2130`, papel `#efe5cf`, oro apagado `#d0c19c`, bermellón `#b8261c` (`#ff8a76` en texto), azul de escama `#2f5570`.
- **Letra:** Shippori Mincho sin mayúsculas forzadas; Yuji Syuku en kanji.
- **Retrato:** a todo color y a todo el alto, fundido con el fondo por la izquierda.
- **Capacidades:** kanji, nombre y valor en dos columnas; las del rango, con el kanji en bermellón.
- **Monitor:** escamas; las marcadas, en bermellón con tres cortes.
- **Pestañas:** tiras verticales de papel al borde derecho.
- **Descartado:** washi claro (versión anterior), baraja hanafuda, oficina del clan.

## Revisar

`npm run capturas` en `tools/` renueva `docs/capturas`. Con `REVISION=1` se generan además las vistas `rev-*`: ventana estrecha, nombre largo, estrés y pestañas restantes.
