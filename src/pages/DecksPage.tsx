import { useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, STARTER_DECKS, cardsForFaction, validateDeck } from '../game'
import type { DeckDefinition, DeckEntry } from '../game'
import { CardInspector } from '../components'
import { PackOpening } from '../components/PackOpening'
import { CARD_TYPE_LABELS } from '../components/Card'
import { RARITY_LABELS } from '../components/RarityGem'
import { FactionSigil } from '../components/FactionSigil'
import { usePreferences } from '../store/preferences'
import { CRAFT_COST, factionDiscoveryProgress, isCardDiscovered, useCollection } from '../store/collection'
import { aiRecords, currentStreak, memorablePlays, pvpRecords, summarizeByDeck, summarizeByOpponent, summarizeRecords, useRecords } from '../store/records'
import { evaluateAchievements } from '../store/achievements'
import { diaryEntries } from '../store/commanderDiary'
import { withBase } from '../utils/assets'
import { COMMANDER_STORIES } from '../game/cardStories'
import { decodeDeckCode, encodeDeckCode } from '../utils/deckCode'
import styles from './DecksPage.module.css'

function loadEntries(deck: DeckDefinition): DeckEntry[] {
  const raw = localStorage.getItem(`cronicas-nexo-deck-${deck.id}`)
  if (!raw) return deck.cards.map((entry) => ({ ...entry }))
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return deck.cards.map((entry) => ({ ...entry }))
    return value.filter((entry): entry is DeckEntry => typeof entry === 'object' && entry !== null && 'cardId' in entry && 'count' in entry)
  } catch {
    return deck.cards.map((entry) => ({ ...entry }))
  }
}

export function DecksPage() {
  const preferences = usePreferences()
  const selected = STARTER_DECKS.find((deck) => deck.id === preferences.selectedDeckId) ?? STARTER_DECKS[0]
  if (!selected) return null
  return <DeckEditor key={selected.id} selected={selected} selectDeck={preferences.setSelectedDeck} />
}

function DeckEditor({ selected, selectDeck }: { selected: DeckDefinition; selectDeck: (deckId: string) => void }) {
  const navigate = useNavigate()
  const [entries, setEntries] = useState<DeckEntry[]>(() => loadEntries(selected))
  const [saved, setSaved] = useState(false)
  const [shareCode, setShareCode] = useState<string>()
  const [shareCopied, setShareCopied] = useState(false)
  const [importText, setImportText] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importError, setImportError] = useState<string>()

  const draft = useMemo<DeckDefinition>(() => ({ ...selected, cards: entries }), [selected, entries])
  const validation = useMemo(() => validateDeck(draft), [draft])
  const commander = COMMANDER_BY_ID[selected.commanderId]
  // Cartas de acción (no fuentes) por coste total, de 0 a 6+.
  const curve = useMemo(() => {
    const buckets = [0, 0, 0, 0, 0, 0, 0]
    for (const entry of entries) {
      const card = CARD_BY_ID[entry.cardId]
      if (!card || card.type === 'mana') continue
      const total = card.cost.generic + Object.values(card.cost.colored ?? {}).reduce((sum, value) => sum + (value ?? 0), 0)
      buckets[Math.min(6, total)]! += entry.count
    }
    return buckets
  }, [entries])

  const owned = useCollection((state) => state.owned)
  const shards = useCollection((state) => state.shards)
  const factionPacksCount = useCollection((state) => state.factionPacks[selected.faction] ?? 0)
  const craftCard = useCollection((state) => state.craftCard)
  const discovery = useMemo(() => factionDiscoveryProgress(selected.faction, owned), [selected.faction, owned])

  const favoriteDecks = usePreferences((state) => state.favoriteDecks)
  const toggleFavoriteDeck = usePreferences((state) => state.toggleFavoriteDeck)
  const deckNotes = usePreferences((state) => state.deckNotes)
  const setDeckNote = usePreferences((state) => state.setDeckNote)
  const sortedDecks = useMemo(
    () => [...STARTER_DECKS].sort((a, b) => (favoriteDecks.includes(b.id) ? 1 : 0) - (favoriteDecks.includes(a.id) ? 1 : 0)),
    [favoriteDecks],
  )
  const isDeckFavorite = favoriteDecks.includes(selected.id)

  const [editorTab, setEditorTab] = useState<'deck' | 'catalog'>('deck')
  const [deckFilter, setDeckFilter] = useState<'all' | 'mana' | 'unit' | 'spell'>('all')
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'unlocked' | 'locked'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [openingPack, setOpeningPack] = useState(false)
  const [chronicleTab, setChronicleTab] = useState<'history' | 'achievements' | 'plays' | 'diary'>('history')

  const totalCostOf = (card: NonNullable<(typeof CARD_BY_ID)[string]>) =>
    card.cost.generic + Object.values(card.cost.colored ?? {}).reduce((sum, amount) => sum + (amount ?? 0), 0)

  const sortedEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return [...entries]
      .filter((entry) => {
        const card = CARD_BY_ID[entry.cardId]
        if (!card) return false
        if (deckFilter === 'mana' && card.type !== 'mana') return false
        if (deckFilter === 'unit' && card.type !== 'unit') return false
        if (deckFilter === 'spell' && card.type !== 'instant' && card.type !== 'structure') return false
        if (q && !card.name.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => {
        const ca = CARD_BY_ID[a.cardId]
        const cb = CARD_BY_ID[b.cardId]
        if (!ca || !cb) return 0
        if (ca.type === 'mana' && cb.type !== 'mana') return -1
        if (cb.type === 'mana' && ca.type !== 'mana') return 1
        return totalCostOf(ca) - totalCostOf(cb) || ca.name.localeCompare(cb.name)
      })
  }, [entries, deckFilter, searchQuery])

  // Catálogo de la facción que aún no está en el mazo: permite construir desde cero.
  const availablePool = useMemo(() => {
    const inDeck = new Set(entries.map((entry) => entry.cardId))
    const q = searchQuery.trim().toLowerCase()
    return cardsForFaction(selected.faction)
      .filter((card) => !inDeck.has(card.id))
      .filter((card) => {
        const discovered = isCardDiscovered(card.id, owned)
        if (catalogFilter === 'unlocked' && !discovered) return false
        if (catalogFilter === 'locked' && discovered) return false
        if (q && !card.name.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => {
        const da = isCardDiscovered(a.id, owned) ? 0 : 1
        const db = isCardDiscovered(b.id, owned) ? 0 : 1
        if (da !== db) return da - db
        return totalCostOf(a) - totalCostOf(b) || a.name.localeCompare(b.name)
      })
  }, [entries, selected.faction, owned, catalogFilter, searchQuery])

  const changeCount = (cardId: string, delta: number) => {
    if (delta > 0 && !isCardDiscovered(cardId, owned)) return
    setSaved(false)
    setEntries((current) =>
      current
        .map((entry) => (entry.cardId === cardId ? { ...entry, count: Math.max(0, entry.count + delta) } : entry))
        // Al bajar a 0 la carta sale del mazo y vuelve al catálogo.
        .filter((entry) => entry.count > 0),
    )
  }
  /**
   * Carta abierta en el inspector. Antes, pulsar una carta del catálogo la
   * metía directamente en el mazo y no había forma de leerla: para eso está
   * el «+». Ahora el clic sobre la carta —dentro o fuera del mazo— muestra su
   * información, que es lo que uno espera al pulsar sobre una carta.
   */
  const [inspected, setInspected] = useState<string>()

  const addCard = (cardId: string) => {
    setSaved(false)
    setEntries((current) => (current.some((entry) => entry.cardId === cardId) ? current : [...current, { cardId, count: 1 }]))
  }
  const save = () => {
    localStorage.setItem(`cronicas-nexo-deck-${selected.id}`, JSON.stringify(entries))
    setSaved(true)
  }
  const playDeck = () => {
    if (!validation.valid) return
    save()
    selectDeck(selected.id)
    navigate('/battle')
  }
  const randomizeDeck = () => {
    const pool = cardsForFaction(selected.faction)
    const mana = pool.filter((card) => card.type === 'mana')
    const action = pool.filter((card) => card.type !== 'mana' && isCardDiscovered(card.id, owned))
    if (mana.length === 0 || action.length === 0) return
    const next: DeckEntry[] = [{ cardId: mana[0]!.id, count: 20 }]
    const counts = new Map<string, number>()
    let remaining = 30
    const shuffled = [...action].sort(() => Math.random() - 0.5)
    let guard = 0
    while (remaining > 0 && guard < 400) {
      guard += 1
      const candidate = shuffled[guard % shuffled.length]!
      const cap = candidate.unique ? 1 : 4
      const used = counts.get(candidate.id) ?? 0
      if (used < cap) {
        counts.set(candidate.id, used + 1)
        remaining -= 1
      }
    }
    for (const [cardId, count] of counts) next.push({ cardId, count })
    setEntries(next)
    setSaved(false)
  }
  const reset = () => {
    localStorage.removeItem(`cronicas-nexo-deck-${selected.id}`)
    setEntries(selected.cards.map((entry) => ({ ...entry })))
    setSaved(false)
  }

  const share = () => {
    const code = encodeDeckCode(selected.id, entries)
    setShareCode(code)
    setShareCopied(false)
    navigator.clipboard?.writeText(code).then(
      () => setShareCopied(true),
      () => {
        /* Sin permiso de portapapeles: el código sigue visible para copiarlo a mano. */
      },
    )
  }

  const applyImport = () => {
    const decoded = decodeDeckCode(importText)
    if (!decoded) {
      setImportError('Ese texto no es un código de mazo válido.')
      return
    }
    if (decoded.deckId !== selected.id) {
      const owner = STARTER_DECKS.find((deck) => deck.id === decoded.deckId)
      setImportError(owner ? `Ese código es de «${owner.name}». Cambia primero a esa pestaña.` : 'Ese código pertenece a un mazo que no existe en este set.')
      return
    }
    const unknown = decoded.cards.filter((entry) => !CARD_BY_ID[entry.cardId])
    if (unknown.length === decoded.cards.length) {
      setImportError('Ninguna carta del código coincide con el set actual.')
      return
    }
    setEntries(decoded.cards.filter((entry) => CARD_BY_ID[entry.cardId]))
    setSaved(false)
    setImportError(undefined)
    setImportText('')
    setImportOpen(false)
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <small>Arsenal del Nexo</small>
          <h1>Taller de Mazos</h1>
          <p className={styles.headerLead}>Elige una facción, ajusta tus 50 cartas y desbloquea nuevas cartas abriendo sobres o forjando con Esquirlas.</p>
        </div>
        <div className={styles.headerWallet}>
          <div className={styles.walletPill}>
            <small>Desbloqueadas ({selected.faction === 'fury' ? 'Furia' : selected.name})</small>
            <strong>{discovery.have} / {discovery.total}</strong>
          </div>
          <div className={styles.walletPill}>
            <small>Esquirlas</small>
            <strong>✦ {shards}</strong>
          </div>
          {factionPacksCount > 0 && (
            <button type="button" className={styles.packBtn} onClick={() => setOpeningPack(true)}>
              Abrir sobre ({factionPacksCount})
            </button>
          )}
        </div>
      </header>
      {/* Tira compacta de facciones: evita un muro gigante antes del editor y
          mantiene visible el nombre del mazo para cambiar al vuelo sin marear. */}
      <div className={styles.deckStripWrap}>
        <div className={styles.deckGallery} role="group" aria-label="Mazos">
          {sortedDecks.map((deck) => {
            const deckCommander = COMMANDER_BY_ID[deck.commanderId]
            const accent = FACTION_BY_ID[deck.faction].accentColor
            const fav = favoriteDecks.includes(deck.id)
            return (
              <button
                key={deck.id}
                type="button"
                className={styles.deckBanner}
                data-active={deck.id === selected.id}
                aria-pressed={deck.id === selected.id}
                onClick={() => selectDeck(deck.id)}
                style={{ '--accent': accent } as CSSProperties}
              >
                {deckCommander && <img src={withBase(deckCommander.art.webp)} alt="" loading="lazy" />}
                <span className={styles.bannerSigil}><FactionSigil faction={deck.faction} size="small" decorative /></span>
                <span className={styles.bannerText}>
                  <strong>{fav ? '★ ' : ''}{deck.name}</strong>
                  <small>{deckCommander?.name}</small>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className={styles.layout} id="editor-mazo">
        <aside className={styles.summary}>
          {/* Estandarte del mazo: el comandante en grande sobre el color de su facción. */}
          <div className={styles.summaryBanner} style={{ '--accent': FACTION_BY_ID[selected.faction].accentColor } as CSSProperties}>
            {commander && <img src={withBase(commander.art.webp)} alt="" />}
            <div className={styles.factionMark}><FactionSigil faction={selected.faction} size="large" decorative /></div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <h2 style={{ margin: 0 }}>{selected.name}</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => toggleFavoriteDeck(selected.id)}
                aria-pressed={isDeckFavorite}
                title={isDeckFavorite ? 'Quitar de mazos favoritos' : 'Marcar mazo como favorito'}
                style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid rgba(239,202,119,0.35)', background: isDeckFavorite ? 'rgba(239,202,119,0.2)' : 'transparent', color: 'var(--gold)', cursor: 'pointer', fontSize: 12 }}
              >
                {isDeckFavorite ? '★ Favorito' : '☆ Favorito'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const code = encodeDeckCode(selected.faction, entries)
                  void navigator.clipboard?.writeText(code)
                  setSaved(false)
                }}
                title="Duplica la lista actual al portapapeles como código importable"
                style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid rgba(239,202,119,0.28)', background: 'transparent', color: 'var(--ivory)', cursor: 'pointer', fontSize: 12 }}
              >
                📋 Duplicar
              </button>
            </div>
          </div>
          <div className={styles.commander}>{commander?.name} · {commander?.title}</div>
          <label style={{ display: 'grid', gap: 4, marginTop: 8, fontSize: 11, color: 'var(--muted)' }}>
            <span>Notas personales del mazo</span>
            <textarea
              rows={2}
              value={deckNotes[selected.id] ?? ''}
              onChange={(e) => setDeckNote(selected.id, e.target.value)}
              placeholder="Anota combos, cambios o enfrentamientos..."
              style={{ width: '100%', resize: 'vertical', borderRadius: 8, padding: '6px 8px', background: 'rgba(8,10,16,0.72)', border: '1px solid rgba(239,202,119,0.22)', color: 'var(--ivory)', fontSize: 12 }}
            />
          </label>
          <p className={styles.commanderRule}>{commander?.rules}</p>
          {commander && COMMANDER_STORIES[commander.id] && (
            <details className={styles.commanderStory} data-testid="historia-comandante">
              <summary>Historia de {commander.name}</summary>
              <p>{COMMANDER_STORIES[commander.id]}</p>
            </details>
          )}
          <div className={styles.stats}><div className={styles.stat}><strong>{validation.totalCards}</strong><span>Total</span></div><div className={styles.stat}><strong>{validation.manaCards}</strong><span>Esencia</span></div><div className={styles.stat}><strong>{validation.nonManaCards}</strong><span>Acción</span></div></div>
          {/* Curva de coste: cuántas cartas de acción hay por coste, para ver
              de un vistazo si el mazo arranca rápido o va a por el final. */}
          <div className={styles.curve} aria-label="Curva de coste">
            <small>Curva de coste</small>
            <div className={styles.curveBars}>
              {curve.map((count, cost) => (
                <span key={cost} className={styles.curveBar} title={`${count} cartas de coste ${cost === curve.length - 1 ? `${cost}+` : cost}`}>
                  <i style={{ height: `${(count / Math.max(1, ...curve)) * 100}%` }} />
                  <b>{count}</b>
                  <em>{cost === curve.length - 1 ? `${cost}+` : cost}</em>
                </span>
              ))}
            </div>
          </div>
          {validation.valid ? <div className={styles.valid}>✓ Mazo válido para jugar</div> : <div className={styles.invalid}>Mazo no válido<ul className={styles.issues}>{validation.issues.slice(0, 4).map((issue, index) => <li key={`${issue.code}-${index}`}>{issue.message}</li>)}</ul></div>}
          <div className={styles.saveRow}><button className={styles.save} onClick={save}>Guardar local</button><button className={styles.reset} onClick={reset}>Restaurar</button></div>
          <div className={styles.saveRow}>
            <button type="button" className={styles.save} disabled={!validation.valid} onClick={playDeck} title="Guarda y lanza una batalla con este mazo">⚔ Probar este mazo</button>
            <button type="button" className={styles.reset} onClick={randomizeDeck} title="Genera un mazo válido de 50 cartas con tus cartas desbloqueadas">🎲 Aleatorio</button>
          </div>
          {saved && <span className={styles.saved}>Borrador guardado en este dispositivo.</span>}

          <div className={styles.shareBlock}>
            <div className={styles.shareRow}>
              <button className={styles.shareButton} onClick={share}>Compartir código</button>
              <button className={styles.shareButton} onClick={() => setImportOpen((open) => !open)}>Importar código</button>
            </div>
            {shareCode && (
              <div className={styles.shareCode}>
                <code>{shareCode}</code>
                <span>{shareCopied ? 'Copiado al portapapeles.' : 'Cópialo y compártelo por chat.'}</span>
              </div>
            )}
            {importOpen && (
              <div className={styles.importBlock}>
                <textarea
                  className={styles.importInput}
                  value={importText}
                  onChange={(event) => { setImportText(event.target.value); setImportError(undefined) }}
                  placeholder="Pega aquí el código de un mazo de esta misma facción…"
                  rows={3}
                />
                <button className={styles.shareButton} onClick={applyImport} disabled={!importText.trim()}>Aplicar</button>
                {importError && <p className={styles.importError}>{importError}</p>}
              </div>
            )}
          </div>
        </aside>
        <section className={styles.editor}>
          <div className={styles.editorTabsBar}>
            <div className={styles.editorTabs} role="tablist" aria-label="Vistas del editor">
              <button
                type="button"
                role="tab"
                aria-selected={editorTab === 'deck'}
                data-active={editorTab === 'deck' || undefined}
                onClick={() => setEditorTab('deck')}
              >
                Tu mazo ({validation.totalCards}/50)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={editorTab === 'catalog'}
                data-active={editorTab === 'catalog' || undefined}
                onClick={() => setEditorTab('catalog')}
              >
                Desbloquear y añadir ({discovery.have}/{discovery.total})
              </button>
            </div>
            <input
              type="search"
              className={styles.searchInput}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Buscar carta…"
              aria-label="Buscar carta"
            />
          </div>

          {editorTab === 'deck' ? (
            <>
              <header className={styles.editorHeader}>
                <div className={styles.filterPills} role="group" aria-label="Filtrar tu mazo">
                  <button type="button" data-active={deckFilter === 'all' || undefined} onClick={() => setDeckFilter('all')}>Todas</button>
                  <button type="button" data-active={deckFilter === 'mana' || undefined} onClick={() => setDeckFilter('mana')}>Fuentes</button>
                  <button type="button" data-active={deckFilter === 'unit' || undefined} onClick={() => setDeckFilter('unit')}>Unidades</button>
                  <button type="button" data-active={deckFilter === 'spell' || undefined} onClick={() => setDeckFilter('spell')}>Hechizos y Est.</button>
                </div>
                <span>Pulsa una carta para leerla · −/+ ajusta copias</span>
              </header>
              <div className={styles.list}>{sortedEntries.map((entry) => {
                const card = CARD_BY_ID[entry.cardId]
                if (!card) return null
                const totalCost = totalCostOf(card)
                const discovered = isCardDiscovered(card.id, owned)
                return <article className={styles.entry} key={entry.cardId}>
                  <button
                    type="button"
                    className={styles.entryInfo}
                    onClick={() => setInspected(card.id)}
                    aria-label={`Ver la ficha de ${card.name}`}
                  >
                    <img className={styles.art} src={withBase(card.art.webp)} alt="" />
                    <div><h4>{card.name}</h4><p>{CARD_TYPE_LABELS[card.type]} · {RARITY_LABELS[card.rarity]}{card.unique ? ' · única' : ''}</p></div>
                  </button>
                  <span className={styles.cost}>{card.type === 'mana' ? 'Fuente' : `Coste ${totalCost}`}</span>
                  <span className={styles.costShort} aria-hidden="true">{card.type === 'mana' ? '◆' : totalCost}</span>
                  <div className={styles.counter}><button onClick={() => changeCount(entry.cardId, -1)} aria-label={`Quitar ${card.name}`}>−</button><span>{entry.count}</span><button disabled={!discovered} onClick={() => changeCount(entry.cardId, 1)} aria-label={`Añadir ${card.name}`}>+</button></div>
                </article>
              })}</div>
              {sortedEntries.length === 0 && <p className={styles.emptyFilter}>No hay cartas con ese filtro en tu mazo.</p>}
            </>
          ) : (
            <>
              <header className={styles.editorHeader}>
                <div className={styles.filterPills} role="group" aria-label="Filtrar catálogo">
                  <button type="button" data-active={catalogFilter === 'all' || undefined} onClick={() => setCatalogFilter('all')}>Todas</button>
                  <button type="button" data-active={catalogFilter === 'unlocked' || undefined} onClick={() => setCatalogFilter('unlocked')}>Desbloqueadas</button>
                  <button type="button" data-active={catalogFilter === 'locked' || undefined} onClick={() => setCatalogFilter('locked')}>Bloqueadas 🔒</button>
                </div>
                <span>Desbloquea nuevas cartas en sobres o fórjalas con Esquirlas</span>
              </header>
              <div className={styles.pool}>{availablePool.map((card) => {
                const totalCost = totalCostOf(card)
                const discovered = isCardDiscovered(card.id, owned)
                const craftCost = CRAFT_COST[card.rarity]
                return (
                  <div className={styles.poolCard} data-locked={!discovered || undefined} key={card.id}>
                    <button
                      type="button"
                      className={styles.poolInfo}
                      onClick={() => setInspected(card.id)}
                      aria-label={`Ver la ficha de ${card.name}`}
                    >
                      <img className={styles.art} src={withBase(card.art.webp)} alt="" />
                      <div>
                        <h4>{card.name}</h4>
                        <p>{CARD_TYPE_LABELS[card.type]} · {RARITY_LABELS[card.rarity]}</p>
                        {!discovered && <span className={styles.lockedTag}>🔒 Bloqueada · En sobres</span>}
                      </div>
                      <span className={styles.cost}>{card.type === 'mana' ? 'Fuente' : `Coste ${totalCost}`}</span>
                      <span className={styles.costShort} aria-hidden="true">{card.type === 'mana' ? '◆' : totalCost}</span>
                    </button>
                    {discovered ? (
                      <button
                        type="button"
                        className={styles.addMark}
                        onClick={() => addCard(card.id)}
                        aria-label={`Añadir ${card.name} al mazo`}
                        title={`Añadir ${card.name} al mazo`}
                      >
                        +
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.craftMark}
                        disabled={shards < craftCost}
                        onClick={() => craftCard(card.id)}
                        aria-label={`Forjar ${card.name} por ${craftCost} Esquirlas`}
                        title={shards >= craftCost ? `Forjar por ${craftCost} Esquirlas` : `Bloqueada: sale en sobres o cuesta ${craftCost} Esquirlas`}
                      >
                        ✦ {craftCost}
                      </button>
                    )}
                  </div>
                )
              })}</div>
              {availablePool.length === 0 && <p className={styles.emptyFilter}>No quedan cartas fuera del mazo con ese filtro.</p>}
            </>
          )}
        </section>
      </div>
      <CardInspector card={(inspected && CARD_BY_ID[inspected]) || null} onClose={() => setInspected(undefined)} />
      {openingPack && <PackOpening faction={selected.faction} onClose={() => setOpeningPack(false)} />}
      <div className={styles.chronicleWrap}>
        <div className={styles.chronicleTabs} role="tablist" aria-label="Crónica del jugador">
          <button type="button" role="tab" aria-selected={chronicleTab === 'history'} data-active={chronicleTab === 'history' || undefined} onClick={() => setChronicleTab('history')}>Historial</button>
          <button type="button" role="tab" aria-selected={chronicleTab === 'achievements'} data-active={chronicleTab === 'achievements' || undefined} onClick={() => setChronicleTab('achievements')}>Logros</button>
          <button type="button" role="tab" aria-selected={chronicleTab === 'plays'} data-active={chronicleTab === 'plays' || undefined} onClick={() => setChronicleTab('plays')}>Jugadas memorables</button>
          <button type="button" role="tab" aria-selected={chronicleTab === 'diary'} data-active={chronicleTab === 'diary' || undefined} onClick={() => setChronicleTab('diary')}>Diario</button>
        </div>
        {chronicleTab === 'history' && <MatchHistory />}
        {chronicleTab === 'achievements' && <AchievementsPanel />}
        {chronicleTab === 'plays' && <MemorablePlays />}
        {chronicleTab === 'diary' && <CommanderDiary commanderName={COMMANDER_BY_ID[selected.commanderId]?.name} />}
      </div>
    </div>
  )
}

function AchievementsPanel() {
  const records = useRecords((state) => state.records)
  const achievements = useMemo(() => evaluateAchievements(records), [records])
  const unlocked = achievements.filter((achievement) => achievement.unlocked).length

  return (
    <section className={styles.history}>
      <header className={styles.historyHeader}>
        <h3>Logros</h3>
        <span className={styles.achieveCount}>{unlocked} / {achievements.length}</span>
      </header>
      <div className={styles.achievements}>
        {achievements.map((achievement) => (
          <article key={achievement.id} className={styles.achievement} data-unlocked={achievement.unlocked}>
            <span className={styles.achieveIcon} aria-hidden="true">{achievement.icon}</span>
            <div className={styles.achieveBody}>
              <h4>{achievement.name}</h4>
              <p>{achievement.description}</p>
              {!achievement.unlocked && achievement.progress > 0 && (
                <div className={styles.achieveBar}><span style={{ width: `${Math.round(achievement.progress * 100)}%` }} /></div>
              )}
            </div>
            {achievement.unlocked && <span className={styles.achieveCheck} aria-label="Conseguido">✓</span>}
          </article>
        ))}
      </div>
    </section>
  )
}

const relativeDay = (timestamp: number): string => {
  const days = Math.floor((Date.now() - timestamp) / 86_400_000)
  if (days <= 0) return 'Hoy'
  if (days === 1) return 'Ayer'
  return `Hace ${days} días`
}

/** Mejora 116: las últimas partidas del comandante del mazo elegido, como diario. */
function CommanderDiary({ commanderName }: { commanderName?: string }) {
  const records = useRecords((state) => state.records)
  const entries = useMemo(() => commanderName ? diaryEntries(records, commanderName) : [], [records, commanderName])
  if (!commanderName || entries.length === 0) return null
  return (
    <section className={styles.history} data-testid="commander-diary">
      <header className={styles.historyHeader}><h3>Diario de {commanderName}</h3></header>
      <ol className={styles.diary}>
        {entries.map((entry) => (
          <li key={entry.id} data-won={entry.won || undefined}>
            <small>{relativeDay(entry.finishedAt)}</small>
            <p>{entry.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Mejora 122: tus golpes más fuertes, con la carta que los dio. */
function MemorablePlays() {
  const records = useRecords((state) => state.records)
  const plays = useMemo(() => memorablePlays(records), [records])
  if (plays.length === 0) return null
  return (
    <section className={styles.history} data-testid="memorable-plays">
      <header className={styles.historyHeader}><h3>Jugadas memorables</h3></header>
      <ol className={styles.memorable}>
        {plays.map((record) => {
          const card = record.highlight?.cardId ? CARD_BY_ID[record.highlight.cardId] : undefined
          return (
            <li key={record.id}>
              {card?.art.webp && <img src={withBase(card.art.webp)} alt="" loading="lazy" />}
              <span>
                <strong>{record.highlight!.amount} de daño</strong>
                <small>{card?.name ?? 'Golpe'} · turno {record.highlight!.turn} · contra {record.opponentDeckName}{record.won ? ' · victoria' : ''}</small>
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function MatchHistory() {
  const records = useRecords((state) => state.records)
  const clear = useRecords((state) => state.clear)
  const preferences = usePreferences()
  const navigate = useNavigate()
  const repeatMatch = (record: { deckId: string; seed: number }) => {
    // Misma facción y misma semilla: el motor es determinista, así que
    // reproduce exactamente la misma partida turno a turno.
    preferences.setSelectedDeck(record.deckId)
    navigate(`/battle?seed=${record.seed}`)
  }
  // El historial de campaña (contra la IA) y el de multijugador se cuentan
  // aparte: mezclarlos daría un ratio de victorias sin sentido (rivales de
  // dificultad muy distinta) y el "por mazo" mezclaría bots con personas.
  const vsAi = useMemo(() => aiRecords(records), [records])
  const vsPvp = useMemo(() => pvpRecords(records), [records])
  const tally = useMemo(() => summarizeRecords(vsAi), [vsAi])
  const pvpTally = useMemo(() => summarizeRecords(vsPvp), [vsPvp])
  const byDeck = useMemo(() => summarizeByDeck(vsAi), [vsAi])
  // Solo contra la IA, igual que `byDeck`: mezclar rivales humanos y bots en
  // el mismo ratio no tendría sentido (dificultad muy distinta). El nombre
  // del rival ya se guardaba en cada registro pero nunca se agregaba — solo
  // se veía suelto, fila a fila, en la lista de abajo.
  const byOpponent = useMemo(() => summarizeByOpponent(vsAi), [vsAi])
  const streak = useMemo(() => currentStreak(vsAi), [vsAi])
  const streakLabel = streak > 0 ? `${streak} victoria${streak === 1 ? '' : 's'}` : streak < 0 ? `${-streak} derrota${streak === -1 ? '' : 's'}` : '—'

  if (records.length === 0) {
    return (
      <section className={styles.history}>
        <header className={styles.historyHeader}><h3>Historial de escaramuzas</h3></header>
        <p className={styles.historyEmpty}>Aún no has terminado ninguna partida. Al concluir una escaramuza aparecerá aquí.</p>
      </section>
    )
  }

  return (
    <section className={styles.history}>
      <header className={styles.historyHeader}>
        <h3>Historial de escaramuzas</h3>
        <button className={styles.historyClear} onClick={clear}>Borrar historial</button>
      </header>
      <div className={styles.historyTally}>
        <div className={styles.stat}><strong>{tally.played}</strong><span>Jugadas</span></div>
        <div className={styles.stat}><strong>{tally.won}</strong><span>Victorias</span></div>
        <div className={styles.stat}><strong>{tally.lost}</strong><span>Derrotas</span></div>
        <div className={styles.stat}><strong>{tally.winRate}%</strong><span>Ratio</span></div>
        <div className={styles.stat} data-streak={streak > 0 ? 'win' : streak < 0 ? 'loss' : undefined}><strong>{streakLabel}</strong><span>Racha actual</span></div>
      </div>
      {byDeck.length > 1 && (
        <>
          <span className={styles.pvpTallyLabel}>Tus mazos</span>
          <ul className={styles.byDeck}>
            {byDeck.map((entry) => (
              <li key={entry.deckId}>
                <span>{entry.deckName}</span>
                <strong>{entry.won}/{entry.played}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {byOpponent.length > 1 && (
        <>
          <span className={styles.pvpTallyLabel}>Contra cada rival</span>
          <ul className={styles.byDeck}>
            {byOpponent.map((entry) => (
              <li key={entry.opponentDeckName}>
                <span>{entry.opponentDeckName}</span>
                <strong>{entry.won}/{entry.played}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {vsPvp.length > 0 && (
        <div className={styles.pvpTally}>
          <span className={styles.pvpTallyLabel}>Multijugador (PvP)</span>
          <div className={styles.historyTally}>
            <div className={styles.stat}><strong>{pvpTally.played}</strong><span>Jugadas</span></div>
            <div className={styles.stat}><strong>{pvpTally.won}</strong><span>Victorias</span></div>
            <div className={styles.stat}><strong>{pvpTally.lost}</strong><span>Derrotas</span></div>
            <div className={styles.stat}><strong>{pvpTally.winRate}%</strong><span>Ratio</span></div>
          </div>
        </div>
      )}
      <ol className={styles.historyList}>
        {records.slice(0, 12).map((record) => (
          <li key={record.id} className={styles.historyRow} data-won={record.won}>
            <span className={styles.historyResult}>{record.won ? 'Victoria' : 'Derrota'}</span>
            <span className={styles.historyDeck}>
              {record.mode === 'pvp' && <span className={styles.pvpBadge}>PvP</span>}
              {record.deckName} <small>vs {record.opponentDeckName}</small>
            </span>
            <span className={styles.historyMeta}>{record.turns} turnos · {record.seconds}s · {relativeDay(record.finishedAt)}</span>
            {/* Repetir reproduce la misma semilla contra la IA: no tiene
                sentido para una partida PvP, cuyo rival fue una persona. */}
            {record.mode !== 'pvp' && (
              <button
                className={styles.historyRepeat}
                onClick={() => repeatMatch(record)}
                title="Vuelve a jugar exactamente esta misma partida, turno a turno"
              >
                ↻ Repetir
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
