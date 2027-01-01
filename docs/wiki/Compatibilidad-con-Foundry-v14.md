# Compatibilidad con Foundry v14

El mismo paquete funciona en v13 y v14; las diferencias se resuelven en `module/compat.mjs`:
- **Visibilidad de las tiradas:** en v14 el diálogo de Resolver la Situación usa los nuevos modos de mensaje (público, DJ, a ciegas, solo yo, en personaje) y `ChatMessage.applyMode`; en v13, los modos de tirada clásicos.
- **Estados de token** registrados con el formato de v14 (objeto por id).
- **Ventanas separadas:** hojas, diálogos y chat conservan el tema de la ambientación cuando se sacan a otra ventana.
- Soltar en las hojas lanza `dropActorSheetData`, como las hojas de core, para que los módulos puedan intervenir.
- Iconos revisados con Font Awesome 7.

Las pruebas (`npm run prueba`) se ejecutan dos veces, simulando la API de v13 y la de v14.
