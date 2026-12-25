# Cartas y comandantes

## Qué lleva una carta

Identificador estable, facción, tipo, subtipo, rareza, coste, texto, cita,
palabras clave, efectos y etiquetas para la IA. La forma exacta está en
[types.ts](src/game/types.ts) y se valida con [Zod](src/game/schemas.ts) al
arrancar: si falta algo, el juego no carga y dice qué.

Las cartas están en [cards.ts](src/game/cards.ts) y, por oleadas, en
[expansionCards.ts](src/game/expansionCards.ts),
[albaGrilleteCards.ts](src/game/albaGrilleteCards.ts),
`colososData.json` y `newPoolData.json` (las de los sobres).

## Normas

- Un mazo inicial tiene **50 cartas: 20 fuentes y 30 de acción**. Cuatro copias
  como mucho; de una única, una. **Nunca lleva cartas de sobre.**
- El Ataque y la Vida sumados rondan `1,23 + 1,71 × coste`. No se arregla un
  pueblo flojo abaratando criaturas: se mira antes su mazo y cómo lo juega la IA.
- **El texto promete y el motor cumple.** Un efecto nuevo se escribe en el
  motor, con su prueba, antes que en la carta.
- «Una unidad» pide elegir; «la unidad con más Ataque» se resuelve sola.
- Impulso es moverse el turno en que entra. Golpe veloz es atacar ese turno.

## Añadir una carta

1. Datos en el archivo de su oleada.
2. Efecto en el motor y prueba con [cardTestKit.ts](src/game/cardTestKit.ts),
   que monta una mesa a medida en dos líneas.
3. Arte: `public/assets/cards/art/<id>.svg` siempre; el WebP con el mismo nombre
   manda sobre él, `art-mini` lleva la miniatura y `art-full` la lámina grande.
4. Recuentos en `data.test.ts` y en [dirección artística](docs/art-direction.md).
5. Antes de pedir ilustraciones, la
   [guía de prompts](docs/GUIA-PROMPTS-ARTE.md).

## Añadir un comandante

1. Datos y poder. Los segundos líderes van en
   [secondCommanderData.ts](src/game/secondCommanderData.ts) y sus reglas en
   [secondCommanders.ts](src/game/secondCommanders.ts).
2. Cuándo le conviene a la IA usar el poder y a quién señalar:
   [secondCommandersAi.ts](src/game/secondCommandersAi.ts).
3. Rótulo de lo que pregunta el poder: [decisionPicker.ts](src/battle/decisionPicker.ts).
4. Retrato con el mismo identificador que la carta y su
   [llamada](tools/audio/llamadas.py) de entrada.
5. Prueba de su pasiva y de su poder, y su línea en
   [GAME_RULES.md](GAME_RULES.md): la prueba `rulesGuide` avisa si falta.
