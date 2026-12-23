# Todas las mejoras, explicadas — 9 de diciembre de 2026

Versión larga del [checklist único](CHECKLIST-2026-12-09.md): los mismos
números, el mismo semáforo y, para cada mejora, **qué es en el juego** y
**en qué punto está**.

🟢 hecha y publicada · 🟡 a medias, en curso o falta publicar · 🔴 pendiente · ⚪ descartada o aplazada

| Estado | Cuántas |
| --- | --- |
| 🟢 Hechas | 123 |
| 🟡 A medias | 16 |
| 🔴 Pendientes | 99 |
| ⚪ Descartadas o aplazadas | 16 |
| **Total** | **254** |

Las 100 ideas visuales (V1–V100) están casi todas hechas. Lo pendiente se
concentra en IA, reglas nuevas, progresión, modos de juego y rendimiento.

---

## Cartas en el tablero

1. 🟢 **Cartas sin marco, mirando a la cámara.** Las unidades del tablero son la carta tal cual, de pie y siempre de cara a ti, sin marcos 3D alrededor. Decisión tuya; está fijada para que nadie vuelva a añadir bordes.
2. 🟢 **Más grandes y erguidas.** Las cartas ocupan más casilla y están levantadas, así se reconoce el arte desde la vista normal de juego.
3. 🟢 **Luz propia bajo la carta.** Cada carta proyecta un charco de luz de su facción en la losa, que la separa del suelo y deja ver de quién es.
4. 🟢 **Brillo según rareza.** Las raras y míticas tienen un brillo distinto en el borde para distinguirlas de un vistazo.
5. 🟢 **Lupa al pasar el ratón.** Al pasar por encima de una carta del tablero, se amplía para leerla sin abrir su ficha.
6. 🟢 **Cifras hacia las esquinas.** El Ataque y la Vida van en las esquinas de la carta para no tapar la ilustración.
7. 🟢 **Relieve y sombra.** La carta tiene algo de grosor y sombra en el suelo, para que no parezca un papel plano.
8. 🟢 **Arte vivo en míticas.** Las míticas tienen un brillo animado sobre la ilustración, como si respirara.
9. 🟢 **Lectura al girar y acercar la cámara.** Hecho (10 dic.): al alejar la cámara del todo, los nombres y cifras de las fichas encogían hasta unos 8 px; ahora no bajan del 80 % de su tamaño. De cerca crecen, pero se leen bien, y el giro ya estaba limitado a ángulos cómodos. Falta comprobar que cifras, estados y nombres se lean bien desde todos los ángulos y distancias de cámara, sobre todo muy cerca o muy de lado.
10. 🟢 **Alto contraste para fichas.** Hecho: en Ajustes, «Alto contraste en el tablero» pone nombres, cifras y estados sobre fondo negro con borde blanco. Una opción de accesibilidad que pondría bordes y cifras más marcados, para quien vea mal el contraste del arte.
11. 🟢 **Paletas para daltonismo.** Ya existía el modo daltónico en Ajustes: cambia los colores de amigo y enemigo por otros que se distinguen sin ver rojo y verde.

## Batallas

12. 🟢 **La carta se rompe al morir.** Cuando una unidad cae, su carta se parte en trozos que salen despedidos, en vez de desaparecer sin más.
13. 🟢 **Cámara lenta en la baja.** El instante de la muerte se ralentiza un momento para que se note.
14. 🟢 **Marca según el arma.** El golpe deja una marca distinta según cómo ataque la unidad: tajo, mordisco, impacto mágico…
15. 🟢 **El escenario reacciona a los golpes.** Los golpes fuertes sacuden el decorado: polvo, temblor, partículas del escenario.
16. 🟢 **Nexo agonizante.** Con poca Vida, el Nexo se ve dañado: humo, chispas, parpadeo.
17. 🟢 **Tensión del final.** Cuando la partida está a punto de decidirse, cambian la luz y la música para crear tensión.
18. 🟢 **Sonido más brutal.** Se reforzaron los sonidos de golpe, muerte y rotura.
19. 🟢 **Chispas por facción.** Las chispas de impacto tienen el color de la facción atacante.
20. 🟢 **Previsión del daño al apuntar.** Al apuntar un ataque se ve cuánto daño harás y cuánto recibirás. Hoy es el «parte del choque», con el porqué de cada cosa.
21. 🟢 **Ritmo de secuencias largas.** Hecho (10 dic.): cuando quedan seis o más efectos en cola, los secundarios (daño, bajas, escudos, congelaciones, robos) van algo más rápido, como mucho al 60 %; los ataques, hechizos e invocaciones conservan el ritmo lento que pediste. Cuando se encadenan muchos efectos a la vez (un barrido que mata a tres, y cada muerte dispara algo), las animaciones pueden acumularse. Falta repasar ese ritmo para que no se haga largo ni confuso.
22. 🟢 **MVP de efectos sin origen.** Hecho: si la acción no nombra la fuente, el daño se atribuye a la pieza de esa carta que hay en el tablero (prefiriendo la de la casilla de origen). Al final de la partida se elige la carta más valiosa (MVP). Los daños automáticos, como el veneno o los efectos de estructura, no siempre se atribuyen a quien los causó, así que el MVP puede ser injusto.

## Inteligencia artificial

23. 🟢 **Personalidad por facción.** La IA juega distinto según su facción: agresiva con Furia, paciente con Orden, etc.
24. 🟢 **Elegir la personalidad del rival.** Hecho: en «Jugar», «Carácter» elige entre Según su facción, Agresivo, Defensivo u Oportunista. Poder escoger, al elegir rival, si la IA juega agresiva, defensiva o equilibrada, sin depender de su facción.
25. 🟡 **Plan de asedio para mazos defensivos.** Hecho: Enanos y Centauros ya no se encierran al desplegar, no pierden turnos dando pasos de lado y cruzan el centro con escolta. Centauros pasó del 9 % al 17 % de victorias. Enanos sigue en el 2 %, porque sus cartas tienen poco Ataque. Arreglarlo pide tocar cartas, y el equilibrio está aparcado por decisión tuya.
26. 🔴 **IA de Goblins y Tercios.** Estas dos facciones tienen mecánicas especiales (azar y explosiones, formación) que la IA usa peor que un humano.
27. 🟢 **Planificar secuencias.** Que la IA piense jugadas en varios pasos dentro del mismo turno (mover, luego hechizo, luego atacar) en vez de elegir cada acción por separado. Hecho (10 dic.): en dificultad difícil, la IA de cualquier facción prueba combinaciones de hasta tres acciones dentro del turno y elige la que deja mejor la partida. Antes solo lo hacían Tercios, Marea, Duna y Goblins. En 270 partidas emparejadas (mismos mazos, semillas y rivales) pasó de 86 a 104 victorias: Centauros de 2 a 10 y Corsarios de 1 a 6, y ninguna facción empeoró. Piensa en menos de 1 ms la mayoría de las veces y nunca más de 28 ms. En normal y fácil no cambia nada.
28. 🔴 **IA que farolea.** Que la IA a veces guarde cartas o finja tener respuesta para despistar.
29. 🟢 **Búsqueda a dos turnos en finales.** Hecho (10 dic.): cuando a la IA le quedan 10 de Vida o menos, antes de atacar calcula qué podrías hacerle tú en tu turno. Si podrías ganar, elige el ataque que te lo impide aunque haya un blanco más jugoso. Si ella puede ganar ya, remata. En una posición de prueba las 26 facciones fallaban antes y ahora aciertan. En los finales ajustados, que la IA calcule también la respuesta del jugador antes de decidir.
30. 🔴 **IA que aprende del jugador.** Que se adapte a tu forma de jugar partida a partida (por ejemplo, si siempre atacas el Nexo, que defienda más).
31. 🟢 **Explicar la jugada de la IA.** Hecho: en la crónica, las jugadas de la IA añaden «— por qué: …» (podía destruirla y seguir en pie, tenía paso libre a tu Nexo, acercarse a tu Nexo, era tu unidad con más Ataque…). Que la crónica diga por qué la IA hizo algo («Ataca a tu arquera porque es la que más daño le hace»).
32. 🟢 **IA que usa el terreno.** Que la IA aproveche huecos, rampas y obstáculos del escenario. En parte (10 dic.): las unidades solo avanzan en línea recta, y con agua o una ruina justo delante algunas facciones (Enanos, Centauros) se quedaban paradas para siempre. Ahora la IA da un paso de lado hacia una columna libre y sigue avanzando. Y si el rival tiene unidades que disparan a distancia, entre dos casillas igual de buenas elige la que tiene cobertura.
33. 🔴 **Dificultad dinámica.** Opción para que la IA suba o baje de nivel sola según cómo vayas.
34. 🟢 **Banco de regresión por facción.** Hecho: cada facción juega una partida fija de IA contra IA y se guarda su desenlace; si un cambio altera cómo juega una facción, la prueba avisa. Un conjunto de partidas de prueba fijas para comprobar que un cambio en la IA no la empeora en ninguna facción.
35. ⚪ **IA en hilo aparte.** Descartada (10 dic.) tras medirlo: el turno completo más lento de la IA, en las 26 facciones y en difícil, tarda 10 ms (Marea), y en partida ya va repartido en pasos con pausas. Un hilo aparte no se notaría. Que la IA piense en segundo plano sin congelar la pantalla en las búsquedas largas.
36. 🔴 **Rival espejo.** Jugar contra la IA usando tu mismo mazo.
37. 🟢 **Medir la IA en posiciones difíciles.** Hecho (10 dic.): las 26 facciones se ponen a prueba en tres posiciones con una jugada correcta clara: rematar al Nexo, avanzar y rematar, y eliminar la unidad que las mataría. Enanos y Centauros fallaban la segunda (no cruzaban sin escolta aunque tuvieran la victoria al alcance); ya está arreglado. Es un error corregido, no un cambio de equilibrio. Pruebas de la IA en situaciones concretas y complicadas, en las 26 facciones.

## Equilibrio y facciones

38. 🟢 **Medir el equilibrio de las 26.** Hay una simulación que enfrenta a todas las facciones entre sí y da su porcentaje de victorias.
39. 🟡 **Subir a las facciones flojas.** Enanos (2 %), Centauros (9 % → 17 % con el asedio), Corsarios (17 %) y Minotauros (19 %). Aparcado por decisión tuya.
40. 🔴 **Partidas humanas con las siete nuevas.** Jugar de verdad con Orcos, Corsarios, Hongos, Enanos, Centauros, Minotauros y Colosos, porque la simulación no lo dice todo.
41. 🟢 **Mecánicas del dosier en vez de adaptaciones.** Algunas facciones nuevas entraron con una versión simplificada de su mecánica; falta llevarlas a lo que dice su dosier. **Hecho: Hongos** — sus 20 cartas hacen ya lo que dice su dosier (curar, reparar, dar Ataque o Movimiento dentro de la red, escudos, escrutar, robar con red grande…), con una prueba por carta. **Hecho: Corsarios** — sus 22 cartas siguen su dosier (desplazar aliadas, escrutar, Niebla al moverse o al huir, golpes desde la Niebla, Saqueo que da Ataque o escruta, robar al cazar…), también con una prueba por carta. **Hecho: Enanos** — sus 20 cartas siguen su dosier (escudos al entrar, puertas, reparar, abrir puertas, la Atalaya que dispara a la enemiga más cercana…), con una prueba por carta. **Hecho: Centauros** — sus 20 cartas siguen su dosier (Movimiento extra, curar al entrar, Retirada y «en marcha», lluvia de flechas, campamentos…), con una prueba por carta. **Hecho: Minotauros** — sus 20 cartas siguen su dosier (escudos y Ataque al entrar, el Heredero que crece al sobrevivir, ralentizar, Perforar temporal, la Tumba que cura al Nexo…), con una prueba por carta. **Hecho: Orcos** — sus 8 cartas complementarias siguen su dosier (quemar Despojos para curar al Nexo, el que vuelve de la pila con 10 Trofeos, sacrificar para fortalecer Orcos, la Última Carga que quema Trofeos, el Pozo y la Arena de Desafíos), con una prueba por carta. Mejora terminada.
42. 🔴 **Revisar costes y textos tras jugar.** Ajustar lo que se note raro al jugar: costes, curvas, redacción e historias de las cartas.
43. 🟢 **Revisar parecidos de arte.** Hecho el 11 dic.: se miraron las 124 ilustraciones de Hongos, Enanos, Corsarios y Minotauros. Son arquetipos genéricos de fantasía, sin personajes, logos ni diseños reconocibles. Detalle en [REVISIONES-2026-12-11](REVISIONES-2026-12-11.md).
44. 🟢 **Proporción de arte, símbolos y fuentes.** Hecho el 11 dic.: de las 814 ilustraciones, 622 son cuadradas (facciones originales) y 179 verticales 2:3 (las nuevas). La carta recorta para llenar su ventana, así que conviven; las 520 que vienen conviene pedirlas en 2:3.
45. 🟢 **Lectura de poderes y contadores.** Cada contador de facción se pulsa y explica qué es, qué hace ahora y qué falta; aviso grande al cruzar un umbral. Publicado.
46. 🔴 **Mazos híbridos.** Mazos que mezclen dos facciones.
47. 🔴 **Mejoras de comandante en partida.** Que el comandante suba de nivel durante la partida y elijas entre dos mejoras.
48. 🟢 **Nexo con silueta por facción.** Ya existía: cada facción tiene su forma (el Corazón del Micelio, el Portal de las Profundidades, la Rueda de los Retornos…) en la corona 3D y en el duelo. Desde el 11 dic. su nombre aparece al pasar el ratón.
49. 🔴 **Carta legendaria por facción.** Una carta única y muy especial por facción.
50. 🟢 **Frases de entrada y muerte.** Las cartas clave dicen una frase al morir, y las raras y míticas lanzan un grito al entrar.
51. 🔴 **Ventaja leve en el escenario propio.** Un pequeño bono al jugar en el mundo de tu facción.
52. 🟢 **Diálogos de rivalidad.** Hecho el 11 dic.: 22 parejas de facciones rivales (Orden contra Sombra, Tercios contra Centauros, Enanos contra Goblins…). Al empezar, la crónica abre con el nombre de la rivalidad y una frase de cada comandante. Textos originales.
53. 🔴 **Comandante alternativo para las 26.** Hoy solo algunas facciones tienen segundo comandante a elegir.
54. 🔴 **Fuentes con efecto menor.** Que algunas fuentes de Esencia hagan algo pequeño además de dar Esencia.
55. 🔴 **Fichas con arte variante.** Versiones coleccionables de cartas con otra ilustración.
56. 🟢 **Revisar el dosier de Enjambre.** Revisado el 11 dic.: faltan sus ilustraciones en el proyecto, «Metamorfosis» ya es de Olimpo, una carta se llama `plaga` como la facción y la «Nube de esporas» pisa a Hongos. Sigue esperando tu decisión. **23 dic.: el propietario descarta la facción Enjambre; no se hará.**

## Táctica y reglas

57. 🔴 **Iniciativa por velocidad.** Que las unidades rápidas actúen antes en ciertos casos.
58. 🔴 **Zonas de control de la Guardia.** Que una unidad con Guardia frene el paso de los enemigos que pasen a su lado.
59. 🔴 **Flanqueo.** Bono al atacar a una unidad rodeada o por un lado.
60. 🔴 **Altura con efecto.** Que las casillas altas den ventaja (más alcance o defensa).
61. 🔴 **Cartas de terreno.** Cartas que cambian el suelo del tablero.
62. 🔴 **Guardar una Esencia sobrante.** Poder conservar 1 de Esencia sin gastar para el turno siguiente.
63. 🔴 **Fatiga al vaciar el mazo.** Castigo por quedarte sin cartas, para que las partidas no se eternicen.
64. 🔴 **Cartas de reacción.** Cartas que se juegan en el turno del rival como respuesta.
65. 🔴 **Regla ambiental por partida.** Una regla especial al azar en cada partida (por ejemplo, «niebla: alcance −1»).
66. 🔴 **Victoria por controlar el centro.** Una forma alternativa de ganar: dominar el centro varios turnos.

## Aprendizaje

67. 🟢 **Tutorial jugable.** Tres partidas guiadas que enseñan a jugar.
68. 🟢 **Deshacer el último movimiento.** Botón para deshacer un movimiento mal hecho.
69. 🟢 **Consejo la primera vez.** Hecho: la primera vez que una palabra clave (Guardia, Volador, Perforar…) aparece en el tablero, el juego la explica una sola vez. Una explicación breve la primera vez que aparece cada mecánica.
70. 🟢 **Recomendador de primera facción.** Hecho: en «Jugar», «¿No sabes qué facción elegir?» hace dos preguntas (cómo te gusta ganar y qué partida prefieres) y recomienda una de las seis facciones básicas, con un botón para elegir su mazo. Unas preguntas para sugerirte con qué facción empezar.
71. 🟢 **Partida comentada.** Hecho (10 dic.): en la crónica aparece una línea con 🎙 solo en los momentos que cambian la partida: un golpe de 6 o más al Nexo, un Nexo que baja de 10 por primera vez y dos o más unidades caídas en una jugada. En lo cotidiano calla, para no llenar la crónica. La IA comenta en voz de texto lo que pasa y por qué.
72. 🟢 **Resumen del rival antes de jugar.** Hecho: al elegir rival en «Jugar» se ven su comandante y poder, sus tres cartas más fuertes y sus palabras clave más repetidas. Ver qué hace la facción rival antes de empezar.
73. 🟢 **Resaltar todas las jugadas legales.** Hecho: la tecla J (configurable en Ajustes) ilumina a la vez todas las casillas a las que pueden moverse y todos los objetivos que pueden atacar tus unidades que aún pueden actuar. Ver de golpe todo lo que puedes hacer.
74. 🟢 **Glosario con animación.** Hecho (10 dic.): en el glosario, Impulso, Golpe veloz, Guardia, Volador, Perforar, Vínculo vital, Aturdir, Alcance, Adyacente, Congelar y Escudo llevan un tablerito de 3 × 3 donde se ve el efecto en acción. Que el glosario enseñe cada palabra clave con una animación corta.
75. 🟢 **Consejo concreto al perder.** Hecho: tras una derrota, el resumen da una frase sacada de esa partida (golpe final enorme, carta rival decisiva, derrota rápida o Nexo rival casi caído). Al perder, una recomendación sobre qué pudiste hacer mejor.
76. 🟢 **Partida guiada por facción.** Un tutorial propio de cada facción. Hecho: en Jugar, bajo las tres lecciones, hay un selector «Guía de facción» (arranca en la facción de tu mazo) y el botón «Jugar la guía». Cada guía es una partida corta con el mazo, el comandante y el poder de esa facción, y cinco metas: jugar una fuente, desplegar, usar el poder (con su explicación), golpear el Nexo y ganar. Las guías superadas llevan ✓.

## Control de PC e interfaz

77. 🟢 **Atajos de teclado.** Hecho: en Ajustes se pueden cambiar las teclas de ceder el turno, esconder la mano, ver todas las jugadas y abrir la ficha; las letras que usan la cámara, la crónica o el Nexo están protegidas. Ya funcionan: 1–9 (cartas), E (fin de turno), H (esconder mano), C (crónica), V (vista cenital), Z (zoom) y F1–F3 (cámaras). Falta poder cambiarlos.
78. 🟢 **Historial navegable.** Hecho (10 dic.): en la crónica, pulsar «Turno N» despliega un tablero en pequeño de cómo quedó la partida al final de ese turno. La crónica de la partida ya existe. Falta poder ver cómo estaba el tablero en un turno pasado.
79. 🟢 **Modo foto.** Botón 📷: oculta la interfaz y deja mover la cámara libre.
80. 🟢 **Buscar cartas por nombre.** Hecho: Ctrl+K abre un buscador de cartas por nombre (sin importar las tildes) desde cualquier menú; Intro abre la carta en la Galería. Escribir el nombre de una carta para encontrarla.
81. 🟢 **Marcadores de casilla.** Hecho: con clic derecho se pone o quita un rombo violeta en cualquier casilla; las marcas se borran al empezar otra partida. Poner marcas en casillas para planificar.
82. 🟢 **Mano ampliada.** Hecho (10 dic.) como opción de Ajustes: en vez de agrandar la franja, que descuadraba la pantalla, la carta bajo el ratón crece hacia arriba hasta leerse sin abrir la ficha. Una franja inferior más grande para leer bien las cartas de la mano.
83. 🟢 **Confirmación configurable.** Ya existía: el aviso al ceder el turno se activa o desactiva en Ajustes, y abandonar la batalla siempre pide confirmación. Elegir si el juego pregunta antes de acciones que no se pueden deshacer.

## Rendimiento

84. 🟢 **Menos dibujos tras quitar los marcos.** Al quitar los marcos, la escena pasó a 316 dibujos y el peor tirón quedó en 137 ms.
85. 🟢 **Precompilación.** Los efectos de combate se preparan antes de usarse, para que no tiren el ritmo la primera vez. Hecho también con toda la escena (10 dic.): al terminar de cargar el escenario se prepara todo, aunque no esté a la vista. En Puerto Corsarios, girar la cámara obligaba a preparar 12 cosas sobre la marcha y ahora ninguna.
86. 🔴 **Instanciar losas y decoración.** Dibujar las losas repetidas de una sola vez, para ganar fluidez. Medido el 10 dic. en los 26 escenarios: entre 225 y 421 dibujos por fotograma. La mayor parte son las casillas (hasta 164), porque cada losa es una pieza con su propio material, resaltado y clic. Agruparlas pide rehacer el tablero por dentro, un cambio grande que conviene hacer con calma y con pruebas propias.
87. ⚪ **Atlas de texturas.** Juntar las caras de carta en una sola imagen grande, para cargar menos. Medido el 10 dic. y aplazado: con el tablero lleno, las caras de carta ocupan unos 35 MB como mucho, y juntarlas no ahorraría dibujos, porque cada ficha se sigue dibujando por separado.
88. ⚪ **Detalle reducido a distancia.** Obstáculos más simples cuando están lejos. Medido el 10 dic. y aplazado: la escena entera dibuja entre 73 000 y 234 000 triángulos, muy poco para cualquier tarjeta gráfica actual. Simplificar los obstáculos no se notaría; lo que cuesta es el número de piezas que se dibujan por separado (la 86).
89. ⚪ **Sombras horneadas.** Sombras de la decoración pintadas de antemano en vez de calcularse. Medido el 10 dic. y aplazado: las sombras ya solo se recalculan cuando algo se mueve. Lo que más pesa son las rocas y ruinas del tablero, y pintar sus sombras de antemano haría que dejaran de caer bien sobre las casillas vecinas.
90. 🟢 **Presupuesto de partículas.** Hecho (10 dic.): hasta ahora, cuando el juego notaba que iba lento, solo bajaba la resolución. Ahora además reduce a la mitad todas las chispas y motas de ambiente del escenario a la vez, y las recupera cuando vuelve a ir bien. Un límite global de partículas para que no se disparen en los momentos con muchos efectos.
91. 🟢 **Carga progresiva.** Entrar antes en la batalla y cargar el escenario por partes. En parte (10 dic.): mientras eliges mazo en Jugar, el juego ya descargaba el escenario, sus texturas y tus cartas; ahora también descarga el modelo 3D de los obstáculos, que antes se esperaba al entrar. Comprobado después: el escenario ya se carga por partes; el tablero con sus obstáculos aparece primero y el decorado lejano llega unos segundos más tarde sin bloquear la partida.
92. 🟢 **Compresión KTX2.** Un formato de textura que ocupa menos memoria de vídeo. En parte (10 dic.): los modelos 3D de los obstáculos llevaban sus texturas en JPEG de calidad casi máxima. Recomprimidas, pesan la mitad (de 76 a 38 MB en total; el de Centauros baja de 8,6 a 3,8 MB) y en el juego se ven igual. El formato KTX2 necesitaría instalar herramientas externas; se deja para más adelante. Medido el 10 dic.: cada escenario ocupa entre 53 y 71 MB de memoria gráfica en texturas. KTX2 la reduciría bastante, pero hay que instalar un programa externo para convertir las imágenes y añadir un decodificador al juego. Lo dejo para que lo decidas tú. Hecho el 10 dic. con tu permiso: los 19 modelos de obstáculos usan ya KTX2. Sus texturas ocupan unas cinco veces menos memoria gráfica, los archivos pesan algo menos y se ven igual (comparado con capturas).
93. 🟢 **Perfilado automático.** Medir el rendimiento en cada cambio de forma automática. Hecho (10 dic.): cada vez que se publica un cambio, GitHub mide cuánto tarda la IA en decidir en las 26 facciones, cuántas acciones por segundo aguanta el motor y cuánto pesa el juego compilado, y lo deja escrito en la página de esa comprobación. Así se ve enseguida si un cambio vuelve el juego más lento o más pesado.
94. 🟢 **Memoria tras varias partidas.** Medido (10 dic.): entré y salí de la batalla cuatro veces seguidas sin recargar. Al salir, el navegador libera cada tablero entero y la memoria se mantiene estable, así que no hay nada que arreglar. Comprobar que el juego no va acumulando memoria partida tras partida.
95. 🟢 **Medir efectos por separado.** Medir el coste de hechizos, poderes y la destrucción del Nexo, uno por uno. Hecho (10 dic.): medimos por separado cuánto se atasca la imagen con un hechizo, un poder y el golpe que destruye el Nexo. El golpe final provocaba un parón de casi medio segundo cuando el juego estaba silenciado: el sistema de sonido se encendía justo en ese momento sin hacer falta. Arreglado: el peor tirón baja de unos 480 ms a unos 140 ms.
96. 🔴 **Contrastar con una partida humana larga.** Medir el rendimiento jugando de verdad una partida entera.

## Escenarios, arte y audio

97. 🟡 **Pulir los siete campos nuevos.** Los escenarios de las facciones nuevas necesitan un repaso de acabado. En parte (10 dic.): saqué capturas de los ocho campos nuevos desde cuatro ángulos. El fallo más visible era el zócalo: en Centauros, Minotauros, Orcos, Colosos y Micelio el tablero se apoyaba en un bloque liso casi negro que parecía sin terminar delante de los fondos pintados. Ahora está tallado en la misma piedra del suelo de cada escenario, algo más oscura para que el tablero siga destacando.
98. 🟢 **Rutas y accesos al Nexo.** Revisar en cada mapa que se pueda llegar al Nexo de forma justa. Hecho (10 dic.): una prueba automática recorre los nueve mapas con las reglas reales y comprueba que desde cada casilla de salida se llega al Nexo rival, y que los dos bandos tardan lo mismo. En casi todos los mapas se llega en 4 o 5 turnos; en la llanura de Centauros y el bastión de Orcos, en 6 o 7. Si eso es intencionado o conviene acortarlo lo decides tú.
99. 🟢 **Obstáculos por facción y modelos 3D nuevos.** Integrar los modelos 3D que hay sin usar (ruinas, fósil de coloso, ruina volcánica). En parte (10 dic.): junto a cada ruina hay ahora un remate de la facción del escenario, con su color: estandarte, cristales, piedra rúnica, brasero encendido, tótem o ídolo, según su carácter. Así se distinguen escenarios que antes tenían exactamente la misma ruina, como Bastión del Alba y la Acrópolis. Terminada el 10 dic., con tu permiso: la ruina antigua sale en la Acrópolis, la Corte Solar y el Bastión del Alba, y la ruina volcánica en la Caldera, alternando en damero con la ruina de siempre, así que un mismo escenario ya no repite la misma piedra. A la volcánica le oscurecí la roca, que salía blanca sobre el basalto. El cráneo fósil lo probé en el Valle de los Colosos y no lo puse: con su forma redonda y sus ojos parecía un muñeco al lado de las rocas fotografiadas. Sigue en tu carpeta, sin subir.
100. 🟢 **Escenarios sin obstáculos publicados.** Comprobado (10 dic.): los 19 modelos de obstáculos que puede pedir un escenario se descargan bien de la versión publicada. Una prueba nueva falla si alguien añade un tipo de obstáculo sin subir su modelo. Comprobar en la web publicada que ningún mapa ha perdido sus obstáculos.
101. 🔴 **Aprobar el suelo de Colosos.** Tu visto bueno al suelo del escenario de los dinosaurios.
102. 🟢 **Posición del mazo físico.** Comprobar que el mazo 3D junto al Nexo queda bien colocado en todos los escenarios. Hecho (10 dic.): una prueba abre la batalla en los 26 escenarios y comprueba que el mazo se ve junto al tablero, sin quedar bajo los paneles; las capturas confirman que no choca con el decorado.
103. 🟢 **Decoración animada por facción.** Más vida en el decorado de cada mundo; traer lo útil del proyecto Argon. En parte (10 dic.): los remates de facción junto a las ruinas cobran vida: el estandarte ondea, la llama del brasero titila, los cristales giran y flotan, las runas y los ídolos laten y la gema del tótem gira. Cada casilla va a su ritmo. Con movimiento reducido se quedan quietos. Falta revisar qué se puede aprovechar de Argon. Argon revisado el 10 dic.: casi todo lo que tenía de interés ya estaba en Nexo. Faltaban los charcos, y ya están: en los escenarios húmedos (Costa, Puerto, Cripta, Lago, Bosque, Escalinata, Caverna y Santuario) aparecen hasta seis charcos que reflejan el cielo, siempre en las mismas casillas para la misma partida, y una onda cuando una unidad entra en uno.
104. 🔴 **Revisar el audio jugando.** Escuchar el sonido en partidas reales y ajustar volúmenes.
105. 🟢 **Clima por escenario.** Lluvia, nieve o viento según el mundo. Hecho (10 dic.): ya había lluvia, nieve, arena o ceniza, pero por tipo de losa, así que seis escenarios de piedra o cuatro de musgo tenían el mismo. Ahora cada escenario tiene el suyo: esporas que suben en el Micelio, motas violetas en el Umbral, espuma en el Puerto, plumas en el Bastión del Alba, hojas de olivo en la Acrópolis, luciérnagas en Kalevala, chispas verdes en el Desguace, polvo de pólvora en el Baluarte…
106. 🟢 **Ciclo de luz.** Que la luz cambie de día a noche durante la partida. Hecho (10 dic.): la partida pasa por el día. Empieza con luz cálida de amanecer, hacia el turno 7 es mediodía, hacia el 14 atardece en naranja y a partir del 22 cae una noche azulada y algo más oscura. Cambia poco a poco al pasar de turno y el tablero sigue leyéndose bien.
107. 🟢 **Música adaptativa.** Música que sube y baja según lo tensa que esté la partida. Ya estaba hecho (revisado el 10 dic.): durante la batalla suena por encima del ambiente un zumbido grave con pulso que crece cuanto más tensa está la partida, y se retira cuando se calma.
108. 🟡 **Tema musical por facción.** Una melodía propia de cada facción. En parte (10 dic.): la música de fondo (frases sueltas que no se repiten) ahora depende de tu facción: Furia suena en un modo oriental con timbre áspero y grave, Arcano en un modo luminoso y agudo, los Orcos muy graves, los Goblins con un modo raro y chispeante… El escenario sigue poniendo su ambiente (viento, eco, gotas o chispas). Sigue en amarillo porque es música sintetizada: para temas grabados haría falta música con licencia libre que encaje.
109. 🟢 **Victoria por facción.** Una animación de victoria propia de cada facción. Hecho (10 dic.): al ganar, los anillos de la victoria salen con el color de tu facción (antes casi siempre salían morados) y sobre el Nexo derribado aparece tu emblema, el estandarte, la llama, el cristal…, que flota y gira unos cuatro segundos.
110. 🔴 **Mapa del mundo del Nexo.** Un mapa navegable del mundo; ya existe la ilustración del atlas.
111. 🟢 **Historia por carta.** Hecho el 11 dic.: las 91 cartas míticas tienen una historia propia que se abre en la Galería al jugarlas 3 partidas («Juégala N partidas más» hasta entonces). Las demás cartas muestran tu registro con ellas. Los 32 comandantes tienen también su historia, que se lee en Mazos.
112. 🔴 **Dorsos por temporada.** Reversos de carta distintos que cambian con el tiempo.
113. 🔴 **Voz del narrador.** Una voz que narra los momentos clave.

## Progresión

114. 🟢 **Rango por facción.** Hecho (10 dic.): en «Jugar» se ve tu rango con la facción elegida (Recluta, Iniciado, Adepto, Veterano, Campeón, Leyenda) y cuántas victorias faltan para el siguiente. No cambia cartas ni reglas. Subir de nivel con cada facción que juegues.
115. 🔴 **Misiones diarias.** Retos del día, libres y sin obligación.
116. 🟢 **Diario del comandante.** Hecho (10 dic.): en Mazos, el comandante del mazo elegido lleva un diario con sus últimas partidas («Victoria frente a Tercios en el turno 11… Mi mejor golpe: …»). Un registro de tus partidas con cada comandante.
117. 🟢 **Logros ocultos.** Hecho (10 dic.): cinco logros que no dicen cuáles son hasta conseguirlos: Revancha (ganar con la semilla con la que perdiste), Noctámbulo, Reloj de arena (ganar en 3 minutos), Remontada (ganar tras tres derrotas seguidas) y Asedio paciente (ganar una partida de media hora). Recompensas por hazañas raras.
118. 🔴 **Taller de cartas.** Crear o mejorar cartas.
119. 🔴 **Mazos temáticos desbloqueables.** Mazos preparados que se ganan jugando.
120. 🔴 **Temporadas cosméticas.** Novedades visuales por temporada.
121. 🟢 **Estadísticas por carta.** Hecho (10 dic.): al abrir una carta en la Galería se ve en cuántas de tus partidas la jugaste y cuántas de esas ganaste. Cuánto gana, mata y rinde cada carta.
122. 🟢 **Galería de jugadas memorables.** Hecho (10 dic.): en Mazos, junto a los logros, «Jugadas memorables» enseña tus seis golpes más fuertes con la carta que los dio, el turno y el rival. Guardar tus mejores momentos.
123. 🔴 **Títulos con historia.** Títulos para tu perfil, cada uno con su relato.

## Modos de juego

124. ⚪ ~~**Cooperativo contra jefe.** Dos jugadores contra un enemigo enorme.~~ Descartado por el propietario el 9 de diciembre.
125. ⚪ ~~**Supervivencia por oleadas.** Aguantar oleadas de enemigos.~~ Descartado por el propietario el 9 de diciembre.
126. ⚪ ~~**Rompecabezas «gana este turno».** Situaciones preparadas que hay que resolver en un turno.~~ Descartado por el propietario el 9 de diciembre.
127. ⚪ ~~**Partida a tres bandos.** Tres jugadores a la vez.~~ Descartado por el propietario el 9 de diciembre.
128. ⚪ ~~**Modo caos.** Reglas locas al azar.~~ Descartado por el propietario el 9 de diciembre.
129. 🔴 **Liga contra la IA.** Las 26 facciones en una liga de todos contra todos, con clasificación por puntos y clasificación de cartas. Es el único modo nuevo que se hará, cuando la IA esté entrenada. Diseño en [LIGA-CONTRA-IA.md](LIGA-CONTRA-IA.md).
130. ⚪ ~~**Carta heredada en la Torre.** En el modo Torre, conservar una carta de una partida a la siguiente.~~ Descartado por el propietario el 9 de diciembre.
131. ⚪ ~~**Contrarreloj por turno.** Tiempo límite para jugar cada turno.~~ Descartado por el propietario el 9 de diciembre.
132. ⚪ ~~**Batalla de comandantes.** Un modo centrado en los poderes de los comandantes.~~ Descartado por el propietario el 9 de diciembre.
133. ⚪ ~~**Editor de escenarios.** Crear tus propios mapas.~~ Descartado por el propietario el 9 de diciembre.
134. ⚪ ~~**Resto de la cola de 100.** Laboratorio, repetición completa de partidas y campañas.~~ Descartado por el propietario el 9 de diciembre.

## Multijugador y guardados

135. 🔴 **Prueba real con dos equipos.** Jugar en línea de verdad entre dos ordenadores.
136. 🟢 **Privacidad de semilla y orden.** Avance (10 dic.): en multijugador, el invitado ya no recibe la semilla real (con ella y la lista pública del mazo podía saber el orden de robo del anfitrión), ni el estado del azar, ni qué carta roba el anfitrión. Revisado después: las elecciones pendientes solo señalan fichas del tablero, así que no enseñan cartas ocultas. Que en línea nadie pueda adivinar el orden de las cartas del otro.
137. 🟢 **Desconexiones.** Hecho (10 dic.): el anfitrión resuelve cada jugada entera de una vez, y al volver la conexión el invitado recibe el estado completo, así que una jugada nunca queda a medias. El hueco estaba en otro sitio: si el invitado jugaba durante el corte, la jugada se perdía sin aviso y parecía que el juego no respondía. Ahora no se envía, aparece el aviso «Sin conexión con el anfitrión…» y la selección (cambio de mano, orden de cartas) se conserva para repetirla. Qué pasa si alguien se desconecta en mitad de una animación.
138. 🟢 **Recuperar guardados.** Hecho (10 dic.): probé guardados estropeados. Si el texto no es JSON ya se recuperaba solo, pero un guardado con JSON válido y la partida a medias dejaba Inicio en blanco. Ahora esa partida se descarta y el juego arranca con normalidad. Recuperar partidas si el navegador borra datos o la caché falla.

## Calidad y entrega

139. 🟢 **Repositorio y GitHub Pages.** El juego está en sefiro888/cronica-de-claude y se publica solo en la web.
140. 🟢 **README con el enlace correcto.** La portada del repositorio apunta al enlace bueno del juego.
141. 🟢 **Semilla reproducible.** Hecho (10 dic.): al abrir la crónica se ve la semilla de la partida y un botón copia el enlace para repetirla. Con `?seed=` en la dirección se repite la misma partida. Falta mostrar la semilla dentro de la partida.
142. 🔴 **Rama y PR por bloque.** Trabajar cada bloque en su rama y revisarlo antes de unirlo.
143. 🟢 **Plantilla de PR.** Hecho (10 dic.): cada PR nueva en GitHub trae una lista de comprobación con las pruebas, la vista previa, los tres documentos de registro y las reglas del proyecto. Una lista fija de comprobaciones en cada revisión.
144. 🟢 **Notas de versión en el menú.** Hecho (10 dic.): al final de Inicio hay un desplegable «Novedades» con lo último que ha cambiado, contado para jugadores. Ver las novedades desde el propio juego.
145. 🟢 **Encuesta tras la partida.** Hecho (10 dic.): debajo del resumen final aparecen tres botones (Sí, Regular, No). La respuesta se guarda solo en el navegador del jugador; no se envía a ningún sitio. Una pregunta rápida al terminar.
146. 🟢 **Exportar mazo como código.** Ya existía: en Mazos, «Compartir código» copia el mazo y «Importar código» lo carga. Compartir mazos con un texto corto.
147. 🟢 **Telemetría local opcional.** Hecho (10 dic.): si activas «Mostrar rendimiento» en Ajustes, cada batalla deja un resumen (FPS medio, el tramo más lento y las pausas). Lo ves en Ajustes y puedes descargarlo o borrarlo; no sale de tu equipo. Sirve para contar al propietario cómo va el juego en tu ordenador. Estadísticas de juego guardadas solo en tu equipo.
148. 🟢 **Pruebas de propiedad del motor.** Pruebas automáticas con miles de partidas al azar para cazar fallos raros. **Hecho:** un «agitador» juega partidas lanzando acciones al azar, muchas ilegales a propósito, y tras cada una comprueba que una acción rechazada no cambia nada, que el estado sigue siendo legal (nadie fuera del tablero, dos fichas en una casilla, Vida negativa, cartas duplicadas o evaporadas, cifras rotas), que el turno no retrocede y que repetir las mismas acciones da exactamente la misma partida. Probado con 400 partidas sin un solo fallo.
149. 🔴 **Hoja de ruta pública.** Una página con lo que viene.
150. 🔴 **Instalador o Steam.** Versión descargable cuando el juego esté terminado.

---

## Ideas visuales V1–V100

### Despliegue y entrada de cartas
151. 🟢 **V1 · Caída desde el cielo.** La carta cae al tablero con gravedad, rebota y levanta polvo.
152. 🟢 **V2 · Invocación por facción.** Cada facción entra a su manera: cae, brota del suelo, aparece tras un velo, llega con una ola.
153. 🟢 **V3 · Míticas con presentación.** Las míticas tienen una entrada especial más larga.
154. 🟢 **V4 · Estela al tablero.** Un rastro del color de la facción va desde tu Nexo hasta la casilla donde entra la carta.
155. 🟢 **V5 · Casilla que se prepara.** Al pasar el ratón por una casilla válida, late un marco que te dice «aquí sí».
156. 🟢 **V6 · Onda al aterrizar.** Las cartas vecinas se mecen cuando aterriza una rara, mítica o estructura.
157. 🟢 **V7 · Estructuras que se construyen.** Las estructuras salen del suelo en cuatro capas, como si se levantaran.
158. 🟢 **V8 · Fuente jugada visible.** Al jugar una fuente, una chispa vuela de la mano a la reserva de Esencia.
159. 🟢 **V9 · Robo con vuelo.** La carta robada vuela del mazo a la mano. Comprobado (10 dic.): también lo hace el robo normal al empezar tu turno; la nota anterior se había quedado vieja. Una prueba nueva lo vigila.
160. 🟢 **V10 · Mano en abanico 3D.** La mano se abre en abanico y la carta se levanta al pasar el ratón.

### Movimiento
161. 🟢 **V11 · Salto en arco.** Las unidades se mueven en un salto en arco.
162. 🟢 **V12 · Huellas.** Queda una huella tenue en la casilla de la que salió la unidad.
163. 🟢 **V13 · Voladoras flotan.** Las unidades voladoras flotan sobre el tablero.
164. 🟢 **V14 · Embestida con polvo.** Las unidades con Impulso levantan polvo al arrancar y a mitad de carrera.
165. 🟢 **V15 · Ruta prevista.** Al elegir destino, las casillas del camino se encienden una tras otra.
166. 🟢 **V16 · Inclinación al girar.** La carta se ladea hacia cada paso y se endereza al llegar.
167. 🟢 **V17 · Retroceso al ser empujada.** Al empujarla, derrapa con polvo y chispazo donde se para.
168. ⚪ **V18 · Teletransporte.** Descartada: el juego no tiene teletransportes. Se recuperará si llega una mecánica que salte casillas.

### Ataque y golpe
169. 🟢 **V19 · Carrera de carga.** La atacante cuerpo a cuerpo corre hacia su objetivo.
170. 🟢 **V20 · Proyectiles con forma.** Flechas, rayos y bolas de fuego según quién ataque.
171. 🟢 **V21 · Choque de cartas.** Las dos cartas chocan, la golpeada retrocede y saltan chispas.
172. 🟢 **V22 · Golpe crítico.** Destello y cámara lenta al matar.
173. 🟢 **V23 · Cifras con física.** El número de daño sale en arco, rebota y cae.
174. 🟢 **V24 · Sacudida proporcional.** Cuanto más daño, más tiembla la pantalla.
175. 🟢 **V25 · Grietas en la losa.** Los golpes de 4 o más agrietan el suelo.
176. 🟢 **V26 · Contraataque visible.** Un trazo de vuelta y el rótulo «Contraataque» cuando el defensor devuelve el golpe.
177. 🟡 **V27 · Esquiva o bloqueo.** Sale «Bloqueado» cuando el escudo absorbe el golpe. La esquiva no existe en las reglas.
178. 🟢 **V28 · Estados visibles.** La escarcha, la maldición y el contagio se pintan sobre la carta.
179. 🟢 **V29 · Trazo a distancia.** Al apuntar con una unidad a distancia, un arco de luz une a la atacante con el objetivo.
180. 🟢 **V30 · Ataque al Nexo épico.** La cámara se acerca al Nexo golpeado y este se rompe en fragmentos.

### Muerte y bajas
181. 🟢 **V31 · Último aliento.** La carta tiembla agrietada antes de romperse.
182. 🟢 **V32 · Alma que asciende.** Una luz sube de la carta caída.
183. 🟢 **V33 · Restos en el suelo.** Quedan marcas donde murió.
184. 🟢 **V34 · Baja encadenada.** «¡Doble baja!», «¡Triple baja!» y «¡Masacre!» si caen varias en menos de 4 segundos.
185. 🟢 **V35 · Cementerio visual.** Una carta pequeña vuela al contador de descarte.
186. 🟢 **V36 · Venganza.** Las aliadas vecinas de la caída se giran hacia quien la mató.
187. 🟢 **V37 · Remate con sello.** Una calavera dorada marca al que remató.

### Hechizos y poderes
188. 🟢 **V38 · Círculo de lanzamiento.** Un sello ritual aparece al lanzar.
189. 🟢 **V39 · Radio de área visible.** Las casillas afectadas se marcan en rojo antes del golpe.
190. 🟢 **V40 · Poder con retrato.** El poder del comandante sale a pantalla completa con su retrato.
191. 🟡 **V41 · Escena de poder por facción.** Hay pulso y firma de facción al usar el poder, pero no una escena única por facción. Hecho (10 dic.): al usar el poder del comandante, del altar sube una columna de luz con el color de la facción y, encima, su emblema en grande, que gira y se desvanece.
192. 🟢 **V42 · Curación con hilos de luz.** Hilos de luz de quien cura a cada aliado curado.
193. 🟢 **V43 · Mejoras con aura.** Resplandor naranja en las unidades con Ataque potenciado.
194. 🟢 **V44 · Contadores 3D.** Pilas de fichas junto a la carta: azules para el escudo, color hueso para los huevos del Nido.
195. ⚪ **V45 · Hechizo contrarrestado.** Descartada: no hay contrahechizos en las reglas.

### Nexo
196. 🟢 **V46 · Nexo vivo.** El Nexo flota y brilla en reposo.
197. 🟢 **V47 · Fisuras progresivas.** Se agrieta más cuanta menos Vida tiene.
198. 🟢 **V48 · Escudo visible.** Una cúpula cuando está protegido.
199. 🟢 **V49 · Explosión final.** Estalla al llegar a cero.
200. 🟢 **V50 · Nexo que se cura.** Motas verdes en espiral cuando recupera Vida.

### Tablero y escenario
201. 🟢 **V51 · Losas que reaccionan.** Anillo de polvo al pisar.
202. 🟢 **V52 · Luz de turno.** Luz cálida en tu turno, fría en el del rival.
203. 🟢 **V53 · Línea central viva.** La línea del centro del tablero está animada.
204. ⚪ **V54 · Zonas de amenaza.** Descartada: pediste quitar el mapa de peligro.
205. ⚪ **V55 · Control territorial.** Descartada por parecerse al mapa de peligro; preguntar antes de retomarla.
206. 🟢 **V56 · Niebla en los bordes.** Jirones de bruma alrededor del tablero.
207. 🟢 **V57 · Fauna ambiental.** Criaturas lejanas que se espantan.
208. 🟢 **V58 · Partículas por escenario.** Cada mundo tiene sus partículas en el aire.
209. ⚪ **V59 · Reflejos húmedos o helados.** Aplazada por lo que cuestan en rendimiento.
210. 🟢 **V60 · Decoración destructible.** Los obstáculos ya se rompen; el decorado de fondo no. Hecho (10 dic.): cada baja o golpe al Nexo arranca cascotes del borde del tablero en ese lado (junto al altar si es el Nexo). Caen rebotando y se quedan el resto de la partida, así que el campo se ve cada vez más castigado.
211. 🟢 **V61 · Bordes con relieve de facción.** El marco del tablero tiene el estilo de la facción.
212. ⚪ **V62 · Desenfoque al apuntar.** Aplazada por lo que cuesta en rendimiento.

### Cámara
213. 🟢 **V63 · Cámara que sigue la acción.**
214. 🟢 **V64 · Vista cenital.** Tecla V.
215. 🟢 **V65 · Zoom a la carta seleccionada.** Tecla Z.
216. 🟢 **V66 · Repetición instantánea.** Botón para repetir la última jugada.
217. 🟢 **V67 · Cámara en el golpe final.** La cámara rodea despacio el Nexo caído.
218. 🟢 **V68 · Posiciones guardadas.** F1–F3 para ir; Mayús + F1–F3 para guardar.

### Estado y lectura del tablero
219. 🟢 **V69 · Cartas agotadas apagadas.** Las que ya actuaron se ven más apagadas.
220. 🟢 **V70 · Puede actuar.** Anillo en las que aún pueden hacer algo.
221. 🟢 **V71 · Vida baja visible.** Aviso visual en las que están a punto de caer.
222. 🟢 **V72 · Iconos de estado flotantes.** Hoy van en la etiqueta de la carta; faltan como iconos 3D sobre ella. Hecho (10 dic.): ahora, además, cada estado flota sobre la carta como un icono redondo de su color: copo azul (congelada), estrella dorada (aturdida), escudo (protegida), calavera morada (maldita), símbolo verde (infectada), ancla, silencio, oculta o ámbar. Se ven desde cualquier ángulo y oscilan suavemente, salvo con movimiento reducido.
223. 🟢 **V73 · Flechas de amenaza.** A quién puede atacar cada enemigo.
224. 🟢 **V74 · Comparador de fuerza.** «Vida 6 → 4» al apuntar.
225. 🟢 **V75 · Resumen del turno rival.** Al volver tu turno, flechas fantasma azules con lo que hizo el rival.
226. 🟢 **V76 · Recuento de unidades.** Cuántas tiene cada bando.

### Interfaz en batalla
227. 🟢 **V77 · Banner de turno con facción.**
228. 🟢 **V78 · Cristales 3D en la reserva.** La reserva muestra una gema por fuente, pero plana; faltan cristales en 3D. Enlaza con la nueva propuesta de gasto de Esencia. Hecho (10 dic.): alrededor del altar de cada jugador flota un arco de cristales en 3D, uno por fuente y del color de su facción. Los disponibles brillan y giran; los agotados se apagan y caen al suelo. Así también ves de un vistazo cuánta Esencia le queda al rival.
229. 🟢 **V79 · Coste pagado visible.** «−N» que flota junto a la reserva al gastar.
230. 🟢 **V80 · Cartas jugables destacadas.**
231. 🟢 **V81 · Fin de turno con latido.** El botón late cuando ya no puedes hacer nada.
232. 🟢 **V82 · Aviso de letal.** Te avisa cuando puedes ganar este turno.
233. 🟢 **V83 · Aviso de peligro.** Te avisa cuando el rival puede ganarte.
234. 🟢 **V84 · Crónica con miniaturas.**

### Final de partida
235. 🟢 **V85 · Tu mejor jugada.** Sale en el resumen y se puede repetir, pero no se reproduce sola. Hecho (10 dic.): cuando ganas, antes de que salga el resumen, tu mejor golpe de la partida se vuelve a ver solo, a cámara lenta y una única vez. Después aparece el resumen como siempre, con el botón para repetir el golpe final. Con movimiento reducido no se repite.
236. 🟢 **V86 · Derrota con dignidad.** La música se apaga despacio al perder.
237. 🟢 **V87 · Tablero que se vacía.** Las ganadoras saltan y las perdedoras se inclinan.
238. 🟢 **V88 · Foto final.** Foto del desenlace descargable; se guardan las seis últimas.
239. 🟢 **V89 · Gráfica de Vida.**
240. 🟢 **V90 · MVP en podio.** El retrato del MVP gira sobre un pedestal dorado.

### Ambiente y sonido
241. 🟢 **V91 · Sonido espacial.** El sonido suena a izquierda o derecha según dónde pasa.
242. 🟢 **V92 · Silencio dramático.** La música casi desaparece en el golpe decisivo.
243. 🟢 **V93 · Pasos por tipo de unidad.**
244. 🟢 **V94 · Ambiente más rico.** Antes había 10 ambientes para 26 escenarios, así que 16 sonaban igual que otro (Laberinto, Llanura, Valle y Caverna compartían el del bosque). Hecho el 10 dic.: los 26 suenan distinto, con su propio aire y eco. Además, cada uno tiene una segunda capa de sonidos sueltos:
   - pájaros en el Valle y el Barranco;
   - galope lejano en la Llanura y el Baluarte;
   - pisadas enormes en el Valle, el Laberinto y el Bastión Orco;
   - campanas en el Bastión del Alba, el Santuario y la Corte de Jade;
   - burbujas en la Caldera, la Cripta y la Caverna;
   - yunque en la Fundición, el Desguace y la Puerta Profunda;
   - maderas que crujen en el Puerto y la Costa;
   - susurros en el Umbral del Vacío;
   - aullidos del viento en las cumbres y la estepa.
245. 🟢 **V95 · Latido con el Nexo bajo.**

### Opciones y accesibilidad
246. 🟢 **V96 · Intensidad de efectos.** Existe la calidad gráfica general; falta un control solo para los efectos. Hecho (10 dic.): en Ajustes hay «Intensidad de efectos» (Alta, Media o Baja), aparte de la calidad gráfica. Reduce las chispas del escenario y el temblor de cámara de los golpes para quien prefiera una mesa más tranquila.
247. 🟢 **V97 · Reducir destellos.**
248. 🟢 **V98 · Velocidad de animaciones.**
249. 🟢 **V99 · Modo cine.**
250. 🟢 **V100 · Calidad automática.** Baja la resolución sola si el equipo va justo, y avisa.

## Rescatable

251. 🔴 **Tablero ilustrado de Goblins.** Un prototipo de tablero pintado a mano que pausaste el 29 de noviembre. Está guardado; decides tú si se retoma o se borra.
252. 🟢 **Texturas procedurales antiguas.** Borradas el 11 dic.: 14 texturas y 2 ayudantes que nadie usaba, unas 990 líneas menos.

## Fallos encontrados

253. 🟢 **Lienzo en blanco al atacar nada más cargar.** Si atacabas justo al cargar la batalla, la escena 3D se quedaba en blanco. Corregido y con prueba.
254. 🟢 **URGENTE · Las cartas hacen lo que dicen y cuestan lo que marcan.** **Costes: comprobados.** Una prueba automática juega las 742 cartas jugables con exactamente su coste; todas se juegan gastando justo eso, y ninguna se puede jugar con una Esencia menos. Lo que muestra la mano es lo mismo que cobra el juego. **Textos: revisados de forma automática** (habilidades escritas frente a activadas, efectos declarados que nadie aplicaba, cifras del texto frente a las programadas) y corregidas 7 cartas: Esqueleto Guerrero (no resucitaba), Arquera del Nilo (no sumaba su daño con Juicio), Altar de Combustión (los voladores lo sobrevolaban), Coheteador (no volaba), Jinete de jabalí (sin Impulso) y Acorazado de latas (sin Guardia); además, 8 cartas tenían Guardia o Volador sin decirlo en su texto y ahora lo dicen. **Comportamiento: comprobado.** Unas 130 cartas se juegan y se mide el resultado exacto (daño, robo, curación, escudo, Ataque, congelar, aturdir, destruir…); ninguna de las 200 instantáneas se juega sin hacer nada; las 9 situacionales y los efectos al atacar tienen su escenario. Aparecieron dos fallos más, ya corregidos: el Leviatán de las Simas no empujaba al entrar y la Tejedora de Algas no ralentizaba.


## Peticiones del 11 de diciembre, explicadas

- **255 · Cristales que estallan**: al pagar una carta, cada cristal de Esencia gastado salta en pedazos. Lo hace en el tablero y en el panel de abajo a la izquierda, y cada facción a su manera: la Furia suelta brasas, el Arcano cristal roto, la Marea agua…
- **256 · Marcador de daño**: el «4 → 0» ya no parece «4 → o». Además, el aviso late en rojo cuando la unidad se queda a cero.
- **257 · Qué hace**: las etiquetas «+1 Ataque», «Entra en juego»… son pequeñas, van debajo del nombre y llevan un símbolo que corresponde a lo que cambia.
- **258 · Avisos de efecto**: se leen bien encima del escenario.
- **259 · Firma de facción**: en vez de un dibujo de cuadraditos sale el emblema de la facción.
- **260 · Rematar**: al pulsarlo, el ataque se hace solo de verdad.
- **261 · Menú**: música más bonita y sonidos al elegir opciones.
- **262 · Partidas analizadas**: la IA apenas te ataca el Nexo.

### Liga del Nexo (263)

Nueva entrada «Liga» en el menú. Eliges facción y empieza una temporada:
- las 26 facciones, todos contra todos, a una vuelta (25 jornadas);
- en cada jornada juegas tu partido y los otros 12 los disputa la IA contra sí misma en segundos;
- la clasificación muestra puntos (3 por victoria), diferencia de Nexo, flechas de subida y bajada, los últimos resultados y la zona de copa;
- al acabar, los 8 primeros van a la Copa del Nexo, con cruces por sorteo al mejor de 3;
- si no te clasificas, ves la copa simulada hasta el campeón;
- la temporada se guarda en el navegador y se puede seguir otro día.
