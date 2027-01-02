# Checklist único del proyecto — 9 de diciembre de 2026

Reúne el plan de 22 mejoras, las [100 ideas visuales](100-IDEAS-VISUALES-2026-12-09.md), las [100 ideas](100-IDEAS-CLAUDE-2026-12-08.md) y los
[pendientes abiertos](PENDIENTES-Y-50-IDEAS-2026-12-08.md), sin duplicados.

🟢 hecho y publicado · 🟡 a medias o en curso · 🔴 pendiente · ⚪ descartada

## Cartas en el tablero
1. 🟢 Cartas sin marco, tal cual, mirando a la cámara
2. 🟢 Más grandes y erguidas
3. 🟢 Luz propia bajo la carta
4. 🟢 Brillo según rareza
5. 🟢 Lupa al pasar el ratón
6. 🟢 Cifras hacia las esquinas
7. 🟢 Relieve y sombra
8. 🟢 Arte vivo en míticas
9. 🟢 Revisar lectura al girar y acercar la cámara — hecho: suelo de tamaño de etiquetas al alejar
10. 🟢 Modo de alto contraste para fichas — hecho: «Alto contraste en el tablero» en Ajustes
11. 🟢 Paletas para daltonismo — ya existía (modo daltónico en Ajustes)

## Batallas
12. 🟢 La carta se rompe al morir
13. 🟢 Cámara lenta en la baja
14. 🟢 Marca según el tipo de arma
15. 🟢 El escenario reacciona a los golpes
16. 🟢 Nexo agonizante
17. 🟢 Tensión del final
18. 🟢 Sonido más brutal
19. 🟢 Chispas por facción
20. 🟢 Previsión del daño al apuntar
21. 🟢 Pulir el ritmo de secuencias largas — hecho: los efectos secundarios se aprietan en cadenas largas
22. 🟢 Atribuir al MVP los efectos automáticos sin origen — hecho: el daño al pasar turno (estructuras, veneno) cuenta para la pieza que lo causa

## Inteligencia artificial
23. 🟢 Personalidad de la IA por facción
24. 🟢 Elegir la personalidad al escoger rival — hecho: «Carácter» en «Jugar»
25. 🟢 Plan de asedio para mazos defensivos (Enanos, Centauros) — hecho el 23 dic.: los pesos de asedio entran en la IA estratégica
26. 🟢 Mejorar la IA de Goblins y Tercios — hecho el 23 dic.: planifican el turno entero
27. 🟢 Planificar secuencias y usar mejor las mecánicas nuevas — en difícil, todas las facciones planifican hasta tres acciones encadenadas; +21 % de victorias en la comparación emparejada
28. 🟢 IA que farolea con la mano — hecho el 23 dic.: el rival a veces cede con Esencia guardada, con respuesta o sin ella
29. 🟢 Búsqueda a dos turnos en finales — hecho: con el Nexo propio a 10 o menos, la IA evita dejar una respuesta letal (26 facciones)
30. 🟢 IA que aprende del jugador — hecho el 23 dic.: memoria local que se apaga y se borra en Ajustes
31. 🟢 Explicación de la jugada de la IA en la crónica — hecho: «— por qué: …» en ataques, movimientos y hechizos
32. 🟢 IA que usa huecos, rampas y obstáculos — ya no se queda parada detrás de agua o ruina, y ante tiradores prefiere la casilla con cobertura
33. 🟢 Dificultad dinámica opcional — hecho el 23 dic.: opcional, apagada por defecto
34. 🟢 Banco de regresión de IA por facción — hecho: `ai-regression.test.ts` con instantánea
35. ⚪ IA en hilo aparte — descartada tras medir: el peor turno completo tarda 10 ms
36. 🟢 Rival espejo con tu propio mazo — hecho el 23 dic.: «Tu propio mazo» en Jugar
37. 🟢 Medición de IA en posiciones difíciles y las 26 facciones — hecho: `ai-puzzles.test.ts` (130 pruebas); arreglado el remate de Enanos y Centauros

## Equilibrio y facciones
38. 🟢 Medir el equilibrio de las 26 facciones
39. 🟢 Subir a Enanos (2 %), Centauros (9 %), Corsarios (17 %) y Minotauros (19 %) — al 26 de diciembre: 38, 48, 48 y 60 %
40. 🔴 Partidas humanas con las siete facciones nuevas
41. 🟢 Mecánicas distintivas del dosier en vez de adaptaciones — Hongos (20), Corsarios (22), Enanos (20), Centauros (20), Minotauros (20) y Orcos (8) hechos. Publicado.
42. 🔴 Revisar costes, curvas, textos e historias tras jugar
43. 🟢 Revisar parecidos de arte (Hongos, Enanos, Corsarios, Minotauros) — 124 ilustraciones revisadas el 11 dic.: arquetipos genéricos, ningún personaje reconocible ([REVISIONES-2026-12-11](REVISIONES-2026-12-11.md))
44. 🟢 Revisar proporción de ilustración, símbolos y fuentes de todas las facciones — medidas las 814: 622 cuadradas y 179 verticales 2:3; las nuevas conviene pedirlas en 2:3 ([REVISIONES-2026-12-11](REVISIONES-2026-12-11.md))
45. 🟢 Lectura de poderes y contadores de ambos bandos donde falte — publicado: cada contador de facción se pulsa y explica qué es, qué hace ahora y qué falta; aviso grande al cruzar un umbral
46. 🟢 Mazos híbridos de dos facciones — editor de mazos: un pueblo aliado, máx. 12 cartas de acción y 10 fuentes
47. 🟢 Mejoras de comandante a elegir durante la partida — hecho: regla opcional en Ajustes, apagada de serie
48. 🟢 Nexo con silueta propia por facción — ya existía (`nexusForms.ts`, corona 3D y relieve del duelo); el 11 dic. se añade su nombre al pasar el ratón
49. 🟢 Carta legendaria por facción — una mítica destacada por pueblo, con sala propia en el Álbum; sin efecto en reglas
50. 🟢 Frases de entrada y muerte de cartas clave — epitafio al morir y frases de comandante ya existían; añadido el grito de entrada por facción (raras y míticas, `entryCries.ts`)
51. 🟢 Ventaja leve en el escenario propio — hecho: regla opcional en Ajustes, apagada de serie
52. 🟢 Diálogos de rivalidad — 22 rivalidades originales (`rivalries.ts`); la crónica abre con el título y una frase de cada comandante
53. 🟢 Comandante alternativo — los 28 pueblos tienen dos desde el 25 de diciembre, con retrato, voz y reglas propias
54. 🟢 Fuentes con efecto menor — hecho: regla opcional en Ajustes, apagada de serie
55. 🟢 Láminas alternativas coleccionables — 27 cartas con segunda ilustración, sala en el Álbum (23 dic.)
56. 🟢 Revisar el dosier de Enjambre — revisado el 11 dic.: faltan las ilustraciones, choques con «Metamorfosis», `plaga` y las esporas de Hongos; 23 dic.: **facción descartada por el propietario** por el propietario ([REVISIONES-2026-12-11](REVISIONES-2026-12-11.md))

## Táctica y reglas
57. 🟢 Iniciativa por velocidad — hecho: regla opcional en Ajustes, apagada de serie
58. 🟢 Zonas de control de la Guardia — hecho: regla opcional en Ajustes, apagada de serie
59. 🟢 Flanqueo — hecho: regla opcional en Ajustes, apagada de serie
60. 🟢 Altura con efecto en reglas — hecho: regla opcional en Ajustes, apagada de serie
61. 🟢 Cartas de terreno — hecho: regla opcional en Ajustes, apagada de serie
62. 🟢 Guardar una Esencia sobrante — hecho: regla opcional en Ajustes, apagada de serie
63. 🟢 Fatiga al vaciar el mazo — hecho: regla opcional en Ajustes, apagada de serie
64. 🟢 Cartas de reacción — hecho: regla opcional en Ajustes, apagada de serie
65. 🟢 Regla ambiental por partida — hecho: regla opcional en Ajustes, apagada de serie
66. 🟢 Victoria por controlar el centro — hecho: regla opcional en Ajustes, apagada de serie

## Aprendizaje
67. 🟢 Tutorial jugable en tres partidas
68. 🟢 Deshacer el último movimiento
69. 🟢 Consejo la primera vez que aparece una mecánica — hecho para las siete palabras clave
70. 🟢 Recomendador de primera facción — hecho en «Jugar»
71. 🟢 Partida comentada por la IA — hecho: comentarista de momentos clave en la crónica (`src/game/commentary.ts`)
72. 🟢 Resumen del rival antes de jugar — hecho en «Jugar»
73. 🟢 Resaltar todas las jugadas legales — hecho: tecla J (configurable)
74. 🟢 Glosario con animación — hecho: 11 términos con escena animada
75. 🟢 Consejo concreto al perder — hecho
76. 🟢 Partida guiada por facción — hecho el 10 dic.: guía jugable para las 26 facciones desde Jugar

## Control de PC e interfaz
77. 🟢 Atajos de teclado — hechos y configurables en Ajustes (ceder turno, mano, jugadas, ficha)
78. 🟢 Historial navegable — hecho: crónica y «Turno N ▸ tablero»
79. 🟢 Modo foto
80. 🟢 Paleta de órdenes para buscar cartas por nombre — hecho: Ctrl+K en los menús
81. 🟢 Marcadores de casilla para planificar — hecho: clic derecho
82. 🟢 Mano ampliada — hecho: opción en Ajustes (la carta bajo el ratón crece ×1,55)
83. 🟢 Confirmación configurable de acciones irreversibles — ya existía: aviso al ceder el turno (Ajustes) y confirmación al abandonar

## Rendimiento
84. 🟢 Menos dibujos y picos tras las cartas sin marco (316 dibujos, pico de 137 ms)
85. 🟢 Precompilación — efectos de combate y, ahora, toda la escena al cargar el escenario (`ScenePrecompile`)
86. 🔴 Instanciar losas y decoración — medido el 10 dic.: 240–300 llamadas de dibujo por escenario; se aplaza (rehacer `BoardCell` arriesga el aspecto) · Remedido en los 26 escenarios: 225–421 llamadas; casillas 78–164 mallas, decorado 14–110, interfaz 3D ~105. Lo que más ahorraría es instanciar las losas (rehacer `BoardCell`). Informe: `RUN_DRAWCALLS=1` con `e2e/medir-llamadas.spec.ts`
87. ⚪ Atlas de texturas para caras de carta — medido el 10 dic.: no compensa; las caras suman ≤35 MB con el tablero lleno y cada ficha seguiría siendo un dibujo aparte
88. ⚪ Detalle reducido de obstáculos a distancia — medido el 10 dic.: la escena dibuja 73 000–234 000 triángulos (los obstáculos, 52 000–158 000); no compensa, el coste está en las llamadas de dibujo (86)
89. ⚪ Sombras horneadas para decoración — medido el 10 dic.: el mapa de sombras ya se rehace solo con movimiento (1 de cada 4 fotogramas en reposo); lo que pesa son los obstáculos (hasta 158 000 triángulos), y hornearlos cambiaría cómo caen sus sombras sobre las casillas
90. 🟢 Presupuesto global de partículas — hecho: con FPS bajos, las 16 fuentes de chispas se reducen a la mitad
91. 🟢 Carga progresiva del escenario y entrada más rápida — la precarga desde Jugar incluye el modelo de obstáculos; medido que el tablero jugable llega antes que el decorado
92. 🟢 Compresión KTX2 — hecho: texturas de los 19 obstáculos recomprimidas (76 → 38 MB, sin diferencia visible); KTX2 necesitaría herramientas externas · Medido el 10 dic.: 53–71 MB de texturas por escenario (40 imágenes únicas); KTX2 ahorraría buena parte, pero pide instalar un compresor externo y un decodificador en el juego: decisión del propietario · KTX2 hecho el 10 dic. (autorizado): los 19 modelos de obstáculos en KTX2/ETC1S; memoria gráfica de sus texturas ~5 veces menor y archivos algo más ligeros
93. 🟢 Perfilado automático en CI — hecho: IA, motor y tamaño de lo compilado en el resumen de cada ejecución de «Comprobar»
94. 🟢 Memoria y liberación tras varias partidas — medido: sin fugas (contextos WebGL cerrados, memoria JS estable)
95. 🟢 Medir hechizos, poderes y destrucción del Nexo por separado — hecho: `e2e/medir-efectos.spec.ts`; arreglado un parón de ~400 ms al destruir el Nexo con el sonido silenciado
96. 🔴 Contrastar con una partida humana larga

## Escenarios, arte y audio
97. 🟢 Pulir los siete campos nuevos — 23 dic.: los 28 revisados en captura, estandartes con Esencia, casillas con luz en el canto y Caldera rehecha; antes: revisados desde cuatro ángulos; los zócalos de Centauros, Minotauros, Orcos, Colosos y Micelio llevan la piedra de su suelo en vez de un bloque liso casi negro; 11 dic.: los diez huecos de la Caverna del Micelio son abismos con brillo que respira, hebras y esporas (`MyceliumChasms.tsx`); revisados con capturas los siete campos, el abismo de Enanos se deja oscuro a propósito (nota en `DwarvenGate.tsx`)
98. 🟢 Valorar rutas y accesos al Nexo de cada mapa — prueba con el motor en los 9 trazados; Centauros y Orcos tardan 2 turnos más (decisión del propietario)
99. 🟢 Obstáculos propios por facción e integrar modelos 3D nuevos — hecho: remate de facción junto a cada ruina (estandarte, cristales, piedra rúnica, brasero, tótem o ídolo); ruina antigua (Acrópolis, Corte Solar, Bastión del Alba) y ruina volcánica (Caldera) alternan con la de siempre; el cráneo fósil se probó y se descartó por desentonar
100. 🟢 Comprobar escenarios sin obstáculos en la versión publicada — hecho: los 19 modelos responden en la web y una prueba lo vigila
101. 🔴 Aprobar el suelo de Colosos
102. 🟢 Posición del mazo físico en todos los escenarios — e2e en los 26 escenarios a 1366 × 768 y revisadas las capturas
103. 🟢 Decoración animada y efectos por facción; traer lo útil de Argon — hecho: los remates de facción se mueven (estandarte, llama, cristales, runas, gema, ídolo); Argon revisado el 10 dic.: de su «superficie viva» faltaban los charcos de los escenarios húmedos, ya añadidos con onda al pisar (huellas y anillo de paso ya existían). Lo demás de la comparativa ya estaba integrado
104. 🔴 Revisar el audio jugando
105. 🟢 Clima por escenario — cada uno de los 26 escenarios tiene un clima distinto (antes se compartía por tipo de losa)
106. 🟢 Ciclo de luz durante la partida — amanecer, mediodía, atardecer (turno 14) y noche (turno 22) con transición suave
107. 🟢 Música adaptativa — ya existía: capa de tensión (`setBattleTension`) que crece con los turnos y la Vida del Nexo más tocado
108. 🟡 Tema musical por facción — hecho con síntesis: cada facción tiene su modo, registro y timbre sobre el ambiente del escenario; falta música grabada (no hay CC0 adecuada)
109. 🟢 Animación de victoria por facción — anillos con el color del ganador y su emblema flotando sobre el Nexo derribado unos 4 s
110. 🟢 Mapa del mundo del Nexo — el Atlas, con caminos de luz y medallas (23 dic.)
111. 🟢 Historia desbloqueable por carta — 91 historias (todas las míticas) en la Galería, se abren tras 3 partidas con la carta (`cardStories.ts`); el resto muestra tu registro
112. 🟢 Dorsos de carta por temporada — cuatro dorsos por estación (23 dic.)
113. 🟢 Voz del narrador — en texto, con interruptor en Ajustes (23 dic.)

## Progresión
114. 🟢 Rango por facción — hecho: de Recluta a Leyenda según victorias, visible en Jugar
115. 🟢 Misiones diarias libres — tres al día, locales (23 dic.)
116. 🟢 Diario del comandante — hecho: «Diario de …» en Mazos con sus últimas 8 partidas
117. 🟢 Logros ocultos — hecho: 5 (Revancha, Noctámbulo, Reloj de arena, Remontada, Asedio paciente)
118. 🟢 Taller de cartas — unido a la forja con Esquirlas (23 dic.)
119. 🟢 Mazos temáticos desbloqueables — 28, uno por facción, al ser Campeón (23 dic.)
120. 🟢 Temporadas cosméticas — por estación del año (23 dic.)
121. 🟢 Estadísticas por carta — hecho: «Tus partidas» en el inspector de la Galería
122. 🟢 Galería de jugadas memorables — hecho: panel en Mazos con tus 6 golpes más fuertes
123. 🟢 Títulos con historia — en el perfil del Álbum (23 dic.)

## Modos de juego

Aventuras y Laboratorio se borraron del juego el 9 de diciembre. De los modos pendientes solo queda la Liga.

124. ⚪ ~~Cooperativo contra jefe~~ — descartado por el propietario
125. ⚪ ~~Supervivencia por oleadas~~ — descartado por el propietario
126. ⚪ ~~Rompecabezas «gana este turno»~~ — descartado por el propietario
127. ⚪ ~~Partida a tres bandos~~ — descartado por el propietario
128. ⚪ ~~Modo caos~~ — descartado por el propietario
129. 🟢 Liga contra la IA — hecha el 11 dic. (ver 263); diseño en [LIGA-CONTRA-IA.md](LIGA-CONTRA-IA.md)
130. ⚪ ~~Carta heredada en la Torre~~ — descartado por el propietario
131. ⚪ ~~Contrarreloj por turno~~ — descartado por el propietario
132. ⚪ ~~Batalla de comandantes~~ — descartado por el propietario
133. ⚪ ~~Editor de escenarios~~ — descartado por el propietario
134. ⚪ ~~Resto de la cola de 100: Laboratorio, repetición completa, campañas~~ — descartado por el propietario

## Multijugador y guardados
135. 🟢 Prueba real con dos equipos — el propietario juega con su amigo desde el 23 de diciembre (sala con Supabase)
136. 🟢 Privacidad de semilla y orden de cartas — hecho: semilla derivada, azar oculto y robos del anfitrión anónimos; revisadas las elecciones pendientes
137. 🟢 Desconexiones durante una resolución — hecho: la jugada del invitado sin conexión ya no se pierde en silencio; el estado se recupera con `resync`
138. 🟢 Recuperación de guardados — hecho: un guardado de partida con forma rota se descarta en vez de dejar Inicio en blanco

## Calidad y entrega
139. 🟢 Repositorio cronica-de-claude y GitHub Pages
140. 🟢 README con el enlace de juego correcto
141. 🟢 Semilla reproducible — `?seed=` y visible en la crónica con «Copiar enlace»
142. 🟢 Rama y PR por bloque: resuelto, se trabaja en `main` y solo Codex usa rama aparte
143. 🟢 Plantilla de PR con verificación — hecho: `.github/pull_request_template.md`
144. 🟢 Notas de versión — hecho: «Novedades» plegable al final de Inicio
145. 🟢 Encuesta tras la partida — hecho: «¿Te ha gustado esta partida?» en el resumen final, solo en local
146. 🟢 Exportar mazo como código — ya existía («Compartir código» e «Importar código» en Mazos)
147. 🟢 Telemetría local opcional — hecho: con «Mostrar rendimiento», resumen de FPS por batalla en Ajustes (descargable, solo en local)
148. 🟢 Pruebas de propiedad del motor — agitador de acciones al azar (legales e ilegales) con comprobación tras cada acción, determinismo y las 26 facciones (`engine-properties.test.ts`)
149. 🟢 Hoja de ruta pública: página dentro del juego hecha a partir del plan
150. ⛔ Instalador o Steam al terminar el juego — aparcado por el propietario hasta que el juego esté definitivo

## Ideas visuales y de tablero (V1–V100, aprobadas el 9 de diciembre)


### Despliegue y entrada de cartas
151. 🟢 V1 · Caída desde el cielo — ya existía (caída con gravedad, rebote y onda de polvo al tocar)
152. 🟢 V2 · Invocación por facción — ya existía (caída, brote, velo o marea según la facción y su firma)
153. 🟢 V3 · Míticas con presentación — ya existía (RarityArrival)
154. 🟢 V4 · Estela de la mano al tablero — hecho: rastro del color de la facción desde el Nexo de quien invoca hasta la casilla
155. 🟢 V5 · Casilla que se prepara — hecho: el marco que late del cursor de teclado sale también bajo el ratón en destinos válidos
156. 🟢 V6 · Onda al aterrizar — hecho: las vecinas se mecen al aterrizar una rara, mítica o estructura
157. 🟢 V7 · Estructuras que se construyen — hecho: las estructuras emergen del suelo en cuatro capas
158. 🟢 V8 · Fuente jugada visible — hecho: chispa de la mano a la reserva al jugar una fuente
159. 🟢 V9 · Robo con vuelo — también el robo del inicio de turno (comprobado con e2e en `deck-dock.spec.ts`)
160. 🟢 V10 · Mano en abanico 3D — ya existía (abanico con giro y elevación al pasar el ratón)

### Movimiento
161. 🟢 V11 · Salto en arco — ya existía (salto en arco)
162. 🟢 V12 · Huellas temporales — hecho: huella tenue en la casilla de salida
163. 🟢 V13 · Voladoras flotan — ya existía
164. 🟢 V14 · Embestida con polvo — hecho: polvo al arrancar y a medio camino en la carga de las unidades con Impulso
165. 🟢 V15 · Ruta prevista dibujada — hecho: las casillas de la ruta se encienden una tras otra al pasar por el destino
166. 🟢 V16 · Inclinación al girar — hecho: se ladea hacia cada paso y se endereza al llegar
167. 🟢 V17 · Retroceso al ser empujada — hecho: además de la ola del empuje, derrape de polvo y chispazo donde se detiene
168. ⚪ V18 · Teletransporte con implosión — el motor no tiene teletransportes; se retomará si llega una mecánica que salte casillas

### Ataque y golpe
169. 🟢 V19 · Carrera de carga — ya existía (embestida)
170. 🟢 V20 · Proyectiles con forma — ya existía (AttackStyles)
171. 🟢 V21 · Choque de dos cartas — ya existía (embestida, retroceso del golpeado y chispas de impacto)
172. 🟢 V22 · Golpe crítico — ya existía (destello al matar + cámara lenta)
173. 🟢 V23 · Cifras con física — hecho: arco lateral, rebote y caída
174. 🟢 V24 · Sacudida proporcional al daño — ya existía
175. 🟢 V25 · Grietas en la losa — ya existía (cráteres con 4+ de daño)
176. 🟢 V26 · Contraataque visible — hecho: trazo de vuelta del defensor al atacante y rótulo «Contraataque» en la cifra
177. ⚪ V27 · Esquiva o bloqueo — «Bloqueado» al absorber escudo; no hay esquiva en el motor
178. 🟢 V28 · Veneno, fuego y hielo con estado visual — ya existía: escarcha, maldición y contagio se pintan sobre la carta; el motor no tiene veneno ni fuego como estados
179. 🟢 V29 · Daño a distancia con trazo — hecho: arco de luz del atacante elegido al objetivo bajo el ratón (puede quedar en parte tras el cartel de previsión)
180. 🟢 V30 · Ataque al Nexo épico — ya existía (acercamiento al Nexo golpeado y rotura con fragmentos)

### Muerte y bajas
181. 🟢 V31 · Último aliento — ya existía (temblor de grieta antes de romperse)
182. 🟢 V32 · Alma que asciende — hecho
183. 🟢 V33 · Restos en el suelo — ya existía (BattleScars)
184. 🟢 V34 · Baja múltiple encadenada — hecho: «¡Doble baja!», «¡Triple baja!», «¡Masacre!» si caen seguidas en menos de 4 s
185. 🟢 V35 · Cementerio visual — hecho: además del salto del contador, una carta pequeña vuela hasta el descarte
186. 🟢 V36 · Venganza — hecho: las aliadas vecinas de la caída se giran hacia quien la mató (e2e/venganza)
187. 🟢 V37 · Remate con sello — hecho: calavera dorada durante la ronda

### Hechizos y poderes
188. 🟢 V38 · Círculo de lanzamiento — ya existía (RitualSeal)
189. 🟢 V39 · Hechizo de área con radio visible — ya existía (sello en cada casilla afectada, rojo antes del golpe)
190. 🟢 V40 · Poder de comandante con retrato — ya existía (foco del poder con el comandante)
191. 🟢 V41 · Escena de poder por facción — columna de luz y emblema de la facción (estandarte, cristal, runa, llama, gema o ídolo) que sube del altar al usar el poder
192. 🟢 V42 · Curación con hilos de luz — hecho: hilos de luz de quien cura a cada aliado sanado, además de la columna
193. 🟢 V43 · Mejoras con aura — hecho: resplandor naranja con Ataque potenciado
194. 🟢 V44 · Contadores 3D — hecho: pilas de fichas junto a la carta para el escudo (azul) y los huevos del Nido (hueso)
195. ⚪ V45 · Hechizo fallido o contrarrestado — no hay contrahechizos en el motor; se retomará si llegan

### Nexo
196. 🟢 V46 · Nexo vivo en reposo — ya existía (corona flotante del Nexo)
197. 🟢 V47 · Fisuras progresivas — ya existía (NexusFractures)
198. 🟢 V48 · Escudo del Nexo visible — ya existía (cúpula de NexusCrown)
199. 🟢 V49 · Explosión final — ya existía (NexusRupture)
200. 🟢 V50 · Nexo que se cura — hecho: motas verdes en espiral al subir la Vida del Nexo (se suma a la columna de luz del hechizo)

### Tablero y escenario
201. 🟢 V51 · Losas que reaccionan al paso — ya existía (anillo de polvo en la losa al pisarla)
202. 🟢 V52 · Iluminación de turno — hecho: luz hemisférica suave, cálida en tu turno y fría en el rival
203. 🟢 V53 · Línea central viva — ya existía (FactionMidline y río de lava)
204. ⚪ V54 · Zonas de amenaza — descartada: el mapa de peligro se quitó a petición del propietario
205. ⚪ V55 · Control territorial — descartada por ahora: se parece al mapa de peligro que el propietario pidió quitar; consultar antes de hacerla
206. 🟢 V56 · Niebla en los bordes — hecho: jirones de bruma que derivan alrededor del tablero (calidad media y alta)
207. 🟢 V57 · Fauna ambiental — ya existía (criaturas lejanas que se espantan)
208. 🟢 V58 · Partículas por escenario en reposo — ya existía (BattleSkies)
209. ⚪ V59 · Reflejos en suelos húmedos o helados — aplazada: reflejos reales cuestan rendimiento; decidir tras medir en equipos modestos
210. 🟢 V60 · Decoración destructible — los obstáculos se derriban y, además, cada baja o golpe al Nexo arranca cascotes del borde que se quedan toda la partida
211. 🟢 V61 · Bordes del tablero con relieve de facción — ya existía (FactionFrame)
212. ⚪ V62 · Profundidad de campo al apuntar — aplazada: la profundidad de campo es posprocesado caro; decidir tras medir

### Cámara
213. 🟢 V63 · Cámara que sigue la acción — ya existía (ActionCamera)
214. 🟢 V64 · Vista cenital rápida — hecho: tecla V
215. 🟢 V65 · Zoom a la carta seleccionada — hecho con la tecla Z (el doble clic ya abría la ficha)
216. 🟢 V66 · Repetición instantánea — ya existía (botón de repetir la última jugada)
217. 🟢 V67 · Cámara cinematográfica en el golpe final — hecho: tras el acercamiento al Nexo caído, la cámara lo rodea despacio
218. 🟢 V68 · Posiciones de cámara guardadas — hecho: F1–F3, Mayús+F1–F3 para guardar

### Estado y lectura del tablero
219. 🟢 V69 · Cartas agotadas apagadas — ya existía
220. 🟢 V70 · Indicador de «puede actuar» — ya existía (anillo de disponibilidad)
221. 🟢 V71 · Vida baja visible — hecho
222. 🟢 V72 · Iconos de estado flotantes — iconos en la etiqueta; faltan en 3D — hecho: además de la etiqueta, iconos de color flotando sobre la ficha (sprites 3D)
223. 🟢 V73 · Flechas de amenaza — ya existía (ThreatOverlay)
224. 🟢 V74 · Comparador de fuerza — ya existía (previsión «Vida 6 → 4»)
225. 🟢 V75 · Resumen del turno rival — hecho: al volver tu turno, flechas fantasma azules con los movimientos y ataques del rival durante 4,5 s (e2e/resumen-rival)
226. 🟢 V76 · Recuento de unidades por bando — hecho

### Interfaz en batalla
227. 🟢 V77 · Banner de turno con facción — ya existía (aviso de turno con el comandante)
228. 🟢 V78 · Reserva de Esencia con cristales 3D — arco de cristales 3D junto a cada altar, uno por fuente: brillan y giran si están disponibles, apagados en el suelo si están agotados
229. 🟢 V79 · Coste pagado visible — hecho: «−N» flotante junto a la reserva al gastar Esencia
230. 🟢 V80 · Mano con cartas jugables destacadas — ya existía
231. 🟢 V81 · Botón de fin de turno con latido — hecho
232. 🟢 V82 · Aviso de letal — hecho
233. 🟢 V83 · Aviso de peligro — hecho
234. 🟢 V84 · Crónica con miniaturas — hecho

### Final de partida
235. 🟢 V85 · Pantalla de victoria con tu mejor jugada — la jugada más dañina y la repetición están en el resumen; no se reproduce sola — hecho: al ganar, tu mejor jugada se repite sola a cámara lenta antes del resumen
236. 🟢 V86 · Derrota con dignidad — hecho: tema de derrota y rotura del Nexo ya existían; ahora la música de batalla se apaga despacio
237. 🟢 V87 · Tablero que se vacía — hecho: saltan las supervivientes del ganador, se inclinan las del perdedor, y el resumen espera 2 s para verlo
238. 🟢 V88 · Fotografía final automática — hecho: foto del desenlace de fondo en el resumen, descargable; se guardan las seis últimas
239. 🟢 V89 · Gráfica de Vida animada — ya existía (gráfica de Vida en el resumen)
240. 🟢 V90 · MVP en podio — hecho: el retrato del MVP gira despacio sobre un pedestal dorado

### Ambiente y sonido ligado a lo visual
241. 🟢 V91 · Sonido espacial — hecho: panorámica según la columna del suceso
242. 🟢 V92 · Silencio dramático — hecho: la música cae casi a cero durante la presentación del golpe decisivo
243. 🟢 V93 · Pasos por tipo de unidad — hecho: retumbo grave para lo pesado, aleteo para voladoras, roce para el resto
244. 🟢 V94 · Ambiente por escenario más rico — hecho el 10 dic.: los 26 escenarios suenan distinto y tienen una segunda capa de sucesos propios
245. 🟢 V95 · Latido cuando tu Nexo está bajo — ya existía (zumbido de tensión que late más rápido cuanto peor va)

### Opciones y accesibilidad visual
246. 🟢 V96 · Control de intensidad de efectos — «Intensidad de efectos» (alta, media, baja) en Ajustes: partículas y temblor de cámara
247. 🟢 V97 · Reducir destellos — hecho: opción en Ajustes
248. 🟢 V98 · Velocidad de animaciones — ya existía (ritmo Cinemático, Normal o Rápido en Ajustes)
249. 🟢 V99 · Modo cine — hecho: opción «Modo cine en el turno rival» en Ajustes (paneles y mano atenuados)
250. 🟢 V100 · Calidad automática — hecho: además de bajar la resolución, avisa la primera vez «Resolución reducida para mantener la fluidez»

## Rescatable: existe en el proyecto pero no se usa
251. ⛔ Tablero ilustrado de Goblins: descartado y borrado el 2 de enero de 2027, a petición del propietario (punto «Restos que se pueden tirar» del análisis). Está en el historial de Git antes de esa fecha, y su lámina, también en `tools/local/retirado/`
252. 🟢 Borradas el 11 dic. (unas 990 líneas) · 14 texturas procedurales de escenario en `textures.ts` (amanecer, lava, agua nocturna, desierto, bosque, aurora, costa, forja…): sustituidas por arte WebP, no merece la pena rescatarlas; se pueden borrar

## Ideas a futuro (preguntar antes)
Cien ideas más (F1–F100), guardadas en
[IDEAS-FUTURAS-2026-12-10.md](IDEAS-FUTURAS-2026-12-10.md). No entran en la
lista por prioridad: se pregunta al propietario antes de empezar cualquiera.

## Fallos encontrados al revisar
254. 🟢 **URGENTE** · Cada carta hace exactamente lo que dice su texto y cuesta exactamente la Esencia que muestra — costes comprobados en las 742 cartas; textos cruzados con el motor; prueba de comportamiento carta a carta (`card-behaviour.test.ts`) con 9 cartas corregidas en total
253. 🟢 Un ataque nada más cargar la batalla (antes de que la escena termine de montarse) deja el lienzo 3D en blanco para siempre. Ya pasaba antes de las mejoras del 9 de diciembre (comprobado en `8407142`). Puede darse al reanudar una partida guardada en el turno de la IA. Reproducción: lección 2 y un ataque justo tras cargar. Corregido: las bajas pedían la textura de la carta fuera de un `Suspense` y la suspensión desmontaba la raíz de R3F; prueba `e2e/lienzo-carga.spec.ts`.

## Peticiones del propietario del 11 de diciembre (con capturas)
255. 🟢 Los cristales de Esencia estallan al gastarse, y cada facción a su manera: en el tablero (esquirlas, onda en el suelo) y en el panel «Reserva de Esencia» (fogonazo, columna de luz, onda y esquirlas). Ocho estilos: brasas (Furia, Forja, Orcos, Goblins), cristal roto (Arcano, Fimbul, Jade, Kalevala), esporas (Naturaleza, Hongos, Plaga), remolino (Sombra, Vacío, Samsara), rayos (Orden, Olimpo, Sol), arena (Duna, Tercios, Centauros), salpicadura (Marea, Corsarios) y cascotes (Enanos, Minotauros, Colosos, Bestiario). Prueba `e2e/esencia-estallido.spec.ts`
256. 🟢 Hecho: cifras rectas (el 0 ya no parece una «o»), cifra vieja que cae tachada, flecha dibujada, insignia de daño más grande y aviso que late cuando llega a 0; el sello de baja es más grande, con calavera que late y el nombre legible. Petición original: Mejorar el marcador de daño «RESISTENCIA 4 → 0 −6» y el cartel «DERRIBADA · Faro de la Fractura»: que se lea mejor y sea más vistoso
257. 🟢 Hecho: cada unidad lleva sus cambios en píldoras pequeñas debajo del nombre, con un símbolo que dice lo que cambia (⚔ Ataque, ♥ Vida, ✦ Entra en juego…). Petición original: Mejorar el panel «Qué hace» (por ejemplo, «Afecta a 5 unidades tuyas»): la lista de unidades con sus etiquetas «+1 Ataque» y «Entra en juego» se ve apelotonada; las etiquetas tapan el nombre y llevan un icono que no viene a cuento (un corazón en «+1 Ataque»)
258. 🟢 Hecho: los avisos de efecto sobre el tablero tienen fondo opaco, borde y brillo del color del término, y texto claro; el contraataque usa su propio término e icono. Petición original: Mejorar el aviso «Contraataque» (por ejemplo, «Tejedor de Entropía · Carguero Oxidado · −2 Vida»): ahora sale apagado y casi transparente, y cuesta leerlo
259. 🟢 Hecho: medallón con el emblema de la facción, anillo que gira y el nombre de la firma en dos líneas. Petición original: Mejorar el icono de la firma de facción que sale en «Qué hace», a la izquierda del nombre (por ejemplo, «Firma de Forja · Presión de caldera»): ahora es un esquema de cuadraditos; tiene que ser un icono propio y vistoso para cada facción
260. 🟢 Botón «Rematar · Golpe de gracia al Nexo rival»: más espectacular y que funcione. Hecho: no atacaba porque la escena del golpe reiniciaba su temporizador con cada redibujado; ahora al pulsarlo sale la escena y el ataque se hace solo. El botón lleva brasas, destello, espadas que se mueven y el daño que hará. Prueba `e2e/rematar.spec.ts`
261. 🟢 Música y sonidos del menú principal (Jugar, Torre…): más ricos y agradables. Hecho: tema nuevo con melodía en pentatónica de La menor sobre cuatro acordes suaves de fondo (La menor, Fa, Do, Sol) que ya no calla medio minuto; elegir una opción suena a campanilla y pasar el ratón, a un roce suave
262. 🟢 Sacar conclusiones de cuatro partidas guardadas por el propietario (9 y 11 de diciembre). Hecho: [ANALISIS-PARTIDAS-2026-12-11.md](ANALISIS-PARTIDAS-2026-12-11.md); corregido el daño causado, que sumaba el daño sobrante
263. 🟢 **Liga contra la IA** (hecha el 11 dic.: menú «Liga», `/liga`, partido propio en `/battle?liga=1`) (deja de estar aparcada): todos contra todos, clasificación y, al final, eliminatorias de los 8 primeros por una copa, a eliminación directa y al mejor de 3 partidas. Decidido: 26 facciones a una vuelta, cruces por sorteo y, si no pasas, la copa se ve simulada. Diseño en [LIGA-CONTRA-IA.md](LIGA-CONTRA-IA.md)
264. 🟢 Hecho (Ilustraciones): cada ficha lleva de fondo el retrato de su comandante, el emblema en un medallón y el recuento de ilustraciones; prueba `e2e/ilustraciones.spec.ts`. Cuando lleguen las 520 imágenes se puede usar una propia por facción. Petición original: mejorar la rejilla de las 26 facciones (tarjetas con icono, nombre y descripción): el icono sale diminuto y las tarjetas, oscuras y casi vacías; tienen que llevar ilustración propia de cada facción y verse mucho mejor
265. ⚪ **Cartas por descubrir en sobres** (idea del propietario, 11 dic.): cada facción empieza con las cartas de su mazo y el resto, más 520 cartas nuevas (20 por facción, con ilustraciones que entregará el propietario), se descubren en sobres de facción ganados jugando. Propuesta en [CARTAS-POR-DESCUBRIR.md](CARTAS-POR-DESCUBRIR.md); falta que el propietario decida los puntos abiertos **23 dic.: respondido**: victoria, 2 sobres; derrota, 1; editor de mazos, sí; no se inventan más cartas y parte de las que ya hay se bloquea. Hay trabajo previo sin guardar en `cronicasss`; ver `CARTAS-POR-DESCUBRIR.md`.
266. 🟢 Al descubrir una carta, fuera las rayas: 28 escenas propias, una por facción, que nacen del borde de la carta. Prueba `e2e/revelado-facciones.spec.ts`
267. 🟢 Vídeo de apertura sin movimientos raros, profesional y sin coste
268. 🟢 Portada y modos de juego, por dentro y por fuera, mucho más épicos
269. 🟢 Ficha de carta ampliada: vitrina a pantalla completa en el mundo de su facción, con marco de oro, dorso de verdad y flechas para pasar de carta
270. 🟢 El coste impreso en las cartas era menor que el real en 1126 de 1387: corregido, con prueba de todo el catálogo
271. 🟢 Fuera «propuesta pendiente», comillas dobles y subtipos en inglés de las cartas
272. 🟢 Galería con cabecera viva y filtros legibles; sala de duelo entera en la ventana del propietario (975 × 810)
273. 🟢 Partidas justas (fase 13): 1 Esencia más para quien juega segundo en sus 4 primeros turnos, manos escasas que se rellenan y pueblos descolgados corregidos
274. 🟢 La sala con un amigo se pacta entre los dos (fase 14)
275. 🟢 Ayudas en la mesa, repaso y cuaderno (fase 15); mazos y colección con más miga (fase 16)
276. 🟢 Rivales con memoria, némesis, rival tapado, manías, libros, alianzas, correo, carta del día, fiestas y bestiario a escala (fase 17 entera)
277. 🟢 La presentación de los comandantes salía tapada por la mano inicial: ahora la mano espera
278. 🟢 Vídeo de la mejor jugada: MP4 de 12 segundos con portada, golpe en el campo y cierre (G39)
279. 🟢 Hidra de Lerna y Pegaso de Corinto: la Metamorfosis sube también la Vida máxima (hallazgo de Codex)
280. 🔴 Láminas de cuerpo entero para el bestiario, encargadas a Codex; hasta entonces no se anuncia en el Atlas
281. 🟢 Un final para cada forma de ganar: ocho desenlaces con su marca, su luz y su frase (G35)
282. 🟢 Taller de Mazos: la lista ya no se mueve bajo el ratón al quitar o añadir cartas
283. 🟢 Estructuras con vida: humo, antorchas, banderines y gente en el pedestal, que se apagan con la Vida (G38)
284. 🟢 El resumen de la partida deja siempre a la vista «Repetir» y «Volver al inicio»
285. 🟢 Tu estandarte: editor en el Álbum, en tu lado del tablero y en la sala (G36)
286. 🟢 La hora de verdad: amanecer, ocaso y noche con la luna en su fase real (G37)
287. 🟢 La llamada de cada comandante, compuesta y sintetizada para el juego (G40)
288. 🟢 Escuchar un lugar del Atlas fuera de la partida, con temporizador (G41)
289. 🟢 Sonido de noche, apagado, automático o siempre (G42)
290. 🟢 Puntero del ratón de tu pueblo (G43)
291. 🟢 Los estandartes de tu lado quedaban medio tapados por los paneles: ahora se ven enteros
292. 🟢 Inicio cuenta lo nuevo desde tu última partida (G50)
293. 🟢 Varios jugadores en el mismo ordenador, cada uno con lo suyo (G48)
294. 🟢 Mando de consola: menús y partida entera, con vibración (G49)
295. 🟢 Escape no quitaba la pausa
296. 🟢 Pantalla de resultado en dos columnas: los botones y los premios se ven sin desplazar
297. 🟢 El retrato de quien gana tapaba el título cuando la lámina era vertical (visto por Codex)
298. 🟢 Elecciones sin opciones: ya no se pregunta por nada (dos Tabernas del Sin Puerto, visto por Codex)
299. 🟢 La IA contesta si una carta suya le pide elegir en tu turno
300. 🟢 «Mazo» y «Descarte» salían cortados en la ventana de 975 px (visto por Codex)
301. 🟢 Colosos y otros pueblos nuevos sacaban demasiadas criaturas con muy poca Esencia (aviso del propietario)
302. 🟢 La IA con mucha más tropa se quedaba en su mitad sin atacar
303. 🟢 IA normal nueva: planea, remata y sabe jugar con los 28 pueblos
304. 🟢 El aliento del dragón en los finales, del color de su pueblo
305. 🟢 El reparto usaba siempre la misma baraja dentro de cada tramo de coste: las cartas caras únicas no salían nunca al empezar
306. 🟢 La IA amontonaba sus criaturas en la columna izquierda
307. 🟢 Dos ejércitos de la IA se quedaban mirándose hasta el turno cien
308. 🟢 En una ventana de 975 px la mano salía cortada por abajo y no se leían Ataque ni Vida (visto por Codex)
309. 🟢 Juntado el trabajo de Codex: 69 láminas, 19 retratos de comandante, tres temas, guías y 1.309 casos de cartas
310. 🟢 18 cartas enseñaban en la mesa un trozo sin cara: reencuadradas desde su lámina
311. 🟢 El escenario de Arcano tenía el nombre en inglés: ahora «Ciudadela del Éter»
312. 🟢 Fotos de referencia de los 28 escenarios a hora fija: avisan si uno cambia de aspecto sin querer (F93)
313. 🟢 Segundo comandante de los 19 pueblos que solo tenían uno: reglas, voz, retrato y pruebas
314. 🟢 Música propia de Kalevala, Marea y Orcos: nivelar y que suene en sus batallas
315. 🟢 README y GAME_RULES con las reglas de hoy
316. 🔴 22 láminas del bestiario y 76 láminas grandes (para Gemini o ChatGPT)
317. 🔴 Mejoras nuevas H1–H30: esperan a que el propietario elija
318. 🟢 Mano nueva solo sin ninguna carta y de cinco, no de diez (pedido el 25 de diciembre): la mitad de fichas en la mesa
319. 🟢 Las 1.235 cartas con efecto, leídas una a una y con informe por pueblo: cada una hace lo que dice
320. 🟢 Nueve estructuras que no hacían nada: ahora tus ataques a distancia suman 1 de daño
321. 🟢 Forja perdía el +1 permanente de sus autómatas y Samsara duplicaba cartas
322. 🟢 307 cartas con frase de relleno o repetida: cada una tiene la suya
323. 🟢 El duelo decía que a una voladora solo la alcanzan voladoras o tiradores: no es verdad y ya no lo dice
324. 🟢 El rival alterna a sus dos líderes, y repetir una batalla la repite con los mismos
325. 🟢 Equilibrio con la mano de cinco: 27 de 28 pueblos ganan entre el 40 y el 60 % (antes 9; de 19 a 81). Cambian 22 mazos y más de veinte líderes
326. 🟢 La mesa deja de cargar láminas de medio mega
327. 🔴 Jugar en navegador los 21 pueblos que faltan de la ronda
328. 🟢 Hatzegopteryx de la Isla solo golpea a la casilla de al lado (pedido el 26 de diciembre)
329. 🟢 El rival piensa cada jugada en dos tercios del tiempo de antes
330. 🟢 En el Quinto Sol eliges tú a quién sacrificas
331. 🟢 «Resolver carta» y las preguntas de la partida, siempre a la vista en el panel
332. 🟢 Zeph y Márnak gastaban su poder sin que hiciera nada: ahora eliges a quién se lo das, y ningún poder se gasta en vano
333. 🟢 El rival guarda el poder de su comandante para cuando le sirve
334. 🟢 El rival sabe rodear a una herida con Grillete y cuenta las Gestas de Alba y la red de Hongos
335. 🟢 Alba: Leyenda +2/+2 y cada Gesta cura 1 · Grillete: el precio por la cabeza se cobra una vez por turno
336. 🟢 Batallas que no terminaban: una de cada diez con Fimbul, ahora menos de una de cada cien
337. 🟢 «La IA saca figuras con poca Esencia» (aviso del 26 de diciembre): paga siempre; ahora se ve lo que cuesta cada jugada y el «+1» de quien juega segundo
338. 🟢 Una prueba fija vigila que nadie juegue una carta sin pagarla
339. 🟢 Las guías de seis pueblos pedían un poder que no servía de nada en su primer turno
