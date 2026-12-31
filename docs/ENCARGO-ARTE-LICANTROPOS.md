# Encargo de arte: Licántropos, «La Manada de la Luna»

Para Codex, ChatGPT o Gemini. **Haz solo arte**: Claude programa reglas, cartas y conexiones.
Se hace entero, bloque a bloque, sin parar a preguntar.

## Entrega

Todo en `C:\Users\sefir\Desktop\Cronicas-Nexo-copia-2026-12-08\buzon\arte\licantropos\`, en PNG,
con el nombre exacto que se indica (minúsculas, guiones, sin acentos ni números).

- No toques `src/`, `public/` ni las pruebas. No hagas commit ni `git push`.
- Al terminar, deja en esa carpeta `ENTREGA.md`: qué está hecho, qué falta y con qué herramienta.
- Arte original: nada de personajes, marcas ni diseños de películas o juegos.
- Si tienes que elegir generador, ChatGPT: en las pruebas anteriores Gemini tendía al gris,
  repetía composición e ignoraba el encuadre.

## Instrucción permanente (pégala al empezar)

> Ilustración de fantasía pintada, muy detallada y con energía, para un juego de cartas. Pueblo de
> licántropos de un valle de montaña en otoño: aldea de piedra y madera, bosque de abedules, pieles,
> lana, hierro viejo y amuletos de plata. Base: azul noche profundo. Luz: luna plateada fría contra
> ventanas y hogueras ámbar. Sombras azul y violeta, nunca grises. Acento: ojos dorados. Siempre
> algo en el aire: niebla baja, hojas, vaho. Tono: salvaje, familiar y misterioso; **no** sangriento
> ni de terror. Sin texto, firma ni marco.

Que no parezca Fímbul (nórdicos y nieve) ni los lobos de Naturaleza (verde y de día).
**Truco propio:** la sombra de cada persona ya tiene forma de lobo.

## Bloque 1 · Cartas y comandantes

PNG vertical 1024 × 1536. **Cara, manos y foco dentro del cuadrado central** (1024 × 1024 de en
medio); arriba y abajo solo ambiente. Alterna encuadres (desde abajo, primerísimo plano, multitud,
paisaje sin figuras, instante de acción) y lugares (interior, bosque, río, tejados, cueva).

Las unidades llevan **dos láminas**: `<nombre>.png` (persona) y `<nombre>-bestia.png` (la misma,
transformada: mismo lugar, misma ropa rota, algún rasgo que la identifique).

### Comandantes
| Archivo | Qué se ve |
| --- | --- |
| `la-vieja-alfa` | anciana de trenzas blancas, manto de pieles y bastón, la manada detrás |
| `el-cazador-mordido` | cazador con ballesta que se mira la mano vendada, medio rostro ya de lobo |

### Fuente
| Archivo | Qué se ve |
| --- | --- |
| `fuente-licantropos` | poza de montaña que refleja una luna enorme, sin figuras |

### Unidades (con versión `-bestia`)
| Archivo | Qué se ve |
| --- | --- |
| `cachorro-del-valle` | niño descalzo jugando con un palo / lobezno torpe |
| `pastora-del-valle` | pastora con cayado entre ovejas / loba enorme que las protege |
| `herrero-insomne` | herrero de noche ante la fragua / bestia que dobla el hierro |
| `lenadora-de-abedules` | leñadora con hacha al hombro |
| `mensajero-descalzo` | muchacho corriendo por los tejados |
| `curandera-de-raices` | mujer moliendo hierbas en su cabaña |
| `tejedora-de-capas` | tejedora con ruecas y lana |
| `vigia-del-campanario` | vigía con farol en lo alto del campanario |
| `trampero-arrepentido` | trampero abriendo su propio cepo |
| `molinero-del-rio` | molinero enorme cargando sacos junto a la rueda |
| `gemelas-del-umbral` | dos hermanas espalda contra espalda en una puerta |
| `novicio-de-la-campana` | monje joven que se encadena a una columna |
| `matriarca-del-clan` | madre de mesa larga rodeada de los suyos |
| `errante-sin-manada` | forastero solo en un camino de niebla |
| `lobo-blanco-ancestral` | anciano casi ciego / lobo blanco colosal entre los árboles (espectáculo) |

### Hechizos
| Archivo | Qué se ve |
| --- | --- |
| `aullido` | una garganta que aúlla y el vaho dibuja la luna |
| `luna-adelantada` | la luna subiendo de golpe detrás de la sierra |
| `eclipse-de-calma` | luna tapada; una bestia vuelve a ser persona, abrazada |
| `olor-a-rastro` | huellas que brillan vistas desde el suelo |
| `salto-de-la-manada` | varias bestias saltando un barranco |
| `plata-fria` | bala y amuleto de plata sobre una mesa |
| `fiebre-de-luna` | alguien en la cama mientras le cambian las manos |
| `gran-caceria` | la manada entera cruzando el valle, vista desde arriba |

### Estructuras (sin figuras protagonistas)
| Archivo | Qué se ve |
| --- | --- |
| `claro-del-bosque` | claro circular donde siempre da la luna |
| `menhir-lunar` | piedra alta con las fases grabadas |
| `hoguera-del-clan` | gran hoguera con bancos vacíos |
| `madriguera-honda` | cueva acogedora bajo las raíces |
| `campana-de-plata` | campana colgada de un árbol muerto |
| `casa-de-las-cadenas` | sótano con argollas rotas |
| `empalizada-del-valle` | empalizada con farolillos |

## Bloque 2 · Marco de carta: `marco-licantropos.png`

PNG 1024 × 1536 con transparencia **solo fuera de las esquinas**. Visto de frente, recto, sin
perspectiva. Madera oscura, hierro forjado, filetes de plata y una luna pequeña abajo. Sin texto
ni números. Modelo de disposición: `public/assets/cards/frames/alba-v1.webp`. Respeta estos huecos
(píxeles desde arriba a la izquierda), que el juego ya sabe leer:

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
| `esencia-licantropos.png` | 1120 × 1120 | medallón redondo en relieve: lobo y luna, igual de estilo que `public/assets/essences/grande/alba.webp` |
| `emblema-licantropos.png` | 600 × 600, fondo transparente | silueta simple que se lea a 30 px, como `public/assets/factions/sigil-alba.webp` |
| `territorio-licantropos.png` | 1296 × 960 | el valle visto desde lo alto, para el mapa |

## Bloque 4 · Escenario y suelo

| Archivo | Tamaño | Qué es |
| --- | --- | --- |
| `claro-de-la-luna-vista-v1.png` | 1536 × 1024 | fondo de la batalla: aldea y bosque bajo la luna, sin figuras ni tablero. La cámara mira muy desde arriba: poco cielo, el interés en la franja central y los lados; el centro, tranquilo |
| `suelo-licantropos-v1.png` | 1024 × 1024 | textura que se repite sin costuras, vista cenital: tierra, hojas y losas; sin sombras marcadas ni objetos grandes |

## Bloque 5 · Modelos 3D (solo si puedes usar Blender)

Hechos por ti desde cero con un guion, sin descargar nada. En `.glb`, menos de 1 MB cada uno,
con el guion guardado al lado.

- `nexo-licantropos.glb`: menhir con una luna de plata (mira `public/assets/nexus/alba.glb`).
- `claro-de-la-luna-cobertura.glb` y `claro-de-la-luna-ruina.glb`: un tocón con rocas que cubre una
  casilla, y su versión rota (mira `public/assets/obstacles/ciudadela-alba-*.glb`).

Si no puedes, dilo en `ENTREGA.md` y sigue: no bloquea lo demás.

## Lista para comprobar

2 comandantes + 1 fuente + 15 unidades + 15 bestias + 8 hechizos + 7 estructuras = **48 láminas**,
más marco, Esencia, emblema, territorio, escenario y suelo = **6 piezas**, más 3 modelos opcionales.
