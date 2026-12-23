# Cartas por descubrir en sobres — propuesta (11 de diciembre de 2026)

## Decisiones del propietario (23 de diciembre de 2026) — VIGENTE

Respuestas a las preguntas del final de este documento (punto 75 de la lista
del 23 dic., checklist 265):

1. **Sobres por partida**: **victoria, 2 sobres; derrota, 1 sobre.** La
   derrota cuenta siempre, sin mínimo de turnos.
2. **Editor de mazos**: **sí**, hecho como haga falta para que las cartas
   descubiertas se puedan jugar.
3. **Cartas nuevas**: **no hay que inventar más.** Las cartas nuevas ya están
   hechas (ver abajo). La idea es que, **de las cartas que ya tenemos, algunas
   de cada facción estén bloqueadas** hasta que salgan en un sobre.
4. **Ilustraciones**: el propietario ya las preparó todas (ver abajo).
5. **Esquirlas**: no las ha comentado. La copia de trabajo ya las trae; se
   dejan y se le enseñan al probar.

Se espera una orden de trabajo larga del propietario con más cosas. **No se
empieza a programar esto hasta recibirla.**

### Lo que ya existe fuera de este repositorio (revisado el 23 dic.)

**Ilustraciones**, en `Desktop\Identidad-Facciones\primeras-facciones\<nn>-<facción>\ilustraciones\`:

- 20 PNG por facción en 25 facciones;
- **Corsarios solo tiene 8.**

En `Desktop\Identidad-Facciones\Cartas-nuevas-26-facciones\undefined\`
hay un catálogo por facción con 20 cartas propuestas cada una: nombre, tipo,
rareza, coste, estadísticas, reglas, sabor y archivo de imagen.

> Ojo: los catálogos debían estar en subcarpetas por facción, pero quedaron
> todos en una carpeta llamada `undefined`.

**Trabajo de programación SIN GUARDAR EN GIT**, en la copia
`Desktop\Cronicas-facciones\cronicasss`:

- Es un clon de este repositorio en el commit `98eb2cf` (12 dic.), pero su
  remoto es solo `cronicas-nube`, al que no se sube nada.
- Tiene **1846 cambios sin commit**: 85 archivos modificados, unos 2900
  líneas añadidas, más archivos nuevos. Sus últimas fechas son del 12 y 13 de
  diciembre, por la noche.

Lo que contiene:

- **524 cartas nuevas** en `src/game/newPoolCards.ts` y `newPoolData.json`:
  - 20 por facción;
  - Corsarios 26; Hongos y Enanos 19.
- **581 ilustraciones convertidas** en `public/assets/cards/art` y `art-full`,
  en WebP y SVG.
- **Dos facciones nuevas**: Campeones del Alba (`alba`) y Proscritos del
  Grillete (`grillete`).
  - Código en `src/game/albaGrillete.ts` y `albaGrilleteCards.ts`, con 89
    cartas o entradas.
  - Escenarios y suelos nuevos.
  - Nuevos efectos en `types.ts` y `engine.ts`.
- **Colección y sobres** en `src/store/collection.ts`:
  - Las cartas de los mazos iniciales son conocidas desde el principio; el
    resto, incluidas las 524 nuevas, está por descubrir.
  - Sobres de facción, con al menos una carta no descubierta mientras quede
    alguna.
  - Esquirlas por cartas repetidas: común 5, infrecuente 10, rara 25,
    mítica 60.
  - Forjar una carta con Esquirlas: 20, 40, 100 o 200 según la rareza.
- **Sobres al terminar** (`useMatchRecorder.ts`):
  - victoria, 1 sobre general y 1 de tu facción;
  - derrota, 1 de tu facción.

  Coincide con la decisión del propietario de 2 y 1.
- **Editor de mazos** en `DecksPage.tsx`, con las pestañas Mazo y Catálogo.
  Los mazos guardados se usan en batalla mediante `resolvePlayerDeck`; la IA
  sigue con sus mazos fijos.
- Otros cambios:
  - Galería, Álbum e Inspector;
  - efectos de combate (`CombatVisualEffects.tsx`);
  - audio y ajustes.

**Riesgo**: nada de esto está en GitHub. Si esa carpeta se borra, se pierde.

**Cómo traerlo**, cuando llegue la orden:

1. Revisarlo.
2. Pasarlo a este repositorio por partes.
3. Probarlo.
4. Subirlo a `cronica-de-claude`.

En ningún caso se sube a `cronicas-nube`.

**Pendiente de comprobar al traerlo**:

- que compile y pasen las pruebas;
- que las reglas de las 524 cartas funcionen en el motor (los catálogos dicen
  que son propuestas);
- que falten 12 imágenes de Corsarios en la carpeta original;
- qué cartas exactas quedan bloqueadas por facción.

---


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
