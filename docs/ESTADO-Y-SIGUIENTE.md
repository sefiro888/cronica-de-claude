# Estado del proyecto

## Cómo está hoy · 31-12-2026 · Codex

Entrega autorizada por el propietario sobre a84178ce. Incluye Genios y Licántropos completos, la IA corregida y un Atlas orgánico único con treinta territorios equilibrados. No incluye prototipos ni modelos de terceros pendientes. Entrega exacta validada: 4108 pruebas aprobadas y 12 omitidas, build/lint correctos y 32 comprobaciones de navegador aprobadas. Publicación automática mediante push a main; el estado del despliegue se comprueba en GitHub Actions.

- 30 pueblos, 60 comandantes, 1492 cartas y 30 mazos iniciales de 50 cartas (20 fuentes y 30 no fuentes).
- Seis criaturas por jugador y comandante aparte. El comandante mueve una casilla, comparte Vida con el Nexo y, cuando sale, el Nexo vacío no recibe daño. Entrar/salir consume movimiento y no cura ni reinicia usos.
- Estandarte: +1 de Ataque al primer ataque propio por turno de una criatura aliada pegada al comandante. Se mantienen pasiva y poder.
- Contraataque solo por delante o diagonales delanteras, con frente fijo hacia el rival. Sin elegir orientación. Alcance máximo 3.
- Mano inicial de 10 y robo normal de 1. Terminar turno sin cartas entrega cinco, como máximo dos veces por bando. Despliegue junto a aliados asentados, excluidas las dos últimas filas enemigas.
- Genios: reserva de tres Deseos; se consumen/recuperan según el texto de cada carta. Su mazo incorpora más alcance y control sin modificar costes ni estadísticas.
- Licántropos: transformación al iniciar su turno según heridas; conserva Vida y acciones. Existen lobos permanentes y cartas con ambas formas.
- Atlas: public/assets/scenarios/atlas-organico-30.webp. Treinta hitos, Nexo central, costas orgánicas y Genios/Licántropos sin una franja desproporcionada. Selección, ampliación y fichas conservadas.
- Nuevos emblemas, marcos, suelos, Esencia, Nexos, llamadas originales y cuatro obstáculos detallados con materiales 1K.

## Notas recientes

### 31-12-2026 · Codex · Entrega seleccionada

Cambios principales: src/game/geniosLicantropos*, aiObjective.ts, aiGenios.ts, IA/mazos, selección/colección, escenarios y WorldAtlas; arte final en public/assets. Tutorial y reglas explican el combate actual. Generadores originales de Nexos/llamadas incluidos. Maestros de Blender e imágenes alternativas siguen en la copia de pruebas del propietario, fuera de esta entrega.

La IA valoraba el Nexo vacío cuando el comandante estaba desplegado y contaba dos veces su Vida; ahora elige el objetivo real. También evita gastar Deseo de Poder e Impulso sin utilidad. Nueve regresiones nuevas.

Simulación comparativa: 116 enfrentamientos con semillas compartidas. Cortes al turno 120: 47 antes, cero después; mediana 82,5→31 turnos. Genios: 31 victorias/68 partidas en los grupos donde fue el bando evaluado. No demuestra equilibrio perfecto: falta valoración humana y ampliar muestras por rival. No se abarataron criaturas.

Verificación de la copia de pruebas: 4111 pruebas aprobadas y 12 omitidas, build/lint correctos y comprobaciones de navegador a 1920×1080, 1366×768 y 975×810. La entrega selectiva pasó 4108 pruebas/12 omitidas, build/lint y 32 comprobaciones de navegador (29 producción y tres internas de desarrollo); resultados en PRUEBAS.md. Las tres pruebas locales adicionales pertenecen a prototipos excluidos de la entrega.

## Qué falta

Valoración humana del equilibrio y una partida real de multijugador entre dos equipos. La lógica determinista está cubierta por pruebas; no se ha verificado una sala real entre dos personas en esta entrega.

## Recuentos que comprueban las pruebas

30 pueblos; 60 comandantes; 1492 cartas; 30 mazos iniciales. Al añadir contenido, actualizar las expectativas que indique npm run test y mantener legalidad de mazos.
