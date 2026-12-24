import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { ALLY_ACTION_LIMIT, ALLY_MANA_LIMIT, CARD_BY_ID, COMMANDERS, FACTION_BY_ID, PLAYABLE_FACTIONS, STARTER_DECKS, allyFactionOf, cardsForFaction, commanderForDeck, type CardDefinition, type DeckDefinition, type DeckEntry, type FactionId } from '../../game'
import { CardInspector } from '../../components'
import { CardDiary } from '../../components/CardDiary'
import { cardWalk } from '../../components/inspector/cardWalk'
import { CardComparison } from '../../components/CardComparison'
import { FactionSigil } from '../../components/FactionSigil'
import { ForgeDialog } from '../../components/ForgeDialog'
import { COMMANDER_STORIES } from '../../game/cardStories'
import { useCardStats } from '../../store/cardStats'
import { CRAFT_COST, factionDiscoveryProgress, isCardDiscovered, useCollection } from '../../store/collection'
import { ACTION_CARDS, copyLimit, describeDeckChange, randomDeck, useDecks, validatePlayerDeck } from '../../store/decks'
import { usePreferences } from '../../store/preferences'
import { FACTION_LABELS, RARITY_LABELS, TYPE_LABELS } from '../../utils/cardLabels'
import { miniArt, withBase } from '../../utils/assets'
import { commanderFace } from '../../utils/commanderArt'
import { decodeDeckCode, encodeDeckCode } from '../../utils/deckCode'
import { deckImage, downloadBlob } from '../../utils/deckImage'
import { DeckInsight } from './DeckInsight'
import { costOf, deckAdvice, deckOdds, finishDeck } from './deckMath'
import { DeckVersions } from './DeckVersions'
import { ThemeDeckOffer } from './ThemeDeckOffer'
import styles from './DeckEditor.module.css'
import { callCommander } from '../../services/commanderCalls'

type TypeFilter = 'all' | 'mana' | 'unit' | 'spell'
type CatalogFilter = 'all' | 'unlocked' | 'locked' | 'unplayed' | 'favorites'

const TYPE_FILTERS: readonly { readonly id: TypeFilter; readonly label: string }[] = [
  { id: 'all', label: 'Todas' }, { id: 'mana', label: 'Fuentes' }, { id: 'unit', label: 'Unidades' }, { id: 'spell', label: 'Hechizos y estructuras' },
]
const CATALOG_FILTERS: readonly { readonly id: CatalogFilter; readonly label: string }[] = [
  { id: 'all', label: 'Todas' }, { id: 'unlocked', label: 'Descubiertas' }, { id: 'locked', label: 'Por descubrir' },
  { id: 'unplayed', label: 'Aún no jugadas' }, { id: 'favorites', label: 'Favoritas' },
]

const matchesType = (card: CardDefinition, filter: TypeFilter): boolean =>
  filter === 'all' || (filter === 'spell' ? card.type === 'instant' || card.type === 'structure' : card.type === filter)

/**
 * Editor de un mazo. Trabaja sobre un borrador: hasta que se guarda, la lista
 * que se lleva a la batalla no cambia. El mazo inicial nunca se modifica; al
 * guardar cambios sobre él nace una lista propia.
 */
export function DeckEditor({ selected }: { selected: DeckDefinition }) {
  const navigate = useNavigate()
  const lists = useDecks((state) => state.lists)
  const activeId = useDecks((state) => state.active[selected.id])
  const { createList, saveList, renameList, deleteList, setActive } = useDecks.getState()
  const ownLists = lists.filter((list) => list.deckId === selected.id)
  const list = ownLists.find((candidate) => candidate.id === activeId)
  const savedCards = list?.cards ?? selected.cards

  const [entries, setEntries] = useState<readonly DeckEntry[]>(() => savedCards.map((entry) => ({ ...entry })))
  const [notice, setNotice] = useState<string>()
  const [shareCode, setShareCode] = useState<string>()
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState<string>()
  const [panel, setPanel] = useState<'deck' | 'catalog'>('deck')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('all')
  const [query, setQuery] = useState('')
  const [inspected, setInspected] = useState<string>()
  const [forging, setForging] = useState<CardDefinition>()
  const [comparing, setComparing] = useState<readonly string[]>()
  // El aliado se deduce de las cartas; esto solo recuerda el elegido mientras aún no hay ninguna suya dentro.
  const [chosenAlly, setChosenAlly] = useState<FactionId>()
  const [browsing, setBrowsing] = useState<'own' | 'ally'>('own')

  const owned = useCollection((state) => state.owned)
  const shards = useCollection((state) => state.shards)
  const cardStats = useCardStats((state) => state.stats)
  const favoriteCards = usePreferences((state) => state.favoriteCards)
  const favoriteDecks = usePreferences((state) => state.favoriteDecks)
  const toggleFavoriteDeck = usePreferences((state) => state.toggleFavoriteDeck)
  const note = usePreferences((state) => state.deckNotes[selected.id] ?? '')
  const setDeckNote = usePreferences((state) => state.setDeckNote)

  const chosenCommander = usePreferences((state) => state.commanderByDeck[selected.id])
  const setCommander = usePreferences((state) => state.setCommander)
  const commander = commanderForDeck(selected, chosenCommander)
  const leaders = COMMANDERS.filter((option) => option.faction === selected.faction)
  const isFavorite = favoriteDecks.includes(selected.id)
  const draft = useMemo<DeckDefinition>(() => ({ ...selected, cards: entries }), [selected, entries])
  const validation = useMemo(() => validatePlayerDeck(draft, owned), [draft, owned])
  const changes = useMemo(() => describeDeckChange(savedCards, entries), [savedCards, entries])
  const listName = list?.name ?? selected.name
  const ally = allyFactionOf(draft) ?? chosenAlly
  const allyCount = (mana: boolean) => entries.reduce((sum, entry) => {
    const card = CARD_BY_ID[entry.cardId]
    return card && card.faction === ally && (card.type === 'mana') === mana ? sum + entry.count : sum
  }, 0)
  const allyAction = allyCount(false)
  const allyMana = allyCount(true)
  const shelf: FactionId = ally && browsing === 'ally' ? ally : selected.faction
  const discovery = factionDiscoveryProgress(shelf, owned)

  // Cartas de acción (no fuentes) por coste total, de 0 a 6+.
  const curve = useMemo(() => {
    const buckets = [0, 0, 0, 0, 0, 0, 0]
    for (const entry of entries) {
      const card = CARD_BY_ID[entry.cardId]
      if (card && card.type !== 'mana') buckets[Math.min(6, costOf(card))]! += entry.count
    }
    return buckets
  }, [entries])

  const mine = useMemo(() => [...cardsForFaction(selected.faction), ...(ally ? cardsForFaction(ally) : [])].filter((card) => isCardDiscovered(card.id, owned)), [selected.faction, ally, owned])
  const odds = useMemo(() => validation.totalCards === 50 ? deckOdds(entries) : undefined, [entries, validation.totalCards])
  const advice = useMemo(() => deckAdvice(entries, mine), [entries, mine])
  const missingActions = ACTION_CARDS - validation.nonManaCards

  const text = query.trim().toLocaleLowerCase('es')
  const matchesText = (card: CardDefinition) => !text || `${card.name} ${card.subtype ?? ''} ${card.rules}`.toLocaleLowerCase('es').includes(text)

  const deckRows = entries
    .flatMap((entry) => {
      const card = CARD_BY_ID[entry.cardId]
      return card && matchesType(card, typeFilter) && matchesText(card) ? [{ card, count: entry.count }] : []
    })
    .sort((a, b) => Number(b.card.type === 'mana') - Number(a.card.type === 'mana') || costOf(a.card) - costOf(b.card) || a.card.name.localeCompare(b.card.name, 'es'))

  // Lo que aún no está en el mazo. Las bloqueadas van detrás y no se buscan por texto: serían un spoiler.
  const inDeck = new Set(entries.map((entry) => entry.cardId))
  const catalogue = cardsForFaction(shelf)
    .filter((card) => !inDeck.has(card.id) && matchesType(card, typeFilter))
    .map((card) => ({ card, known: isCardDiscovered(card.id, owned) }))
    .filter(({ card, known }) =>
      (known ? matchesText(card) : !text) &&
      (catalogFilter === 'all'
        || (catalogFilter === 'unlocked' && known)
        || (catalogFilter === 'locked' && !known)
        || (catalogFilter === 'unplayed' && known && card.type !== 'mana' && !cardStats[card.id]?.played)
        || (catalogFilter === 'favorites' && favoriteCards.includes(card.id))))
    .sort((a, b) => Number(b.known) - Number(a.known) || costOf(a.card) - costOf(b.card) || a.card.name.localeCompare(b.card.name, 'es'))

  const edit = (next: readonly DeckEntry[]) => { setEntries(next); setNotice(undefined) }
  // Los consejos de encima de la lista cambian de alto al tocar el mazo. Sin
  // esto la lista se corría bajo el ratón y el segundo clic quitaba otra carta.
  const columnsRef = useRef<HTMLDivElement>(null)
  const heldTop = useRef<number | undefined>(undefined)
  useLayoutEffect(() => {
    const columns = columnsRef.current
    const held = heldTop.current
    heldTop.current = undefined
    if (held === undefined || !columns) return
    const drift = () => columns.getBoundingClientRect().top - held
    const slack = parseFloat(columns.style.marginTop) || 0
    if (drift() > 0 && slack > 0) columns.style.marginTop = `${Math.max(0, slack - drift())}px`
    if (Math.abs(drift()) > 0.5) window.scrollBy({ top: drift(), behavior: 'instant' })
    // Con la página arriba del todo no queda adónde subir: el hueco del aviso se guarda hasta que salga el ratón.
    if (drift() < -0.5) columns.style.marginTop = `${(parseFloat(columns.style.marginTop) || 0) - drift()}px`
  }, [entries])
  const releaseSlack = () => { if (columnsRef.current) columnsRef.current.style.marginTop = '' }
  const changeCount = (card: CardDefinition, delta: number) => {
    const current = entries.find((entry) => entry.cardId === card.id)?.count ?? 0
    const count = Math.max(0, Math.min(copyLimit(card), current + delta))
    if (count === current || (delta > 0 && !isCardDiscovered(card.id, owned))) return
    heldTop.current = columnsRef.current?.getBoundingClientRect().top
    if (current === 0) edit([...entries, { cardId: card.id, count }])
    // Al bajar a 0 la carta sale del mazo y vuelve al catálogo.
    else edit(entries.map((entry) => (entry.cardId === card.id ? { ...entry, count } : entry)).filter((entry) => entry.count > 0))
  }
  const finish = () => {
    edit(finishDeck(selected.faction, entries, mine, allyMana, ally))
    setTypeFilter('all')
    setQuery('')
    setPanel('deck')
    setNotice(`Mazo completo: ${missingActions === 1 ? 'se ha añadido 1 carta' : `se han añadido ${missingActions} cartas`} de tu colección. Cambia lo que quieras y guárdalo.`)
  }
  /** Cambiar de aliado devuelve al catálogo las cartas del anterior: un mazo lleva uno solo. */
  const chooseAlly = (next: FactionId | undefined) => {
    const kept = entries.filter((entry) => CARD_BY_ID[entry.cardId]?.faction === selected.faction)
    const removed = entries.reduce((sum, entry) => sum + entry.count, 0) - kept.reduce((sum, entry) => sum + entry.count, 0)
    if (removed > 0) edit(kept)
    setChosenAlly(next)
    setBrowsing(next ? 'ally' : 'own')
    setPanel(next ? 'catalog' : 'deck')
    setNotice(removed > 0 ? `${removed === 1 ? 'Ha salido 1 carta' : `Han salido ${removed} cartas`} del aliado anterior.` : undefined)
  }
  /** Pulsar una carta la abre; con el comparador encendido, la pone cara a cara. */
  const pick = (cardId: string) => {
    if (!comparing) setInspected(cardId)
    else setComparing(comparing.includes(cardId) ? comparing.filter((id) => id !== cardId) : [...comparing, cardId].slice(-2))
  }

  const save = () => {
    if (list) saveList(list.id, entries)
    else if (changes) createList(selected.id, `Mi lista ${ownLists.length + 1}`, entries)
    setNotice(validation.valid ? 'Lista guardada. Es la que llevarás a la batalla.' : 'Lista guardada. Hasta que sea válida jugarás con el mazo inicial.')
  }
  const play = () => {
    if (!validation.valid) return
    if (changes) save()
    navigate('/battle')
  }
  const share = () => {
    const code = encodeDeckCode(selected.id, entries)
    setShareCode(code)
    // Sin permiso de portapapeles, el código sigue a la vista para copiarlo a mano.
    navigator.clipboard?.writeText(code).then(() => setNotice('Código copiado al portapapeles.'), () => undefined)
  }
  const applyImport = () => {
    const decoded = decodeDeckCode(importText)
    if (!decoded) return setImportError('Ese texto no es un código de mazo válido.')
    if (decoded.deckId !== selected.id) {
      const owner = STARTER_DECKS.find((deck) => deck.id === decoded.deckId)
      return setImportError(owner ? `Ese código es de «${owner.name}». Cambia primero a esa pestaña.` : 'Ese código pertenece a un mazo que no existe en este set.')
    }
    const known = decoded.cards.filter((entry) => CARD_BY_ID[entry.cardId])
    const usable = known.filter((entry) => isCardDiscovered(entry.cardId, owned))
    if (usable.length === 0) return setImportError('No tienes ninguna de las cartas de ese código.')
    edit(usable)
    const missing = known.length - usable.length
    setNotice(missing > 0 ? `Código aplicado. ${missing === 1 ? 'Falta 1 carta que aún no has descubierto' : `Faltan ${missing} cartas que aún no has descubierto`}.` : 'Código aplicado.')
    setImportError(undefined)
    setImportText('')
    setImportOpen(false)
  }
  const exportImage = async () => {
    const blob = await deckImage(draft, listName, commander)
    if (blob) downloadBlob(blob, `${selected.id}.png`)
    setNotice(blob ? 'Imagen del mazo descargada.' : 'Este navegador no ha podido crear la imagen.')
  }

  return (
    <div className={styles.layout} id="editor-mazo" style={{ '--accent': FACTION_BY_ID[selected.faction].accentColor } as CSSProperties}>
      <aside className={styles.summary}>
        <div className={styles.banner}>
          <img src={withBase(commander.art.webp)} alt="" />
          <div className={styles.seal}><FactionSigil faction={selected.faction} size="large" decorative /></div>
          {ally && <div className={styles.allySeal} style={{ '--ally': FACTION_BY_ID[ally].accentColor } as CSSProperties}><FactionSigil faction={ally} size="small" decorative /></div>}
        </div>
        <div className={styles.titleRow}>
          <h2>{selected.name}</h2>
          <button type="button" className={styles.star} onClick={() => toggleFavoriteDeck(selected.id)} aria-pressed={isFavorite} aria-label={isFavorite ? 'Quitar de mazos favoritos' : 'Marcar mazo como favorito'}>{isFavorite ? '★' : '☆'}</button>
        </div>
        <p className={styles.commander}>{commander.name}, {commander.title}</p>
        {leaders.length > 1 && (
          <div className={styles.leaders} role="group" aria-label="Comandante del mazo">
            {leaders.map((option) => (
              <button key={option.id} type="button" aria-pressed={option.id === commander.id} title={option.rules} onClick={() => { setCommander(selected.id, option.id); callCommander(option) }}>
                <img src={commanderFace(option)} alt="" width="44" height="44" />{option.name}
              </button>
            ))}
          </div>
        )}

        <div className={styles.listPicker}>
          <label>
            Lista
            <select value={list?.id ?? ''} onChange={(event) => setActive(selected.id, event.target.value || undefined)}>
              <option value="">Mazo inicial</option>
              {ownLists.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </select>
          </label>
          {list && (
            <label>
              Nombre
              <input value={list.name} maxLength={32} onChange={(event) => renameList(list.id, event.target.value)} />
            </label>
          )}
        </div>
        <ThemeDeckOffer deck={selected} />

        <div className={styles.ally} data-active={ally ? true : undefined} style={{ '--ally': ally ? FACTION_BY_ID[ally].accentColor : undefined } as CSSProperties}>
          <label>
            Pueblo aliado
            <select value={ally ?? ''} onChange={(event) => chooseAlly((event.target.value || undefined) as FactionId | undefined)}>
              <option value="">Sin aliado</option>
              {PLAYABLE_FACTIONS.filter((faction) => faction.id !== selected.faction).map((faction) => <option key={faction.id} value={faction.id}>{FACTION_LABELS[faction.id]}</option>)}
            </select>
          </label>
          {ally && (
            <>
              <dl>
                <div data-over={allyAction > ALLY_ACTION_LIMIT || undefined}><dt>Cartas suyas</dt><dd>{allyAction} de {ALLY_ACTION_LIMIT}</dd></div>
                <div data-over={allyMana > ALLY_MANA_LIMIT || undefined}><dt>Fuentes suyas</dt><dd>{allyMana} de {ALLY_MANA_LIMIT}</dd></div>
              </dl>
              {/* Es un consejo, no una regla: con pocas fuentes del aliado sus cartas se quedan en la mano. */}
              {allyAction > 0 && allyMana * 2 < allyAction && <p>Sus cartas piden Esencia de {FACTION_LABELS[ally]}: lleva al menos {Math.min(ALLY_MANA_LIMIT, Math.ceil(allyAction / 2))} fuentes suyas para poder jugarlas.</p>}
            </>
          )}
        </div>

        <div className={styles.stats}>
          <div data-ok={validation.totalCards === 50 || undefined}><strong>{validation.totalCards}</strong><span>de 50</span></div>
          <div data-ok={validation.manaCards === 20 || undefined}><strong>{validation.manaCards}</strong><span>fuentes</span></div>
          <div data-ok={validation.nonManaCards === 30 || undefined}><strong>{validation.nonManaCards}</strong><span>de acción</span></div>
        </div>
        <div className={styles.curve} role="img" aria-label={`Curva de coste: ${curve.map((count, cost) => `${count} de coste ${cost === 6 ? '6 o más' : cost}`).join(', ')}`}>
          {curve.map((count, cost) => (
            <span key={cost}>
              <b>{count}</b>
              <i style={{ height: `${(count / Math.max(1, ...curve)) * 72}px` }} />
              <em>{cost === 6 ? '6+' : cost}</em>
            </span>
          ))}
        </div>
        {validation.valid
          ? <p className={styles.valid}>Mazo válido para jugar</p>
          : <div className={styles.invalid}>Todavía no se puede jugar<ul>{validation.issues.slice(0, 4).map((issue, index) => <li key={`${issue.code}-${index}`}>{issue.message}</li>)}</ul></div>}
        {changes && <p className={styles.changes}><b>Sin guardar:</b> {changes}</p>}
        {notice && <p className={styles.notice} role="status">{notice}</p>}

        <div className={styles.actions}>
          <button type="button" className={styles.primary} disabled={!validation.valid} onClick={play}>Probar este mazo</button>
          <button type="button" className={styles.secondary} disabled={!changes} onClick={save}>Guardar</button>
        </div>
        <div className={styles.tools}>
          <button type="button" onClick={() => { createList(selected.id, `Copia de ${listName}`, entries) }}>Duplicar</button>
          <button type="button" onClick={() => edit(randomDeck(selected, owned, Math.floor(Math.random() * 0xffffffff)))}>Aleatorio</button>
          <button type="button" onClick={() => { edit(selected.cards.map((entry) => ({ ...entry }))); setNotice('Cartas del mazo inicial recuperadas.') }}>Restaurar</button>
          <button type="button" onClick={() => { edit(entries.filter((entry) => CARD_BY_ID[entry.cardId]?.type === 'mana')); setPanel('catalog'); setNotice('Mazo vacío, solo con sus fuentes. Añade las cartas que te gusten y pulsa «Termínamelo».') }}>Empezar de cero</button>
          <button type="button" onClick={share}>Compartir código</button>
          <button type="button" onClick={() => setImportOpen((open) => !open)} aria-expanded={importOpen}>Importar código</button>
          <button type="button" onClick={() => void exportImage()}>Guardar imagen</button>
          {list && <button type="button" className={styles.danger} onClick={() => deleteList(list.id)}>Borrar esta lista</button>}
        </div>
        {shareCode && <code className={styles.code}>{shareCode}</code>}
        {importOpen && (
          <div className={styles.import}>
            <textarea
              rows={3}
              value={importText}
              onChange={(event) => { setImportText(event.target.value); setImportError(undefined) }}
              aria-label="Código del mazo"
              placeholder="Pega aquí el código de un mazo de esta misma facción…"
            />
            <button type="button" className={styles.secondary} onClick={applyImport} disabled={!importText.trim()}>Aplicar</button>
            {importError && <p className={styles.error} role="alert">{importError}</p>}
          </div>
        )}
        <label className={styles.note}>
          Notas del mazo
          <textarea rows={3} value={note} onChange={(event) => setDeckNote(selected.id, event.target.value)} placeholder="Combos, cambios pendientes, rivales difíciles…" />
        </label>
        <details className={styles.more}>
          <summary>Poderes de {commander.name}</summary>
          <p>{commander.rules}</p>
          <p><b>{commander.power.name}</b> (una vez por partida): {commander.power.description}</p>
        </details>
        {COMMANDER_STORIES[commander.id] && (
          <details className={styles.more} data-testid="historia-comandante">
            <summary>Historia de {commander.name}</summary>
            <p>{COMMANDER_STORIES[commander.id]}</p>
          </details>
        )}
        {list && <DeckVersions list={list} />}
      </aside>

      <section className={styles.workbench} data-panel={panel}>
        <div className={styles.toolbar}>
          {/* En pantallas anchas se ven las dos columnas; las pestañas son para el móvil. */}
          <div className={styles.tabs} role="group" aria-label="Qué columna ver">
            <button type="button" aria-pressed={panel === 'deck'} onClick={() => setPanel('deck')}>Tu mazo</button>
            <button type="button" aria-pressed={panel === 'catalog'} onClick={() => setPanel('catalog')}>Añadir cartas</button>
          </div>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar carta…" aria-label="Buscar carta" />
          <div className={styles.pills} role="group" aria-label="Filtrar por tipo">
            {TYPE_FILTERS.map((filter) => <button key={filter.id} type="button" aria-pressed={typeFilter === filter.id} onClick={() => setTypeFilter(filter.id)}>{filter.label}</button>)}
          </div>
          <button type="button" className={styles.compareToggle} aria-pressed={Boolean(comparing)} onClick={() => setComparing(comparing ? undefined : [])}>Comparar</button>
        </div>
        <DeckInsight
          odds={odds} advice={advice} missing={missingActions}
          canFinish={mine.reduce((sum, card) => card.type !== 'mana' && card.faction === selected.faction ? sum + copyLimit(card) : sum, 0) >= ACTION_CARDS}
          onFinish={finish} onAdd={(card) => changeCount(card, 1)} onInspect={setInspected}
        />
        {comparing && (
          <div className={styles.comparison}>
            {comparing.length < 2 && <p>{comparing.length === 0 ? 'Pulsa dos cartas para verlas cara a cara.' : 'Pulsa otra carta para compararla.'}</p>}
            <CardComparison ids={comparing} />
          </div>
        )}
        <div className={styles.columns} ref={columnsRef} onPointerLeave={releaseSlack}>
          <div className={styles.deckColumn}>
            <h3>Tu mazo <span>{validation.totalCards} de 50</span></h3>
            {deckRows.map(({ card, count }) => (
              <article className={styles.entry} key={card.id} data-picked={comparing?.includes(card.id) || undefined} style={card.faction === selected.faction ? undefined : { '--accent': FACTION_BY_ID[card.faction].accentColor } as CSSProperties} data-ally={card.faction === selected.faction ? undefined : true}>
                <button type="button" className={styles.entryInfo} onClick={() => pick(card.id)} aria-label={`Ver la ficha de ${card.name}`}>
                  <span className={styles.costGem}>{card.type === 'mana' ? '◆' : costOf(card)}</span>
                  <img src={miniArt(card.art.webp)} alt="" loading="lazy" decoding="async" />
                  <span className={styles.name}><strong>{card.name}</strong><small>{TYPE_LABELS[card.type]} · {RARITY_LABELS[card.rarity]}{card.unique ? ' · Única' : ''}{odds && card.type !== 'mana' && <span className={styles.chance} title={`La has visto antes de tu quinto turno el ${odds.seen.get(card.id) ?? 0} % de las veces`}> · {odds.seen.get(card.id) ?? 0} %</span>}</small></span>
                </button>
                <div className={styles.counter}>
                  <button type="button" onClick={() => changeCount(card, -1)} aria-label={`Quitar ${card.name}`}>−</button>
                  <span>{count}</span>
                  <button type="button" disabled={count >= copyLimit(card) || !isCardDiscovered(card.id, owned)} onClick={() => changeCount(card, 1)} aria-label={`Añadir ${card.name}`}>+</button>
                </div>
              </article>
            ))}
            {deckRows.length === 0 && <p className={styles.none}>Ninguna carta de tu mazo coincide con el filtro.</p>}
          </div>
          <div className={styles.catalogColumn}>
            <h3>Cartas de {FACTION_LABELS[shelf]} <span>{discovery.have} de {discovery.total} descubiertas</span></h3>
            {ally && (
              <div className={styles.shelves} role="group" aria-label="De qué pueblo añadir cartas">
                {([['own', selected.faction], ['ally', ally]] as const).map(([id, faction]) => (
                  <button key={id} type="button" aria-pressed={browsing === id} style={{ '--ally': FACTION_BY_ID[faction].accentColor } as CSSProperties} onClick={() => setBrowsing(id)}>
                    <FactionSigil faction={faction} size="small" decorative />{FACTION_LABELS[faction]}
                  </button>
                ))}
              </div>
            )}
            <div className={styles.pills} role="group" aria-label="Filtrar catálogo">
              {CATALOG_FILTERS.map((filter) => <button key={filter.id} type="button" aria-pressed={catalogFilter === filter.id} onClick={() => setCatalogFilter(filter.id)}>{filter.label}</button>)}
            </div>
            <div className={styles.pool}>
              {catalogue.map(({ card, known }) => known ? (
                <div className={styles.poolCard} key={card.id} data-picked={comparing?.includes(card.id) || undefined}>
                  <button type="button" className={styles.entryInfo} onClick={() => pick(card.id)} aria-label={`Ver la ficha de ${card.name}`}>
                    <span className={styles.costGem}>{card.type === 'mana' ? '◆' : costOf(card)}</span>
                    <img src={miniArt(card.art.webp)} alt="" loading="lazy" decoding="async" />
                    <span className={styles.name}><strong>{card.name}</strong><small>{TYPE_LABELS[card.type]} · {RARITY_LABELS[card.rarity]}{card.unique ? ' · Única' : ''}</small></span>
                  </button>
                  <button type="button" className={styles.add} onClick={() => changeCount(card, 1)} aria-label={`Añadir ${card.name} al mazo`}>+</button>
                </div>
              ) : (
                <div className={styles.lockedRow} key={card.id} data-testid="fila-bloqueada">
                  <button type="button" className={styles.entryInfo} onClick={() => setForging(card)} aria-label={`Carta por descubrir número ${card.collectorNumber}, ${RARITY_LABELS[card.rarity]}`}>
                    <span className={styles.costGem}>{costOf(card)}</span>
                    <span className={styles.unknown} style={{ backgroundImage: `url(${miniArt(card.art.webp)})` }}><b>?</b></span>
                    <span className={styles.name}><strong>Por descubrir</strong><small>{TYPE_LABELS[card.type]} · {RARITY_LABELS[card.rarity]} · N.º {card.collectorNumber}</small></span>
                  </button>
                  <button type="button" className={styles.forge} disabled={shards < CRAFT_COST[card.rarity]} onClick={() => setForging(card)} aria-label={`Forjar esta carta por ${CRAFT_COST[card.rarity]} Esquirlas`}>{CRAFT_COST[card.rarity]} ✦</button>
                </div>
              ))}
            </div>
            {catalogue.length === 0 && <p className={styles.none}>No quedan cartas fuera del mazo con ese filtro.</p>}
          </div>
        </div>
      </section>
      <CardInspector customizable
        card={(inspected && CARD_BY_ID[inspected]) || null}
        extra={inspected && CARD_BY_ID[inspected] && <CardDiary card={CARD_BY_ID[inspected]} />}
        onClose={() => setInspected(undefined)}
        navigation={cardWalk([...deckRows, ...catalogue.filter((row) => row.known)].map((row) => row.card), inspected ? CARD_BY_ID[inspected] : undefined, (card) => setInspected(card.id))}
      />
      {forging && <ForgeDialog card={forging} onClose={() => setForging(undefined)} />}
    </div>
  )
}
