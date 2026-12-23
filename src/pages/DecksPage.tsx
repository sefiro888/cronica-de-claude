import { useMemo, useState, type CSSProperties } from 'react'
import { FACTION_BY_ID, STARTER_DECKS, commanderForDeck } from '../game'
import { PackOpening } from '../components/PackOpening'
import { FactionSigil } from '../components/FactionSigil'
import { usePreferences } from '../store/preferences'
import { factionDiscoveryProgress, useCollection } from '../store/collection'
import { useDecks } from '../store/decks'
import { aiRecords, summarizeByDeck, useRecords } from '../store/records'
import { FACTION_LABELS } from '../utils/cardLabels'
import { withBase } from '../utils/assets'
import { DeckEditor } from './decks/DeckEditor'
import { DeckChronicle } from './decks/DeckChronicle'
import styles from './DecksPage.module.css'

type DeckOrder = 'game' | 'name' | 'played' | 'discovered'

export function DecksPage() {
  const selectedDeckId = usePreferences((state) => state.selectedDeckId)
  const selectDeck = usePreferences((state) => state.setSelectedDeck)
  const favoriteDecks = usePreferences((state) => state.favoriteDecks)
  const commanders = usePreferences((state) => state.commanderByDeck)
  const owned = useCollection((state) => state.owned)
  const shards = useCollection((state) => state.shards)
  const factionPacks = useCollection((state) => state.factionPacks)
  const records = useRecords((state) => state.records)
  const activeLists = useDecks((state) => state.active)
  const [order, setOrder] = useState<DeckOrder>('game')
  const [openingPack, setOpeningPack] = useState(false)
  const selected = STARTER_DECKS.find((deck) => deck.id === selectedDeckId) ?? STARTER_DECKS[0]!

  const sortedDecks = useMemo(() => {
    const played = new Map(summarizeByDeck(aiRecords(records)).map((entry) => [entry.deckId, entry.played]))
    const share = new Map(STARTER_DECKS.map((deck) => {
      const { have, total } = factionDiscoveryProgress(deck.faction, owned)
      return [deck.id, have / Math.max(1, total)] as const
    }))
    const favorite = (id: string) => Number(favoriteDecks.includes(id))
    return [...STARTER_DECKS].sort((a, b) => favorite(b.id) - favorite(a.id) || (
      order === 'name' ? a.name.localeCompare(b.name, 'es')
        : order === 'played' ? (played.get(b.id) ?? 0) - (played.get(a.id) ?? 0)
          : order === 'discovered' ? share.get(b.id)! - share.get(a.id)!
            : 0))
  }, [favoriteDecks, order, owned, records])

  const discovery = factionDiscoveryProgress(selected.faction, owned)
  const waiting = factionPacks[selected.faction] ?? 0

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Taller de Mazos</h1>
          <p className={styles.headerLead}>Elige una facción y monta tus 50 cartas: 20 fuentes de Esencia y 30 de acción. Las que faltan salen en los sobres o se forjan con Esquirlas.</p>
        </div>
        <div className={styles.headerWallet}>
          <div className={styles.walletPill}>
            <small>{FACTION_LABELS[selected.faction]}</small>
            <strong>{discovery.have} de {discovery.total}</strong>
          </div>
          <div className={styles.walletPill}>
            <small>Esquirlas</small>
            <strong>{shards}</strong>
          </div>
          {waiting > 0 && (
            <button type="button" className={styles.packBtn} onClick={() => setOpeningPack(true)}>
              Abrir sobre de {FACTION_LABELS[selected.faction]} ({waiting})
            </button>
          )}
        </div>
      </header>
      {/* Tira compacta de facciones: evita un muro gigante antes del editor y
          mantiene visible el nombre del mazo para cambiar al vuelo sin marear. */}
      <div className={styles.stripTools}>
        <label>
          Ordenar mazos
          <select value={order} onChange={(event) => setOrder(event.target.value as DeckOrder)}>
            <option value="game">Orden del juego</option>
            <option value="name">Nombre</option>
            <option value="played">Más jugados</option>
            <option value="discovered">Más descubiertos</option>
          </select>
        </label>
        <span>Los favoritos van siempre delante.</span>
      </div>
      <div className={styles.deckStripWrap}>
        <div className={styles.deckGallery} role="group" aria-label="Mazos">
          {sortedDecks.map((deck) => {
            const commander = commanderForDeck(deck, commanders[deck.id])
            return (
              <button
                key={deck.id}
                type="button"
                className={styles.deckBanner}
                data-active={deck.id === selected.id}
                aria-pressed={deck.id === selected.id}
                onClick={() => selectDeck(deck.id)}
                style={{ '--accent': FACTION_BY_ID[deck.faction].accentColor } as CSSProperties}
              >
                <img src={withBase(commander.art.webp)} alt="" loading="lazy" />
                <span className={styles.bannerSigil}><FactionSigil faction={deck.faction} size="small" decorative /></span>
                <span className={styles.bannerText}>
                  <strong>{favoriteDecks.includes(deck.id) ? '★ ' : ''}{deck.name}</strong>
                  <small>{commander.name}</small>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <DeckEditor key={`${selected.id}:${activeLists[selected.id] ?? 'inicial'}`} selected={selected} />
      <DeckChronicle commanderName={commanderForDeck(selected, commanders[selected.id]).name} />
      {openingPack && <PackOpening faction={selected.faction} onClose={() => setOpeningPack(false)} />}
    </div>
  )
}
