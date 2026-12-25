# Cobertura de pruebas de cartas

**Completada el 25 de diciembre de 2026 (Claude).** Lo que sigue más abajo es el recuento de Codex, ya histórico. Hoy cada carta
con efecto (1.235) se juega en unas cuarenta situaciones frente a una copia muda de sí misma, y lo que cambia se guarda junto a su
frase en `src/game/__snapshots__/lectura/<pueblo>.txt`:

- `src/game/card-reading-1.test.ts` … `-4.test.ts`: los 28 pueblos. Si una carta cambia de comportamiento, falla y enseña la línea.
  Se lee y, solo si dice lo mismo que la carta, se acepta con `npx vitest run src/game/card-reading-N.test.ts -u`.
- La que no enseña nada en esas situaciones (huevos, puertas, cargas…) tiene que aparecer en una prueba propia; si no, falla.
- `src/game/card-promises.test.ts`: las que no cumplían hasta ese día, una por una, más palabras clave ↔ texto y frases repetidas.
- Pasivas y poderes de los 56 comandantes: `comandantes.test.ts`, `second-commanders.test.ts` y las pruebas de su pueblo.


Las pruebas nuevas empiezan por el coste impreso y el despliegue. Los casos con efecto concreto comprueban Guardia, Impulso, daño, robo, escrutar, escudo y algunas curas. Una carta con solo prueba de coste todavía no tiene sus reglas cubiertas.

| Facción | Casos parametrizados de coste y despliegue | Casos de efecto |
| --- | ---: | ---: |
| fury | 40 | 14 |
| arcane | 40 | 10 |
| nature | 37 | 9 |
| order | 37 | 13 |
| shadow | 37 | 6 |
| void | 37 | 8 |
| duna | 50 | 13 |
| fimbul | 50 | 16 |
| samsara | 50 | 11 |
| jade | 50 | 14 |
| olimpo | 50 | 15 |
| sol | 50 | 14 |
| bestiario | 50 | 15 |
| plaga | 50 | 11 |
| marea | 50 | 11 |
| forja | 50 | 8 |

Pendiente completar el texto de todas las cartas, pasivas de los dos comandantes, elecciones sin objetivo, tableros llenos, silencios y efectos del rival durante el turno. No se debe interpretar el total de 909 como 909 comportamientos distintos.
