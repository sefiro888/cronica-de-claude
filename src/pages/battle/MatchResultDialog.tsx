import { defeatAdvice } from './defeatAdvice'
import { MatchSurvey } from './MatchSurvey'
import { useCallback, useState, type CSSProperties } from 'react'
import { freshFinalPhoto } from '../../battle/finalPhotos'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, contributionScore, matchMvp, type MatchState, type PlayerId, type PlayerStats } from '../../game'
import type { Achievement } from '../../store/achievements'
import type { DailyChallenge } from '../../store/dailyChallenge'
import type { BestPlay, HealthSnapshot } from '../../store/match'
import { finaleLine, type Finale } from '../../battle/finale'
import type { RecordSummary } from '../../store/records'
import { HealthChart } from './HealthChart'
import { miniArt, withBase } from '../../utils/assets'
import { comboDeed } from '../../utils/comboText'
import { useKeepsakes, versusTally } from '../../store/keepsakes'
import { useRecords } from '../../store/records'
import { HABIT_GAMES, knownHabit, rivalFarewell } from '../../progress/rivalMemory'
import { NemesisFall } from './NemesisFall'
import { Link } from 'react-router-dom'
import { FACTION_LABELS } from '../../utils/cardLabels'
import { HONOR_SHARDS, useCollection } from '../../store/collection'
import { useProgress } from '../../progress/store'
import { RankCeremony } from './RankCeremony'
import { useProfile } from '../../components/useProfile'
import { StreakEmblem } from '../../components/ProfileBadges'
import type { ArenaId } from '../../multiplayer/lobby'
import type { RematchAsk } from '../../multiplayer/useNetworkSync'
import { DuelAftermath, useNextDeck, useSeriesPending } from '../multiplayer/DuelAftermath'
import styles from '../BattlePage.module.css'
import heroStyles from './ResultHero.module.css'

interface MatchResultDialogProps {
  match: MatchState
  me: PlayerId
  stats: PlayerStats
  elapsedSeconds: number
  tally: RecordSummary
  daily: DailyChallenge
  achievements: readonly Achievement[]
  healthHistory: readonly HealthSnapshot[]
  bestPlay?: BestPlay
  /** Cómo se ha ganado; falta si la partida se recuperó ya terminada. */
  finale?: Finale
  isPvp: boolean
  /** En PvP: si este lado ya pidió la revancha y si la pidió el rival. */
  rematchSelf?: RematchAsk
  /** La partida es un piso de la Torre del Nexo. */
  isTower?: boolean
  onTower: () => void
  isLeague?: boolean
  /** Cómo queda el jugador en la Liga tras este partido. */
  leagueNote?: string
  onLeague?: () => void
  rematchPeer?: RematchAsk
  onRematch: (arena?: ArenaId, swap?: boolean, deckId?: string) => void
  /** H11 · la siguiente, cada uno con el mazo del otro. */
  onSwap?: () => void
  isTrio?: boolean
  onTrio?: () => void
  onRepeat: () => void
  onHome: () => void
  onDownloadLog: () => void
  /** Vuelve a ver el golpe que decidió la partida (la última jugada, a cámara lenta). */
  onReplay?: () => void
  /** Abre el estudio que hace un vídeo con tu mejor jugada (G39). */
  onFilm?: () => void
  /** Turno desde el que se estaba probando (G20): el resultado no cuenta. */
  practiceTurn?: number
  /** Abre el repaso: qué la decidió, qué venía después y volver a intentarlo. */
  onReview?: () => void
  /** Va a ver la partida entera, viñeta a viñeta. */
  onWatch?: () => void
  /** Guarda la partida en un archivo para mandársela a alguien. */
  onSaveTape?: () => void
  reducedMotion?: boolean
}

/** Brasas fijas por índice: aleatorias cambiarían en cada render y temblarían. */
const EMBERS = Array.from({ length: 18 }, (_, index) => ({
  x: `${(index * 53) % 100}%`, delay: `${(index * 0.37) % 3.2}s`, size: `${3 + (index % 3)}px`,
}))

/**
 * Cabecera con el comandante que ha ganado: el propio, con rayos y brasas,
 * si se gana; el rival, apagado y con el retrato agrietado, si se pierde.
 */
function ResultHero({ match, me, won, reducedMotion }: { match: MatchState; me: PlayerId; won: boolean; reducedMotion?: boolean }) {
  const winner = match.winner ?? me
  const commander = COMMANDER_BY_ID[match.players[winner].commanderId]
  if (!commander) return null
  const accent = FACTION_BY_ID[commander.faction].accentColor
  return (
    <div
      className={heroStyles.hero}
      data-outcome={won ? 'victory' : 'defeat'}
      data-reduced-motion={reducedMotion || undefined}
      style={{ '--accent': accent } as CSSProperties}
      aria-hidden="true"
    >
      {won && (
        <span className={heroStyles.embers}>
          {EMBERS.map((ember, index) => (
            <i key={index} style={{ '--x': ember.x, '--d': ember.delay, '--s': ember.size } as CSSProperties} />
          ))}
        </span>
      )}
      <span className={heroStyles.portraitWrap}>
        {won && <span className={heroStyles.rays} />}
        <span className={heroStyles.halo} />
        <img className={heroStyles.portrait} src={withBase(commander.art.webp)} alt="" />
        {!won && <span className={heroStyles.crack} />}
      </span>
      <span className={heroStyles.caption}>{won ? `${commander.name} triunfa` : `${commander.name} se impone`}</span>
    </div>
  )
}

/** Pantalla final: resultado, estadísticas de la partida y qué hacer después. */
/**
 * Duración en un formato que se lee de un vistazo. Una partida normal dura
 * varios minutos y «487s» obliga a echar la cuenta mental.
 */
const formatDuration = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds))
  if (total < 60) return `${total}s`
  const minutos = Math.floor(total / 60)
  const resto = total % 60
  return resto === 0 ? `${minutos} min` : `${minutos}m ${resto}s`
}

/** El color de quien ha ganado: tiñe el título, las cifras y la luz de la pantalla. */
const accentOf = (match: MatchState, me: PlayerId): string | undefined => {
  const commander = COMMANDER_BY_ID[match.players[match.winner ?? me].commanderId]
  return commander && FACTION_BY_ID[commander.faction].accentColor
}

/** Con el Nexo del vencido en pie solo se gana por el centro: hay que decirlo o el final no se entiende. */
const outcomeLine = (match: MatchState, won: boolean): string => {
  if (match.concededBy) return `Reconociste la derrota y saliste con la cabeza alta: +${HONOR_SHARDS} Esquirlas.`
  const loser = match.winner === 'player' ? 'ai' : 'player'
  if (match.centerPoints && match.players[loser].nexusHealth > 0) {
    return won ? 'El centro del campo es tuyo y con él, la partida.' : 'El rival domina el centro del campo y se lleva la partida.'
  }
  if (match.players[loser].fatigue && match.players[loser].deck.length === 0) {
    return won ? 'Sin cartas que robar, el Nexo rival se apaga.' : 'Sin cartas que robar, tu Nexo se apaga. La fatiga no perdona.'
  }
  return won ? 'El Nexo rival se quiebra bajo tu voluntad.' : 'Tu Nexo se desvanece. La siguiente crónica aún puede cambiar.'
}

export function MatchResultDialog(props: MatchResultDialogProps) {
  const { streak } = useProfile()
  const rewards = useCollection((state) => state.recentRewards)
  const combos = useKeepsakes((state) => state.freshCombos)
  const fallen = useKeepsakes((state) => state.fallenNemesis)
  const versus = useKeepsakes((state) => state.versus)
  const records = useRecords((state) => state.records)
  const [sceneOver, setSceneOver] = useState(false)
  const endScene = useCallback(() => setSceneOver(true), [])
  const progress = useProgress((state) => state.recent)
  const packTotal = rewards.reduce((sum, reward) => sum + reward.amount, 0)
  const rewardFaction = rewards[0]?.faction
  const ascent = progress.find((note) => note.kind === 'rango')
  const won = props.match.winner === props.me
  const practice = props.practiceTurn !== undefined
  const own = COMMANDER_BY_ID[props.match.players[props.me].commanderId]
  const rival = COMMANDER_BY_ID[props.match.players[props.me === 'player' ? 'ai' : 'player'].commanderId]
  const nemesis = fallen && won && own && rival?.faction === fallen.faction && !sceneOver && !props.reducedMotion ? { own, rival, losses: fallen.losses } : undefined
  // Justo la partida en la que se le pilla la costumbre: se cuenta una vez, aquí.
  const kept = versusTally({ versus }, records)
  const habit = !practice && !props.isPvp && rival && kept[rival.faction]?.played === HABIT_GAMES ? knownHabit(rival.faction, kept) : undefined
  const mvp = matchMvp(props.match)
  const advice = won ? undefined : defeatAdvice(props.match, props.me, props.healthHistory)
  const mvpCard = mvp && CARD_BY_ID[mvp.cardId]
  // La foto se toma en el tablero un instante antes de que se abra el resumen.
  const [photo] = useState(() => freshFinalPhoto())
  const [nextArena, setNextArena] = useState<ArenaId>()
  const seriesPending = useSeriesPending()
  const [pickedDeck, setPickedDeck] = useState<string>()
  const nextDeck = useNextDeck(pickedDeck)
  return (
    <div className={styles.resultBackdrop}>
      <section className={styles.result} data-outcome={won ? 'victory' : 'defeat'} style={{ '--accent': accentOf(props.match, props.me) } as CSSProperties}>
        {nemesis && <NemesisFall {...nemesis} onDone={endScene} />}
        {ascent?.faction && !nemesis && <RankCeremony rank={ascent.title} faction={ascent.faction} reducedMotion={props.reducedMotion ?? false} />}
        {/* A la izquierda, el veredicto y las salidas, que no se mueven; a la derecha, el relato, que es lo que crece. */}
        <div className={styles.verdict}>
          {/* Foto del desenlace de fondo tras el retrato: no añade altura al
              resumen, que a 1366 × 768 ya va justo. */}
          {photo && <img className={styles.finalPhoto} src={photo.image} alt="El tablero en el desenlace" />}
          {photo && <a className={styles.finalPhotoLink} href={photo.image} download={`cronicas-nexo-${won ? 'victoria' : 'derrota'}-${photo.takenAt}.jpg`}>📷 Descargar foto</a>}
          <ResultHero match={props.match} me={props.me} won={won} reducedMotion={props.reducedMotion} />
          <small>{practice ? `Prueba desde el turno ${props.practiceTurn}` : 'La crónica ha concluido'}</small>
          <h2>{won ? 'Victoria' : props.match.concededBy ? 'Rendición con honor' : 'Derrota'}</h2>
          <p>{props.finale ? finaleLine(props.finale, props.me) : outcomeLine(props.match, won)}</p>
          {won && !practice && !props.isPvp && rival && <p className={heroStyles.farewell} data-testid="despedida-rival"><b>{rival.name}:</b> «{rivalFarewell(rival.faction, kept, rival.id)}»</p>}
          {habit && <p className={heroStyles.habit} data-testid="mania-descubierta"><b>Le has pillado la manía.</b> {habit.tell} <em>{habit.answer}</em></p>}
          <div className={styles.resultStats}>
            <div><strong>{props.match.turn}</strong><span>Turnos</span></div>
            <div><strong>{formatDuration(props.elapsedSeconds)}</strong><span>Duración</span></div>
            <div><strong>{props.stats.damageDealt}</strong><span>Daño</span></div>
            <div><strong>{props.stats.cardsPlayed}</strong><span>Jugadas</span></div>
          </div>
          {props.isPvp && props.rematchSelf && !props.rematchPeer && (
            <p className={styles.rematchWaiting}>Esperando a que tu rival acepte{seriesPending ? '' : ' la revancha'}…</p>
          )}
          <div className={styles.resultActions}>
            {/* En la Torre no hay revancha ni repetición: el piso ya está
                resuelto y lo que toca es volver a la escalera, donde se elige
                bendición o se ve hasta dónde se llegó. */}
            {practice
              ? <button onClick={props.onRepeat}>Otra vez desde el turno {props.practiceTurn}</button>
              : props.isTower
              ? <button onClick={props.onTower}>Volver a la Torre</button>
              : props.isLeague
                ? <button onClick={props.onLeague} data-testid="volver-liga">Volver a la Liga</button>
              : props.isTrio
                ? <button onClick={props.onTrio} data-testid="volver-serie">Seguir la serie</button>
              : props.isPvp
                ? <button onClick={() => props.onRematch(nextArena, props.rematchPeer === 'swap', nextDeck.deck)} disabled={Boolean(props.rematchSelf) || (nextDeck.picking && !nextDeck.deck)}>{seriesPending ? 'Siguiente partida' : nextDeck.picking ? 'Jugar otra serie' : props.rematchPeer === 'swap' ? 'Aceptar con los mazos cambiados' : props.rematchPeer ? 'Aceptar revancha' : 'Jugar otra vez'}</button>
                : <button onClick={props.onRepeat}>Repetir</button>}
            {/* Sin el reset, la partida terminada quedaba persistida: si luego se
                elegía la misma facción, se reanudaba esta misma (mismo rival, ya
                con ganador) en vez de empezar una nueva. */}
            <button onClick={props.onHome}>Volver al inicio</button>
            {props.onSwap && !props.rematchPeer && !(props.isPvp && (seriesPending || nextDeck.picking)) && (
              <button className={styles.swapDecks} onClick={props.onSwap} disabled={Boolean(props.rematchSelf)} data-testid="cambiar-mazos" title="La siguiente, cada uno con el mazo y el comandante del otro">Revancha con los mazos cambiados</button>
            )}
          </div>
          {props.onReview && <button type="button" className={styles.reviewButton} onClick={props.onReview} data-testid="repasar">🔎 Repasar la partida: qué la decidió y volver a intentarlo</button>}
        </div>
        <div className={styles.account} data-testid="relato-partida">
          {/* En PvP la revancha exige que los dos lados la pidan: uno solo
              repitiendo no basta, sería jugar contra un rival que no lo sabe.
              Va lo primero: quien pierde tiene que elegir campo. */}
          {props.isPvp && <DuelAftermath arena={nextArena} onArena={setNextArena} deck={nextDeck.deck} onDeck={setPickedDeck} locked={Boolean(props.rematchSelf)} />}
          <HealthChart history={props.healthHistory} me={props.me} />
          {advice && <p className={styles.defeatAdvice} data-testid="defeat-advice"><strong>Para la próxima:</strong> {advice}</p>}
          {mvp && contributionScore(mvp) > 0 && (
            <div className={`${heroStyles.bestShowcase} ${heroStyles.mvpShowcase}`} data-mine={mvp.owner === props.me || undefined}>
              {mvpCard && <span className={heroStyles.podium}><img src={withBase(mvpCard.art.webp)} alt="" /></span>}
              <div>
                <small>🏆 MVP de la partida · {mvp.owner === props.me ? 'tu bando' : 'bando rival'}</small>
                <strong>{mvpCard?.name ?? 'Una carta'}</strong>
                <span>{mvp.damage} daño · {mvp.kills} bajas · {mvp.lifeGained} Vida ganada · {mvp.support} apoyo</span>
              </div>
            </div>
          )}
          {props.bestPlay && (() => {
            const card = CARD_BY_ID[props.bestPlay.cardId ?? '']
            // La mejor jugada, como vitrina: la carta con su arte y el dato
            // grande, en vez de una frase suelta al final de la lista.
            return (
              <div className={heroStyles.bestShowcase} data-mine={props.bestPlay.by === props.me || undefined}>
                {card && <img src={withBase(card.art.webp)} alt="" />}
                <div>
                  <small>⚔ Mejor jugada · turno {props.bestPlay.turn}</small>
                  <strong>{card?.name ?? 'Una unidad'}</strong>
                  <span>{props.bestPlay.by === props.me ? 'Tuya' : 'Del rival'}: <b>{props.bestPlay.amount}</b> de daño de un golpe</span>
                </div>
              </div>
            )
          })()}
          {/* Recompensas y repetición en una sola fila: apiladas hacían la
              pantalla final muy alta, y el recuento de debajo (con margen
              negativo para pegarse a la gráfica) se montaba sobre el botón. */}
          {(packTotal > 0 || props.onReplay || props.onFilm) && (
            <div className={heroStyles.rewardRow}>
              {packTotal > 0 && rewardFaction && (
                <Link to={`/album?abrir=${rewardFaction}`} className={heroStyles.packReward} data-testid="sobres-ganados"
                  title={rewards.map((reward) => `+${reward.amount} · ${reward.reason}`).join('\n')}>
                  🎁 +{packTotal} {packTotal === 1 ? 'sobre' : 'sobres'} de {FACTION_LABELS[rewardFaction]}<span className={heroStyles.longText}> · ábrelos ahora</span>
                </Link>
              )}
              {won && !props.isPvp && !practice && <StreakEmblem streak={streak} />}
              {props.onReplay && (
                <button type="button" className={heroStyles.replayDecisive} onClick={props.onReplay}>
                  🎬 <span className={heroStyles.longText}>Ver el golpe decisivo</span><span className={heroStyles.shortText}>Repetir golpe</span>
                </button>
              )}
              {props.onFilm && <button type="button" className={heroStyles.replayDecisive} onClick={props.onFilm}>🎥 Vídeo de tu mejor jugada</button>}
            </div>
          )}
          {rewards.length > 1 && (
            <ul className={heroStyles.rewardList} aria-label="De dónde salen tus sobres">
              {rewards.map((reward, index) => <li key={index}><b>+{reward.amount}</b> {reward.reason}</li>)}
            </ul>
          )}
          {combos.length > 0 && !practice && (
            <Link to="/album#combinaciones" className={heroStyles.combo} data-testid="combinacion-nueva">
              {combos[0]!.cards.map((id) => CARD_BY_ID[id] && <img key={id} src={miniArt(CARD_BY_ID[id].art.webp)} alt="" />)}
              <span><b>{combos.length === 1 ? 'Combinación nueva' : `${combos.length} combinaciones nuevas`}</b> {combos[0]!.cards.map((id) => CARD_BY_ID[id]?.name.split(' · ')[0]).join(' + ')}: {comboDeed(combos[0]!)}</span>
            </Link>
          )}
          {progress.length > 0 && (
            <ul className={heroStyles.progress} aria-label="Lo que has conseguido" data-testid="progreso-partida">
              {progress.map((note, index) => <li key={index} data-kind={note.kind}><strong>{note.title}</strong><span>{note.detail}</span>{note.kind === 'libro' && <Link to={`/atlas?libro=${note.faction}`}>Leerla</Link>}{note.kind === 'carta' && <Link to="/">Abrirla</Link>}</li>)}
            </ul>
          )}
          {!practice && props.tally.played > 1 && (
            <p className={styles.resultTally}>
              Llevas <strong>{props.tally.won}</strong> {props.tally.won === 1 ? 'victoria' : 'victorias'} de{' '}
              <strong>{props.tally.played}</strong> escaramuzas · {props.tally.winRate}%
            </p>
          )}
          {!practice && won && props.daily.done && (
            <p className={styles.dailyResultNote}>✓ Reto de hoy completado: {props.daily.title}</p>
          )}
          {props.achievements.length > 0 && (
            <div className={styles.resultAchievements}>
              <small>Logro{props.achievements.length > 1 ? 's' : ''} desbloqueado{props.achievements.length > 1 ? 's' : ''}</small>
              {props.achievements.map((achievement) => (
                <p key={achievement.id}>
                  <span aria-hidden="true">{achievement.icon}</span> {achievement.name}
                </p>
              ))}
            </div>
          )}
          {!practice && props.leagueNote && <p className={styles.leagueNote} data-testid="nota-liga">{props.leagueNote}</p>}
          {!practice && <MatchSurvey seed={props.match.seed} won={won} />}
          {/* Para quien quiera conservarla o contar un problema: a mano, sin competir con lo demás. */}
          <div className={styles.resultExtras}>
            {props.onWatch && <button type="button" onClick={props.onWatch} data-testid="ver-partida">🎞 Ver la partida entera</button>}
            {props.onSaveTape && <button type="button" onClick={props.onSaveTape} data-testid="guardar-partida" title="Un archivo pequeño: quien lo tenga puede verla en Aprender, con «Abrir una partida guardada»">💾 Guardarla para enviarla</button>}
            <button
              type="button"
              onClick={props.onDownloadLog}
              title="Descarga un archivo con el registro de esta partida, útil para reportar un problema"
            >
              ⬇ Descargar el registro
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
