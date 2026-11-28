# Fuentes de las facciones nuevas: preparación

El usuario solicita la carta que genera esencia, siguiendo el modelo de las fuentes existentes. Las imágenes bajo `docs/arte-conceptual/fuentes-siete-facciones/` son propuestas de ilustración, no cartas terminadas ni implementadas.

| Facción | Nombre de trabajo de la carta | Regla propuesta |
| --- | --- | --- |
| Orcos | Esencia de Ceniza | Agota esta fuente: genera 1 de Esencia de Ceniza. |
| Corsarios | Fuente de Bruma | Agota esta fuente: genera 1 de Esencia de Bruma. |
| Hongos | Fuente de Micelio | Agota esta fuente: genera 1 de Esencia de Micelio. |
| Enanos | Fuente del Umbral | Agota esta fuente: genera 1 de Esencia del Umbral. |
| Centauros | Fuente del Horizonte | Agota esta fuente: genera 1 de Esencia del Horizonte. |
| Minotauros | Fuente del Laberinto | Agota esta fuente: genera 1 de Esencia del Laberinto. |
| Colosos | Esencia de Ámbar | Agota esta fuente: genera 1 de Esencia de Ámbar. |

El dosier de Colosos especifica el nombre y la regla de su fuente; el dosier de Orcos hace lo mismo para Ceniza. Los otros cinco nombres son propuestas. La fuente de cada facción debe ser común y de coste cero, igual que las fuentes de referencia, y tendrá que conectarse al tipo de esencia correcto. Sus ilustraciones, marcos, texto, rutas, pagos y presentación aún requieren integración y pruebas; no tratarlas como disponibles en partida.

El dosier original de la facción Colosos se ha copiado como `docs/FACCION_COLOSOS.md`. Propone 31 cartas y dos fichas, un ecosistema de herbívoros, cazadores y superdepredadores, y una Extinción. Sus reglas, comandante Turia, arte, escenario y equilibrio están pendientes de implementación. Debe conservar identidad propia frente a Bestiario y respetar la dirección de paleoarte del dosier.

Hay prototipos y pruebas en `src/game/colosos.ts` para Rebaño, Manada y víctimas de Extinción. Rebaño y Manada están conectados a estabilización y combate mediante los marcadores provisionales `colosos-herbivore`, `colosos-herd`, `colosos-hunter` y `colosos-pack`; `herdEngine.test.ts` los prueba con cartas sintéticas. La Vida de Rebaño se incluye en el máximo y la pérdida de apoyo puede destruir a la ficha. Todavía no hay cartas reales registradas con esos marcadores; faltan sus indicadores, el catálogo, Extinción, los nidos y su IA. Colosos no está activo ni jugable.

El motor también admite los marcadores provisionales `colosos-predation` y `colosos-hunger`: Depredar concede +1/+1 al destruir una unidad atacando, con límite propio de tres, y Hambre retira Vida al finalizar el turno del dueño si no atacó, sin gastar escudos. La acción experimental `devour-ally` destruye un Herbívoro o Cría aliados adyacentes, gasta el ataque y cura al depredador sin activar Depredar. El motor distingue alimentarse de atacar, limita a una alimentación por turno y registra la acción en la crónica. Existe un control de selección y una heurística conservadora inicial de IA que considera el coste posterior de Hambre. Las pruebas usan cartas sintéticas; faltan cartas reales, revisión visual del control en batalla y verificación multijugador, por lo que aún no es una opción jugable.
