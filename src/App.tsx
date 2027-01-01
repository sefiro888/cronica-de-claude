import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ChunkErrorBoundary, clearChunkReloadFlag } from './ChunkErrorBoundary'
import { AppShell } from './layout/AppShell'
import { LoadingArt, Threshold } from './layout/Threshold'
import { OpeningCinematic } from './intro/OpeningCinematic'
import { HomePage } from './pages/HomePage'

const BattlePage = lazy(() => import('./pages/BattlePage').then((module) => ({ default: module.BattlePage })))
const DecksPage = lazy(() => import('./pages/DecksPage').then((module) => ({ default: module.DecksPage })))
const AlbumPage = lazy(() => import('./pages/AlbumPage').then((module) => ({ default: module.AlbumPage })))
const GalleryPage = lazy(() => import('./pages/GalleryPage').then((module) => ({ default: module.GalleryPage })))
const IllustrationsPage = lazy(() => import('./pages/IllustrationsPage').then((module) => ({ default: module.IllustrationsPage })))
const MultiplayerPage = lazy(() => import('./pages/MultiplayerPage').then((module) => ({ default: module.MultiplayerPage })))
const PlayPage = lazy(() => import('./pages/PlayPage').then((module) => ({ default: module.PlayPage })))
const LeaguePage = lazy(() => import('./pages/LeaguePage').then((module) => ({ default: module.LeaguePage })))
const TrioPage = lazy(() => import('./pages/TrioPage').then((module) => ({ default: module.TrioPage })))
const TowerPage = lazy(() => import('./pages/TowerPage').then((module) => ({ default: module.TowerPage })))
const LearnPage = lazy(() => import('./pages/LearnPage').then((module) => ({ default: module.LearnPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const RoadmapPage = lazy(() => import('./pages/info/RoadmapPage').then((module) => ({ default: module.RoadmapPage })))
const LicensesPage = lazy(() => import('./pages/info/LicensesPage').then((module) => ({ default: module.LicensesPage })))
const ScenarioAtlasPage = lazy(() => import('./pages/ScenarioAtlasPage').then((module) => ({ default: module.ScenarioAtlasPage })))
/** Banco de pruebas de los efectos: solo en desarrollo, no llega al juego publicado. */
const EffectsLab = import.meta.env.DEV ? lazy(() => import('./pages/dev/EffectsLab').then((module) => ({ default: module.EffectsLab }))) : undefined

export function App() {
  // Un montaje sin errores confirma que los fragmentos de esta sesión
  // cargan bien: libera el aviso de recarga por si hiciera falta otra
  // vez más adelante (otro despliegue mientras esta pestaña sigue abierta).
  useEffect(() => clearChunkReloadFlag(), [])

  return (
    <ChunkErrorBoundary>
      <OpeningCinematic />
      <Threshold />
      <Suspense fallback={<LoadingArt />}>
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
            <Route path="serie" element={<TrioPage />} />
            <Route path="liga" element={<LeaguePage />} />
            <Route path="atlas" element={<ScenarioAtlasPage />} />
            <Route path="aprender" element={<LearnPage />} />
            <Route path="hoja-de-ruta" element={<RoadmapPage />} />
            <Route path="licencias" element={<LicensesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="battle" element={<BattlePage />} />
            {EffectsLab && <Route path="efectos" element={<EffectsLab />} />}
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ChunkErrorBoundary>
  )
}
