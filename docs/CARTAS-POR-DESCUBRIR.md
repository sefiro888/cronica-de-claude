# Cartas por descubrir en sobres — propuesta (11 de diciembre de 2026)

**Estado**: idea del propietario, explicada aquí para que la apruebe. No se ha
tocado nada del juego. El propietario está preparando **520 ilustraciones
nuevas**, 20 por facción, y las entregará más adelante.

## La idea del propietario

- Cada facción empieza con unas cartas conocidas, las de su mazo.
- El resto de cartas de la facción se van **descubriendo jugando** y salen en **sobres**.
- Las 520 cartas nuevas se suman a las que hoy no están en ningún mazo.
- Así hay un aliciente para seguir jugando con cada facción.

## Lo que hay hoy en el juego

- **Sobres**:
  - se gana uno por victoria;
  - cada sobre trae 5 cartas de cualquier facción, con algunas doradas;
  - lo que sale va al Álbum, pero no cambia qué cartas se pueden jugar.
- **Cartas**: 722 cartas que no son fuentes.
- **Cartas que no están en el mazo de su facción**: 137. Casi todas son de Colosos (21), Marea (14), Forja (11), Goblins, Tercios y Kalevala (10 cada una). Siete facciones nuevas usan todas sus cartas en el mazo.
- **Con las 520 nuevas**: unas **657 cartas por descubrir**, unas 25 por facción.

## Cómo funcionaría

### 1. Conocidas y por descubrir

- **Conocidas desde el principio**: las cartas del mazo de cada facción. Así ninguna facción pierde nada de lo que tiene hoy, y la IA sigue jugando con sus mazos de siempre.
- **Por descubrir**: el resto. En la Galería y en el Álbum salen como **silueta con un «?»**, con su rareza y su número, pero sin nombre ni arte. Así sabes cuánto te falta.
- Cada facción tiene su **barra de progreso**: «Forja · 12 de 31 descubiertas».

### 2. Sobres de facción

- El sobre que ganas es **de la facción con la que has jugado**. Si quieres descubrir las cartas de Marea, juegas con Marea.
- Cada sobre trae 5 cartas de esa facción, de menos a más rara. El orden de revelado ya existe y ya va a más.
- **Al menos una carta del sobre es nueva** mientras te quede alguna por descubrir. Sin esta regla, los últimos sobres de cada facción serían todo repetidas y frustrarían.
- Las repetidas dan **Esquirlas de Nexo**. Con Esquirlas puedes descubrir la carta que elijas. Es el seguro contra la mala suerte.

### 3. De dónde salen los sobres

Propuesta, a ajustar:

| Cómo | Sobres |
|---|---|
| Victoria contra la IA | 1 sobre de tu facción |
| Derrota tras 10 turnos o más | medio sobre: dos derrotas, un sobre |
| Reto del día | 1 sobre de la facción que elijas |
| Cada piso de la Torre | 1 sobre; el último, 3 |
| Liga: cada jornada ganada | 1 sobre |
| Copa: campeón | 5 sobres y un marco exclusivo |
| Logros de primera vez | 1 sobre |

### 4. Qué ganas al descubrir

- La carta pasa a la Galería y al Álbum con su arte y su texto. Al descubrirla, se revela a pantalla completa.
- La carta se puede **meter en tu mazo de esa facción**. Esto necesita un editor de mazos: hoy los mazos son fijos. Hace falta para que descubrir sirva para jugar y no solo para mirar.
- Completar una facción da su **marco y título de coleccionista**.

### 5. Equilibrio

- La IA sigue con sus mazos fijos. Las cartas descubiertas solo entran en los mazos del jugador, así que nada cambia para la IA.
- El editor obligará a respetar las reglas de mazo que ya valida el juego (`validateDeck`).

## Cómo se haría, por fases

1. **Descubrimiento**:
   - lista de cartas descubiertas guardada en el navegador;
   - siluetas en la Galería y el Álbum;
   - barra de progreso por facción.

   Lo que ya tengas en el Álbum cuenta como descubierto, así que nadie pierde nada.
2. **Sobres de facción**:
   - el sobre es de la facción jugada;
   - al menos una carta nueva por sobre;
   - Esquirlas por repetidas.
3. **Más formas de ganar sobres**: derrota larga, reto del día, Torre y logros.
4. **Editor de mazos** con las cartas descubiertas.
5. **Las 520 cartas nuevas**, cuando lleguen las ilustraciones:
   - se convierten las imágenes a WebP, con el mismo proceso que el resto;
   - se escribe cada carta con su nombre, coste, estadísticas, texto y efecto;
   - se prueba con las pruebas de cartas que ya existen: que cada carta haga lo que dice y cueste lo que marca.

## Lo que tiene que decidir el propietario

- Si la derrota da medio sobre o nada.
- Si hacemos el **editor de mazos**. Sin él, las cartas descubiertas no se pueden jugar.
- **Quién escribe las 520 cartas**: las reglas y el contenido nuevos son decisión suya. Claude puede proponer las 20 de cada facción con mecánicas propias, para que él las apruebe.
- Si las Esquirlas le parecen bien, o prefiere solo sobres.
