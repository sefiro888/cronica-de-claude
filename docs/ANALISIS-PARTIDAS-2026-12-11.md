# Análisis de cuatro partidas del propietario (11 de diciembre de 2026)

Partidas descargadas por el propietario el 9 y el 11 de diciembre. Todas en
modo contra la IA y con gráficos en «alto».

| Partida | Tú | IA | Turnos | Duración | Tu Nexo al final | Nexo IA |
|---|---|---|---|---|---|---|
| 9 dic., 19:13 | Olimpo (Némesis) | Sombra (Malachar) | 19 | 5 min 38 s | 30 / 35 | 0 |
| 9 dic., 19:23 | Sombra (Malachar) | Goblins (Bromuro) | 35 | 8 min 35 s | 35 / 35 | 0 |
| 9 dic., 19:43 | Colosos (Turia) | Centauros (Sairon) | 45 | 12 min 16 s | 35 / 35 | 0 |
| 11 dic., 02:17 | Forja (Torvald) | Vacío (Nyxaris) | 25 | 8 min 05 s | 35 / 35 | 0 |

## Conclusiones

1. **La IA casi no ataca tu Nexo.** En las cuatro partidas atacó al Nexo
   una sola vez y te quitó 5 de Vida en total. Ganaste las cuatro sin bajar
   nunca de 30. Tú atacaste al Nexo 44 veces.
2. **La IA de Centauros y la de Vacío acumulan fuentes y juegan poco.** La de
   Centauros jugó 19 fuentes, 14 cartas y solo 6 movimientos en 22 turnos.
   Para la Liga contra la IA esto pesa: hace falta que la IA presione.
3. **El daño causado de la partida de Colosos salía en 1192.** Era un fallo:
   el daño que sobraba al rematar una unidad sumaba entero. Corregido: solo
   cuenta la Vida que de verdad se quita (prueba en `engine.test.ts`).
4. **Intentos de jugar una segunda fuente en el mismo turno** (cinco en dos
   partidas). La mano ya marca la fuente como no jugable; parecen clics
   repetidos. No es un fallo de reglas.
5. **Un ataque después de ganar** («La partida ya ha terminado»), en dos
   partidas: un clic de más al rematar. Inofensivo.
6. Ninguna partida tuvo acciones de la IA rechazadas por el motor: la IA no
   se atascó ni intentó jugadas imposibles.

## Pendiente de decisión del propietario

Hacer la IA más agresiva con el Nexo rival (conclusiones 1 y 2). Hasta ahora
los retoques de IA por porcentaje de victorias estaban aparcados.
