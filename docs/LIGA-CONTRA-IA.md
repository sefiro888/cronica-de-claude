# Liga contra la IA — nota de diseño

**Estado**: el 11 de diciembre de 2026 el propietario la pidió para ya (deja
de estar aparcada). Es el **único modo nuevo** que se hará: el propietario
descartó el resto el 9 de diciembre de 2026, y Aventuras y Laboratorio se
borraron del juego ese mismo día.

## Lo que añadió el propietario el 11 de diciembre

- Fase de liga: **todos contra todos**, con clasificación.
- Después, **eliminatorias de los 8 primeros** de la clasificación, con **una copa** en juego.
- Eliminación directa (cuartos, semifinales y final), cada cruce **al mejor de 3 partidas**.

## Lo que pidió el propietario

- Una liga donde estén todas las facciones y se vayan enfrentando entre sí.
- **Todos contra todos.**
- Clasificación por puntos: la victoria suma puntos y la derrota no suma nada.
- Si se puede, una clasificación de las mejores cartas, por facción y de toda la liga.

## Propuesta

### Participantes y calendario

- Hay **26 participantes**, uno por facción. El jugador elige su facción y su comandante y ocupa el puesto de esa facción. Las otras 25 las lleva la IA.
- El calendario es de **todos contra todos a una vuelta**: 25 jornadas de 13 partidos. Más adelante se puede ofrecer «ida y vuelta», con 50 jornadas.
  - El calendario se genera con el método de rotación clásico de las ligas, de modo que nadie juega dos veces en la misma jornada.
- En cada jornada, el jugador juega **su** partido de verdad. Los otros 12 partidos son IA contra IA:
  - se simulan en segundo plano, sin tablero 3D y en un hilo aparte;
  - cada uno puede verse en resumen, con su marcador y su crónica.
- Opción para torneos más cortos: una liga reducida de 8 facciones, con 7 jornadas.

### Puntos y clasificación

- **Victoria: 3 puntos. Derrota: 0.** No hay empates, porque la partida siempre acaba con un Nexo destruido.
- Si hay empate a puntos, se ordena por estos criterios, en este orden:
  1. el resultado entre los empatados;
  2. la **diferencia de Nexo**: Vida quitada al rival menos Vida perdida, sumando todos los partidos;
  3. la victoria más rápida, con menos turnos de media.
- La tabla muestra la posición, las partidas jugadas, ganadas y perdidas, los puntos, la diferencia de Nexo, los 5 últimos resultados y la racha.
  - Lleva flechas que indican cuántos puestos ha subido o bajado cada facción desde la jornada anterior.
- Al terminar la liga hay trofeo, podio y una animación de campeón, y la temporada queda guardada en un historial.

### Clasificación de cartas

Es posible hacerla: el juego ya registra por partida quién hizo daño y quién fue el mejor jugador de la partida. En la liga se guardaría, para cada carta:

- veces jugada;
- **porcentaje de victorias cuando se jugó**;
- daño hecho al Nexo y a unidades;
- bajas causadas;
- veces elegida mejor jugadora de la partida.

Con esos datos salen varias tablas:

- **las mejores cartas de la liga**: ordenadas por veces elegida mejor jugadora y por porcentaje de victorias, contando solo las cartas con un mínimo de partidas para que una carta jugada una vez no salga primera;
- **las mejores cartas de cada facción**;
- premios de temporada: máxima goleadora (más daño al Nexo), «la carta muro» (más daño absorbido) y la carta revelación.

### Requisitos antes de empezarla

1. Que las cartas hagan lo que dicen y cuesten lo que marcan (mejora 254). Si no, las estadísticas de cartas no valen.
2. La IA entrenada y medida en las 26 facciones (mejoras 34 y 37). Si no, la liga la ganan siempre las mismas.
3. Simulación rápida de partidas IA contra IA en un hilo aparte (mejora 35). Ya existe la medición de equilibrio en el proyecto, y se puede reutilizar.
4. Guardar la liga en el navegador, con la posibilidad de continuar una liga a medias.

## Decisiones del propietario (11 de diciembre de 2026)

- Fase de liga con **las 26 facciones, a una vuelta** (25 jornadas). El jugador juega su partido de cada jornada; los demás se simulan IA contra IA.
- Copa: pasan los **8 primeros** y los cruces se hacen **por sorteo**. Eliminación directa, cada cruce al mejor de 3.
- Si el jugador no queda entre los 8, **ve la copa simulada** (resultados y campeón).
