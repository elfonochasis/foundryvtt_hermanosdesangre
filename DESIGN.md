# Diseño de Hermanos de Sangre

Cada ambientación tiene su propia composición. No se recolorea una para hacer otra.

| Tema | Ambientación | Objeto |
|---|---|---|
| `expediente` | Juego base | Puesto de mando (este documento) |
| `kowloon` | Hard Boiled | Neón y claqueta |
| `irezumi` | Blood of the Yakuza | Papel washi y sellos |

El id `expediente` no se cambia: está guardado en los mensajes de chat de los mundos.

## Puesto de mando

**La ficha es** el monitor desde el que el mando sigue al operativo en directo: la cámara en el centro y los datos alrededor.

**Archivos:** `personaje-mando.hbs` y `mando.css` (ficha), `expediente.css` (resto de ventanas), `chat.css` (tarjetas). Las pestañas de Combate a Historia salen de `partes/pj-secciones.hbs`, común a los tres temas.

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

## Revisar

`npm run capturas` en `tools/` renueva `docs/capturas`. Con `REVISION=1` se generan además las vistas `rev-*`: ventana estrecha, nombre largo, estrés y pestañas restantes.
