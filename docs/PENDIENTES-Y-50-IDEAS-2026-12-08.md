# Pendientes y 50 propuestas adicionales — 8 de diciembre de 2026

Inventario consolidado desde el estado reciente, la auditoría de la cola y la conversación. La cola histórica de 100 propuestas conserva su carácter de propuestas: no equivale a 100 defectos confirmados. Los apartados históricos que dicen que Colosos no está integrado, que falta el mazo visible o que falta toda la sincronización de animaciones del invitado quedaron superados.

## Base ya disponible

- 26 facciones seleccionables; las siete incorporaciones tienen una primera versión jugable. Algunas cartas complementarias adaptan el dosier a efectos ya existentes.
- Fuentes y mazos iniciales, comandantes, cartas ilustradas y marcos; aún requieren revisión artística y equilibrio humano.
- Escenarios 3D de las siete incorporaciones con rutas, giro y zoom. El puerto y las terrazas enanas ya son jugables.
- Obstáculos destructibles y primera pasada de materiales propios; existen prototipos externos sin integrar.
- Mazo físico por facción, vuelo de robo, entrada animada de cartas, repetición de última jugada y primera versión del MVP.
- Ritmos Cinemático, Normal y Rápido; calidad adaptable y panel de rendimiento.
- Transporte de eventos de batalla al invitado, selección de escenario, reconexión y revancha. La comprobación humana de una partida entre equipos sigue siendo necesaria.
- Cartas compactas en mesas llenas: comprobadas a 1920 × 1080 y 1366 × 768. Suite general: 206 aprobadas, 184 omitidas por sus condiciones, sin fallos.

## Pendientes que siguen abiertos

### Rendimiento y combate

1. Reducir el coste permanente de losas, fichas y decoración: la mesa medida todavía ronda 435 dibujos por fotograma.
2. Terminar de resolver los picos del primer ataque; eliminar una compilación no ha reducido por sí solo el máximo observado de unos 210 ms.
3. Medir primeros hechizos, poderes, bajas múltiples y destrucción del Nexo por familia de efectos.
4. Medir y acortar la entrada completa a los escenarios; la precarga de suelo y panorama es solo una parte.
5. Comprobar memoria, recursos gráficos y cachés tras varias partidas y cambios de escenario consecutivos.
6. Contrastar las mediciones con una partida humana larga en las dos resoluciones de PC.
7. Ampliar la medición de IA a posiciones difíciles y las 26 facciones; la sonda rápida actual no representa todos los casos.
8. Revisar la lectura de cartas, estados, cifras grandes y cartas tapadas al girar y acercar la cámara.
9. Pulir el ritmo de secuencias largas y efectos simultáneos, conservando el orden comprensible de resolución.
10. Completar la atribución al MVP de efectos automáticos que aún carecen de origen identificable.

### Facciones, cartas e IA

11. Jugar partidas humanas con las siete incorporaciones y recoger problemas concretos carta por carta.
12. Sustituir las adaptaciones de cartas complementarias por las mecánicas distintivas del dosier cuando aporten una decisión propia.
13. Revisar costes, fuentes, curvas de maná, estadísticas, textos, historias y frases después del feedback de juego.
14. Actualizar el banco comparativo a las 26 facciones y ambos órdenes de salida; separar límites de IA y fuerza real del mazo.
15. Mejorar los casos débiles de IA de Goblins y Tercios antes de compensarlos solo con estadísticas.
16. Mejorar la planificación de secuencias de IA, los empujes de ataques y despliegues y el uso de las mecánicas nuevas.
17. Revisar a tamaño de carta las similitudes de Hongos, barbas/equipo de Enanos, timoneles Corsarios y guardias Minotauro; conservar originales y alternativas.
18. Revisar proporción de ilustración, símbolos y fuentes de energía de todas las facciones recientes, incluyendo las anteriores a las siete incorporaciones.
19. Completar la lectura contextual de poderes y contadores de ambos bandos donde aún falte, usando la auditoría de la cola para no rehacer indicadores existentes.

### Escenarios y presentación

20. Pulir composición, iluminación, texturas y lectura de los siete campos nuevos desde distintos ángulos; preservar giro 3D y caminos paralelos.
21. Valorar en partidas largas las rutas, alturas, cuellos de botella y accesos al Nexo de cada mapa nuevo.
22. Completar los obstáculos propios por facción y decidir qué modelos externos se integran tras revisar calidad, tamaño y coste gráfico.
23. Verificar de forma específica el problema comunicado de escenarios sin obstáculos en la versión publicada y en partidas guardadas.
24. Recoger la aprobación visual del suelo nuevo de Colosos y del acabado de sus fósiles y ámbar.
25. Valorar posición, tamaño y encaje del mazo físico y su robo en todos los escenarios.
26. Pulir decoración animada, efectos y sonido por facción con presupuesto de rendimiento; revisar qué partes útiles de Argon siguen sin trasladarse.
27. Revisar el audio escuchándolo en partida, incluyendo mezcla, repetición y claridad de señales; los tests no certifican su calidad sonora.

### Multijugador, guardados y entrega

28. Probar anfitrión e invitado desde dos equipos: ataque, muerte, hechizo, repetición, giro, guardado, reconexión y revancha; incluir las nuevas facciones.
29. Revisar privacidad de mensajes, semilla y orden de cartas: el dosier registra límites pendientes; no tratar el transporte actual como autoridad segura de servidor.
30. Comprobar orden, duplicados e idempotencia al desconectar durante una resolución.
31. Mejorar recuperación de guardados, actualización de caché y traslado del progreso según los casos pendientes de la auditoría.
32. Mantener el README y el estado de trabajo actuales, marcar lo publicado y conservar una referencia de reversión por entrega.

### Reservas de trabajo; no son el siguiente bloque de rendimiento

33. Revisar el alcance restante de la cola de 100: Laboratorio con ramificaciones, repetición completa, herramientas de mazo, campañas con consecuencias, objetivos alternativos, mejoras de Torre y formatos propuestos. Elegir expresamente cuáles desarrollar; muchos tienen una base existente.
34. Enjambre tiene un dosier histórico pendiente de revisión y comprobación actual de arte. Anunna está descartada y no se integra por iniciativa propia.
35. Instalador/Steam para cuando se complete el juego; traducciones y PvP local aparcados. No dedicar desarrollo nuevo a móvil. Los escenarios ilustrados planos siguen pausados porque no cumplen el giro requerido.

## 50 propuestas adicionales para valorar

Son ideas de alcance concreto, no defectos certificados ni trabajo comprometido. Antes de ejecutar cada una, contrastar el flujo actual y la cola histórica para implementar únicamente lo que aporte una diferencia real. Evitar automatizar decisiones tácticas o mostrar la mano rival.

### Lectura y acabado de las cartas

1. **Separación visual por profundidad:** atenuar ligeramente placas de filas lejanas mientras se consulta una unidad cercana.
2. **Lupa de fila:** ampliar temporalmente las cartas de una fila en una banda de consulta sin mover sus posiciones reales.
3. **Comparación de dos cartas fijadas:** mantener dos inspecciones abiertas para comparar equipo, texto y estados.
4. **Señal de ilustración tapada:** marcar discretamente una carta casi oculta y permitir enfocarla con una tecla.
5. **Máscara de desgaste por material:** que piedra, madera y metal sufran deterioros distintos sobre el marco.
6. **Foco de lectura neutro:** iluminar temporalmente una carta inspeccionada con un acabado consistente entre mapas.
7. **Escala automática de insignias por distancia:** conservar un tamaño mínimo legible sin ampliar la ficha física.
8. **Textos completos al mantener el foco:** sustituir los puntos suspensivos solo mientras se consulta esa carta.
9. **Historia de alteraciones en la inspección:** ordenar las mejoras y penalizaciones activas por cuándo se aplicaron.
10. **Vista de ilustración limpia:** ocultar marco y texto en la inspección para disfrutar del arte y volver al detalle con el mismo botón.

### Sensación de impacto

11. **Escudo que se agrieta por puntos absorbidos:** representar visualmente cuánto queda antes de romperse.
12. **Impacto diferenciado por superficie:** variar polvo, chispas y sonido cuando el golpe alcanza piedra, hielo o madera.
13. **Disipación distinta del daño sobrante:** un remate potente deja una onda breve sin retrasar la acción siguiente.
14. **Golpes desviados por armadura:** una trayectoria corta de rebote para daño reducido, usando el resultado real del motor.
15. **Curación que recompone el marco:** cerrar las grietas visibles en proporción a la Vida recuperada.
16. **Congelación con dirección del hechizo:** que el hielo avance desde el punto de contacto sobre la carta.
17. **Veneno con pulso al activarse:** reservar el movimiento llamativo para el momento de perder Vida.
18. **Desvanecimiento por facción al desaparecer:** distinguir retorno a mano, destierro y destrucción mediante movimientos diferentes.
19. **Estela con silueta del arma:** diferenciar disparo de arco, hachazo y lanza sin añadir figuras 3D.
20. **Contraste de intensidad entre golpe leve y decisivo:** limitar los destellos grandes a eventos relevantes para que conserven fuerza.

### Cámara y control de PC

21. **Tres encuadres personales guardables:** almacenar posición, inclinación y distancia con accesos de teclado.
22. **Volver al encuadre anterior:** recuperar la cámara exacta después de inspeccionar un rincón del tablero.
23. **Giro por pasos configurable:** alternar órbita libre y saltos de 45 o 90 grados.
24. **Zoom centrado en el puntero:** acercar la zona señalada en lugar de desplazar siempre el centro del tablero.
25. **Límite de cercanía según altura:** evitar que la cámara atraviese cartas, rampas o decoración elevada.
26. **Ocultación temporal del decorado que estorba:** volver transparentes solo los objetos que bloquean la vista del campo.
27. **Bloqueo de inclinación:** permitir girar horizontalmente conservando el ángulo favorito.
28. **Cursor con profundidad visible:** apoyar una pequeña marca en la losa exacta que recibe la acción.
29. **Ajustes separados de velocidad de giro y zoom:** adaptar ratón y rueda sin alterar las animaciones.
30. **Prueba de controles dentro de Ajustes:** ensayar el giro y el zoom en una escena pequeña antes de volver a la partida.

### Sonido y ambiente

31. **Sonido de paso por material de suelo:** diferenciar losa mojada, tablón, hielo y arena al mover una ficha.
32. **Oclusión sonora del entorno:** amortiguar sonidos decorativos detrás de muros o fuera del encuadre.
33. **Pausas naturales en el ambiente:** alternar ráfagas y silencios para evitar bucles evidentes.
34. **Variantes de cada impacto:** rotar muestras con pequeñas diferencias para que una cadena de golpes no suene repetida.
35. **Mezcla que ceda al evento importante:** bajar ambiente y música durante una señal decisiva y recuperarlos suavemente.
36. **Prueba A/B de mezcla en Ajustes:** comparar claramente dos perfiles antes de elegir uno.
37. **Subtítulos opcionales de sonidos tácticos:** identificar señales relevantes sin subtitular todo el ambiente.
38. **Sonidos discretos de consulta:** distinguir selección, inspección y acción confirmada sin saturar.
39. **Rango dinámico para auriculares o altavoces:** evitar saltos de volumen entre ambiente y explosiones.
40. **Silencio al perder el foco configurable:** decidir si la partida mantiene música y avisos al cambiar de ventana.

### Calidad, revisión y pruebas

41. **Galería de estados de una carta:** ver sana, dañada, congelada, escudada y maldita con el mismo encuadre para detectar incoherencias.
42. **Detector de placas fuera de pantalla:** avisar en desarrollo cuando nombre o estadísticas salen del área de batalla.
43. **Informe de recursos que nunca se liberan:** listar texturas y geometrías que persisten después de abandonar varias partidas.
44. **Comparador visual entre versiones:** superponer capturas con la misma semilla y cámara para revisar regresiones.
45. **Presupuesto gráfico por escenario:** fallar una comprobación si una modificación supera un límite acordado de dibujos o memoria.
46. **Banco de las peores cadenas visuales:** reproducir bajas, invocaciones y efectos simultáneos especialmente caros.
47. **Capturas automáticas en ocho ángulos:** comprobar que decorado, cartas y obstáculos se sostienen al girar.
48. **Informe de pausa listo para compartir:** exportar escenario, calidad, resolución y últimos tiempos de fotograma junto a un comentario del jugador.
49. **Ficha de procedencia del arte:** relacionar cada recurso con su original, variantes y recorte final para no perder trabajo.
50. **Panel de versión visible en Ajustes:** identificar exactamente qué entrega se está probando y si hay una actualización descargada.

Prioridad recomendada: cerrar rendimiento y lectura antes de aumentar la carga visual. Las ideas de cámara y revisión son buenos candidatos para una siguiente selección; las de efectos deben probarse con la mesa llena.
