# Animación

**Una animación nunca decide nada.** Cuando algo se mueve en la mesa, el motor
ya lo ha resuelto: no puede cambiar el objetivo, el daño, la Vida ni la casilla.

## El camino de una jugada

1. [El motor](src/game/engine.ts) resuelve la acción y añade sus eventos
   (`attack`, `damage`, `move`, `spell`, `nexus-damage`…), cada uno con quién,
   dónde, cuánto y un `durationMs`.
2. [La tienda](src/store/match.ts) los guarda y los va entregando.
3. [eventTiming.ts](src/battle/eventTiming.ts) les pone ritmo según la velocidad
   que ha elegido el jugador.
4. [EventEffects.tsx](src/battle/EventEffects.tsx), [Board3D.tsx](src/battle/Board3D.tsx)
   y [eventSound.ts](src/battle/eventSound.ts) los convierten en luz,
   movimiento y sonido.

## Añadir un efecto

1. Resolución y evento en el motor, con una prueba que mire el estado.
2. Dibujo del evento en `src/battle`, reaprovechando los estilos de
   [spellStyle.ts](src/battle/spellStyle.ts) y
   [attackStyle.ts](src/battle/attackStyle.ts) si encajan.
3. Texto en [presentation.ts](src/battle/presentation.ts) para la crónica y los
   lectores de pantalla.
4. Partículas con [presupuesto](src/battle/particleBudget.ts): en calidad baja
   tiene que verse lo mismo con menos.

## Lo que no se negocia

- La mesa se puede usar aunque la animación se salte o vaya acelerada.
- Con «movimiento reducido» no hay sacudidas, destellos ni cámara en marcha.
- Las cartas del tablero van sin marco ni bordes 3D.
- Lo que anuncia la vista previa sale del cálculo del motor, no de una
  estimación.
- Nada de geometría o materiales nuevos en cada fotograma: se crean una vez y
  se sueltan al desmontar.
