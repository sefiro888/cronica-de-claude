# Encargo de arte: Genios, «La Corte de las Lámparas»

Para Codex, ChatGPT o Gemini. **Haz solo arte**: Claude programa reglas, cartas y conexiones.
Se hace entero, bloque a bloque, sin parar a preguntar.

## Entrega

Todo en `C:\Users\sefir\Desktop\Cronicas-Nexo-copia-2026-12-08\buzon\arte\genios\`, en PNG,
con el nombre exacto que se indica (minúsculas, guiones, sin acentos ni números).

- No toques `src/`, `public/` ni las pruebas. No hagas commit ni `git push`.
- Al terminar, deja en esa carpeta `ENTREGA.md`: qué está hecho, qué falta y con qué herramienta.
- Arte original: nada de personajes, marcas ni diseños de películas o juegos. En particular,
  **nada de genio azul simpático** ni alfombras con cara.
- Si tienes que elegir generador, ChatGPT: en las pruebas anteriores Gemini tendía al gris,
  repetía composición e ignoraba el encuadre.

## Instrucción permanente (pégala al empezar)

> Ilustración de fantasía pintada, muy detallada y con energía, para un juego de cartas. Corte de
> genios inspirada en los cuentos de Las mil y una noches: palacios flotantes de noche, patios con
> agua, cúpulas de azulejo, latón labrado, sedas y humo que toma forma. Base: turquesa profundo y
> añil. Luz: nace de lámparas y de fuego sin humo, color verde azulado y magenta. Sombras violetas,
> nunca grises. Acento: oro viejo. Siempre algo en el aire: volutas, chispas, pétalos. Tono:
> maravilla elegante y un punto de trampa; **no** cómico. Sin texto, firma ni marco.

Que **no** salga color arena: el desierto y la piedra ocre son de Duna.
**Truco propio:** en cada lámina, algún reflejo muestra el precio del deseo (algo que falta).

## Bloque 1 · Cartas y comandantes

PNG vertical 1024 × 1536. **Cara, manos y foco dentro del cuadrado central** (1024 × 1024 de en
medio); arriba y abajo solo ambiente. Alterna encuadres (desde abajo, primerísimo plano, multitud,
paisaje sin figuras, instante de acción) y lugares.

### Comandantes
| Archivo | Qué se ve |
| --- | --- |
| `la-guardiana-de-la-lampara` | mujer serena con una lámpara apagada entre las manos, sombra gigante detrás |
| `el-visir-del-trato` | visir sonriente que ofrece un contrato mientras esconde otro |

### Fuente
| Archivo | Qué se ve |
| --- | --- |
| `fuente-genios` | surtidor del que mana luz turquesa en un patio de azulejos, sin figuras |

### Unidades
| Archivo | Qué se ve |
| --- | --- |
| `aprendiz-de-la-lampara` | chiquilla frotando una lámpara que la supera en tamaño |
| `djinn-de-las-brisas` | genio ligero hecho de viento y sedas |
| `marid-de-las-cisternas` | genio de agua surgiendo de una cisterna |
| `ifrit-encadenado` | coloso de fuego con grilletes de latón (espectáculo) |
| `guardia-de-laton` | autómata de latón con alfanje |
| `ladrona-de-deseos` | ladrona descolgándose con tres lámparas al cinto |
| `mercader-de-lamparas` | puesto abarrotado de lámparas en un zoco nocturno |
| `escriba-de-clausulas` | escriba con un pergamino que cae por la escalera |
| `bailarina-de-humo` | bailarina cuyas piernas son humo |
| `halcon-de-fuego` | halcón en llamas verdes sobre las cúpulas |
| `serpiente-del-cofre` | cobra enorme saliendo de un arcón de joyas |
| `sultana-sin-sombra` | sultana en su trono, sin sombra |
| `elefante-de-los-mil-farolillos` | elefante ceremonial cubierto de farolillos |
| `ave-roc` | ave gigantesca con un barco en las garras (espectáculo) |
| `genio-de-las-nueve-puertas` | genio inmenso cuyo cuerpo abre puertas a otros lugares (espectáculo) |

### Hechizos
| Archivo | Qué se ve |
| --- | --- |
| `deseo-de-arena` | remolino de arena azul que sirve de escudo y de golpe |
| `deseo-de-oro` | lluvia de monedas que al fondo se vuelven hojas |
| `deseo-de-vida` | flor que abre en una mano mientras otra se marchita |
| `deseo-de-poder` | un brazo que crece envuelto en fuego magenta |
| `letra-pequena` | macro de un contrato y una lupa que revela otra frase |
| `de-vuelta-a-la-lampara` | un guerrero aspirado por el pitorro |
| `espejismo` | patio duplicado que no coincide con su reflejo |
| `tres-golpes-a-la-lampara` | tres ecos de una mano sobre la misma lámpara |

### Estructuras (sin figuras protagonistas)
| Archivo | Qué se ve |
| --- | --- |
| `lampara-antigua` | lámpara sobre un pedestal en una sala oscura |
| `palacio-flotante` | palacio suspendido sobre nubes |
| `zoco-de-medianoche` | calle de puestos con toldos y faroles |
| `biblioteca-de-contratos` | estanterías de rollos sellados hasta perderse |
| `puerta-de-los-siete-sellos` | puerta de latón con siete sellos gigantes |
| `jardin-suspendido` | terrazas con agua que cae al vacío |
| `trono-de-humo` | trono vacío que el humo sostiene |

## Bloque 2 · Marco de carta: `marco-genios.png`

PNG 1024 × 1536 con transparencia **solo fuera de las esquinas**. Visto de frente, recto, sin
perspectiva. Latón labrado, azulejo turquesa y una lámpara pequeña abajo. Sin texto ni números.
Modelo de disposición: `public/assets/cards/frames/alba-v1.webp`. Respeta estos huecos (píxeles
desde arriba a la izquierda), que el juego ya sabe leer:

| Hueco | Posición |
| --- | --- |
| Ventana de la ilustración (negro liso) | x 74–950, y 217–851 |
| Banda del nombre (oscura y lisa) | x 215–952, centro y 134 |
| Medallón de coste (vacío) | círculo en 123, 134, unos 200 de ancho |
| Cinta del tipo | x 133–891, centro y 914 |
| Caja de texto (pergamino claro y liso) | x 123–901, y 1011–1272 |
| Medallones de Ataque y Vida (vacíos) | círculos en 128, 1398 y 896, 1398 |

## Bloque 3 · Identidad

| Archivo | Tamaño | Qué es |
| --- | --- | --- |
| `esencia-genios.png` | 1120 × 1120 | medallón redondo en relieve: lámpara y llama, igual de estilo que `public/assets/essences/grande/alba.webp` |
| `emblema-genios.png` | 600 × 600, fondo transparente | silueta simple que se lea a 30 px, como `public/assets/factions/sigil-alba.webp` |
| `territorio-genios.png` | 1296 × 960 | los palacios flotantes vistos desde lo alto, para el mapa |

## Bloque 4 · Escenario y suelo

| Archivo | Tamaño | Qué es |
| --- | --- | --- |
| `corte-de-las-lamparas-vista-v1.png` | 1536 × 1024 | fondo de la batalla: patio de palacio de noche, sin figuras ni tablero. La cámara mira muy desde arriba: poco cielo, el interés en la franja central y los lados; el centro, tranquilo |
| `suelo-genios-v1.png` | 1024 × 1024 | textura que se repite sin costuras, vista cenital: azulejo turquesa y latón; sin sombras marcadas ni objetos grandes |

## Bloque 5 · Modelos 3D (solo si puedes usar Blender)

Hechos por ti desde cero con un guion, sin descargar nada. En `.glb`, menos de 1 MB cada uno,
con el guion guardado al lado.

- `nexo-genios.glb`: gran lámpara sobre pedestal (mira `public/assets/nexus/alba.glb`).
- `corte-de-las-lamparas-cobertura.glb` y `corte-de-las-lamparas-ruina.glb`: un montón de tinajas y
  cojines que cubre una casilla, y su versión rota (mira `public/assets/obstacles/ciudadela-alba-*.glb`).

Si no puedes, dilo en `ENTREGA.md` y sigue: no bloquea lo demás.

## Lista para comprobar

2 comandantes + 1 fuente + 15 unidades + 8 hechizos + 7 estructuras = **33 láminas**,
más marco, Esencia, emblema, territorio, escenario y suelo = **6 piezas**, más 3 modelos opcionales.
