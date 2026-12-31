# Guía de trabajo del repositorio

**Si acabas de llegar, empieza por «Cómo está hoy» en `docs/ESTADO-Y-SIGUIENTE.md`.**
Ahí está el estado real del proyecto, las trampas que ya han costado tiempo y
una lista de ideas de mejora de la que puedes tirar. Este archivo son las
reglas; aquel es el mapa.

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

## Entrega del 31-12-2026

El propietario autoriza publicar Genios, Licántropos, IA y Atlas equilibrado. El juego incluye 30 pueblos, 60 comandantes y 1492 cartas. Consultar docs/ESTADO-Y-SIGUIENTE.md y docs/TAREAS.md al empezar. No equilibrar abaratando criaturas. Comprobar también a 975×810. Los maestros y prototipos de la copia de pruebas del propietario no forman parte de esta entrega.
