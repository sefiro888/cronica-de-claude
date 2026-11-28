# Seis facciones nuevas: trabajo en curso

Este documento registra preparación artística y decisiones provisionales. **Ninguna de las seis facciones está registrada todavía como jugable.** No confundir bocetos con escenarios 3D, ni pruebas aisladas con una partida completa. La Horda tiene un seguimiento más detallado en `HORDA-ESTADO.md`.

## Dirección común

Cada ilustración de carta debe representar una escena propia: personajes con rostros, edades, siluetas y vestuario distintos, diferentes posiciones y encuadres, además de lugares variados dentro de su cultura. No reutilizar un mismo retrato para todo un mazo. Los marcos deben conservar una ventana amplia para el arte y espacios legibles para coste, nombre, reglas, ataque y vida. Las propuestas gráficas se validarán con cartas reales antes de integrarse.

El propietario ha recalcado que esta variedad se exige **en todas las facciones**: no repetir el mismo rostro, postura, barba trenzada naranja ni el mismo fondo. Examinar cada colección en conjunto y rehacer los bocetos que puedan confundirse entre sí; una imagen que exista en el inventario todavía puede necesitar sustitución.

Preferencia posterior del propietario: priorizar personajes masculinos, especialmente los comandantes. Las propuestas femeninas anteriores se conservan como antecedentes, pero no deben elegirse por defecto como comandantes.

En `docs/arte-conceptual/seis-facciones/` se conservan propuestas de marco, escenario y personajes, incluidos los nuevos comandantes propuestos para orcos, corsarios y centauros. Las propuestas anteriores de Maera y Saira se conservan solo como antecedentes. Para conocer cuántos bocetos del catálogo están presentes, ejecutar `python tools/inventario-arte-nuevas-facciones.py`; el inventario no acredita su calidad ni su integración. La Horda conserva su marco elegido en `public/assets/cards/frames/horda-propuesta-v3.webp`.

El inventario encuentra una propuesta para cada una de las 31 entradas de corsarios, hongos, enanos, centauros y minotauros. Siguen siendo bocetos: requieren revisión individual y comparativa, corrección de similitudes y errores, y asignación e integración en cartas reales. El catálogo no define todavía todas las reglas ni constituye mazos jugables.

Las esencias y símbolos propuestos se detallan en `ESENCIAS-SEIS-FACCIONES.md`; son decisiones de diseño pendientes de integración, no costes disponibles en partida. No borrar las ilustraciones reemplazadas: conservarlas para posibles cartas futuras, sin asumir que ya han pasado la revisión artística.

Los prototipos puros de niebla, red de micelio, puertas, retirada y carga están en `src/game/newFactionMechanics.ts`, con pruebas aisladas. No están conectados al motor ni determinan todavía las reglas definitivas de las cartas. La reducción de niebla y la longitud mínima de carga son hipótesis de trabajo que requieren equilibrado.

Los diseños propuestos de 31 cartas y comandante para Corsarios, Hongos, Enanos, Centauros y Minotauros están en los correspondientes archivos `DISENO-CARTAS-*.md`. Incluyen costes, valores, reglas y sabor, y cubren todos los nombres del catálogo. Son diseños, no implementación ni reglas verificadas. Los dosieres de Orcos y Colosos están copiados en `FACCION_ORCOS.md` y `FACCION_COLOSOS.md`. Sigue pendiente integrar las siete facciones.

Antes de registrar cartas, revisar colisiones entre facciones: por ejemplo, Enanos y Minotauros incluyen «Portador del Gran Escudo». Los identificadores internos y las rutas de arte deben ser únicos aunque se decida conservar nombres visibles iguales.

Propuesta para esa colisión: `portador-del-gran-escudo-enanos` y `portador-del-gran-escudo-minotauros`. La revisión de nombres en las cinco tablas de diseño encontró esa única coincidencia entre ellas; aún debe compararse cada identificador propuesto contra el catálogo activo y los dosieres de Orcos y Colosos antes de registrar las cartas.

## Corsarios de la Niebla

- Fantasía: comunidad de navegantes y saqueadores que oculta sus rutas; no controla mareas.
- Revisión: cuatro propuestas del puerto mezclaron por error elementos del pueblo de los hongos. Se han generado versiones `-corregida.webp`; el inventario exige esas versiones y las originales no deben integrarse. Las versiones nuevas aún necesitan revisión visual individual antes de utilizarlas en el juego.
- Escenario propuesto: puerto entre acantilados, con barcos, pasarelas, faroles y bruma; el tablero conserva sus indicadores visibles.
- Identidad de marco: madera de barco, cuerdas, brújula, faroles y metal marino; lejos del diseño acuático de Marea.
- Comandante propuesto: capitán Marek, el Sin Puerto, en sustitución de la propuesta anterior de Maera.
- Mecánica por concretar: niebla localizada y cobertura con reglas visibles para ambos jugadores; definir duración, límites, interacción con ataques y contramedidas antes de escribir los textos.
- El estado opcional de Niebla ya se conserva en `MatchState`, caduca al iniciar el turno de su creador y reduce el daño de ataques lejanos a unidades tanto en la previsión como en combate. El despliegue reconoce el efecto pasivo `entry-mist-self` y crea una marca en la casilla de la unidad; se ha probado con una carta sintética, no registrada en el catálogo real. El resto de creación, selección de casillas, interfaz y sincronización siguen pendientes; la facción no es jugable.
- Reparto inicial para desarrollar: Marek en cubierta; timonel junto a un timón roto; vigía sobre un mástil; espadachín en un muelle; contramaestre entre cargamentos; navegante con mapa; artillero preparando una defensa; cocinero junto a la tripulación; buzo rescatando un cofre; cartógrafo ante arrecifes. Cada escena y rostro debe ser diferente.

## Pueblo de los Hongos Luminosos

- Fantasía: comunidad subterránea cooperativa; sin infección ni enfermedad.
- Referencia aprobada por el propietario: `docs/arte-conceptual/seis-facciones/hongos/lumina.webp`. Son seres de micelio con rostro y cuerpo orgánicos y sombrero integrado en su anatomía; no representar enanos ni humanos con una seta a modo de sombrero. Mantener diversidad de formas, edades y escenas.
- Revisión visual: varias imágenes generadas a partir de la referencia repetían demasiado al mismo personaje y la misma composición. Se han creado siete archivos `-alternativa.webp` con siluetas y encuadres diferentes y el inventario los prioriza; se conserva la primera versión. Todas siguen pendientes de validación antes de integrarse.
- Escenario propuesto: gran caverna bioluminiscente con arquitectura de hongos, senderos y esporas doradas.
- Identidad de marco: micelio, sombreros azules, piedra violeta y luz ámbar; formas orgánicas, sin parecer podredumbre de Plaga.
- Comandante propuesto: Lumino, voz de la red, de aspecto masculino.
- Mecánica por concretar: conexión de micelio entre casillas, distancia y pertenencia de redes; definir qué sucede al separarlas o destruir una pieza y cómo se visualizan sin saturar la mesa.
- Reparto inicial: Lumino en asamblea; jardinero cultivando esporas; explorador pequeño entre cristales; guardián de sombrero ancho; mensajero luminoso; constructor de puentes; anciano en un observatorio; recolector junto a un lago; protector acorazado; sanador ante una comunidad. Siluetas y especies de hongos distintas.

## Enanos de las Puertas Profundas

- Fantasía: clanes y puertas antiguas; su identidad no depende de máquinas ni de formaciones militares.
- Escenario propuesto: entrada de una ciudad excavada en una montaña, con portones monumentales, piedra tallada y antorchas.
- Identidad de marco: mampostería geométrica, bisagras, bronce y llaves; sin engranajes de Forja.
- Protagonista propuesto: Brottor, guardián del umbral.
- Mecánica por concretar: puertas que alteran rutas; definir propietario, colocación, apertura, cierre, destrucción, paso de aliados y enemigos, y vuelos sin crear bloqueos inevitables.
- Reparto inicial: Brottor ante el portón; cantero tallando piedra; vigía en una muralla; escudero de túneles; explorador con lámpara; maestro de llaves; guardián con escudo; heraldo de la puerta; constructor de murallas; veterano ante un salón subterráneo. Diversidad de edades y rasgos.

## Centauros de las Grandes Llanuras

- Fantasía: pueblo nómada y combate móvil, distinto de las cartas sueltas existentes en Naturaleza y Olimpo.
- Escenario propuesto: llanura al atardecer, campamento móvil, estandartes y horizonte abierto.
- Identidad de marco: cuero de montura, asta tallada, trenzas, tejidos y curvas de arco.
- Comandante propuesto: Sairon, explorador del horizonte, en sustitución de la propuesta anterior de Saira.
- Mecánica por concretar: beneficios por mover y atacar; definir la retirada tras el disparo, si consume movimiento, las casillas legales y cómo evitar bucles o ataques adicionales.
- Reparto inicial: Sairon galopando; arquero veterano; explorador en una colina; guardián del campamento; mensajero joven; sanador junto a tiendas; jinete con lanza; rastreador en hierba alta; constructor de estandartes; comandante de retaguardia. Caballos, rostros y paisajes variados.

## Reyes Minotauro

- Fantasía: casas de guerreros con honor, arenas y corredores laberínticos; no limitar su identidad a estadísticas grandes.
- Escenario propuesto: arena de piedra rojiza y bronce con entradas hacia un laberinto.
- Identidad de marco: silueta de cuernos, piedra de arena, bronce golpeado y trazos de laberinto; sin columnas clásicas de Olimpo.
- Protagonista propuesto: Dhorak, rey del umbral de arena.
- Mecánica por concretar: carga en línea recta; definir distancia mínima, obstáculos, aliados y piezas interpuestas, objetivo final, bonificación y previsión para el rival.
- Reparto inicial: Dhorak en la entrada; campeón con escudo; corredor joven; guardián del laberinto; cartógrafo de pasajes; heraldo de arena; veterano de cuernos rotos; lancero en corredor estrecho; juez de combate; protector de las puertas. Evitar repetir un mismo rostro o armadura.
- Control visual pendiente: `titan-de-los-pasajes.webp` incorpora otras razas inesperadas. Conservar como borrador y revisar o rehacer antes de asignarla a una carta.
- Existe una función aislada `isStraightCharge` con pruebas para recorridos rectos, giros, saltos y límites del tablero. Aún falta obtener el recorrido real de un movimiento legal y conectarla al motor, a los ataques y a la IA; no implica que Carga sea jugable.
- El motor actual solo permite movimientos terrestres ortogonales rectos y comprueba la vía en `pathIsClear`; los voladores siguen una excepción. La integración debe aprovechar el movimiento validado sin considerar empujes o teletransportes, y dejar explícito cómo aplicar la excepción a los voladores.
- La propuesta `guardian-del-umbral-revision-v3.webp` no corresponde a un nombre del catálogo y su anatomía necesita revisión; no asignarla automáticamente a una carta.

## Obligaciones de integración

Decisión del propietario: primero deben estar las facciones integradas y jugables; él evaluará posteriormente el equilibrio. No retrasar una primera versión jugable por falta de pruebas humanas de equilibrio, pero sí verificar que las reglas impresas funcionen, que el juego no se rompa y que los mazos puedan iniciar y completar partidas.

Para cada facción: definir fuente, comandante, cartas y mazo válido; implementar todos los textos, objetivos y poder en el motor; visualización y previsiones; comportamiento de IA; efectos y rendimiento; identidad y escenarios 3D; repertorio de ilustraciones diferentes y archivos de reserva; pruebas unitarias, regresión, navegación, multijugador y revisión a 1920 × 1080 y 1366 × 768. Antes de presentar como completado hay que jugar y equilibrar. No sustituir imágenes ausentes por arte que represente una carta diferente sin indicarlo.
