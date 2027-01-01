import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card, CardInspector, FACTION_LABELS, RARITY_LABELS } from '../components'
import { cardWalk } from '../components/inspector/cardWalk'
import { ForgeDialog } from '../components/ForgeDialog'
import { LockedCard } from '../components/LockedCard'
import { PackOpening } from '../components/PackOpening'
import { ProfileShowcase } from '../components/ProfileShowcase'
import { withBase } from '../utils/assets'
import { essenceArt, essenceArtLarge } from '../utils/essences'
import { FACTION_BY_ID, FACTION_IDS, RARITIES, STARTER_DECKS, type CardDefinition, type FactionId } from '../game'
import { COLLECTIBLE_CARDS, collectionProgress, factionDiscoveryProgress, isCardDiscovered, totalPacks, useCollection } from '../store/collection'
import { useCardStats } from '../store/cardStats'
import { usePreferences } from '../store/preferences'
import { CardDiary } from '../components/CardDiary'
import { PickPack } from '../components/PickPack'
import { ComboBook } from './album/ComboBook'
import { PassportBook } from './album/PassportBook'
import { LegendHall } from './album/LegendHall'
import { Showcase } from './album/Showcase'
import { StandardStudio } from './album/StandardStudio'
import { WishList } from './album/WishList'
import { VariantHall } from './album/VariantHall'
import styles from './AlbumPage.module.css'

const CARDS_PER_PAGE = 48

const isFaction = (value: string | null): value is FactionId => FACTION_IDS.some((id) => id === value)

/**
 * Álbum de colección: los sobres por abrir, cuánto se ha descubierto de cada
 * facción y todas las cartas; las que faltan, en silueta y con un «?».
 */
export function AlbumPage() {
  const [params, setParams] = useSearchParams()
  const packs = useCollection((state) => state.packs)
  const factionPacks = useCollection((state) => state.factionPacks)
  const shards = useCollection((state) => state.shards)
  const owned = useCollection((state) => state.owned)
  const pending = useCollection(totalPacks)
  const selectedDeckId = usePreferences((state) => state.selectedDeckId)
  /** Desde la pantalla final se llega con «?abrir=<facción>»: el sobre ya espera abierto. */
  const requested = params.get('abrir')
  const [opening, setOpening] = useState<FactionId | 'nexo' | undefined>(() =>
    isFaction(requested) && (factionPacks[requested] ?? 0) > 0 ? requested : undefined)
  const openButton = useRef<HTMLButtonElement>(null)
  const [faction, setFaction] = useState<FactionId | 'all'>(() => (isFaction(requested) ? requested : 'all'))
  const [page, setPage] = useState(0)
  const [ownedOnly, setOwnedOnly] = useState(false)
  const [unplayedOnly, setUnplayedOnly] = useState(false)
  const [inspected, setInspected] = useState<CardDefinition>()
  const [locked, setLocked] = useState<CardDefinition>()
  const pick = useCollection((state) => state.pick)
  const [picking, setPicking] = useState(false)
  const cardStats = useCardStats((state) => state.stats)
  const progress = collectionProgress(owned)
  const shelf = useMemo(() => FACTION_IDS.map((id) => ({ id, ...factionDiscoveryProgress(id, owned) })), [owned])

  /** El sobre que abre el botón grande: primero el de la facción que miras, luego la tuya, luego cualquiera. */
  const ownFaction = STARTER_DECKS.find((deck) => deck.id === selectedDeckId)?.faction
  const hasPack = (id: FactionId | undefined): id is FactionId => Boolean(id && (factionPacks[id] ?? 0) > 0)
  const viewed = faction === 'all' ? undefined : faction
  const nextPack = hasPack(viewed) ? viewed : hasPack(ownFaction) ? ownFaction : FACTION_IDS.find(hasPack) ?? (packs > 0 ? 'nexo' as const : undefined)
  const nextAmount = nextPack === 'nexo' ? packs : nextPack ? factionPacks[nextPack] ?? 0 : 0

  const cards = useMemo(
    () => COLLECTIBLE_CARDS
      .filter((card) => faction === 'all' || card.faction === faction)
      .sort((a, b) =>
        Number(isCardDiscovered(b.id, owned)) - Number(isCardDiscovered(a.id, owned)) ||
        RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) ||
        a.collectorNumber - b.collectorNumber),
    [faction, owned],
  )
  const byRarity = RARITIES.map((rarity) => {
    const pool = COLLECTIBLE_CARDS.filter((card) => card.rarity === rarity)
    return { rarity, have: pool.filter((card) => isCardDiscovered(card.id, owned)).length, total: pool.length }
  })
  const filtered = cards.filter((card) =>
    (!ownedOnly || owned[card.id]) &&
    (!unplayedOnly || (isCardDiscovered(card.id, owned) && !cardStats[card.id]?.played)))
  const pageCount = Math.max(1, Math.ceil(filtered.length / CARDS_PER_PAGE))
  const currentPage = Math.min(page, pageCount - 1)
  const selectFaction = (id: FactionId | 'all') => { setFaction(id); setPage(0) }

  return (
    <>
      <div className={styles.page} inert={Boolean(opening) || picking || undefined}>
        <header className={styles.header}>
          <div>
            <h1 tabIndex={-1}>Álbum del Nexo</h1>
            <p className={styles.lead}>
              Cada victoria da 2 sobres de la facción con la que juegas y cada derrota, 1. Lo que sale se desbloquea para tus mazos.
            </p>
            <div className={styles.progress} role="img" aria-label={`${progress.have} de ${progress.total} cartas descubiertas`}>
              <span style={{ width: `${(progress.have / Math.max(1, progress.total)) * 100}%` }} />
              <strong>{progress.have} / {progress.total}</strong>
            </div>
            <ul className={styles.rarities}>
              {byRarity.map((entry) => (
                <li key={entry.rarity} data-rarity={entry.rarity}>
                  {RARITY_LABELS[entry.rarity]} <b>{entry.have}/{entry.total}</b>
                </li>
              ))}
            </ul>
          </div>
          <div
            className={styles.packBox}
            data-ready={pending > 0 || undefined}
            style={{ '--pack-accent': nextPack && nextPack !== 'nexo' ? FACTION_BY_ID[nextPack].accentColor : '#e9c46a' } as CSSProperties}
          >
            <span className={styles.packArt}>
              <img src={withBase('assets/interface/sobre-nexo-v1.webp')} alt="" />
              {nextPack && nextPack !== 'nexo' && <img className={styles.packSeal} src={withBase(essenceArtLarge(nextPack))} alt="" />}
            </span>
            <strong>{pending} {pending === 1 ? 'sobre' : 'sobres'} por abrir</strong>
            <small>{shards} Esquirlas de Nexo</small>
            <button ref={openButton} type="button" disabled={!nextPack} onClick={() => setOpening(nextPack)}>
              {!nextPack ? 'Juega para conseguir sobres' : nextPack === 'nexo' ? 'Abrir sobre' : `Abrir sobre de ${FACTION_LABELS[nextPack]} (${nextAmount})`}
            </button>
            {pick && <button type="button" className={styles.pickButton} onClick={() => setPicking(true)}>Elige una de tres</button>}
          </div>
        </header>

        <Showcase onOpen={setInspected} />
        <StandardStudio faction={ownFaction} />

        <section aria-label="Colección por facción">
          <ul className={styles.shelf}>
            {shelf.map((entry) => {
              const waiting = factionPacks[entry.id] ?? 0
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={styles.shelfItem}
                    aria-pressed={faction === entry.id}
                    data-complete={entry.have === entry.total || undefined}
                    style={{ '--accent': FACTION_BY_ID[entry.id].accentColor } as CSSProperties}
                    onClick={() => selectFaction(faction === entry.id ? 'all' : entry.id)}
                  >
                    <img src={withBase(essenceArt(entry.id))} alt="" loading="lazy" decoding="async" />
                    <span>
                      <strong>{FACTION_LABELS[entry.id]}</strong>
                      <small>{entry.have} de {entry.total}</small>
                      <i><b style={{ width: `${(entry.have / Math.max(1, entry.total)) * 100}%` }} /></i>
                    </span>
                    {waiting > 0 && <em title={`${waiting} sobres por abrir`}>{waiting}</em>}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>

        <WishList onOpen={setLocked} />
        <LegendHall owned={owned} onOpen={(card, discovered) => (discovered ? setInspected(card) : setLocked(card))} />
        <VariantHall onOpen={(card, discovered) => (discovered ? setInspected(card) : setLocked(card))} />

        <ComboBook onOpen={setInspected} />

        <PassportBook />

        <ProfileShowcase />

        <label className={styles.filter}>
          Facción
          <select value={faction} onChange={(event) => selectFaction(event.target.value as FactionId | 'all')}>
            <option value="all">Todas</option>
            {FACTION_IDS.map((id) => <option key={id} value={id}>{FACTION_LABELS[id]}</option>)}
          </select>
        </label>
        <div className={styles.shelfTools}>
          <label>
            <input type="checkbox" checked={ownedOnly} onChange={(event) => { setOwnedOnly(event.target.checked); setPage(0) }} /> Solo mis cartas
          </label>
          <label>
            <input type="checkbox" checked={unplayedOnly} onChange={(event) => { setUnplayedOnly(event.target.checked); setPage(0) }} /> Sin jugar aún
          </label>
          <span>{filtered.length} cartas · Página {currentPage + 1} de {pageCount}</span>
        </div>

        <ul className={styles.grid}>
          {filtered.slice(currentPage * CARDS_PER_PAGE, (currentPage + 1) * CARDS_PER_PAGE).map((card) => {
            const entry = owned[card.id]
            const discovered = isCardDiscovered(card.id, owned)
            return (
              <li key={card.id} className={styles.cell} data-owned={discovered || undefined} data-foil={entry?.foils ? true : undefined}>
                {discovered
                  ? <Card card={card} size="thumbnail" onSelect={setInspected} />
                  : <LockedCard card={card} className={styles.lockedCell!} onSelect={() => setLocked(card)} />}
                {entry && <span className={styles.count}>×{entry.count}</span>}
                {entry && entry.foils > 0 && (
                  <span className={styles.foil} title={`${entry.foils} dorada${entry.foils > 1 ? 's' : ''}`}>★ {entry.foils}</span>
                )}
              </li>
            )
          })}
        </ul>
        {filtered.length === 0 && (
          <p className={styles.empty}>
            {ownedOnly && !unplayedOnly
              ? 'Aquí comenzará tu historia. Abre un sobre para descubrir tus primeras cartas.'
              : 'Ninguna carta coincide con estos filtros.'}
          </p>
        )}
        <nav className={styles.pagination} aria-label="Páginas del álbum">
          <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>← Anterior</button>
          <span>{currentPage + 1} / {pageCount}</span>
          <button type="button" disabled={currentPage + 1 >= pageCount} onClick={() => setPage(currentPage + 1)}>Siguiente →</button>
        </nav>
      </div>
      <CardInspector customizable
        card={inspected ?? null}
        extra={inspected && <CardDiary card={inspected} />}
        onClose={() => setInspected(undefined)}
        navigation={cardWalk(filtered.filter((card) => isCardDiscovered(card.id, owned)), inspected, setInspected)}
      />
      {locked && <ForgeDialog card={locked} onClose={() => setLocked(undefined)} />}
      {picking && <PickPack onClose={() => setPicking(false)} />}
      {opening && (
        <PackOpening
          key={opening}
          faction={opening === 'nexo' ? undefined : opening}
          onClose={() => {
            setOpening(undefined)
            if (requested) setParams({}, { replace: true })
            window.requestAnimationFrame(() => {
              if (openButton.current?.disabled) openButton.current.closest<HTMLElement>('header')?.querySelector<HTMLElement>('h1')?.focus()
              else openButton.current?.focus()
            })
          }}
        />
      )}
    </>
  )
}
