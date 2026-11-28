# Plan de integración de las siete facciones

## Actualización: seis prototipos seleccionables

Orcos, Corsarios, Hongos, Enanos y Centauros están publicados en `main`: respectivamente 23, 9, 11, 11 y 11 diseños registrados, comandante propio y mazo de 50 cartas. Minotauros es el sexto prototipo integrado para publicar: once diseños (fuente y diez cartas), Dhorak y mazo de 50. Su Carga se activa con un movimiento propio de dos casillas en línea recta, potencia el primer ataque, concede el escudo de Dhorak y permite a la Arena premiar la primera carga del turno. Se comprobaron la baraja, la carga con cartas reales, el poder del comandante y la entrada a batalla a 1920 × 1080 y 1366 × 768. Los marcos de las nuevas facciones se compactan para conservar el protagonismo de las ilustraciones. Faltan cartas de los dosieres, escenarios propios, revisión de equilibrio e IA y partidas completas. Colosos aún no tiene mazo registrado. Los originales y las alternativas de ilustración permanecen en `docs/arte-conceptual/seis-facciones/`.

Objetivo: poder seleccionar y disputar partidas completas con Orcos, Corsarios, Hongos, Enanos, Centauros, Minotauros y Colosos. El propietario valorará el equilibrio jugando; comprobar previamente que los textos coinciden con las reglas y que no hay errores que impidan jugar.

## Orden de trabajo

1. Completar las definiciones de las cartas y comandantes que faltan; revisar costes, objetivos, duración, interacción con el tablero y nombres. Conservar todas las alternativas gráficas para cartas futuras.
2. Registrar los identificadores de las siete facciones y sus fuentes en los tipos, datos y validadores; actualizar todos los registros exhaustivos y las pruebas de recuento. Una fuente cuesta 0 y genera su esencia como las fuentes existentes.
3. Incorporar las cartas con sus efectos implementados, sin activar textos que el motor ignore. Preparar un mazo válido de 50 cartas por facción: 20 fuentes y 30 cartas restantes; respetar límites de copias.
4. Conectar los poderes y las mecánicas al motor: muertes y despojos; niebla y saqueo; redes de micelio; puertas; movimiento y retirada; cargas; cadena alimentaria y extinción. Cubrir elecciones, duraciones, turnos, objetivos inválidos y partidas espejo.
5. Registrar comandantes, presentación de cartas, ilustraciones, fuentes, marcos, indicadores, selección y escenarios propios. Los conceptos de escenario no cuentan como escenarios integrados. Mantener legible el tablero y revisar las ilustraciones repetidas sin eliminar las anteriores.
6. Enseñar a la IA las nuevas acciones y comprobar sus decisiones, incluido el uso del poder del comandante. Asegurar que las reglas compartidas se sincronizan en multijugador y no revelan información privada.
7. Ejecutar pruebas unitarias, regresiones, compilación y lint; comprobar partidas de cada facción, guardado y multijugador; revisar batalla en PC a 1920 × 1080 y 1366 × 768. Documentar cualquier limitación real antes de entregar.

## Estado al comenzar

Al comenzar este plan los siete mazos no estaban jugables. El estado vigente está arriba: cinco prototipos seleccionables, dos aún pendientes. Una prueba de selección y entrada a batalla no equivale a validar una partida completa ni el equilibrio.

Los 155 diseños de las cinco facciones con tablas se pueden exportar mediante `python tools/exportar-borradores-facciones.py` a `tools/datos/siete-facciones-borradores.json`. Cada identificador lleva el prefijo de facción para evitar colisiones; se comprueban costes, datos y reparto de tipos. La exportación no implementa efectos, no vincula las ilustraciones y no registra cartas jugables. Orcos y Colosos aún no se exportan por esa herramienta. Comprobación: `python -m unittest discover -s tools -p test_exportar_borradores_facciones.py`.

Los dosieres de Orcos y Colosos se pueden inventariar con `python tools/auditar-dosieres-facciones.py`: se encuentran 31 cartas de Orcos y 31 cartas más dos fichas de Colosos. Los dosieres no especifican el Alcance de ninguna de las dos Crías; no asignarlo silenciosamente al convertirlas. El inventario `tools/datos/dosieres-inventario.json` conserva los campos originales, sin convertirlos todavía a datos jugables. Comprobación conjunta de ambas herramientas: `python -m unittest discover -s tools -p test_*facciones.py`.

Hay siete propuestas de mazo en `tools/datos/mazos-borrador.json`, generadas con `python tools/preparar-mazos-borrador.py` y comprobadas con `python -m unittest discover -s tools -p test_preparar_mazos_borrador.py`: cada una contiene 20 fuentes y una copia de cada una de las otras 30 cartas; las fichas de Colosos no van en el mazo. No están registradas, sus comandantes son identificadores propuestos y no sustituyen la validación del juego.

El tablero tiene marcadores preliminares diferenciados para Niebla y Despojos y una relación textual de sus casillas para lectores de pantalla. Solo aparecen cuando el estado contiene esas marcas; faltan la revisión visual en una partida real de las nuevas facciones, sus explicaciones visibles para todos los jugadores y sus animaciones definitivas.

`python tools/exportar-dosieres-facciones.py` estructura también las 31 cartas de cada dosier y las dos fichas de Colosos en `tools/datos/dosieres-borradores.json`. Los nombres visibles ausentes y el Alcance de ambas fichas quedan sin inventar; falta completar esos datos y enlazar habilidades y arte antes de registrar nada. Se comprueba con `python -m unittest discover -s tools -p test_exportar_dosieres_facciones.py`.

`python tools/preparar-manifiesto-arte.py` relaciona los 219 borradores —217 cartas y dos fichas— con sus archivos candidatos en `tools/datos/arte-borrador.json`, registra alternativas sin borrar originales y detecta archivos exactamente iguales mediante su huella. Actualmente faltan 32 archivos de Colosos. Ninguna imagen se marca como aprobada y la comparación binaria no detecta semejanzas visuales: sigue pendiente revisar composiciones, personajes, recortes y calidad antes de integrarlas. La herramienta no copia ni modifica ilustraciones.

Para organizar esa revisión, `python tools/revisar-similitud-arte.py` compara las composiciones de las imágenes disponibles dentro de cada facción y guarda en `tools/datos/arte-similitudes.json` las cinco parejas más cercanas de cada una, además de posibles coincidencias muy próximas. En esta ejecución revisó 187 imágenes y señaló 32 ausentes; no encontró parejas bajo el umbral estricto. Es una comparación automática sencilla: **no demuestra que los personajes o las posturas sean diferentes**, y las parejas propuestas necesitan revisión visual. No modifica ni descarta ilustraciones. La comprobación de la herramienta se ejecuta con `python -m unittest discover -s tools -p test_revisar_similitud_arte.py`.

## Multijugador: privacidad y autoridad pendientes

El anfitrión rechaza intenciones del invitado con un asiento distinto de `ai`, un tipo desconocido o datos mal formados: valida las acciones, posiciones, objetivos y listas de mulligan y Escrutinio antes de entregarlos al motor. La legalidad de cada acción sigue correspondiendo al motor. En los envíos normales y al reconectar, la vista del invitado sustituye ahora las cartas de la mano y el mazo del anfitrión por marcadores anónimos, conservando sus cantidades públicas. El estado real del anfitrión no se modifica. Las pruebas del canal simulado cubren ambos envíos y el rechazo de acciones.

**La privacidad sigue incompleta:** se transmiten la semilla de la partida y el mazo completo del propio invitado, lo que puede permitir deducir cartas y su orden. Hace falta separar la identidad de partida de la semilla del motor, revelar al invitado únicamente las cartas necesarias para Escrutinio y revisar los demás tipos de mensajes. Tampoco se ha probado esta modificación con una sala real; no debe considerarse una solución de seguridad completa.

