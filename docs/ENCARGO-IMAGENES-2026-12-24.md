# Encargo de imágenes (24 de diciembre de 2026)

Decisión del propietario: **las imágenes las hace Codex y los vídeos Gemini**. Claude
programa, prueba y coloca lo que llegue. Este encargo se suma al que ya tiene Codex
en su rama; se hace cuando termine lo que está haciendo.

## Para pegar en Codex

> Lee `docs/ENCARGO-IMAGENES-2026-12-24.md` del proyecto principal y haz los bloques en
> orden, en tu rama. No toques `src`. Al terminar cada bloque, apúntalo en
> `docs/REGISTRO-CODEX.md` y sigue con el siguiente sin preguntar.

## Bloque 1 · Bestiario a escala (22 imágenes)

Una pantalla del Atlas pone a las criaturas en fila sobre la misma línea de suelo, de
menor a mayor, al lado de una persona. Los recortes de las cartas no sirven: salen
cortadas por los bordes y con restos del fondo. Hacen falta láminas nuevas.

**Cómo tiene que ser cada una, sin excepción:**

- Una sola criatura, **de cuerpo entero**: cabeza, patas, alas, cola y armas dentro de la
  imagen, con un margen libre del 6 % por cada lado.
- **Fondo transparente de verdad** (PNG con canal alfa). Si la herramienta no lo da,
  fondo liso de un color que la criatura no tenga y se recorta después sin halo.
- Sin suelo, sombra, humo suelto, marco, texto ni firma. Los pies apoyan en una misma
  horizontal, cerca del borde de abajo.
- Cámara a la altura del lomo, sin deformación de gran angular. Todas miran hacia la **derecha**.
- Luz de tarde desde arriba a la izquierda, igual en las 22, para que parezcan de la misma lámina.
- Pintura de fantasía con el detalle de las cartas actuales. Mira la carta de cada una
  (`public/assets/cards/art-full/<id>.webp`, o `art/<id>.webp`) y respeta sus colores y rasgos.
- Diseños propios: nada que recuerde a una película, juego o marca.
- Lado mayor de 1600 px o más.

**Entrega:** maestro PNG en `docs/arte-conceptual/bestiario/<id>.png` y WebP con alfa,
lado mayor de 1000 px y calidad 86, en `public/assets/bestiario/<id>.webp` (sustituye al que hay).
Una hoja con las 22 sobre fondo claro y sobre fondo oscuro, para ver si hay halos.

| Archivo | Pueblo | Tamaño que representa | Postura |
| --- | --- | --- | --- |
| `coselete` | Persona de medida | 1,78 metros | soldado con coselete y pica corta, de pie, relajado, de frente tres cuartos |
| `colibri-del-sur` | Sol | 11 centímetros | colibrí de plumas esmeralda y oro suspendido en el aire, de perfil, alas abiertas del todo, pico y cola enteros |
| `lanzabombas` | Goblins | 1,15 metros | goblin menudo de pie, de cuerpo entero, con una bomba redonda de mecha encendida en alto y la otra mano en el cinturón |
| `leon-de-piel-de-hierro` | Bestiario | 2,30 metros de alto | león macho cuya piel son placas de hierro remachadas, andando de perfil, las cuatro patas en el suelo, melena de virutas de metal |
| `centauros-veterano-del-alba` | Centauros | 2,75 metros | centauro viejo de barba gris con lanza y capa corta, de perfil tres cuartos, los cuatro cascos en el suelo |
| `qilin-de-buen-augurio` | Jade | 3,10 metros | qilin de escamas de jade, cuerpo de ciervo y crin de nubes, andando de perfil sin doblar la hierba |
| `oso-otso` | Kalevala | 3,60 metros de pie | oso enorme levantado sobre las patas traseras, pelaje oscuro con runas finlandesas de luz ámbar, brazos separados del cuerpo |
| `quimera-de-licia` | Olimpo | 3,90 metros | quimera con cabeza de león, cabeza de cabra en el lomo y cola de serpiente, de perfil, las tres cabezas enteras y separadas |
| `pegaso-de-corinto` | Olimpo | 4,40 metros con las alas abiertas | caballo alado blanco en vuelo bajo, de perfil, las dos alas abiertas y completas, crin y cola enteras |
| `tiranosaurio-rex-el-ultimo-rey` | Colosos | 4,80 metros hasta el lomo | tiranosaurio de lomo ámbar rugiendo, de perfil, cola entera y horizontal, las dos patas en el suelo |
| `ariete-volcanico` | Furia | 5,40 metros | máquina de asedio viva: ariete de roca y hierro al rojo sobre cuatro patas de basalto, de perfil |
| `lobo-de-fenrir` | Fimbul | 6,60 metros hasta la cruz | lobo gigante gris azulado con una cadena rota al cuello, de perfil, andando, patas y cola enteras |
| `toro-de-las-columnas` | Minotauros | 7,80 metros hasta los cuernos | toro gigantesco de cuernos de mármol tallado, de perfil, piedra incrustada en los hombros, las cuatro patas en el suelo |
| `titan-de-cuerda` | Forja | 9,50 metros con la llave | autómata gigante de latón y madera con una llave de cuerda en la espalda, de pie, de frente tres cuartos, llave entera |
| `escorpion-de-basalto` | Duna | 12 metros con la cola en alto | escorpión de basalto con grietas de arena brillante, tres cuartos, pinzas y las ocho patas visibles, cola en alto entera |
| `ancestro-del-bosque` | Naturaleza | 16 metros con la copa | árbol antiguo que camina, tronco con rostro, brazos de rama, raíces como pies apoyadas en el suelo y copa entera |
| `monolito-viviente` | Sol | 21 metros | coloso de bloques de piedra labrada con glifos solares inventados, de pie, de frente tres cuartos, brazos separados |
| `dragon-escarcha` | Arcano | 34 metros de ala a ala | dragón de hielo volando, de perfil tres cuartos, las dos alas abiertas y enteras, cola completa, aliento helado corto |
| `gigante-magma` | Furia | 36 metros | gigante de roca negra y lava andando, de cuerpo entero, cabeza y pies dentro de la imagen, un brazo adelantado |
| `behemot` | Bestiario | 48 metros hasta el lomo | cuadrúpedo colosal con un bosque en la espalda, de perfil, las cuatro patas en el suelo |
| `leviatan-abismal` | Vacío | 110 metros de largo | serpiente marina gigantesca de escamas violetas, de perfil, cuerpo en tres ondas y entero de la cabeza a la aleta de la cola |
| `aspidoquelone` | Bestiario | 220 metros de orilla a orilla | tortuga marina inmensa cuyo caparazón es una isla con una casita y árboles, de perfil, cabeza y aletas visibles, sin mar pintado |

## Bloque 2 · Encuadre de las fundadoras

Las 69 ilustraciones nuevas son muy buenas, pero el recorte cuadrado se hace por el
centro y en varias deja la cabeza fuera. En la mesa se ve el cuadrado, así que importa.
Volver a recortar desde la lámina grande, sin generar nada, subiendo el encuadre:
`driada-manantial`, `tejedora-escarcha`, `gigante-magma`, `golem-azur`, `nigromante-oscuro`,
`guardian-robledal`, `clerigo-luz`, `juicio-divino`, `oso-forestal`, `ciervo-sagrado`,
`angel-celestial`, `esqueleto-guerrero`, `aliento-primavera`, `centinela-cristal`.
Regla para todas: ojos y cabeza enteros dentro del cuadrado, en el tercio de arriba.
Rehacer después las miniaturas (`python tools/arte/miniaturas.py`).

## Bloque 3 · Láminas grandes que faltan (76)

Estas cartas solo tienen la ilustración cuadrada y al abrir su ficha se ven más pequeñas que
las demás: Orcos 23, Minotauros 11, Centauros 11, Enanos 11, Hongos 11 y Corsarios 9. La lista
exacta sale de comparar `public/assets/cards/art` con `public/assets/cards/art-full`. Ampliar la
escena que ya existe a formato vertical 2:3 respetando personaje, postura y colores, sin inventar otra.

## Para Gemini (vídeo)

Siguen valiendo los dos huecos del vídeo de presentación (`6-barco.mp4` y `7-carga.mp4`).
Cada clip nuevo sustituye a una ilustración quieta.

## Corrección del 27 de diciembre (manda sobre los bloques 1 y 3)

- Bloque 1: rehacer `oso-otso` (salió con alas; el de la carta no las tiene) y `monolito-viviente` (salió con alas; es un coloso de bloques de piedra).
- Bloque 3: la lista por pueblos de arriba estaba mal. Faltan estas 61 láminas verticales (hoy son copia del cuadrado):

`altar-de-los-doce`, `ancestro-del-bosque`, `arcangel-del-veredicto`, `arquitecta-del-vacio`, `bastion-marmoreo`, `bendicion-escudo`, `berserker-ignivoro`, `biblioteca-sumergida`, `borran-yunque-vivo`, `caminante-umbral`, `carronero-del-osario`, `centauros-heraldo-de-las-tribus`, `centinela-solar`, `colapso-dimensional`, `coloso-de-escoria`, `columna-luz`, `corazon-del-manantial`, `cripta-olvidada`, `custodio-del-solsticio`, `devorador-de-ecos`, `diezmo-de-sangre`, `draco-magma`, `enanos-cerco-de-escudos`, `erupcion-volcanica`, `escudera-del-alba`, `faro-de-la-fractura`, `forja-carmesi`, `garza-de-escarcha`, `guadana-espectral`, `guardabosques-tenaz`, `guardian-escarchado`, `heraldo-de-la-ruina`, `heraldo-fractura`, `heraldo-juicio`, `infiltrado-volcanico`, `laberinto`, `lancero-alba`, `lanza-de-obsidiana`, `lluvia-ceniza`, `mago-celestial`, `manada-en-celo`, `marnak-raiz-profunda`, `mausoleo-hambriento`, `minotauros-guerrero-del-umbral`, `muro-de-plegarias`, `oren-el-tercer-luto`, `pira-de-los-caidos`, `portal-inestable`, `ritual-sanguino`, `sabueso-tumba`, `sacerdote-carrona`, `salto-de-umbral`, `senor-osario`, `senora-de-la-mortaja`, `sentencia-solar`, `sialu-lengua-de-hielo`, `silencio-prismatico`, `singularidad`, `tejedor-entropia`, `veyra-espada-consagrada`, `zeph-sin-orilla`.
