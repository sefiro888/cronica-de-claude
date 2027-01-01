# Reglas de Crónicas del Nexo

Todo lo que hay que saber para jugar, comprobado con el motor del juego. Si un
texto de una carta contradice esta guía, manda la carta. Las cifras las vigila
[una prueba](src/game/rulesGuide.test.ts): si cambian en el juego y no aquí,
falla.

- [En un minuto](#en-un-minuto)
- [El mazo](#el-mazo)
- [Cómo empieza una partida](#cómo-empieza-una-partida)
- [Tu turno](#tu-turno)
- [El robo de cartas](#el-robo-de-cartas)
- [Esencia](#esencia)
- [El tablero y el despliegue](#el-tablero-y-el-despliegue)
- [Mover y atacar](#mover-y-atacar)
- [Palabras clave y estados](#palabras-clave-y-estados)
- [El comandante](#el-comandante)
- [Los 30 pueblos](#los-30-pueblos)
- [Mecánicas de cada pueblo](#mecánicas-de-cada-pueblo)
- [Elecciones: quién decide qué](#elecciones-quién-decide-qué)
- [Reglas opcionales](#reglas-opcionales)
- [Modos de juego](#modos-de-juego)

## En un minuto

Dos ejércitos se enfrentan en un tablero de 8×8. Detrás de cada uno late su
**Nexo**, con **35 de Vida** (algún comandante empieza con 34, 32 o 30). Juegas
fuentes para tener Esencia, gastas la Esencia en desplegar unidades, levantar
estructuras y lanzar hechizos, cruzas el campo y golpeas el Nexo rival. **Gana
quien lo deja a cero.**

## El mazo

- **50 cartas: 20 fuentes y 30 cartas de acción** (unidades, estructuras y
  hechizos).
- Hasta **4 copias** de cada carta de acción; de las **únicas ✦**, solo una.
- Un **comandante** de la facción del mazo, que espera fuera de él.
- Puedes sumar **un pueblo aliado**: como mucho 12 cartas de acción y 10
  fuentes suyas. Manda siempre la facción del comandante.
- El mazo se baraja repartiendo fuentes y cartas baratas, medias y caras por
  todo su largo. Sigue siendo imprevisible, pero no salen rachas de diez
  fuentes seguidas.

## Cómo empieza una partida

1. Cada bando roba **10 cartas**.
2. Una sola vez, puedes cambiar las que quieras: vuelven al mazo, se baraja y
   robas otras tantas.
3. Contra la IA empiezas tú; en los duelos se sortea.
4. **Quien juega segundo** tiene **1 de Esencia más en cada uno de sus cuatro
   primeros turnos**, para que empezar no sea una ventaja.

## Tu turno

1. Se restauran tus fuentes y tus piezas recuperan su movimiento y su ataque.
2. Robas **1 carta** de la parte superior del mazo.
3. En el orden que quieras: jugar **una fuente**, desplegar, lanzar hechizos,
   mover, atacar y usar el poder del comandante.
4. Cedes el turno.

## El robo de cartas

- Si terminas tu turno con la mano vacía, recibes **5 cartas al finalizar el turno**.
  Puedes recibir esta reposición **como máximo 2 veces por bando** en cada partida.
  Las fuentes cuentan como cartas; con una fuente en la mano no se activa.
  El robo normal de una carta por turno y los efectos de robo se conservan.
- Si el mazo se agota, se baraja el cementerio para seguir robando.
- No hay límite de cartas en la mano ni daño por quedarse sin mazo (salvo con
  la regla opcional «Fatiga»).

## Esencia

- Juegas **una fuente por turno**, gratis. Cada fuente da 1 de Esencia de su
  color en cada turno.
- El coste de una carta tiene dos partes: la **de color**, que solo paga ese
  color, y la **genérica**, que paga cualquiera.
- Lo que no gastas se pierde al acabar el turno.

## El tablero y el despliegue

- Una casilla admite una sola pieza.
- Puedes desplegar en **tu primera fila** y en las **ocho casillas que rodean a
  una unidad tuya** que lleve al menos un turno en la mesa o que ya haya
  actuado este turno.
- **También en campo contrario, salvo sus dos últimas filas.** Los aliados
  asentados permiten desplegar refuerzos a su alrededor, pero las dos filas
  del fondo enemigo se alcanzan moviendo las figuras.
- **Ruinas:** no se pisan, no se cruzan y cortan el tiro. Una unidad terrestre
  pegada a ellas puede gastar su ataque en derribarlas.
- **Cobertura:** quien está encima recibe **1 de daño menos** de los ataques a
  distancia. El cuerpo a cuerpo la ignora.
- El terreno es siempre simétrico: nadie hereda un campo peor.

## Mover y atacar

- Cada unidad puede **mover una vez y atacar una vez** por turno, en el orden
  que prefieras.
- Se mueve **en línea recta** (nunca en diagonal), hasta su Movimiento y con el
  camino libre.
- Ataca **en línea recta** hasta su Alcance, también con el camino libre.
- **Una unidad recién desplegada espera a tu siguiente turno**, salvo que tenga
  Impulso (puede moverse) o Golpe veloz (puede atacar).
- **Cuerpo a cuerpo** (Alcance 1) los golpes son a la vez: la defensora
  responde aunque caiga, **pero solo si la atacas por delante o por una de sus
  diagonales delanteras**. Por los lados y por la espalda no responde. Los
  ataques con Alcance 2 o más no reciben respuesta, y las estructuras nunca
  responden.
- **El premio por matar se cobra después de esa respuesta**, y solo si la que
  mató sigue en pie: Gesta, Depredar y todo «cuando destruye una unidad». El
  Saqueo lo cobra cada carta tuya que lo tenga y siga en pie. Los Trofeos, la
  Infamia y lo que da el comandante son de tu bando y se cobran siempre.
- **Las heridas se quedan**: el daño no se cura solo al cambiar de turno.
- Para golpear **el Nexo** hay que tenerlo dentro del Alcance, en línea recta y
  sin nada en medio: con Alcance 1, desde la última fila.
- Las **estructuras** no se mueven ni atacan. Ocupan la casilla y su texto
  trabaja para ti hasta que las derriban.

## Palabras clave y estados

| Palabra | Qué hace |
| --- | --- |
| **Impulso** | Puede moverse el turno en que entra. |
| **Golpe veloz** | Puede atacar el turno en que entra. |
| **Guardia** | Quien tenga al lado una Guardia enemiga solo puede atacarla a ella: ni a otras piezas ni al Nexo. |
| **Volador** | Al moverse pasa por encima de piezas y puertas. No se posa en una casilla ocupada ni sobre ruinas. |
| **Perforar** | Si destruye a la defensora, el daño que sobra golpea el Nexo rival. |
| **Vínculo vital** | Tu Nexo recupera el daño que reparte en combate, sin pasar de su máximo. |
| **Aturdir** | La unidad herida no podrá atacar en su próximo turno, aunque sí moverse. |
| **Congelada** | Ni se mueve ni ataca mientras dure. |
| **Escudo** | Absorbe daño antes que la Vida. |
| **Silencio** | Pierde su texto y sus palabras clave. Conserva Ataque y Vida. |
| **Drenar** | Quita Vida al Nexo rival y se la da al tuyo. |
| **Escrutar** | Miras cartas de lo alto de tu mazo y las dejas arriba, en el orden que quieras, o las mandas al fondo. |
| **Empujar** | Mueve a una pieza hacia su propio lado, hasta que algo la para. |
| **Única ✦** | Solo cabe una copia en el mazo. |

En el juego, al pasar el ratón por cualquiera de estas palabras se abre su
explicación con un ejemplo animado.

## El comandante

Cada pueblo tiene **dos**, con una **pasiva**, que está siempre en marcha,
y un **poder**, que se paga con
Esencia y se usa **una vez por partida**. Si el poder no fuese a hacer nada, el
juego avisa y no lo gasta.

En la escaramuza, el rival sale unas veces con un comandante y otras con el
otro.

**Prueba local de comandante móvil (partidas nuevas normales y duelos nuevos):**

- Máximo **6 criaturas por bando**, más **1 comandante aparte**. Las estructuras no gastan plaza de criatura.
- El comandante empieza dentro del Nexo. Sale gratis a una casilla libre de tu fila inicial, gastando su movimiento.
- Su carta tiene **Ataque 2, alcance 1 y movimiento 1**. Mantiene su pasiva y su poder único.
- Comandante y Nexo comparten una sola Vida: las heridas y las curas se conservan. A cero, pierdes la partida.
- Fuera, el Nexo queda vacío e inmune a ataques, daño y drenajes enemigos dirigidos al Nexo. Hay que atacar al comandante. Los costes propios y la Fatiga siguen quitando Vida compartida.
- **Estandarte:** el primer ataque propio por turno de una criatura aliada pegada por un lado recibe +1 de Ataque. No se aplica al contraataque ni al propio comandante.
- Desde tu fila inicial puede volver al Nexo gastando su movimiento. No cura ni recupera ataques o poderes; no puede salir y volver en el mismo turno.
- **Duelo de comandantes:** si uno ataca al otro, los dos golpes valen 2 más: el del que ataca y la respuesta.
- No se puede sacrificar, destruir de golpe, hundir ni cambiar de dueño al comandante. El daño normal sí le afecta; conserva la defensa frontal habitual.
- Los guardados anteriores y los ejercicios básicos conservan al comandante dentro del Nexo. La cuarta lección, **Comandante y Estandarte**, permite practicar esta variante.

**Luna llena (solo si juega algún Licántropo).** Cada 6 turnos cae la noche y dura un turno de cada bando (6 y 7, 12 y 13…). Las unidades con Transformación se vuelven bestias aunque no estén heridas, y al amanecer vuelven a su regla de siempre. El pueblo que no es Licántropo enciende hogueras: su Nexo recupera 2 de Vida al comenzar su turno de noche.


## Los 30 pueblos

Entre paréntesis, la Vida con la que empieza el Nexo de cada comandante.

| Pueblo | Cómo se juega | Comandantes |
| --- | --- | --- |
| **Furia** | Ataca pronto, domina la primera línea y convierte cada intercambio en brasas. | **Kaela, Corazón de la Caldera** (35)<br>**Borrán, Yunque Vivo** (35) |
| **Arcano** | Frena el avance rival, congela sus piezas y gana ventaja con conocimiento. | **Oriel, Custodio de la Séptima Runa** (35)<br>**Síalu, Lengua de Hielo** (35) |
| **Naturaleza** | Crece sin prisa, cura tus unidades y aplasta al rival con la fuerza del bosque. | **Verdania, Guardiana de las Raíces** (35)<br>**Márnak, Raíz Profunda** (35) |
| **Orden** | Forma una línea defensiva infranqueable y castiga con la justicia del Orden. | **Asterin, Protector de la Luz Eterna** (35)<br>**Veyra, Espada Consagrada** (35) |
| **Sombra** | Drena la vida enemiga, revive desde el cementerio y conquista con el miedo. | **Malachar, Reidor de la Sombra** (35)<br>**Orén, el Tercer Luto** (35) |
| **Vacío** | Distorsiona el espacio, aniquila estructuras y golpea antes de que te vean venir. | **Nyxaris, Heraldo del Vacío** (35)<br>**Zeph, Sin Orilla** (35) |
| **Duna** | Paga con tu propia Vida como Ofrenda y remonta cuando el Tribunal falla a tu favor. | **Khaeris, La Balanza** (35)<br>**Nebet, Cartógrafa de las Dunas** (34) |
| **Fimbul** | Desafía a lo más fuerte del rival y pega más cuanto peor está tu propia unidad. | **Hildr, La que Elige a los Caídos** (35)<br>**Eldrik, Herrero de la Escarcha** (34) |
| **Samsara** | Deja morir a tus unidades a propósito: la rueda las devuelve mayores cada vez. | **Indrayani, La que Hace Girar la Rueda** (35)<br>**Viren, Barquero de la Rueda** (34) |
| **Jade** | Arrebata el Mandato Celestial y hazlo rendir mientras lo conserves. | **Xiwangmu, La Reina Madre de Occidente** (35)<br>**Shen Luo, Maestro de las Esclusas** (34) |
| **Olimpo** | Golpea el Nexo enemigo para crecer sin freno, y decide a tiempo cuándo parar. | **Némesis, La que Mide** (35)<br>**Melanto, Alfarero de los Juramentos** (34) |
| **Quinto Sol** | Sacrifica a tus propias unidades para pagar cartas más fuertes y alimentar la Cuenta del Sol. | **Itzpapálotl, Mariposa de Obsidiana** (35)<br>**Tecuán, Guardián del Eclipse** (34) |
| **Bestiario** | Sin trucos: los cuerpos más grandes y directos del juego, coste por coste. | **Vaelith, La Guardabestias** (35)<br>**Odran, Pastor de Grifos** (34) |
| **Plaga** | Infecta al ejército rival y quédate con lo que caiga: la horda crece de ambos lados del tablero. | **Kessra, La Paciente Cero** (35)<br>**Morbel, Sepulturero del Pantano** (34) |
| **Marea** | No mata: descoloca. Empuja al rival donde no quiere estar y cambia de plan según suba o baje el agua. | **Nerith, Voz de la Resaca** (35)<br>**Brum, Piloto de Arrecifes** (34) |
| **Forja** | Empieza floja y se vuelve temible: cada fábrica que levantas da cuerda a tus autómatas. Si sobrevive al turno seis, gana. | **Torvald, Maestro del Yunque** (35)<br>**Yrsa, Sopladora de Vidrio** (34) |
| **Goblins** | Tienta a la suerte con Chispa y convierte cada baja en una explosión. Bromuro te deja elegir entre dos resultados. | **Bromuro, El Afortunado** (35)<br>**Pizca, Jefa de Evacuación** (34) |
| **Tercios** | Mantén unidas tus filas: Formación refuerza tus tropas y Descarga permite disparar a través de tus aliados. | **Alejandro Farnesio, Duque de Parma** (34)<br>**Inés de Luján, Maestra de Puentes** (34) |
| **Kalevala** | Acumula Runo con tus hechizos para fortalecer al ejército. El Canto hunde al enemigo y retrasa su regreso. | **Väinämöinen, El Cantor Eterno** (32)<br>**Ailikki, Zurcidora de Auroras** (32) |
| **Horda de Ceniza** | Acumula Trofeos por las bajas y devora Despojos para fortalecer a tus Orcos. | **Ghorak, El que Cuenta Cascos** (34)<br>**Ghorza, Memoria de la Pila** (34) |
| **Corsarios de la Niebla** | Protege tus tropas con Niebla y activa Saqueo al destruir unidades rivales. | **Marek, El Sin Puerto** (35)<br>**Maera, La del Farol** (34) |
| **Pueblo de los Hongos Luminosos** | Conecta tus unidades mediante el Micelio para curar y fortalecer la red. | **Lumino, Voz de la Red** (35)<br>**Velo, Mensajera de las Esporas** (34) |
| **Enanos de las Puertas Profundas** | Levanta puertas, ábrelas para avanzar y ciérralas para resistir. | **Brottor, Guardián del Umbral** (35)<br>**Sigrun, Escucha de las Vetas** (34) |
| **Centauros de las Grandes Llanuras** | Muévete antes de atacar y retírate para cambiar la línea de batalla. | **Sairon, Explorador del Horizonte** (35)<br>**Saira, Flecha del Ocaso** (34) |
| **Reyes Minotauro** | Avanza dos casillas en línea recta para cargar; despeja corredores antes de atacar. | **Dhorak, Rey del Umbral de Arena** (35)<br>**Ardea, Trazadora del Laberinto** (34) |
| **La Era de los Colosos** | Cría una manada en sus Nidos, alimenta a los superdepredadores y decide cuándo desencadenar la Extinción. | **Turia, La Madre de la Manada** (35)<br>**Kirr, Vigía del Risco** (34) |
| **Campeones del Alba** | Protege a tus héroes con Juramentos mientras suman Gestas: a la tercera se convierten en Leyenda. | **Ysolde, La que Reúne Pueblos** (34)<br>**Beltrán, Custodio de los Nombres** (34) |
| **Proscritos del Grillete** | Hiere, rodea y sube la Infamia: las unidades acorraladas del rival acaban desertando a tu bando. | **Corvan, El Hombre de las Mil Marcas** (30)<br>**Nara, Cerrajera del Motín** (30) |
| **Genios** | Administra tres Deseos por partida y recupera lo gastado con contratos. | **La Guardiana, de la Lámpara** (35)<br>**El Visir, del Trato** (34) |
| **Licántropos** | Los heridos se transforman; los lobos permanentes nunca cambian. | **La Vieja Alfa, Voz de la Manada** (35)<br>**El Cazador Mordido, El Rastro Interior** (34) |

## Mecánicas de cada pueblo

| Mecánica | Pueblo | Qué hace |
| --- | --- | --- |
| **Ofrenda** | Duna | Al jugar la carta puedes pagar Vida de tu Nexo a cambio de un efecto mejor. |
| **Juicio** | Duna | Efecto extra si tu Nexo tiene **menos** Vida que el rival. |
| **Desafío** | Fimbul | Efecto extra al atacar cuerpo a cuerpo a quien iguala o supera tu Ataque. |
| **Furor** | Fimbul | Se activa cuando a la unidad le falta la mitad de la Vida o más. |
| **Renacer** | Samsara | Al caer vuelve a tu mano, mejorada para siempre. Una vez por copia. |
| **Avatar** | Samsara | Efecto extra si ya cayó una unidad tuya este turno. |
| **Mandato Celestial** | Jade | Un favor con un solo dueño: mientras lo tengas, tus cartas rinden más. |
| **Hybris** | Olimpo | Sube al dañar el Nexo rival; desbloquea efectos fuertes y te hace más frágil. |
| **Metamorfosis** | Olimpo | Transformación permanente al cumplir su condición. |
| **Sacrificio y Cuenta del Sol** | Quinto Sol | Entregas algo tuyo; cada entrega suma a una cuenta que nunca baja. |
| **Contagio y Horda** | Plaga | Las infectadas se desgastan cada turno y, si caen, se levantan en tu bando. |
| **Pleamar y Bajamar** | Marea | El agua sube y baja por rondas y cada texto vale solo en su fase. |
| **Ensamblaje** | Forja | Entra con +1/+1 por cada estructura aliada, hasta su tope. |
| **Petardazo** | Goblins | Al caer explota y hiere a todas las de alrededor, también a las tuyas. |
| **Chispa** | Goblins | Moneda al aire con dos resultados, los dos útiles. |
| **Formación** | Tercios | Con dos aliadas al lado: +1 de Ataque y +2 de Vida. |
| **Descarga** | Tercios | Con una aliada entre la tiradora y su blanco: 2 de daño más. |
| **Runo** | Kalevala | Sube con cada hechizo. Cada 3, todo tu ejército gana +1 de Ataque. |
| **Canto** | Kalevala | Hunde a una unidad en vez de matarla: vuelve al final del siguiente turno de su dueño. |
| **Trofeos y Despojos** | Horda de Ceniza | Cada baja suma un Trofeo y deja unos restos que dan +1/+1 al primer orco que llegue. |
| **Niebla** | Corsarios | Quien está dentro recibe 1 de daño menos desde dos o más casillas. |
| **Saqueo** | Corsarios | Efecto al destruir a una enemiga en tu turno. |
| **Red** | Hongos | Las piezas de Hongos que se tocan forman un solo grupo. |
| **Puerta** | Enanos | Cierra el paso y el tiro; su dueño la abre o la cierra una vez por turno. |
| **En marcha y Retirada** | Centauros | Premio por moverse antes de atacar, y un paso más después. |
| **Carga** | Minotauros y Bestiario | Más fuerza en el primer ataque tras avanzar dos casillas en línea recta. |
| **Rebaño, Manada y Depredar** | Colosos | Juntos aguantan y cazan mejor; los superdepredadores crecen con cada presa. |
| **Nido y Extinción** | Colosos | Huevos que eclosionan y una cuenta atrás que barre a los más grandes. |
| **Gesta y Leyenda** | Alba | A la tercera gesta, un Campeón se convierte en Leyenda. |
| **Juramento** | Alba | Un Campeón recibe los golpes por la compañera a la que juró proteger. |
| **Infamia y Deserción** | Grillete | Sube al rematar heridas; las enemigas heridas y rodeadas se pasan a tu bando. |

El detalle exacto de cada una está en el
[glosario del juego](src/components/GlossaryText.tsx).

## Elecciones: quién decide qué

- **«Una unidad», «una carta tuya»**: eliges tú, y la mesa ilumina lo que vale.
- **«La unidad con más Ataque», «la más herida»**: se resuelve sola.
- **Descartar:** si descartas tú, eliges cuál. Si te obliga el rival, cae la
  que lleva más tiempo en tu mano.
- Un hechizo sin objetivo posible no se puede lanzar, y no gasta nada.
- Una elección pendiente se resuelve antes de seguir con el turno.

## Reglas opcionales

Vienen **todas apagadas**. Se encienden en Ajustes para la escaramuza y, en los
duelos, solo entran las que marcáis los dos. Lo que se elige al empezar no
cambia a mitad de partida.

**Combate**

- **Iniciativa por velocidad.** Cuerpo a cuerpo golpea antes quien tenga más Movimiento. Si derriba a la otra, no recibe respuesta. Con el mismo Movimiento, los golpes son a la vez.
- **Zonas de control.** Una unidad que empieza junto a una Guardia enemiga solo puede moverse 1 casilla. Las voladoras se libran.
- **Flanqueo.** Atacar cuerpo a cuerpo a una unidad que tiene a otra de las tuyas justo al otro lado hace 1 de daño más.
- **Cartas de reacción.** En tu turno puedes dejar preparado un hechizo con objetivo, pagándolo. Se lanza solo contra la primera unidad enemiga que ataque y pueda recibirlo.

**Campo**

- **Terreno elevado.** Cuatro casillas quedan en alto, repartidas por igual. Desde ellas se hace 1 de daño más a las unidades que estén abajo.
- **Obras de campo.** Una vez por turno, y tres por partida, pagas 2 de Esencia para levantar una Cobertura o unas Ruinas donde podrías desplegar.
- **Clima de la batalla.** Cada partida trae una condición distinta que afecta a los dos bandos por igual: vendaval, noche cerrada, manantial, sangre caliente o piedra antigua.

**Victoria**

- **Dominio del centro.** Si al empezar tu turno tienes más unidades que el rival en las cuatro casillas centrales, ganas 1 punto. Con 5 ganas la partida.
- **Fatiga.** Al vaciarse tu mazo ya no se baraja el descarte: cada robo quita Vida a tu Nexo, primero 1, luego 2, luego 3…

**Recursos**

- **Esencia guardada.** Si acabas el turno con Esencia sin gastar, empiezas el siguiente con 1 de más. No se acumula.
- **Fuentes con don.** Desde tu quinta fuente, jugar una tiene un pequeño efecto propio de su facción: curar el Nexo, dar filo, proteger o desgastar.

**Comandante**

- **Ascenso del comandante.** Desde tu cuarto turno eliges una mejora para el resto de la partida: recuperar el poder, sanar el Nexo o reforzar a tus tropas.
- **Campo propio.** Quien lucha en el escenario de su facción empieza con 3 de Vida más en el Nexo.

## Modos de juego

- **Escaramuza.** Una partida contra la IA, con cuatro dificultades, en el
  escenario que elijas.
- **Torre del Nexo.** Combates encadenados en los que la Vida del Nexo se
  arrastra de un piso a otro. Tres recorridos: la ascensión clásica, los nueve
  pisos de Caminos del umbral y los cinco de la Expedición breve.
- **Liga.** Temporada contra rivales de la IA, con jornadas, clasificación y
  eliminatorias al mejor de tres.
- **Duelo con un amigo.** Sala con código de cinco letras: escenario y reglas
  se acuerdan entre los dos y se puede jugar una serie al mejor de tres.
- **Aprender.** Lecciones cortas y mesas de prueba para cada mecánica.

La misma semilla con los mismos mazos da siempre la misma partida: por eso se
puede repetir una batalla desde el historial.

## Orientación y defensa frontal · prueba local

Las unidades tienen un frente fijo hacia el campo rival: norte para el bando
player y sur para el bando ai, también en multijugador. Una flecha junto a la
carta indica su frente, que cubre las dos diagonales delanteras. Solo pueden
contraatacar un golpe cuerpo a cuerpo que llegue por ese frente, con las demás
condiciones de combate habituales. Por los lados y por detrás reciben el daño
sin contraataque normal. No se añade daño extra. Los efectos especiales escritos
en las cartas se conservan. No hay giro manual ni revisión al finalizar turno.
Mover o atacar no cambia el frente. Los giros de guardados anteriores se ignoran.


### Genios · La Corte de las Lámparas

Cada bando dispone de **tres Deseos por partida**. Las cartas que dicen «Deseo: gasta 1» consumen uno además de su Esencia; con cero no se pueden jugar y no se pierde carta ni Esencia por intentarlo. Otros contratos recuperan los gastados, sin superar tres. El cambio de turno no repone la reserva. El contador propio y el rival se ven en Poderes de facción.

La Guardiana cura 2 al Nexo cada vez que gastas un Deseo; su poder recupera hasta uno y roba dos cartas. El Visir rebaja en uno el coste genérico de las cartas con Deseo, conservando el color; su poder recupera hasta dos y cura tres. Ambos poderes cuestan 2 genéricos y 1 de Genios, una vez por partida.

### Licántropos · La Manada de la Luna

**Transformación** se comprueba una sola vez al comienzo de tu turno propio, después del robo normal. Con Vida actual igual o inferior a la mitad de su Vida máxima, la unidad adopta la forma bestial; por encima vuelve humana. Su ilustración, Ataque, Movimiento y Alcance corresponden a esa forma. Conserva su identidad, heridas, bonos y acciones gastadas: cambiar no cura ni concede un segundo movimiento o ataque. Los aumentos de Vida máxima cuentan para el umbral. Silencio impide un nuevo cambio mientras dura. Los lobos permanentes tienen un solo perfil y no cambian.

Los hechizos pueden adelantar una forma hasta la próxima comprobación. La Vieja Alfa cura uno al Nexo al comenzar el turno si, después de comprobar las formas, controlas alguna bestia transformada. Su poder transforma y da Escudo 2. El Cazador Mordido roba una carta por la primera transformación a bestia de cada turno; su poder hace cuatro de daño a una unidad enemiga elegida y transforma la manada. Ambos poderes cuestan 2 genéricos y 1 Lunar, una vez por partida.

En el inspector se pueden ver ambas formas. El cambio durante el combate se representa automáticamente en la carta del tablero, sus cifras, la inspección y el duelo. Estas facciones mantienen seis criaturas por bando más comandante aparte, defensa frontal fija y el mismo reparto de cartas que las demás.
