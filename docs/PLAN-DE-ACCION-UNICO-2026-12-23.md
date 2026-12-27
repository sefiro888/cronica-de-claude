# Plan de acción único — 23 de diciembre de 2026

**Este es el único plan de trabajo vigente.** Reúne en un solo sitio:

- todo lo pendiente de [CHECKLIST-2026-12-09.md](CHECKLIST-2026-12-09.md): 41 tareas 🔴 y 5 🟡;
- los asuntos que estaban fuera de la lista;
- las 100 ideas de [IDEAS-FUTURAS-2026-12-10.md](IDEAS-FUTURAS-2026-12-10.md), F1–F100;
- las decisiones del propietario del 23 de diciembre.

El propietario lo ha aprobado todo para que **otra conversación lo haga de
principio a fin, sin parar y sin preguntarle**. La única excepción es lo que
figura como aparcado o descartado al final.

---

## 0. Reglas para quien ejecute este plan (leer antes de empezar)

1. **Lee primero** [AGENTS.md](../AGENTS.md) y
   [ESTADO-Y-SIGUIENTE.md](ESTADO-Y-SIGUIENTE.md), empezando por las notas más
   recientes.
2. **No preguntes al propietario.**
   - Si algo es ambiguo, elige la opción más prudente, apúntala en el registro
     y sigue.
   - Si algo es imposible, márcalo como bloqueado con el motivo y pasa al
     siguiente punto.
3. **Todo en español**: textos del juego, mensajes, commits, notas y
   resúmenes. El propietario se ha quejado del inglés.
4. **Dónde se sube**:
   - Solo a `origin` = `https://github.com/sefiro888/cronica-de-claude.git`,
     rama `main`. El juego se publica solo en
     https://sefiro888.github.io/cronica-de-claude/.
   - **Nunca** a `cronicas-nube`.
5. **Nada se publica sin probar.** Antes de cada subida tienen que pasar:
   - `npx tsc -p tsconfig.app.json --noEmit`;
   - `npm run lint`;
   - `npx vitest run`;
   - `npm run build`;
   - las e2e de la zona tocada.

   Si el cambio se ve, compruébalo también en el navegador con una captura.
6. **No edites `src` mientras corre la batería e2e completa**: la recarga en
   caliente rompe las pruebas.
7. **No se suben nunca**:
   - `assets-source/grab3d`;
   - `assets-source/tevy`;
   - `public/assets/obstacles/colossus-fossil.glb`;
   - `tools/blender/*`.
8. **Reglas de contenido que siguen vigentes**:
   - Nada de marcos ni bordes 3D en las cartas del tablero.
   - Nada de propiedad intelectual ajena: ni nombres, ni personajes, ni
     mecánicas copiadas de otros juegos.
   - **No se retocan cartas ni la IA según el % de victorias de cada
     facción.** El equilibrio sigue aparcado: la IA puede jugar mejor, pero no
     se cambian estadísticas para igualar facciones.
   - Las facciones de héroes y villanos usan personajes inventados, sin copiar
     las reglas de la facción de origen.
9. **Tras cada bloque**, actualiza estos tres documentos con fecha, cambios,
   pruebas y qué está publicado:
   - [ESTADO-Y-SIGUIENTE.md](ESTADO-Y-SIGUIENTE.md);
   - [CHECKLIST-2026-12-09.md](CHECKLIST-2026-12-09.md);
   - este plan: marca 🟢, 🟡 o ⛔ en cada punto.
10. **Commits pequeños**, uno por bloque, en español y terminados con la línea
    de coautoría.
11. **Reglas nuevas del juego (fase 5)**: van detrás de una opción de
    «Reglas opcionales», **desactivada por defecto**. Así el juego de siempre
    no cambia hasta que el propietario las pruebe y las active.

Leyenda: ⬜ por hacer · 🟢 hecho · 🟡 a medias · ⛔ bloqueado (con motivo).
Entre paréntesis va el número original: 25 = checklist, F12 = idea futura.

---

## FASE 1 · Cartas por descubrir, sobres y editor de mazos (lo primero)

Decisiones del propietario del 23 de diciembre. El detalle está en
[CARTAS-POR-DESCUBRIR.md](CARTAS-POR-DESCUBRIR.md).

**Punto de partida**: en `Desktop\Cronicas-facciones\cronicasss` hay mucho
trabajo **sin commit**. Es un clon de este repositorio en el commit `98eb2cf`
con 1846 cambios y contiene:

- 524 cartas nuevas;
- 581 ilustraciones convertidas;
- las facciones Campeones del Alba y Proscritos del Grillete;
- sobres de facción, Esquirlas y forja de cartas;
- un editor de mazos.

**Se rescata, no se rehace.**

- 🟢 1.1 <!-- interno --> **Trabajo de `cronicasss`: YA ESTÁ TRAÍDO A ESTE PROYECTO (23 dic.).**
  Se copió tal cual, **sin commit**, a la copia de trabajo de este
  repositorio:
  - 85 archivos modificados;
  - 1761 archivos nuevos: ilustraciones en `public/assets/cards/art` y
    `art-full`, `public/assets/essences/`, escenarios y suelos de Alba y
    Grillete, `src/game/newPoolCards.ts`, `newPoolData.json`,
    `albaGrillete*.ts` y `src/battle/CombatVisualEffects.tsx`.
  - _commits por bloque, árbol limpio_

  Ya no hace falta volver a esa carpeta; el trabajo se sigue **aquí**.
  Comprobado al traerlo: `tsc` y `npm run lint` sin errores. Lo demás, sin comprobar.

  **Lo siguiente que hay que hacer, en orden:**
  1. `git status`: confirmar que no se cuela nada de lo que no se sube nunca
     (`assets-source/grab3d`, `tevy`, el fósil de Colosos, `tools/blender`).
  2. Pasar `npm run lint`, `npx vitest run` y `npm run build`, y arreglar lo
     que falle. Ojo con `ai-regression.test.ts.snap`: viene cambiado.
  3. Pasar la batería e2e completa (`E2E_PORT=4198 npx playwright test`), sin
     tocar `src` mientras corre. Arreglar lo que falle, sobre todo:
     - `records-and-decks`, `liga` y `esencia-estallido`, que vienen
       modificadas;
     - Galería, Álbum y Mazos.
  4. Revisar en el navegador:
     - Mazos: el editor, con sus pestañas Mazo y Catálogo;
     - Galería y Álbum: siluetas o bloqueo;
     - abrir un sobre de facción;
     - una partida con Campeones del Alba y otra con Proscritos del Grillete.
  5. Hacer commits por partes en español:
     - motor y cartas;
     - colección y sobres;
     - editor;
     - Alba y Grillete;
     - ilustraciones.
  6. Subir a `origin main` y comprobar que GitHub pasa y publica.
  7. Seguir con 1.2 en adelante. Parte de 1.3 a 1.9 ya viene hecha en este
     código: comprobar y completar, no rehacer.
  8. Anotar en el registro qué se comprobó y qué se arregló.

  **No subas nada desde `cronicasss`** (su remoto es `cronicas-nube`). Esa
  carpeta queda como copia de seguridad hasta que todo esté subido aquí.
- 🟢 1.2 **Las 524 cartas nuevas.**
  - Comprueba con las pruebas de comportamiento carta a carta que cada una
    hace lo que dice y cuesta lo que marca.
  - Los catálogos del escritorio avisan de que reglas y costes eran
    propuestas. Ajusta al motor lo que no funcione, sin inventar mecánicas
    copiadas.
  - Las ilustraciones originales están en
    `Desktop\Identidad-Facciones\primeras-facciones\*\ilustraciones`.
    **Corsarios solo tiene 8 imágenes para 26 cartas**: las que no tengan arte
    llevan una imagen provisional y se apuntan en una lista para el
    propietario.
  - _hecho el 23 dic.; 524 cartas en los datos, habilidades propias, pruebas y arte_
- 🟢 1.3 **Cartas bloqueadas.**
  - Cada facción empieza con las cartas de su mazo inicial.
  - **El resto de cartas de la facción, las de antes y las nuevas, queda
    bloqueado** hasta que salga en un sobre.
  - Lo que el jugador ya tenga en el Álbum cuenta como descubierto: nadie
    pierde nada.
  - _hecho el 23 dic._
- 🟢 1.4 **Sobres al terminar la partida.**
  - **Victoria: 2 sobres. Derrota: 1 sobre**, siempre, sin mínimo de turnos.
  - Son de la facción con la que se ha jugado.
  - `cronicasss` ya da 1 general + 1 de facción al ganar y 1 de facción al
    perder. Decide si el «general» pasa a ser de facción y apúntalo.
  - _hecho el 23 dic.; 2 sobres al ganar y 1 al perder. El «general» pasa a ser de facción. Abandonar no da sobre_
- 🟢 1.5 **Sobres de facción**: 5 cartas, de menos a más rara, con al menos
  una sin descubrir mientras quede alguna.
  - _hecho el 23 dic._
- 🟢 1.6 **Siluetas con «?»** en la Galería y el Álbum para las bloqueadas,
  con su rareza y número, y una barra de progreso por facción: «Forja · 12 de
  31».
  - _hecho el 23 dic._
- 🟢 1.7 **Esquirlas de Nexo** por cartas repetidas y forja de la carta que
  elijas. Ya están en `cronicasss`; se mantienen.
  - _hecho el 23 dic._
- 🟢 1.8 **Revelado a pantalla completa** al descubrir una carta.
  - _hecho el 23 dic._
- 🟢 1.9 **Editor de mazos** con las cartas descubiertas, respetando
  `validateDeck`. La IA sigue con sus mazos fijos.
  - _hecho el 23 dic._
- 🟢 1.10 Completar una facción da **un título y un marco de coleccionista**,
  solo en el retrato o el perfil, nunca en las cartas del tablero.
  - _hecho el 23 dic._
- 🟢 1.11 **Más formas de ganar sobres**:
  - reto del día;
  - logros de primera vez;
  - Liga: jornada ganada, 1 sobre; campeón de copa, 5 sobres.
  - _hecho el 23 dic.; cada premio se cobra una sola vez_
- 🟢 1.12 **Dos pueblos nuevos: Campeones del Alba y Proscritos del Grillete.** Rescatados de
  `cronicasss`.
  - Comprueba que siguen la regla de personajes inventados.
  - Comprueba que tienen escenario, comandante, mazo y que entran en la Liga.
  - _hecho el 23 dic.; mazo, comandante, escenario, suelo, medallón, marco y Liga; personajes inventados_
- 🟢 1.13 (F71–F80) **Mazos a tu medida**:
  - probar un mazo contra la IA con un clic;
  - favoritos y orden;
  - notas por mazo;
  - historial de cambios con resultados;
  - comparar dos cartas;
  - filtro «aún no jugadas»;
  - duplicar un mazo;
  - mazo aleatorio válido;
  - cartas favoritas;
  - exportar el mazo como imagen.
  - _hecho el 23 dic._

---

## FASE 2 · Inteligencia artificial

- 🟢 2.1 **IA más agresiva con el Nexo rival.** El análisis del 11 de
  diciembre ([ANALISIS-PARTIDAS-2026-12-11.md](ANALISIS-PARTIDAS-2026-12-11.md))
  vio que casi no lo ataca. Debe atacarlo cuando le compense de verdad.
  - _hecho el 23 dic.; «IA estratégica» (`src/game/aiStrategy.ts`)_
- 🟢 2.2 (25) Terminar el plan de asedio de Enanos y Centauros.
  - _hecho el 23 dic.; pesos de asedio por facción_
- 🟢 2.3 (26) Mejorar la IA de Goblins y Tercios.
  - _hecho el 23 dic.; planifican el turno entero. Pierden a menudo por mazo, no por IA: el equilibrio sigue aparcado_
- 🟢 2.4 (28) La IA farolea con la mano.
  - _hecho el 23 dic.; el gesto del rival no dice si es farol_
- 🟢 2.5 (30) La IA aprende del jugador. Datos locales, sin enviar nada.
  - _hecho el 23 dic.; solo en el navegador, se apaga y se borra en Ajustes_
- 🟢 2.6 (33) Dificultad dinámica **opcional**, desactivada por defecto.
  - _hecho el 23 dic.; apagada por defecto_
- 🟢 2.7 (36) Rival espejo con tu propio mazo.
  - _hecho el 23 dic._
- 🟢 2.8 (F1–F10) Mejoras de la IA:
  - no rematar a quien ya va a morir;
  - guardar una carta de respuesta;
  - proteger a su unidad más valiosa;
  - elegir entre atacar el Nexo o limpiar el tablero;
  - romper ruinas cuando le abren camino;
  - registro de las jugadas que la hicieron perder;
  - no repetir jugadas inútiles;
  - nivel «Maestro»;
  - prever tu Esencia del turno siguiente;
  - retirar a sus unidades heridas.
  - _hecho el 23 dic.; Maestro gana el 78,6 % contra el Maestro anterior y Difícil el 70,5 %_
- Comprobar con el banco de regresión de la IA (`ai-regression`) y con
  partidas simuladas. **No se cambian cartas para igualar porcentajes.**

---

## FASE 3 · Comodidad al jugar (F11–F23)

- 🟢 3.1 (F11) Botón para hacer de una vez los ataques que no tienen duda.
  - _hecho el 23 dic.; «N ataques claros»_
- 🟢 3.2 (F12) Pausa real contra la IA.
  - _hecho el 23 dic.; tecla P_
- 🟢 3.3 (F13) Reanudar en la animación donde se cerró el navegador.
  - _hecho el 23 dic._
- 🟢 3.4 (F14) Turnos que lleva cada unidad en mesa.
  - _hecho el 23 dic.; «T3 en mesa» en la ficha_
- 🟢 3.5 (F15) Cartas del rival ya vistas en la partida.
  - _hecho el 23 dic._
- 🟢 3.6 (F16) Resaltar las unidades afectadas al leer una carta.
  - _hecho el 23 dic.; se ensaya la jugada en el motor_
- 🟢 3.7 (F17) Cola de órdenes que se ejecuta con un botón.
  - _hecho el 23 dic.; «Planear», con ensayo sobre la mesa_
- 🟢 3.8 (F18) Recordatorio de los efectos del inicio del turno.
  - _hecho el 23 dic.; «Al ceder» y «Tu próximo turno»_
- 🟢 3.9 (F19) Centrar la cámara en la última acción del rival.
  - _hecho el 23 dic._
- 🟢 3.10 (F20) Tecla Tab para pasar a la siguiente unidad que puede actuar.
  - _hecho el 23 dic._
- 🟢 3.11 (F21) Objetivo automático cuando un hechizo solo tiene un blanco.
  - _hecho el 23 dic.; opción en Ajustes_
- 🟢 3.12 (F22) Daño total hecho este turno.
  - _hecho el 23 dic._
- 🟢 3.13 (F23) Exportar la crónica como texto.
  - _hecho el 23 dic._

---

## FASE 4 · Aprendizaje (F24–F29)

- 🟢 4.1 (F24) Pistas opcionales: «¿qué haría un experto?».
  - _hecho el 23 dic.; la bombilla nombra la jugada y el porqué_
- 🟢 4.2 (F25) Una partida de ejemplo grabada por facción.
  - _Página «Aprender»: partida de ejemplo de cada facción, comentada; se guarda la semilla y el motor la vuelve a jugar, así no caduca_
- 🟢 4.3 (F26) Cuestionario de palabras clave con recompensa cosmética.
  - _Cuestionario de 10 preguntas distintas cada vez; con 8 aciertos, título Erudito y marco Pergamino_
- 🟢 4.4 (F27) En el glosario, marcar los términos ya vistos.
  - _hecho el 23 dic._
- 🟢 4.5 (F28) «Explícame esta carta» en un minitablero.
  - _Botón «Cómo funciona» en la ficha de cualquier carta: el motor la juega en un minitablero (las 1.359 cartas)_
- 🟢 4.6 (F29) Tabla de combinaciones y contrarios entre palabras clave.
  - _hecho el 23 dic._

---

## FASE 5 · Reglas nuevas (opcionales, desactivadas por defecto)

Cada regla va en **Ajustes → Reglas opcionales**, con su prueba del motor, y
la IA tiene que saber jugar con ella. Con todas apagadas, el juego queda
exactamente como hoy.

- 🟢 5.1 (57) Iniciativa por velocidad.
- 🟢 5.2 (58) Zonas de control de la Guardia.
- 🟢 5.3 (59) Flanqueo.
- 🟢 5.4 (60) Altura con efecto en las reglas.
- 🟢 5.5 (61) Cartas de terreno.
- 🟢 5.6 (62) Guardar una Esencia sobrante.
- 🟢 5.7 (63) Fatiga al vaciar el mazo.
- 🟢 5.8 (64) Cartas de reacción.
- 🟢 5.9 (65) Regla ambiental distinta por partida.
- 🟢 5.10 (66) Victoria por controlar el centro.
- ⛔ 5.11 (177) Esquiva, si llega con alguna de estas reglas. Si no, se
  queda ⛔ explicando por qué.

---

**Hecho el 23 de diciembre de 2026 (Claude).** Trece reglas en Ajustes → Reglas
opcionales (`src/game/optionalRules.ts`), contando 6.2, 6.4 y 6.6. Solo en la
escaramuza. 5.11 no se hace: ninguna regla hace fallar un ataque, así que una
esquiva animada mentiría sobre lo que ha pasado.

## FASE 6 · Facciones y cartas

- 🟢 6.1 (46) Mazos híbridos: un pueblo aliado, hasta 12 cartas de acción y 10
  fuentes suyas. Manda la facción del comandante.
- 🟢 6.2 (47) Mejoras del comandante a elegir durante la partida.
- 🟢 6.3 (49) Una Leyenda por facción, elegida entre las míticas que ya
  existían (`src/game/legends.ts`), con su sala en el Álbum. Es solo un honor.
- 🟢 6.4 (51) Ventaja leve en el escenario propio. **Opcional**, como las
  reglas de la fase 5.
- 🟢 6.5 (53) Comandante alternativo con arte que ya existe: **Ghorza, Memoria de
  la Pila** (Orcos). Más **Saira, Flecha del Ocaso** (Centauros) y **Maera, la del
  Farol** (Corsarios). Son ya nueve facciones con dos líderes. ⛔ Las otras 19 no tienen retrato: a la lista de arte del propietario.
- 🟢 6.6 (54) Fuentes con un efecto menor.
- 🟢 6.7 (55) Láminas alternativas: 27 cartas con una segunda ilustración de los
  originales sin usar. Se descubren con Esquirlas en la ficha, se alternan y tienen
  sala en el Álbum (`src/presentation/artVariants.ts`).
- ⛔ 6.8 (251) Tablero ilustrado de Goblins: **se queda aparcado**. El propietario lo
  pausó el 29 de noviembre y los obstáculos y campos nuevos ya cubren lo que buscaba.
  Código e imagen se conservan; ninguna pantalla los carga.
- ⛔ 6.9 Comandantes con arte a 480 px: buscado en todas las carpetas y no hay
  versión mayor de Kaela, Oriel, Verdania, Asterin, Malachar ni Nyxaris. A la lista
  de arte que falta.

---

## FASE 7 · Progresión y extras

- 🟢 7.1 (110) Mapa del mundo del Nexo: es el Atlas, con caminos de luz desde el
  Nexo hasta cada pueblo con el que has ganado y la medalla de cada escenario.
- 🟢 7.2 (112) Cuatro dorsos, uno por estación (escarcha, brote, brasa y hoja). Se ven
  en tu mazo durante la batalla y en la ficha de carta.
- 🟢 7.3 (113) Narrador en texto: una frase al empezar y en los giros. Se apaga en
  Ajustes. Voz grabada: no hay audio libre adecuado; queda solo el texto.
- 🟢 7.4 (115) Tres misiones diarias, locales y sin castigo; dan Esquirlas y huellas.
- 🟢 7.5 (118) Taller de cartas, unido a la forja con Esquirlas. Es el mismo de la fase 1.
- 🟢 7.6 (119) 28 mazos temáticos, uno por facción, al llegar a Campeón con ella.
- 🟢 7.7 (120) Temporadas cosméticas por estación, con título, marco y dorso.
- 🟢 7.8 (123) Cada título cuenta su historia en el perfil del Álbum.
- 🟢 7.9 (F81–F86): desafío por escaramuza, medallas de bronce, plata y oro, laurel de
  rango en el retrato (nunca en las cartas), resumen de la semana, primera victoria por
  facción y tres frases por comandante que se abren al ganar con él.

---

## FASE 8 · Visual y audio

- 🟢 8.1 (97) Campos pulidos: revisados los 28 en captura; casillas con luz en el canto en vez de pintura
  plana, estandartes con la Esencia de cada facción, Caldera con basalto y resplandor de lava, humo con volutas.
- 🟢 8.2 (F30–F44) Un campo de batalla y unos menús más vivos, todas:
  - expresiones del comandante;
  - transición del menú a la batalla;
  - sombras de nubes;
  - hierba o niebla que se aparta;
  - antorchas;
  - animación de reposo por tipo de unidad;
  - rastro del color de la facción al seleccionar;
  - iconos animados;
  - fondo del menú según tu última facción;
  - pantalla de carga con arte y frase;
  - girar la carta en 3D;
  - animación de barajar;
  - mulligan con cartas que vuelan al mazo;
  - animación al subir de rango;
  - fondos de pantalla descargables.
- 🟡 8.3 (108) Cada facción tiene su motivo y cada escenario su ambiente, sintetizados. Música propia por facción: sigue con síntesis. Música grabada
  solo si aparece una con licencia libre adecuada; si no, se queda 🟡.
- 🟢 8.4 (F45–F52) Sonidos con intención, todas:
  - sonido por palabra clave;
  - grito por tipo de criatura;
  - sonido al pasar el ratón por la mano;
  - fundido de la música al entrar y salir de la batalla;
  - aviso al terminar el turno de la IA;
  - piso de la Torre superado (solo si la Torre sigue en el juego);
  - logro desbloqueado;
  - robo según la rareza.

---

## FASE 9 · Rendimiento y técnica

- ⬜ 9.1 (86) <!-- interno --> Instanciar losas y decoración. Solo si las capturas antes y
  después son idénticas; si cambia el aspecto, se deja ⛔.
- 🟢 9.2 (F53–F62) Más ligero y más fiable:
  - modo ahorro de batería;
  - medidor de memoria;
  - jugar sin conexión;
  - panoramas en varias resoluciones;
  - precarga del siguiente piso de la Torre (si existe);
  - informe de error descargable, sin enviar nada;
  - sombras más ligeras en calidad media y baja;
  - miniaturas ligeras;
  - precarga de Mazos y Galería;
  - aviso si no hay WebGL.

---

## FASE 10 · Accesibilidad (F63–F70)

- 🟢 10.1 Tamaño de texto configurable.
- 🟢 10.2 Rótulos para los sonidos.
- 🟢 10.3 Modo para zurdos.
- 🟢 10.4 Cursor grande.
- 🟢 10.5 Alto contraste en toda la interfaz.
- 🟢 10.6 Sensibilidad de la cámara.
- 🟢 10.7 Invertir el giro de la cámara.
- 🟢 10.8 Tiempo de las ayudas emergentes.

---

## FASE 11 · Calidad y entrega

- 🟢 11.1 (F92–F99) Calidad que se comprueba sola:
  - prueba de una partida completa contra la IA (hecha: `e2e/partida-completa.spec.ts`);
  - capturas de referencia por escenario (**hecho el 25 dic.**: 28 fotos a hora fija, `e2e/escenarios-referencia.spec.ts`);
  - versión visible en Ajustes;
  - prueba de accesibilidad;
  - ⛔ prueba en un móvil lento simulado: el juego es solo para PC (propietario, 23 dic.);
  - reproducir una partida desde su registro;
  - revisión de erratas;
  - página de licencias automática.
- 🟢 11.2 (142) <!-- interno --> Una rama y un PR por bloque, si ayuda al trabajo sin parar. Si
  solo estorba, se queda en `main` y se apunta.
  **Resuelto: se trabaja en `main`; solo Codex usa rama aparte, `codex/arte-y-escenarios`.**
- 🟢 11.3 (149) Hoja de ruta dentro del juego. Una página generada a
  partir de este plan.

---

## FASE 12 · Final

- ⛔ 12.1 (150) Instalador de escritorio: **aparcado por el propietario** hasta
  que el juego esté definitivo (23 dic.). No proponerlo antes.
- ⛔ 12.2 (F100) Traducción al inglés: **descartada por el propietario** (25 dic.).
  El juego y todo el trabajo son en español. No proponerla.

---

## FASE 13 · Partidas justas y sin tirones de suerte (lo primero de lo nuevo)

> Pedido del propietario el 24 de diciembre: «debe haber un gran equilibrio para que se note la
> estrategia del jugador» y «que no te quedes sin cartas». Esta fase va **antes** que las
> ideas G. Se mide con partidas simuladas y se corrige lo que decida la suerte por el jugador.

- 🟢 13.1 Ventaja de empezar: los dos asientos con las mismas opciones de ganar.
  Hecho: quien juega segundo tiene 1 Esencia más en sus 4 primeros turnos. Abrir ganaba 60–64 %; ahora 49–54 %.
- 🟢 13.2 Cartas útiles para los dos: turnos en blanco, y diferencia de cartas entre un bando y el otro.
- 🟢 13.3 Partidas que se deciden jugando: que ir perdiendo tenga remedio y ganar no sea una bola de nieve.
- 🟢 13.4 Pueblos descolgados: revisar los que ganan mucho más o mucho menos que el resto, primero por fallos y textos y después por cifras.
  Hecho dos veces: el 24 de diciembre y, con la mano de cinco, el 26: 27 de 28 pueblos ganan entre el 40 y el 60 % (de 38 a 60;
  antes, de 19 a 81). Cambian 22 mazos y más de veinte líderes, sin abaratar criaturas. Volver a medir cuando se añadan cartas.
- 🟢 13.5 Pensar tiene premio: comprobar que quien juega mejor gana casi siempre, con cualquier pueblo. **Medido el 24 de diciembre**: Difícil gana a Normal 2 de cada 3 y Normal a Fácil, 9 de cada 10; la IA normal es nueva.

---

## FASE 14 · Mejor con tu amigo

- 🟢 14.1 (G1) **Tus mazos en red**, los propios y los híbridos.
- 🟢 14.2 (G7) **Aviso de «te toca»** si estás en otra ventana.
- 🟢 14.3 (G2) **Marcador entre los dos**: cuántas lleva ganadas cada uno.
- 🟢 14.4 (G6) **Cara a cara antes de empezar**, con título, rango y dorso de cada jugador.
- 🟢 14.5 (G3) **Serie al mejor de tres** sin salir de la sala.
- 🟢 14.6 (G4) **Escenario a medias**: proponer uno y vetar otro.
- 🟢 14.7 (G5) **Reglas opcionales acordadas** por los dos en la sala.
- 🟢 14.8 (G8) **Mandar la partida** en un archivo para verla como repetición.

---

## FASE 15 · Entender y decidir mejor

- 🟢 15.1 (G44) **Copia de seguridad** de todo tu progreso en un archivo.
- 🟢 15.2 (G17) **¿Quién llega aquí?**: qué unidades tuyas alcanzan una casilla o un enemigo.
- 🟢 15.3 (G18) **Efectos en marcha** de los dos bandos y cuándo se acaban.
- 🟢 15.4 (G19) **Quién ayuda a quién**: hilos de luz entre las unidades que se dan fuerza.
- 🟢 15.5 (G23) **Ajustes sin salir** de la batalla.
- 🟢 15.6 (G22) **¿Qué venía después?**: las cinco cartas siguientes de cada mazo al terminar.
- 🟢 15.7 (G20) **Volver a intentarlo** desde el turno que elijas, contra la IA y sin premios.
- 🟢 15.8 (G21) **Los tres momentos de la partida** y qué otra cosa se podía hacer.
- 🟢 15.9 (G46) **Botón «Esto está mal»** que guarda la posición exacta.
- 🟢 15.10 (G47) **Notas de juego** sobre las cartas mientras juegas.

---

## FASE 16 · Mazos y colección con más miga

- 🟢 16.1 (G11) **Las cuentas del mazo**: con qué empiezas y cuándo ves cada carta.
- 🟢 16.2 (G12) **Puntos flacos del mazo**, con un consejo claro.
- 🟢 16.3 (G13) **Termínamelo**: completar un mazo empezado con tus cartas.
- 🟢 16.4 (G45) **Tú contra cada pueblo**: tu tanteo y un consejo para los difíciles.
- 🟢 16.5 (G9) **Cuaderno de combinaciones** que se descubren jugando.
- 🟢 16.6 (G10) **Lista de deseos** de tres cartas.
- 🟢 16.7 (G15) **Sobre a elegir** cada diez.
- 🟢 16.8 (G14) **Tu vitrina** en la portada del Álbum.
- 🟢 16.9 (G16) **Diario de hallazgos** de cada carta.

---

## FASE 17 · Rivales con memoria y un mundo que contar

- 🟢 17.1 (G24) **Un rival que se acuerda de ti.**
- 🟢 17.2 (G25) **Tu némesis**, con su propia escena al vencerla.
- 🟢 17.3 (G26) **Rival tapado** hasta su primera carta.
- 🟢 17.4 (G27) **Manías de cada comandante** que se pueden descubrir.
- 🟢 17.5 (G28) **El libro de cada pueblo**, cuatro páginas ilustradas.
- 🟢 17.6 (G29) **Mapa de alianzas y odios.**
- 🟢 17.7 (G30) **Bestiario a escala.**
- 🟢 17.8 (G31) **Cartas de tu comandante** en los momentos señalados.
- 🟢 17.9 (G32) **Personajes que se conocen** y se hablan al enfrentarse.
- 🟢 17.10 (G33) **La carta del día** en Inicio.
- 🟢 17.11 (G34) **Fiestas del calendario.**

---

## FASE 18 · Más imagen y más sonido

- 🟢 18.1 (G39) **Vídeo de tu mejor jugada** para mandarlo.
- 🟢 18.2 (G35) **Un final para cada forma de ganar.**
- 🟢 18.3 (G38) **Estructuras con vida**: luces, humo y banderas.
- 🟢 18.4 (G36) **Tu estandarte** junto al Nexo.
- 🟢 18.5 (G37) **La hora de verdad** en el tablero.
- 🟢 18.6 (G40) **La llamada de cada comandante.**
- 🟢 18.7 (G41) **Ambientes para escuchar** sin jugar.
- 🟢 18.8 (G42) **Sonido de noche.**
- 🟢 18.9 (G43) **Cursor de tu pueblo.**

---

## FASE 19 · Comodidad de casa

- 🟢 19.1 (G50) **Lo nuevo desde tu última partida.**
- 🟢 19.2 (G48) **Varios jugadores en el mismo PC.**
- 🟢 19.3 (G49) **Mando de consola.**

---

## AL TERMINAR · Lo que solo puede hacer el propietario

Hay que dejárselo en una lista clara al final:

- (40) Jugar con las facciones nuevas.
- (42) Revisar costes y textos tras jugar.
- (96) Una partida larga.
- (101) Aprobar el suelo de Colosos.
- (104) Revisar el audio jugando.
- Probar y, si le gustan, activar las reglas opcionales de la fase 5.
- El arte que falte: Corsarios y los comandantes a baja resolución.
- El tráiler: los vídeos los genera él con el guion de su escritorio.

---

## APARCADO o DESCARTADO · No tocar

- **Multijugador**: volvió el 23 de diciembre con servidor nuevo y se sigue mejorando (fase 14).
  De la lista vieja quedan sin pedir F87 (reacciones rápidas), F88 (espectador por enlace), F89
  (rivales recientes), F90 («Buena partida») y F91 (aviso al cerrar en mitad de una partida).
- (39) **Equilibrio de facciones**: estuvo aparcado del 9 al 24 de diciembre. El propietario lo
  retoma el 24 («debe haber un gran equilibrio»): es la fase 13.
- **Facción Enjambre**: descartada el 23 de diciembre.
- **Modos de juego descartados**: cooperativo, oleadas, rompecabezas, tres
  bandos, caos, carta heredada, contrarreloj, batalla de comandantes, editor
  de escenarios, laboratorio y campañas. Solo queda la Liga.
- **Descartadas tras medir**: 35, 87, 88 y 89.
- **Imposibles en el motor actual**:
  - V18, teletransporte;
  - V45, contrahechizos.

  Se retoman solo si las fases 5 y 6 traen esas mecánicas.
- **V54 y V55**: se parecen al mapa de peligro que el propietario pidió
  quitar. No se hacen.
- **V59 y V62**: cuestan mucho rendimiento. No se hacen.
- **Archivos locales de obstáculos 3D** (`assets-source/grab3d`, `tevy`, el
  fósil de Colosos y los scripts de Blender): no se suben ni se borran.

---

## Recuento

**Unos 150 puntos en las 12 primeras fases y 55 más en las fases 13 a 19 (24 de diciembre).** Por orden de importancia para el
propietario:

1. Cartas por descubrir, sobres y editor.
2. La IA.
3. Comodidad y aprendizaje.
4. Contenido y progresión.
5. Aspecto y sonido.
6. Técnica y entrega.

## AÑADIDO por el propietario el 23 de diciembre de 2026 (va antes que las fases 6 a 12)

- ⛔ A.1 Versión móvil: olvidada para siempre. El juego es solo para PC.
- 🟢 A.2 Vídeo de presentación rehecho desde cero: las figuras de las cartas
  se mueven, luchan y salen de sus cartas; música nueva. 95 segundos.
- 🟢 A.3 Obstáculos rehechos: 56 modelos propios, ruina y cobertura para cada
  uno de los 28 escenarios (ver OBSTACULOS-3D.md).
- 🟢 A.4 HECHO: 28 escenas, una por facción. Al descubrir una carta en un sobre, las rayas del fondo no le gustan:
  hace falta algo mucho más espectacular, y que cada facción tenga el suyo.
- 🟢 A.5 (hecho con los nueve vídeos del propietario, 96 s) El vídeo se movía «raro»: rehacerlo sin doblar las figuras, a nivel
  profesional y sin ningún coste para el propietario.
- 🟢 A.6 HECHO (portada con pintura viva y puertas; Jugar, Torre, Liga, Aprender y Atlas rehechos): Portada y modos de juego: rehacer la pantalla de inicio donde se eligen
  los modos y repasar por dentro cada uno, pulidos y mucho más épicos.
- 🟢 A.7 HECHO: la ficha de carta ampliada es una vitrina en el mundo de su facción
  (marco, peana, medallones y pergamino propios), y el coste impreso ya es el real.
