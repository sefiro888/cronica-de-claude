# Datos de cartas

Cada carta tiene identificador estable, facción, tipo, coste, texto, arte y efectos. Consultar [tipos](src/game/types.ts), [cartas](src/game/cards.ts), [mazos](src/game/decks.ts) y [validación Zod](src/game/schemas.ts). Algunas oleadas están en archivos de datos adicionales importados por `cards.ts`.

El mazo inicial tiene 50 cartas, 20 fuentes y 30 cartas no maná. Una carta normal admite cuatro copias y una única solo una. Cada `card.id` necesita `public/assets/cards/art/<id>.svg`. El WebP con el mismo identificador prevalece cuando existe. La lámina grande vive en `art-full` y la miniatura en `art-mini`.

Antes de añadir cartas, leer [dirección artística](docs/art-direction.md) y [guía de prompts](docs/GUIA-PROMPTS-ARTE.md). Actualizar recuentos en pruebas, documentación artística y pruebas de texto de la facción.
