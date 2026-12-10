## Qué cambia

<!-- Una o dos frases, para jugadores si el cambio se ve en el juego. -->

## Cómo se ha comprobado

- [ ] `npx tsc -p tsconfig.app.json --noEmit` sin errores
- [ ] `npx eslint src` sin avisos
- [ ] `npx vitest run` en verde (indica el total de pruebas)
- [ ] e2e de las pantallas tocadas: `E2E_PORT=4198 npx playwright test e2e/…`
- [ ] Si se han tocado botones o Jugar: `e2e/mobile.spec.ts` (objetivos táctiles; no corre en CI)
- [ ] Si se han tocado cartas o reglas: `PROP_GAMES=150 npx vitest run src/game/engine-properties.test.ts`
- [ ] Si cambia cómo juega la IA: revisada la diferencia de `src/game/ai-regression.test.ts`
- [ ] Visto en la vista previa (captura o medida)

## Registro compartido

- [ ] Actualizado `docs/ESTADO-Y-SIGUIENTE.md` (fecha, cambios, pruebas, qué está publicado)
- [ ] Marcado en `docs/CHECKLIST-2026-12-09.md` y `docs/MEJORAS-EXPLICADAS-2026-12-09.md`
- [ ] Si se ve en el juego: línea nueva en `src/pages/home/releaseNotes.ts`

## Recordatorios

- Sin marcos ni bordes 3D en las cartas del tablero.
- Sin cambios de equilibrio por porcentaje de victorias.
- No se suben `assets-source/grab3d`, `assets-source/tevy`, `public/assets/obstacles/colossus-fossil.glb` ni `tools/blender/*`.
