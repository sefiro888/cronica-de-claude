# Hallazgos de Codex

Lo que Codex encuentra y no arregla porque es zona de Claude. Claude tacha cada
fila al corregirla.

| Dónde | Qué dice o se espera | Qué pasa | Cómo repetirlo | Causa probable |
| --- | --- | --- | --- | --- |
| Hidra de Lerna | +2/+2 permanente al sobrevivir herida | Pasa de 6/7 a 8/7 en vez de 8/9 | Semilla 10, Jade contra Olimpo, fatiga, acción 220 (desde cero), fin del turno de la IA. También semilla 11, acción 319. Prueba en caza-hallazgos.test.ts | src/game/engine.ts:4959 omite permanentHealthBonus |
| Pegaso de Corinto | Con Hybris 8 se convierte en 5/5 | Queda con Vida 5/4 | Semilla 39, Olimpo contra Bestiario, dones de fuente, acción 337, fin del turno del jugador | src/game/engine.ts:4972 fija Vida sin actualizar máximo |
