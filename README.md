# Crónicas del Nexo

**[▶ Jugar en el navegador](https://sefiro888.github.io/cronica-de-claude/)** —
sin instalar nada. Es un juego para PC.

Juego táctico de cartas de fantasía, en español. Dos ejércitos se enfrentan
sobre un tablero de 8×8 en 3D: despliegas tus cartas, mueves, atacas y quiebras
el Nexo rival. Contra la IA o contra un amigo por internet.

## Qué trae

- **28 pueblos** con sus reglas, su escenario en 3D, su música y su forma de
  jugar. Todos abiertos desde el primer día.
- **56 comandantes**, dos por pueblo, cada uno con su pasiva, su poder de una
  vez por partida y su voz.
- **Escaramuza** contra la IA en cuatro dificultades, con reglas opcionales.
- **Torre del Nexo**: combates encadenados en los que las heridas se arrastran.
- **Liga** de 28 equipos y Copa del Nexo para los ocho mejores.
- **Duelo con un amigo**: sala con código de cinco letras. Sin cuentas ni
  registros.
- **Colección**: sobres de cartas, álbum, mazos propios con un pueblo aliado y
  un visor con las 1.387 cartas.
- **Aprender**: lecciones y mesas de prueba para cada mecánica.
- Repetición de partidas, crónica de la batalla, historial y logros.

Las reglas completas están en **[GAME_RULES.md](GAME_RULES.md)**.

## Cómo está el proyecto (27 de diciembre de 2026)

**Funciona y está publicado:** el juego completo descrito arriba.

| Zona | Estado |
| --- | --- |
| Equilibrio | Cerrado el 26 de diciembre: 27 de 28 pueblos ganan entre el 40 y el 60 % (ordenador contra ordenador) |
| Duelo por internet | Activo, con Supabase gratuito. Si no conecta, mirar si el proyecto se ha pausado por falta de uso |
| Imágenes | Faltan 22 láminas del bestiario y 62 láminas grandes |
| Bestiario del Atlas | Apagado hasta tener sus láminas |

Lo último guardado puede no estar publicado todavía: `git log origin/main..HEAD`.

## Trabajar con varias IA

Todas usan esta carpeta, **de una en una**.

| Archivo | Para qué |
| --- | --- |
| [AGENTS.md](AGENTS.md) | las normas, iguales para todas |
| [docs/TAREAS.md](docs/TAREAS.md) | qué falta y quién lo hace |
| [docs/ESTADO-Y-SIGUIENTE.md](docs/ESTADO-Y-SIGUIENTE.md) | portada corta: cómo está y trampas conocidas; lo antiguo, en `docs/historia` |
| [buzon/](buzon/LEEME.md) | donde se dejan los modelos y material descargado |

Para empezar un turno basta con decirle: «Lee AGENTS.md y haz tus tareas».

### Dónde está cada cosa

| Carpeta | Contenido |
| --- | --- |
| `src/game` | las reglas, las cartas y la IA rival |
| `src/battle` | el tablero en 3D, escenarios y animaciones |
| `src/pages`, `src/components` | pantallas y botones |
| `public/assets` | arte y sonido que usa el juego |
| `docs` | notas, encargos y diseños |
| `e2e` | pruebas en navegador |
| `tools` | utilidades (`tools/local` solo existe en este equipo) |

## Trabajar en el proyecto

Hace falta Node 20.19 o posterior.

```bash
npm install
npm run dev        # servidor de desarrollo
npm run test       # pruebas del motor y de la interfaz
npm run lint       # estilo del código
npm run build      # versión para publicar, en dist/
npm run test:e2e   # pruebas en un navegador de verdad
```

Las pruebas de navegador levantan su propio servidor. Para no chocar con otro
que ya esté abierto se elige puerto: en PowerShell, `$env:E2E_PORT = 4320`
antes de la orden; en Bash, `E2E_PORT=4320 npx playwright test`.

El duelo por internet necesita un proyecto de Supabase (basta el plan
gratuito). Sin sus dos claves, el resto del juego funciona igual.

### Por dónde empezar a leer

| Si quieres… | Lee |
| --- | --- |
| saber en qué punto está todo | [Estado y siguiente](docs/ESTADO-Y-SIGUIENTE.md) |
| conocer las normas del repositorio | [AGENTS.md](AGENTS.md) |
| entender cómo encajan las piezas | [ARCHITECTURE.md](ARCHITECTURE.md) |
| añadir o cambiar cartas y comandantes | [CARD_DATA_GUIDE.md](CARD_DATA_GUIDE.md) |
| tocar una animación | [ANIMATION_SYSTEM.md](ANIMATION_SYSTEM.md) |
| tocar un escenario | [SCENARIO_GUIDE.md](SCENARIO_GUIDE.md) |
| ver qué queda por hacer | [Tareas](docs/TAREAS.md) y [plan de acción](docs/PLAN-DE-ACCION-UNICO-2026-12-23.md) |

### Publicar

Cada subida a la rama `main` de
[sefiro888/cronica-de-claude](https://github.com/sefiro888/cronica-de-claude)
pasa las comprobaciones y publica el juego en el enlace de arriba. GitHub Pages
admite 1 GB por sitio y casi todo lo que ocupa el juego es arte: el reparto
está en [docs/PESO-CODEX.md](docs/PESO-CODEX.md).

## Créditos

El código, las ilustraciones y la música son propios del proyecto. Las
librerías y los pocos sonidos de terceros, con su licencia, aparecen dentro del
juego en «Licencias».
