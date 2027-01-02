# Instrucciones para cualquier IA (Claude, Codex, Gemini u otra)

Este es el único archivo de normas. `CLAUDE.md` y `GEMINI.md` solo remiten aquí:
si cambia una regla, se cambia aquí.

## La regla que no se salta: cada paso queda apuntado

Vale para toda IA y para cualquier cambio, por pequeño que sea, **sin que el
propietario tenga que pedirlo**.

Al terminar **cada paso** (no solo al final del turno: los usos se pueden acabar
en cualquier momento):

| Qué pasó | Dónde se apunta, siempre en los mismos documentos |
| --- | --- |
| Se hizo o cambió algo | nota arriba de «Notas recientes» en `docs/ESTADO-Y-SIGUIENTE.md` |
| Cambió cómo está el juego | sección «Cómo está hoy» del mismo archivo |
| Tarea nueva, terminada o cambiada | `docs/TAREAS.md` |
| Decisión del propietario | «Decisiones vigentes», en este archivo |
| Un error que costó tiempo | «Trampas», en la portada del estado |

Cada nota, en pocas líneas y en lenguaje claro para la IA siguiente: fecha, quién,
qué cambió, qué se probó, si está guardado y publicado, y qué falta.

**Orden:** no crear otros diarios, resúmenes ni listas de pendientes sueltos. Se
corrige lo que haya quedado viejo en vez de añadir algo que lo contradiga.

## Cómo se trabaja: la misma carpeta, por turnos

Todas las IA trabajan en esta carpeta (`Cronicas-Nexo-copia-2026-12-08`) y en la
rama `main`, **de una en una**. El propietario abre una, termina y abre otra.
Nunca dos a la vez. Si el propietario quiere trabajo en paralelo, la segunda va en
una copia y rama propias, y no publica.

### Al empezar tu turno

1. `git status` y `git log --oneline -10`: qué dejó el anterior.
2. Lee las notas de arriba de [docs/ESTADO-Y-SIGUIENTE.md](docs/ESTADO-Y-SIGUIENTE.md).
   Para saber cómo va el juego basta esa portada. **No leas `docs/historia/`** salvo
   que necesites saber por qué se hizo algo concreto, y entonces busca solo esa parte.
3. Lee [docs/TAREAS.md](docs/TAREAS.md) y coge solo lo tuyo o lo que te pida el propietario.
4. Si hay cambios sin guardar que no son tuyos, **no los borres ni los deshagas**:
   mira en las notas de qué son y pregunta si no está claro.

### Al terminar tu turno (también si te quedas sin usos: hazlo por bloques)

1. Deja el juego funcionando.
2. Guarda con un commit lo terminado. Lo que sea prueba o quede a medias, sin
   commit y **explicado en las notas**.
3. Añade arriba de `docs/ESTADO-Y-SIGUIENTE.md`: fecha, quién, qué cambió,
   decisiones del propietario, pruebas pasadas, qué está publicado y qué falta.
4. Actualiza `docs/TAREAS.md`.
5. El estado se mantiene corto (unas 200 líneas): lo antiguo pasa a `docs/historia/`.

No dependas de haber visto el chat de otra IA: lo que no está escrito no existe.

### Publicar

Subir a `origin main` publica el juego para todo el mundo. Solo después de pasar
toda la verificación de abajo. **Desde el 31 de diciembre hace falta además su
permiso para cada publicación**; mientras tanto se guarda en local. **Nunca** se sube nada al remoto
`cronicas-nube`.

Los cambios se suben **solo** a `origin` (`sefiro888/cronica-de-claude`). El repositorio
`cronicas-nexo-copia-2026-12-27` es una copia de seguridad: no se trabaja ni se sube nada allí.

## Cómo tratar al propietario

- Todo en español y explicado sencillo: qué es, para qué sirve y qué notará al jugar.
- Juega en una ventana de unos 975×810: prueba también a ese tamaño.
- Las decisiones de diseño y de contenido son suyas. Si dudas, pregunta.

## Decisiones vigentes del propietario

- Quiere sacar el juego a finales de enero de 2027 (1 ene.).
- Solo PC. Sin traducción al inglés. Sin facción Enjambre.
- El juego se cierra en 30 pueblos: los dos últimos, Licántropos y Genios, ya están hechos (31 dic.).
- La cámara y el tamaño del tablero se quedan como están: se probó ampliarlo y no lo quiso (29 dic.).
- Modelos 3D y gato guerrero: aparcados (31 dic.). No seguir con ello ni proponerlo salvo que él lo pida.
- En el tablero, la carta se ve tal cual: sin marcos, bordes ni ribetes 3D.
- Mano nueva de 5 solo si acabas el turno sin cartas, como máximo dos veces por bando (31 dic.). No llenar el tablero.
- Seis criaturas por bando y el comandante aparte: mueve una casilla y comparte Vida con el Nexo (31 dic.).
- Contraataque solo por delante y diagonales delanteras, sin giro manual (31 dic.).
- No se despliega en las dos últimas filas enemigas (31 dic.).
- El premio por matar se cobra después del contragolpe y solo si la unidad sigue en pie (31 dic.).
- En el Atlas, los treinta pueblos ocupan un espacio parecido (31 dic.).
- No publicar cambios nuevos sin que él lo autorice (31 dic.). Se guarda en local y se le pregunta.
- Cada ataque y hechizo se ve como lo que es: el rayo, rayo; el fuego, fuego (1 ene.). Y cada pueblo lleva su propia versión: el fuego de Furia no es el de los Genios.
- Al recibir un golpe no sale nada del suelo: se confunde con la entrada de una carta. Lo que luce es la cifra con su símbolo (2 ene.).
- El golpe final se ve una sola vez: nada se repite solo antes de la pantalla de resultado (1 ene.). Para volver a verlo, su botón.
- Ningún ataque a cualquier distancia (el alcance máximo hoy es 3).
- No equilibrar abaratando criaturas: se arregla el mazo o la IA.
- Las ilustraciones las hacen Codex, Gemini o ChatGPT; los vídeos, Gemini. No se
  hace arte nuevo recortando cartas.
- Supabase solo en plan gratuito.

## Modelos 3D y material nuevo

El propietario deja lo que baja en [buzon/](buzon/LEEME.md), con su ficha.
**Sin autor y licencia comprobados, un modelo no se publica.**

## Qué es esto

«Crónicas del Nexo»: juego táctico de cartas 1v1 contra la IA, tablero 8×8 en
3D. React 19 + TypeScript estricto + Vite + Three.js/React Three Fiber +
Zustand + Zod. Se despliega solo a GitHub Pages en cada push a `main`.

El idioma del proyecto es el **español**: nombres de cartas, textos de interfaz,
comentarios de código y mensajes de commit. El código (identificadores, tipos)
va en inglés como es costumbre.

## Principios

- Mantén TypeScript estricto y evita `any`.
- El motor de reglas vive en `src/game` y no puede depender de React, Three.js
  ni del DOM.
- Los datos de cartas se validan mediante Zod al cargarse.
- Las animaciones consumen eventos ya resueltos: nunca deciden resultados del
  juego.
- Conserva la carta como representación de cada unidad y estructura sobre el
  tablero.
- No introduzcas arte, audio, marcas o textos de terceros sin licencia
  verificable.

## Solo para PC

Decisión del propietario (23 de diciembre de 2026): **el juego es solo para PC; la
versión móvil se olvida para siempre.** No se diseña, prueba, corrige ni propone
nada para móvil o pantallas táctiles. Se comprueba a 1920×1080 y 1366×768. El
código móvil que ya existe se deja quieto, y sus pruebas (`e2e/*mobile*`) quedan
fuera de la batería en `playwright.config.ts`.

Además, el propietario juega en una ventana de unos 975×810: compruébalo también.

## Marcos de facciones nuevas

Por petición expresa del propietario, todas las facciones nuevas y futuras deben conservar una proporción de ilustración comparable a los marcos actuales, sin cabeceras sobredimensionadas ni espacio exterior sobrante. Leer la sección de proporción de marcos en `docs/art-direction.md` y `docs/GUIA-PROMPTS-ARTE.md`. Comparar cartas reales a igual tamaño y aplicar el mismo encuadre en interfaz y fichas 3D.

## Contenido

- Los mazos iniciales deben seguir teniendo 50 cartas: 20 de maná y 30 no maná.
- Una carta normal admite como máximo cuatro copias; una única, una copia.
- Todo `card.id` necesita un SVG en `public/assets/cards/art/<card-id>.svg`.
- El WebP definitivo usa el mismo nombre y tiene prioridad automática sobre el
  SVG.
- Actualiza `docs/art-direction.md` y las pruebas cuando añadas cartas.
- Antes de escribir prompts de arte, lee `docs/GUIA-PROMPTS-ARTE.md`.

## Verificación mínima

Antes de entregar cambios ejecuta:

```bash
npm run test
npm run build
npm run lint
```

Si el cambio toca navegación o batalla, ejecuta también `npm run test:e2e` y
revisa a 1920 × 1080 y 1366 × 768.

**Hay recuentos codificados a mano que el CI comprueba** (número de cartas, de
facciones, de comandantes, de mazos). Si añades contenido, `npm run test` te
dirá cuáles hay que subir. Están listados en `docs/ESTADO-Y-SIGUIENTE.md`.

## Cómo se escribe aquí

Los comentarios del código de este repositorio explican **por qué**, no qué.
Si una constante vale 0,42 y no 0,8, el comentario dice qué se rompía con 0,8.
Mantén ese estilo: hay mucha física de render y mucho equilibrio de juego donde
el valor concreto es el resultado de una prueba fallida, y sin esa nota el
siguiente que pase lo «arregla» y vuelve a romperlo.

Lo mismo en los mensajes de commit: cuentan el problema y el porqué de la
solución, no la lista de archivos tocados.
