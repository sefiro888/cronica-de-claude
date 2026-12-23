# La Horda de Ceniza: trabajo en curso

La facción tiene una **primera versión local para jugar y dar feedback**, con Ghorak, su fuente y 22 cartas registradas, un mazo de 50 y el marco elegido. Aún no están las 31 cartas del dosier ni el escenario propio; se usa Caldera de forma provisional. Quedan por revisar la IA, la presentación y partidas completas.

> **23 de diciembre de 2026 (Claude):** Ghorza vuelve como comandante **alternativa**,
> «Memoria de la Pila», con su retrato original. Ghorak sigue siendo el principal.

El propietario pidió posteriormente priorizar comandantes masculinos: el nuevo comandante propuesto es Ghorak, el que Cuenta Cascos, en lugar de Ghorza. Se conserva el dosier y su retrato original como referencia. El cambio de nombre no implica que el comandante esté ya registrado.

## Avance

- Marco elegido por el propietario: `public/assets/cards/frames/horda-propuesta-v3.webp`, con la versión más brutal y sangrienta. Las propuestas anteriores se conservan como referencia; la primera se parecía demasiado a Tercios. El marco elegido aún no está integrado ni validado sobre cartas reales.
- Concepto del escenario: `public/assets/scenarios/horda-propuesta.webp`. Es una imagen de dirección artística, no un escenario 3D integrado.
- Hay 25 copias de ilustraciones originales adaptadas a WebP en `public/assets/cards/art`. La asignación se ha hecho según su contenido, no según el nombre erróneo de origen. Se han generado propuestas para las siete cartas que faltaban y un retrato nuevo para Ghorak. Los 31 nombres de carta tienen una imagen preparada, pero las asignaciones y su calidad aún necesitan revisión; no implica que las cartas sean jugables. Los originales permanecen intactos.
- Base de Trofeos, umbrales y Despojos en `src/game/horda.ts`; se ha conectado de manera preliminar a muertes, despliegues, movimientos normales, movimientos elegidos por efecto y llegadas tras empujes. Los empujes largos consumen las marcas atravesadas, incluidas las anteriores a un bloqueo. La facción no está registrada, por lo que estas reglas aún no se pueden probar en una partida normal.
- La selección de movimientos de la IA ya reconoce las casillas con Despojos que puede aprovechar una unidad de subtipo Orco; el planificador táctico también las incluye entre sus opciones. Hay pruebas de la valoración aislada, pero todavía no se puede evaluar la estrategia en partidas con el mazo real.
- Los marcadores experimentales `horde-extra-trophy-on-death` y `horde-wounded-bonus` preparan respectivamente el Trofeo adicional del Rufián y el daño del Rastreador contra unidades heridas. Sus pruebas usan cartas sintéticas; las cartas reales aún no están registradas.
- Hay también marcadores experimentales para el bono de Ataque al alcanzar 3 Trofeos, el descuento genérico por umbrales y el estandarte que añade Trofeos virtuales solo para comprobarlos. Las pruebas cubren el silencio del estandarte y conservan la reserva real. Faltan las demás habilidades ligadas a umbrales y las cartas reales.
- El marcador experimental `horde-pierce-at-six` concede Perforar con el segundo umbral: la previsión y el golpe comprueban el umbral al comenzar el ataque. La prueba cubre tanto 5 como 6 Trofeos; la carta real del Berserker aún no existe en el catálogo.
- El marcador experimental `horde-threshold-scaling` prepara el Ataque y la Vida variables del Portador de Cascos; al perder un umbral se retira la Vida correspondiente. La prueba usa una carta sintética; faltan el registro de la carta y partidas completas para validar sus interacciones.
- El marcador `horde-devour-adjacent` prepara al Comedor de Despojos: recoge restos ortogonales al llegar y cuando aparecen junto a él, ganando +1/+1 permanente por marca. Se han probado bajas y silencio con una carta sintética. Si varias piezas compiten por un mismo resto, actualmente se resuelve por orden del tablero; esa prioridad necesita revisión de diseño y de presentación.
- El efecto experimental `horde-spend-refresh-attacks` gasta Trofeos reales y devuelve el ataque únicamente a las unidades que atacaron ese turno; romper obstáculos o alimentarse no se considera un ataque. La IA simula el gasto y la pérdida de umbrales antes de comprobar si sobrevive alguna unidad con un ataque disponible. El comandante y su interfaz siguen sin estar registrados y faltan pruebas con un poder real y sus consecuencias tácticas completas.
- La banda superior puede mostrar los Trofeos reales de ambos jugadores, incluido el valor inicial cero de Ghorak; el aviso distingue la reserva gastable de posibles bonos virtuales a los umbrales. La identidad gráfica y la lectura en una partida con la facción real siguen pendientes.
- Los bonos continuos de Ataque por Trofeos se comparten entre el cálculo de combate, la cifra sobre la ficha y la inspección, y se tienen en cuenta al comparar ataques para Desafío. Las comprobaciones usan cartas sintéticas; faltan las cartas reales y su revisión visual.
- El marcador experimental `horde-drummer-aura` concede +1 de Ataque a unidades aliadas ortogonales y, con 6 Trofeos efectivos, les permite moverse al entrar. El efecto desaparece al silenciar al tamborilero. También se ha conectado el bono continuo de la Horda al contraataque y a su previsión. Se ha comprobado con cartas sintéticas; falta registrar el tamborilero real y revisar la presentación y los casos de partida completa.
- El marcador experimental `horde-first-enemy-death-draw` prepara el robo de la Matriarca del Hueso: cada copia activa roba ante la primera baja enemiga de cada turno, también durante el turno rival. Si entra después de esa baja, espera al siguiente turno; el silencio anula su habilidad. Las pruebas usan cartas sintéticas y no registran la Matriarca real.
- El marcador experimental `horde-execution-refresh` permite al Verdugo recuperar el ataque una vez por turno al destruir directamente una unidad y sobrevivir al intercambio. Se probaron una segunda baja, la destrucción de una estructura y la muerte por contraataque con cartas sintéticas; el Verdugo real aún no está registrado. También se ha ajustado el contraataque simultáneo para que no reciba el bono de los Trofeos obtenidos por esa misma baja.
- Dos marcadores preparan los hechizos Reparto del Botín y Banquete tras la Batalla: el primero roba por umbral efectivo, con mínimo uno, sin gastar Trofeos; el segundo quema todos los Despojos y cura dos por marca, respetando el máximo del Nexo. Se prueban con hechizos sintéticos; faltan las cartas reales, la previsión visual y el criterio de la IA para usarlos.
- El marcador `horde-camp-drum` prepara la estructura Tambor de la Horda: refuerza a los Orcos aliados con 3 Trofeos efectivos y les da Impulso con 6, incluso lejos del campamento. Las copias acumulan Ataque y el silencio desactiva cada fuente. Se ha probado con piezas sintéticas; la estructura real y la indicación visual aún no están integradas.
- Los marcadores `horde-palisade-growth` y `horde-upkeep-damage-at-ten` preparan la Empalizada de Huesos y el Gran Túmulo: la primera acumula Resistencia por bajas de unidades adyacentes de cualquier bando; el segundo daña al Nexo rival al final del turno propio con el tercer umbral efectivo y puede ganar la partida. Las pruebas cubren silencio y condiciones de activación con piezas sintéticas; las estructuras reales no están registradas.
- El marcador experimental `horde-war-cry` prepara Grito de Guerra: aplica +1 de Ataque a las unidades propias durante el turno, o +2 si al lanzarlo se alcanza el segundo umbral. Afecta también a unidades que entren después y se acumula con otras copias; no cambia de valor al variar los Trofeos después de lanzarlo. Las pruebas usan un hechizo sintético y queda pendiente la carta real y su presentación.
- El marcador `horde-double-trophies-this-turn` prepara La Noche de las Hogueras: el Trofeo base de cada baja pasa a dos durante el turno, sin duplicar el Trofeo adicional del comandante ni acumularse con otra copia. La prueba usa cartas sintéticas; falta registrar el hechizo y validar su efecto con el mazo completo.

## Asignaciones de arte preparadas

El nombre de la izquierda es el identificador de destino; el de la derecha, el archivo original sin extensión:

| Destino | Original |
| --- | --- |
| ghorza-la-que-cuenta-cascos | ghorza-la-que-cuenta-cascos |
| fuente-orcos | tamborilero-de-guerra |
| rufian-de-primera-linea | comedor-de-despojos |
| cachorro-de-la-horda | portador-de-cascos |
| arquera-de-colmillo | chamana-de-la-ceniza |
| jinete-de-hiena-gris | bruto-de-hierro-viejo |
| tamborilero-de-guerra | rastreadora-de-sangre |
| portador-de-cascos | matriarca-del-hueso |
| chamana-de-la-ceniza | verdugo-de-la-horda |
| bruto-de-hierro-viejo | el-que-vuelve-de-la-pila |
| rastreadora-de-sangre | rinoceronte-de-guerra |
| berserker-de-la-pira | grito-de-guerra |
| matriarca-del-hueso | golpe-al-caido |
| verdugo-de-la-horda | reparto-del-botin |
| rinoceronte-de-guerra | sangre-en-la-tierra |
| grito-de-guerra | banquete-tras-la-batalla |
| golpe-al-caido | la-noche-de-las-hogueras |
| reparto-del-botin | la-ultima-carga |
| carne-para-la-horda | tambor-de-la-horda |
| banquete-tras-la-batalla | hoguera-del-campamento |
| la-noche-de-las-hogueras | pozo-de-despojos |
| la-ultima-carga | estandarte-de-cascos |
| tambor-de-la-horda | arena-de-desafios |
| empalizada-de-huesos | el-gran-tumulo |
| hoguera-del-campamento | warcamp-vista-v1 |

Son asignaciones visuales provisionales y deben revisarse a tamaño completo antes de publicarse. El original `empalizada-de-huesos` lleva una franja blanca con texto; no se ha copiado. Los originales tienen 848 × 1264 píxeles y, aunque terminan en `.png`, contienen imágenes JPEG.

Revisión de conjunto: los archivos preparados para `rufian-de-primera-linea` y `reparto-del-botin` muestran pequeñas marcas de texto en la imagen. Se han generado propuestas alternativas `-corregida.webp` para ambas y para `cachorro-de-la-horda` en `docs/arte-conceptual/seis-facciones/orcos/`; siguen pendientes de revisión y no se han sustituido los archivos de juego. La presencia de 31 archivos no equivale a 31 ilustraciones aprobadas.

## Pendiente antes de dar la facción por terminada

1. Registrar la facción, sus 31 cartas, comandante, costes y mazo válido; implementar y probar cada texto del dosier. Revisar las asignaciones y las siete propuestas nuevas antes de considerarlas definitivas.
2. Completar Trofeos, gasto, primeros eventos por turno, Despojos, entradas y movimientos aún no cubiertos, elección de objetivos, indicadores y decisiones de la IA. Comprobar especialmente dos jugadores orcos y muertes simultáneas.
3. Construir e integrar el escenario y el suelo, optimizarlos y registrar el marco en la presentación. El concepto no sustituye esa implementación.
4. Probar reglas, regresiones, estabilidad de partidas, multijugador y aspecto de batalla en 1920 × 1080 y 1366 × 768. Ajustar equilibrio antes de presentar la facción como terminada.
