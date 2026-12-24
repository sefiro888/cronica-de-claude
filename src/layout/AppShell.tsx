import { Fragment, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { FACTION_BY_ID, PLAYABLE_FACTIONS, STARTER_DECKS } from '../game'
import { SCENARIO_ENVIRONMENTS } from '../battle/scenarioEnvironments'
import { resolveScenario } from '../battle/scenarioForFaction'
import { useLastFaction } from '../store/lastFaction'
import { usePreferences } from '../store/preferences'
import { playSynthCue, subscribeSoundCaptions } from '../services/audio'
import { useAudioMix, useSoundtrack } from '../services/useAudioMix'
import { AchievementToast } from '../components/AchievementToast'
import { PlayerGate } from '../components/players/PlayerGate'
import { PadLegend } from '../input/PadLegend'
import { useGamepad } from '../input/useGamepad'
import { useOpening } from '../intro/openingStore'
import { watchPlayers } from '../store/players'
import { CardPalette } from './CardPalette'
import { FestiveLayer } from './FestiveLayer'
import { useFactionCursor } from './factionCursor'
import { HintLayer } from './HintLayer'
import { ListeningBar } from './ListeningBar'
import { scenarioMusic } from '../battle/scenarios/factionStages'
import { useListening } from '../store/listening'
import { useArrivalScroll } from './useArrivalScroll'
import { warmPages } from './warmPages'
import { withBase } from '../utils/assets'
import styles from './AppShell.module.css'

/**
 * Icono de cada sección (trazos propios, 24×24). Sustituyen a los números
 * 01–08, que no decían nada: ahora cada sección se reconoce de un vistazo.
 */
const ICONS = {
  home: 'M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  play: 'M5 19 15 9M9 5l10 10M14 4l6 6M4 14l6 6M7 17l-3 3M17 7l3-3',
  tower: 'M7 21V8l-2-2V3h2v2h2V3h2v2h2V3h2v2h2V3h2v3l-2 2v13ZM10 21v-4h4v4M10 11h4',
  atlas: 'M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20ZM9 4v13.5M15 6.5V20',
  versus: 'M8 8a3 3 0 1 0 .01 0ZM16 8a3 3 0 1 0 .01 0ZM3 20c0-3 2.2-5 5-5s5 2 5 5M11 20c0-3 2.2-5 5-5s5 2 5 5',
  gallery: 'M9.5 3.5h6l1 .9v14.2l-1 .9h-6l-1-.9V4.4ZM8.5 6 4 7.6l3.4 11.1 1.1-.4M16.5 6 21 7.6l-3.4 11.1-1.1-.4M12.5 8.5v5',
  art: 'M4 5h16v14H4ZM4 15l5-5 4 4 3-3 4 4M15.5 8.5h.01',
  decks: 'M6 7h11v13H6ZM9 4h11v13M3 10v10',
  // Copa: cáliz con asas y peana.
  league: 'M7 4h10v4a5 5 0 0 1-10 0ZM7 6H4.5a2.5 2.5 0 0 0 2.6 3.4M17 6h2.5a2.5 2.5 0 0 1-2.6 3.4M12 13v4M8.5 20h7M9.5 17h5',
  album: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2ZM5 18a2 2 0 0 1 2-2h12M12 7l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 13l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4Z',
} as const

/**
 * Secciones de la barra. `groupEnd` cierra un grupo y pone después un rombo
 * separador: jugar (Inicio, Jugar, Torre, Liga), mundo (Atlas, Multijugador) y
 * colección (Galería, Ilustraciones, Mazos, Álbum).
 */
const links: readonly { readonly to: string; readonly label: string; readonly icon: keyof typeof ICONS; readonly primary?: boolean; readonly groupEnd?: boolean }[] = [
  { to: '/', label: 'Inicio', icon: 'home' },
  { to: '/play', label: 'Jugar', icon: 'play', primary: true },
  { to: '/tower', label: 'Torre', icon: 'tower' },
  { to: '/liga', label: 'Liga', icon: 'league', groupEnd: true },
  { to: '/atlas', label: 'Atlas', icon: 'atlas' },
  { to: '/multiplayer', label: 'Multijugador', icon: 'versus', groupEnd: true },
  { to: '/gallery', label: 'Galería', icon: 'gallery' },
  { to: '/illustrations', label: 'Ilustraciones', icon: 'art' },
  { to: '/decks', label: 'Mazos', icon: 'decks' },
  { to: '/album', label: 'Álbum', icon: 'album' },
]

export function AppShell() {
  const location = useLocation()
  const { muted, setMuted, uiTextScale, uiHighContrast, soundCaptions } = usePreferences()
  const [caption, setCaption] = useState<string | null>(null)
  const isBattle = location.pathname === '/battle'
  const opening = useOpening((state) => state.stage)
  useEffect(() => watchPlayers(() => window.location.assign(import.meta.env.BASE_URL)), [])
  useGamepad(isBattle)
  useAudioMix()
  useArrivalScroll()

  // En batalla no: los ratos libres de la partida son para la partida.
  useEffect(() => {
    if (isBattle) return undefined
    const timer = window.setTimeout(warmPages, 2500)
    return () => window.clearTimeout(timer)
  }, [isBattle])

  useEffect(() => {
    document.documentElement.dataset.textScale = uiTextScale
    document.documentElement.dataset.uiContrast = uiHighContrast ? 'high' : 'normal'
  }, [uiTextScale, uiHighContrast])

  useEffect(() => {
    if (!soundCaptions) return
    let timer = 0
    const unsub = subscribeSoundCaptions((label) => {
      setCaption(label)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setCaption(null), 1900)
    })
    return () => {
      window.clearTimeout(timer)
      unsub()
    }
  }, [soundCaptions])
  const deckFaction = usePreferences((state) => STARTER_DECKS.find((deck) => deck.id === state.selectedDeckId)?.faction)
  useFactionCursor(deckFaction, !isBattle)
  // Tema de menús: la batalla monta el suyo (el del escenario), así que fuera
  // de /battle suena este y dentro no se pisan.
  // Si se está escuchando un lugar desde el Atlas (G41), ese lugar ocupa su sitio.
  const listening = useListening((state) => state.scene)
  useSoundtrack(listening ? scenarioMusic(listening) : 'menu', !isBattle, listening && SCENARIO_ENVIRONMENTS[listening].faction, listening, Boolean(listening))

  /**
   * En móvil la barra de secciones no cabe y se desplaza de lado. Al entrar en
   * una sección del final (Galería, Mazos) la barra se quedaba al principio:
   * no se veía ni el nombre de la sección ni su subrayado, así que no había
   * forma de saber dónde estabas. Aquí se trae la pestaña activa a la vista.
   */
  const navRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const activo = navRef.current?.querySelector<HTMLElement>('[data-active="true"]')
    // `block: 'nearest'` a propósito: sin él el navegador también desplaza la
    // página en vertical y la sección aparecería ya empezada.
    activo?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [location.pathname])

  /**
   * Sonidos de los menús (11 dic., a petición del propietario): elegir una
   * opción (Jugar, Torre, una facción, una sección…) suena a campanilla, y
   * pasar el ratón por un botón, a un roce muy suave. Se escucha en toda la
   * capa de menús en vez de en cada botón, así ninguno se queda mudo.
   */
  const hovered = useRef<Element | null>(null)
  const lastFaction = useLastFaction()
  const menuClick = (event: MouseEvent) => {
    const option = (event.target as Element).closest('a, button, [role="button"]')
    if (option && !option.closest('[data-silent-click]')) playSynthCue('ui-select')
  }
  const menuHover = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const option = (event.target as Element).closest('a, button, [role="button"]')
    if (option === hovered.current) return
    hovered.current = option
    if (option) playSynthCue('ui-hover')
  }

  const toggleSound = () => {
    if (muted) playSynthCue('ui')
    setMuted(!muted)
  }

  return (
    <>
      {/* Instancia única fuera de la rama battle/no-battle: si viviera duplicada
          en ambas, cada navegación entre /battle y el resto la remontaría y
          perdería el registro de qué logros ya se anunciaron en esta sesión. */}
      <AchievementToast />
      <HintLayer />
      <PadLegend isBattle={isBattle} />
      {!isBattle && <CardPalette />}
      {!isBattle && opening === 'closed' && <PlayerGate />}
      {isBattle ? (
        <Outlet />
      ) : (
        <div className={styles.shell} data-immersive={location.pathname === '/' || location.pathname === '/tower'}
          style={{ '--pueblo': FACTION_BY_ID[lastFaction].accentColor } as CSSProperties}
          onClickCapture={menuClick} onPointerOver={menuHover}>
          {/* F38: detrás de los menús, la tierra del último pueblo que has llevado. */}
          <img className={styles.worldBackdrop} src={withBase(SCENARIO_ENVIRONMENTS[resolveScenario('auto', lastFaction)].panorama)} alt="" aria-hidden="true" />
          <header className={styles.header}>
            <NavLink to="/" className={styles.brand} aria-label="Crónicas del Nexo, inicio">
              <span className={styles.brandMark} aria-hidden="true"><span className={styles.brandRing} /><span className={styles.brandStar}>✦</span></span>
              <span className={styles.brandText}>
                <strong>CRÓNICAS DEL NEXO</strong>
                <small>El destino está en tus cartas</small>
              </span>
            </NavLink>
            <nav ref={navRef} className={styles.nav} aria-label="Navegación principal">
              {links.map((link) => (
                <Fragment key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    className={styles.navLink}
                    data-active={location.pathname === link.to}
                    data-primary={link.primary || undefined}
                  >
                    <span className={styles.socket} aria-hidden="true">
                      <svg className={styles.navIcon} viewBox="0 0 24 24">
                        <path d={ICONS[link.icon]} />
                      </svg>
                    </span>
                    <span className={styles.navLabel}>{link.label}</span>
                  </NavLink>
                  {link.groupEnd && <span className={styles.navDivider} aria-hidden="true" />}
                </Fragment>
              ))}
            </nav>
            <div className={styles.actions}>
              <button className={styles.iconButton} onClick={toggleSound} aria-label={muted ? 'Activar sonido' : 'Silenciar'} title={muted ? 'Activar sonido' : 'Silenciar'}>
                {muted ? '◌' : '♪'}
              </button>
              <NavLink className={styles.iconButton} to="/settings" aria-label="Ajustes" title="Ajustes">⚙</NavLink>
            </div>
          </header>
          <main className={styles.main}><Outlet /></main>
          <FestiveLayer />
          <ListeningBar />
          <footer className={styles.footer}>
            <span className={styles.footerBrand}>✦ CRÓNICAS DEL NEXO</span>
            <span>{PLAYABLE_FACTIONS.length} FACCIONES · INFINITAS CRÓNICAS</span>
          </footer>
        </div>
      )}
      {soundCaptions && caption && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: isBattle ? 132 : 24,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 90,
            padding: '5px 14px',
            borderRadius: 999,
            background: 'rgba(8, 10, 16, 0.88)',
            border: '1px solid rgba(239, 202, 119, 0.45)',
            color: '#f5eddc',
            fontSize: 12,
            letterSpacing: '0.04em',
            pointerEvents: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
          }}
        >
          ♪ {caption}
        </div>
      )}
    </>
  )
}
