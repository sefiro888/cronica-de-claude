import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { cardStoryState } from '../game/cardStories'
import { useSearchParams } from 'react-router-dom'
import { Card, CardInspector, GlossaryPanel } from '../components'
import { CardDiary } from '../components/CardDiary'
import { cardStatLine, useCardStats } from '../store/cardStats'
import { CARDS, CARD_TYPES, FACTION_BY_ID, FACTION_IDS, RARITIES, legendEpithet, type CardDefinition, type CardType, type FactionId, type Rarity } from '../game'
import { NAMED_ABILITIES } from '../game/namedAbilities'
import { RarityGem } from '../components/RarityGem'
import { cardWalk } from '../components/inspector/cardWalk'
import { CardComparison } from '../components/CardComparison'
import { ForgeDialog } from '../components/ForgeDialog'
import { LockedCard } from '../components/LockedCard'
import { ModeHero } from '../components/ModeHero'
import { Pager } from '../components/Pager'
import { factionDiscoveryProgress, isCardDiscovered, useCollection } from '../store/collection'
import { usePreferences } from '../store/preferences'
import { FACTION_LABELS, KEYWORD_LABELS, RARITY_LABELS, TYPE_LABELS, shortFactionName, totalCost } from '../utils/cardLabels'
import { withBase } from '../utils/assets'
import { essenceArt } from '../utils/essences'
import styles from './GalleryPage.module.css'

type FilterValue<T extends string> = 'all' | T

/**
 * Órdenes de la galería. Con 90 diseños, el orden de colección está bien para
 * hojear el archivo entero, pero para comparar cartas entre sí (¿qué hay
 * barato de Sombra? ¿cuáles son las míticas?) hace falta reordenar.
 */
type SortId = 'collection' | 'cost-asc' | 'cost-desc' | 'name' | 'rarity'

const SORTS: readonly { value: SortId; label: string }[] = [
  { value: 'collection', label: 'Orden de colección' },
  { value: 'cost-asc', label: 'Coste: de menor a mayor' },
  { value: 'cost-desc', label: 'Coste: de mayor a menor' },
  { value: 'name', label: 'Nombre (A–Z)' },
  { value: 'rarity', label: 'Rareza' },
]

/** De más común a más rara, para el orden por rareza. */
const RARITY_ORDER: Readonly<Record<Rarity, number>> = { common: 0, uncommon: 1, rare: 2, mythic: 3 }

const FACTION_TABS: readonly FilterValue<FactionId>[] = ['all', ...FACTION_IDS]

/**
 * Cartas por página. Antes se iban añadiendo solas al bajar y la Galería no
 * tenía fondo: ni se sabía cuánto faltaba ni se podía volver a una carta vista.
 * Veinticuatro son filas enteras con tres columnas y con cuatro.
 */
const CARDS_PER_PAGE = 24

const ABILITY_NAMES = NAMED_ABILITIES.map(({ name }) => name).sort((a, b) => a.localeCompare(b, 'es'))

export function GalleryPage() {
  const [query, setQuery] = useState('')
  const [faction, setFaction] = useState<FilterValue<FactionId>>('all')
  const [type, setType] = useState<FilterValue<CardType>>('all')
  const [rarity, setRarity] = useState<FilterValue<Rarity> | 'legend'>('all')
  const [cost, setCost] = useState('all')
  const [keyword, setKeyword] = useState('all')
  const [sort, setSort] = useState<SortId>('collection')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [discoveryFilter, setDiscoveryFilter] = useState<'all' | 'known' | 'unknown' | 'unplayed'>('all')
  const owned = useCollection((state) => state.owned)
  const [compareMode, setCompareMode] = useState(false)
  const [compareIds, setCompareIds] = useState<readonly string[]>([])
  const favoriteCards = usePreferences((state) => state.favoriteCards)
  const [inspected, setInspected] = useState<CardDefinition>()
  // Paleta de cartas (Ctrl+K): «?carta=id» abre esa carta directamente.
  const [params, setParams] = useSearchParams()
  const linkedCard = params.get('carta')
  const cardStats = useCardStats((state) => state.stats)
  const shownCard = inspected ?? (linkedCard ? CARDS.find((entry) => entry.id === linkedCard) : undefined)
  const closeInspector = () => {
    setInspected(undefined)
    if (linkedCard) setParams({}, { replace: true })
  }
  const [glossaryOpen, setGlossaryOpen] = useState(false)
  // Ordenadas por su nombre en español, que es lo que se lee en el desplegable
  // (ordenarlas por el id interno dejaba un orden aparentemente arbitrario).
  const keywords = useMemo(
    () => [...new Set(CARDS.flatMap((card) => card.keywords))]
      .sort((a, b) => KEYWORD_LABELS[a].localeCompare(KEYWORD_LABELS[b], 'es')),
    [],
  )

  useEffect(() => {
    if (!shownCard) return
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setInspected(undefined)
      if (linkedCard) setParams({}, { replace: true })
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [shownCard, linkedCard, setParams])

  const setCount = useMemo(() => new Set(CARDS.map((card) => card.set)).size, [])
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('es')
    return CARDS.filter((card) => {
      if (faction !== 'all' && card.faction !== faction) return false
      if (type !== 'all' && card.type !== type) return false
      if (rarity === 'legend' ? !legendEpithet(card) : rarity !== 'all' && card.rarity !== rarity) return false
      const value = totalCost(card.cost.generic, card.cost.colored)
      if (cost === '0-2' && value > 2) return false
      if (cost === '3-4' && (value < 3 || value > 4)) return false
      if (cost === '5+' && value < 5) return false
      // Las palabras clave van por su id; las habilidades con nombre, por el nombre que abre su regla.
      if (keyword !== 'all' && !card.keywords.includes(keyword as never) && !card.rules.includes(`${keyword}: `)) return false
      if (onlyFavorites && !favoriteCards.includes(card.id)) return false
      const known = isCardDiscovered(card.id, owned)
      if (discoveryFilter === 'known' && !known) return false
      if (discoveryFilter === 'unknown' && known) return false
      if (discoveryFilter === 'unplayed' && (!known || card.type === 'mana' || cardStats[card.id]?.played)) return false
      // Buscar por nombre o texto no debe destripar una carta por descubrir.
      if (normalized && !known) return false
      if (normalized && !`${card.name} ${card.subtype ?? ''} ${card.rules} ${card.flavor}`.toLocaleLowerCase('es').includes(normalized)) return false
      return true
    })
  }, [cost, faction, keyword, query, rarity, type, onlyFavorites, favoriteCards, owned, discoveryFilter, cardStats])

  const ordered = useMemo(() => {
    const list = [...filtered]
    const byCost = (card: CardDefinition) => totalCost(card.cost.generic, card.cost.colored)
    switch (sort) {
      case 'cost-asc': return list.sort((a, b) => byCost(a) - byCost(b) || a.name.localeCompare(b.name, 'es'))
      case 'cost-desc': return list.sort((a, b) => byCost(b) - byCost(a) || a.name.localeCompare(b.name, 'es'))
      case 'name': return list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
      case 'rarity': return list.sort((a, b) => RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity] || a.name.localeCompare(b.name, 'es'))
      default: return list
    }
  }, [filtered, sort])

  const knownCards = useMemo(() => ordered.filter((card) => isCardDiscovered(card.id, owned)), [ordered, owned])

  // Se vuelve a la primera página al cambiar de filtro u orden.
  const [turned, setTurned] = useState<{ readonly list: readonly CardDefinition[]; readonly page: number }>({ list: ordered, page: 0 })
  const page = turned.list === ordered ? turned.page : 0
  const pageCount = Math.ceil(ordered.length / CARDS_PER_PAGE)
  const cards = useRef<HTMLElement>(null)
  const turnTo = (next: number) => { setTurned({ list: ordered, page: next }); cards.current?.scrollIntoView({ block: 'start' }) }
  const [filtersOpen, setFiltersOpen] = useState(false)
  const activeFilters = [type, rarity, cost, keyword, discoveryFilter].filter((value) => value !== 'all').length + (sort === 'collection' ? 0 : 1)

  // Recuento por rareza sobre las cartas visibles: da a la galería aire de álbum.
  const rarityCounts = useMemo(() => {
    const counts = Object.fromEntries(RARITIES.map((value) => [value, 0])) as Record<Rarity, number>
    for (const card of filtered) counts[card.rarity] += 1
    return counts
  }, [filtered])

  return (
    <>
    <ModeHero compact painting="territorios-umbrales-v1" focus={[0.5, 0.5]} emblem="coleccion" light="#9fb8ff" eyebrow={`Archivo del Nexo · ${setCount} conjuntos`} title="Galería de cartas">
      <p>Cada criatura, hechizo y ruina de los 30 pueblos. Pulsa una carta para verla en su mundo.</p>
    </ModeHero>
    <div className={styles.page}>
      <div className={styles.tools}>
        <input className={styles.search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, regla o historia…" aria-label="Buscar cartas" />
        <button type="button" className={styles.headerButton} aria-expanded={filtersOpen} aria-controls="filtros" onClick={() => setFiltersOpen((v) => !v)}>
          Filtros{activeFilters > 0 && ` (${activeFilters})`} <svg className={styles.chevron} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
        </button>
        <button
          type="button"
          className={styles.headerButton}
          aria-pressed={onlyFavorites}
          onClick={() => setOnlyFavorites((v) => !v)}
        >
          {onlyFavorites ? '★ Favoritas' : '☆ Favoritas'} ({favoriteCards.length})
        </button>
        <button
          type="button"
          className={styles.headerButton}
          aria-pressed={compareMode}
          onClick={() => { setCompareMode((v) => !v); setCompareIds([]) }}
        >
          ⚖ {compareMode ? 'Salir de comparar' : 'Comparar'}
        </button>
        <button type="button" className={styles.headerButton} onClick={() => setGlossaryOpen(true)}>Glosario</button>
      </div>
      <div id="filtros" className={styles.filters} hidden={!filtersOpen}>
        <select className={styles.select} value={type} onChange={(event) => setType(event.target.value as FilterValue<CardType>)} aria-label="Filtrar por tipo"><option value="all">Todos los tipos</option>{CARD_TYPES.map((value) => <option key={value} value={value}>{TYPE_LABELS[value]}</option>)}</select>
        <select className={styles.select} value={rarity} onChange={(event) => setRarity(event.target.value as typeof rarity)} aria-label="Filtrar por rareza"><option value="all">Toda rareza</option>{RARITIES.map((value) => <option key={value} value={value}>{RARITY_LABELS[value]}</option>)}<option value="legend">Leyendas de cada pueblo</option></select>
        <select className={styles.select} value={cost} onChange={(event) => setCost(event.target.value)} aria-label="Filtrar por coste"><option value="all">Cualquier coste</option><option value="0-2">Coste 0–2</option><option value="3-4">Coste 3–4</option><option value="5+">Coste 5+</option></select>
        <select className={styles.select} value={keyword} onChange={(event) => setKeyword(event.target.value)} aria-label="Filtrar por palabra clave"><option value="all">Cualquier habilidad</option>
          <optgroup label="Palabras clave">{keywords.map((value) => <option key={value} value={value}>{KEYWORD_LABELS[value]}</option>)}</optgroup>
          <optgroup label="Habilidades">{ABILITY_NAMES.map((name) => <option key={name} value={name}>{name}</option>)}</optgroup>
        </select>
        <select className={styles.select} value={sort} onChange={(event) => setSort(event.target.value as SortId)} aria-label="Ordenar las cartas">{SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
        <select className={styles.select} value={discoveryFilter} onChange={(event) => setDiscoveryFilter(event.target.value as typeof discoveryFilter)} aria-label="Filtrar por descubrimiento">
          <option value="all">Todas las cartas</option><option value="known">Descubiertas</option><option value="unknown">Por descubrir</option><option value="unplayed">Aún no jugadas</option>
        </select>
      </div>
      <div className={styles.factionTabs}>{FACTION_TABS.map((value) => 
        <button key={value} type="button" className={styles.factionTab} data-active={faction === value} aria-pressed={faction === value} style={value === 'all' ? undefined : { '--accent': FACTION_BY_ID[value].accentColor } as CSSProperties} onClick={() => setFaction(value)}>
          {value !== 'all' && <img src={withBase(essenceArt(value))} alt="" loading="lazy" decoding="async" draggable={false} />}
          {value === 'all' ? 'Todas' : shortFactionName(value)}
        </button>
      )}</div>
      <div className={styles.collectionBar} aria-label="Recuento por rareza">
        <span className={styles.count} aria-live="polite"><strong>{filtered.length}</strong> de {CARDS.length} diseños</span>
        {RARITIES.map((value) => (
          <span key={value} className={styles.collectionStat} data-rarity={value}>
            <RarityGem rarity={value} compact />
            <strong>{rarityCounts[value]}</strong>
            <small>{RARITY_LABELS[value]}</small>
          </span>
        ))}
      </div>
      {faction !== 'all' && (() => {
        const discovery = factionDiscoveryProgress(faction, owned)
        return (
          <div className={styles.discovery} style={{ '--accent': FACTION_BY_ID[faction].accentColor } as CSSProperties}>
            <span>{FACTION_LABELS[faction]} · {discovery.have} de {discovery.total}</span>
            <i><b style={{ width: `${(discovery.have / Math.max(1, discovery.total)) * 100}%` }} /></i>
          </div>
        )
      })()}
      {compareMode && (
        <section className={styles.compare} aria-label="Comparador de cartas">
          <header>
            <strong>{compareIds.length === 0 ? 'Elige dos cartas para compararlas' : compareIds.length === 1 ? 'Elige otra carta' : 'Cara a cara'}</strong>
            {compareIds.length > 0 && <button type="button" className={styles.headerButton} onClick={() => setCompareIds([])}>Limpiar</button>}
          </header>
          {compareIds.length > 0 && <CardComparison ids={compareIds} />}
        </section>
      )}
      <section ref={cards} className={styles.grid} aria-label="Cartas">{ordered.slice(page * CARDS_PER_PAGE, (page + 1) * CARDS_PER_PAGE).map((card) => isCardDiscovered(card.id, owned) ? (
        <Card
          key={card.id}
          card={card}
          size="gallery"
          selected={compareMode && compareIds.includes(card.id)}
          onSelect={(c) => {
            if (compareMode) {
              setCompareIds((prev) => prev.includes(c.id) ? prev.filter((id) => id !== c.id) : prev.length < 2 ? [...prev, c.id] : [prev[1]!, c.id])
              return
            }
            setInspected(c)
          }}
          onInspect={setInspected}
        />
      ) : <LockedCard key={card.id} card={card} className={styles.lockedCard!} onSelect={() => setInspected(card)} />)}{filtered.length === 0 && <div className={styles.empty}>Ninguna carta coincide con estos filtros.</div>}</section>
      <Pager label="Páginas de la galería" page={page} count={pageCount} onPage={turnTo} />
      {shownCard && !isCardDiscovered(shownCard.id, owned) && <ForgeDialog card={shownCard} onClose={closeInspector} />}
      <CardInspector customizable extra={shownCard && <CardDiary card={shownCard} />} card={shownCard && isCardDiscovered(shownCard.id, owned) ? shownCard : null} onClose={closeInspector} navigation={cardWalk(knownCards, shownCard, setInspected)} playRecord={shownCard ? cardStatLine(cardStats[shownCard.id]) : undefined} story={shownCard ? cardStoryState(shownCard.id, cardStats[shownCard.id]?.played ?? 0) : undefined} />
      {glossaryOpen && <GlossaryPanel onClose={() => setGlossaryOpen(false)} />}
    </div>
    </>
  )
}
