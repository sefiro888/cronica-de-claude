# Hallazgos de Codex

Lo que Codex encuentra y no arregla porque es zona de Claude. Claude tacha cada
fila al corregirla.

| Dónde | Qué dice o se espera | Qué pasa | Cómo repetirlo | Causa probable |
| --- | --- | --- | --- | --- |
| Hidra de Lerna | +2/+2 permanente al sobrevivir herida | Pasa de 6/7 a 8/7 en vez de 8/9 | Semilla 10, Jade contra Olimpo, fatiga, acción 220 (desde cero), fin del turno de la IA. También semilla 11, acción 319. Prueba en caza-hallazgos.test.ts | src/game/engine.ts:4959 omite permanentHealthBonus |
| Pegaso de Corinto | Con Hybris 8 se convierte en 5/5 | Queda con Vida 5/4 | Semilla 39, Olimpo contra Bestiario, dones de fuente, acción 337, fin del turno del jugador | src/game/engine.ts:4972 fija Vida sin actualizar máximo |

## Alertas de caza pendientes de reducir

La herramienta recorrió 2000 partidas y 1 063 886 jugadas. Hubo 378 alertas. Las de «Sin ganador después de 1500 jugadas» solo prueban que se alcanzó el límite de la sonda. Varias «Perdida» ocurren al devolver una carta a la mano con otro `instanceId`, por ejemplo `alba-bounce-draw`. No se registran como fallos confirmados del motor hasta conservar la identidad lógica en el comprobador.

| Dónde | Qué se espera | Qué pasó | Cómo repetirlo | Causa probable |
| --- | --- | --- | --- | --- |
| Taberna del Sin Puerto | Una elección obligatoria siempre tiene al menos una opción | La sonda marcó «Elección vacía» | Semilla 301, Corsarios contra Orden, zonas de control, acción 607, fin del turno de la IA | Revisar `decisionOptions` y si la elección debe ser opcional |
| Furia contra Grillete, ronda completa | El turno de la IA debe continuar o mostrar una elección resoluble | A 975×810, semilla 106, se quedó en turno 40 con Nexo rival a 1 y 32 del jugador. La pantalla mostró «Tu turno» mientras el estado indicaba `activePlayer=ai` y el intento de acción dio «No es el turno de ese jugador» | `RUN_RONDA=1 E2E_PORT=4320 RONDA_FACCION=fury npx playwright test ronda-codex`; ver [captura](capturas-codex/furia-975-turno-40.png) | Revisar paso de turno y elección de la IA tras animaciones o decisiones pendientes |
| Mano inicial a 975×810 | Las cartas de la mano deben poder leerse al inspeccionarlas | Las cartas sin ampliar quedan cortadas por el borde inferior; la ampliada se ve completa. Es una observación de legibilidad, pendiente de valorar en juego manual | Naturaleza contra Orcos, semilla 18, turno 1; ver [captura](capturas-codex/naturaleza-orcos-975-turno-1.png) | Comprobar el encuadre y la altura de la mano en la interfaz de batalla |
| Resultado de derrota a 1920×1080 | El retrato y el encabezado deben leerse completos | El retrato ovalado tapa parte de «Ghorak» y de «La crónica ha concluido»; el contenido inferior sigue por debajo del borde y requiere desplazamiento | Naturaleza contra Orcos, semilla 18, derrota en turno 24; ver [captura](capturas-codex/naturaleza-orcos-1920-resultado.png) | Revisar capas y altura del panel de derrota |
| Panel de Oriel a 975×810 | La información del comandante debe caber o poder desplazarse | Su texto más largo empuja el recuento de mazo y descarte hasta quedar parcialmente oculto tras la franja de la mano | Arcano contra Orcos, semilla 18, turno 1; ver [captura](capturas-codex/arcano-orcos-975-turno-1.png) | Revisar altura y desplazamiento del panel izquierdo de batalla |
| Resumen de victoria de Furia | El resultado y la gráfica deben explicar por qué ganó cada bando | Declara «Victoria» mientras la leyenda de la gráfica marca ambos Nexos en 0. Puede ser una regla de desempate válida, pero el resumen no la explica | Furia contra Orcos, semilla 18, a 975×810, turno 45; ver [captura](capturas-codex/furia-orcos-975-victoria.png) | Verificar estado final de ambos Nexos y añadir contexto de desempate si corresponde |
| Kalevala contra Orcos | Las acciones del bando deberían poder presionar el Nexo rival durante una partida larga | Kalevala hizo 115 acciones propias hasta el turno 32 y perdió sin quitar un punto de vida al Nexo rival. Es una observación táctica; revisar decisiones y mazo antes de atribuirla a un fallo | Semilla 18, escenario automático, 975×810 y 1920×1080; ver [resultado](capturas-codex/kalevala-orcos-975-resultado.png) | Revisar prioridades de la IA que lleva Kalevala en este cruce |
