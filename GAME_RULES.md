# Reglas del juego

Dos jugadores compiten por quebrar el Nexo contrario en un tablero 8×8. Cada uno elige mazo y comandante. La mano inicial es de diez cartas y permite conservar o cambiar cartas. Se juega una fuente por turno y se paga Esencia para desplegar unidades, estructuras o hechizos. Las piezas se mueven y atacan según sus estadísticas y palabras clave.

El texto de la carta manda. «Una unidad» indica elección del jugador. «La unidad con más Ataque» se resuelve automáticamente. Escrutar permite colocar cartas arriba en el orden elegido o enviarlas al fondo. Los descartes propios se eligen. Una elección pendiente se resuelve antes de continuar el turno. Las [reglas opcionales](src/game/optionalRules.ts) solo se aplican si se activan al crear la partida.

Las definiciones vigentes están en [cartas](src/game/cards.ts), [comandantes](src/game/decks.ts), [motor](src/game/engine.ts) y [glosario](src/components/GlossaryText.tsx). [Diseño](docs/game-design.md) conserva el contexto de producto y puede incluir planes anteriores.
