import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ChunkErrorBoundary, clearChunkReloadFlag } from './ChunkErrorBoundary'
import { FACTION_BY_ID, STARTER_DECKS } from './game'
import { FactionSigil } from './components'
import { AppShell } from './layout/AppShell'
import { OpeningCinematic } from './intro/OpeningCinematic'
import { HomePage } from './pages/HomePage'
import { usePreferences } from './store/preferences'

const BattlePage = lazy(() => import('./pages/BattlePage').then((module) => ({ default: module.BattlePage })))
const DecksPage = lazy(() => import('./pages/DecksPage').then((module) => ({ default: module.DecksPage })))
const AlbumPage = lazy(() => import('./pages/AlbumPage').then((module) => ({ default: module.AlbumPage })))
const GalleryPage = lazy(() => import('./pages/GalleryPage').then((module) => ({ default: module.GalleryPage })))
const IllustrationsPage = lazy(() => import('./pages/IllustrationsPage').then((module) => ({ default: module.IllustrationsPage })))
const MultiplayerPage = lazy(() => import('./pages/MultiplayerPage').then((module) => ({ default: module.MultiplayerPage })))
const PlayPage = lazy(() => import('./pages/PlayPage').then((module) => ({ default: module.PlayPage })))
const LeaguePage = lazy(() => import('./pages/LeaguePage').then((module) => ({ default: module.LeaguePage })))
const TowerPage = lazy(() => import('./pages/TowerPage').then((module) => ({ default: module.TowerPage })))
const LearnPage = lazy(() => import('./pages/LearnPage').then((module) => ({ default: module.LearnPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const ScenarioAtlasPage = lazy(() => import('./pages/ScenarioAtlasPage').then((module) => ({ default: module.ScenarioAtlasPage })))

function FactionLoadingFallback() {
  const selectedDeckId = usePreferences((s) => s.selectedDeckId)
  const deck = STARTER_DECKS.find((d) => d.id === selectedDeckId) ?? STARTER_DECKS[0]!
  const faction = FACTION_BY_ID[deck.faction]
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', color: 'var(--ivory)' }}>
      <div style={{ display: 'grid', gap: 12, placeItems: 'center', maxWidth: 420 }}>
        <FactionSigil faction={faction.id} size="large" decorative />
        <strong style={{ fontFamily: 'var(--epic)', color: 'var(--gold)', letterSpacing: '0.08em', fontSize: 18 }}>{faction.name}</strong>
        <p style={{ margin: 0, fontSize: 13, opacity: 0.78, fontStyle: 'italic' }}>{faction.description}</p>
      </div>
    </div>
  )
}

export function App() {
  // Un montaje sin errores confirma que los fragmentos de esta sesión
  // cargan bien: libera el aviso de recarga por si hiciera falta otra
  // vez más adelante (otro despliegue mientras esta pestaña sigue abierta).
  useEffect(() => clearChunkReloadFlag(), [])

  return (
    <ChunkErrorBoundary>
      <OpeningCinematic />
      <Suspense fallback={<FactionLoadingFallback />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="play" element={<PlayPage />} />
            <Route path="multiplayer" element={<MultiplayerPage />} />
            <Route path="gallery" element={<GalleryPage />} />
            <Route path="illustrations" element={<IllustrationsPage />} />
            <Route path="decks" element={<DecksPage />} />
            <Route path="album" element={<AlbumPage />} />
            <Route path="tower" element={<TowerPage />} />
            <Route path="liga" element={<LeaguePage />} />
            <Route path="atlas" element={<ScenarioAtlasPage />} />
            <Route path="aprender" element={<LearnPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="battle" element={<BattlePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ChunkErrorBoundary>
  )
}
