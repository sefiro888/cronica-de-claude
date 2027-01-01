import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, FACTION_BY_ID, contributionScore, matchMvp, type CardContribution, type MatchState, type PlayerId } from '../../game'
import { FactionSigil } from '../../components/FactionSigil'
import { MedalBadge } from '../../components/MedalBadge'
import { StreakEmblem } from '../../components/ProfileBadges'
import { useProgress } from '../../progress/store'
import type { Achievement } from '../../store/achievements'
import { HONOR_SHARDS, useCollection } from '../../store/collection'
import { useKeepsakes } from '../../store/keepsakes'
import type { BestPlay, HealthSnapshot } from '../../store/match'
import type { RecordSummary } from '../../store/records'
import { miniArt, withBase } from '../../utils/assets'
import { FACTION_LABELS } from '../../utils/cardLabels'
import { comboDeed } from '../../utils/comboText'
import { essenceArtLarge } from '../../utils/essences'
import { HealthChart } from './HealthChart'
import { amountText, resultLedger, type ResultNews } from './resultLedger'
import styles from './ResultAccount.module.css'

/** Solo lo que hizo: «0 Vida ganada · 0 apoyo» ocupaba sitio para no decir nada. */
const deeds = ({ damage, kills, lifeGained, support }: CardContribution): string =>
  [damage > 0 ? `${damage} de daño` : '', kills > 0 ? `${kills} ${kills === 1 ? 'baja' : 'bajas'}` : '', lifeGained > 0 ? `${lifeGained} de Vida ganada` : '', support > 0 ? `${support} de apoyo` : '']
    .filter(Boolean).join(' · ')

/** Vitrina: la carta con su ilustración entera de fondo y lo que hizo. */
function Feature({ cardId, label, mine, star, children }: { readonly cardId?: string; readonly label: string; readonly mine: boolean; readonly star?: boolean; readonly children: ReactNode }) {
  const card = CARD_BY_ID[cardId ?? '']
  return (
    <li className={styles.feature} data-mine={mine || undefined} data-star={star || undefined}>
      {card && <img src={withBase(card.art.webp)} alt="" />}
      <span className={styles.label}>{label}{mine ? '' : ' · del rival'}</span>
      <strong>{card?.name ?? 'Una unidad'}</strong>
      <span>{children}</span>
    </li>
  )
}

/** Lo mejor de la partida, y a su lado los dos modos de volver a verlo. Nada se repite solo: se pide. */
function Best({ match, me, bestPlay, onReplay, onFilm }: { readonly match: MatchState; readonly me: PlayerId; readonly bestPlay?: BestPlay; readonly onReplay?: () => void; readonly onFilm?: () => void }) {
  const mvp = matchMvp(match)
  const star = mvp && contributionScore(mvp) > 0 ? mvp : undefined
  if (!star && !bestPlay && !onReplay && !onFilm) return null
  // La misma carta suele ganar los dos: con dos vitrinas iguales parecía un error.
  const both = star && bestPlay && star.cardId === bestPlay.cardId && star.owner === bestPlay.by
  return (
    <section aria-label="Lo mejor de la partida">
      <h3>Lo mejor de la partida</h3>
      {(star || bestPlay) && (
        <ul className={styles.best}>
          {star && <Feature cardId={star.cardId} label={both ? 'MVP y mejor jugada' : 'MVP'} mine={star.owner === me} star>{deeds(star)}{both && <> · <b>{bestPlay.amount}</b> de un golpe en el turno {bestPlay.turn}</>}</Feature>}
          {bestPlay && !both && <Feature cardId={bestPlay.cardId} label={`Mejor jugada · turno ${bestPlay.turn}`} mine={bestPlay.by === me}><b>{bestPlay.amount}</b> de daño de un golpe</Feature>}
        </ul>
      )}
      {(onReplay || onFilm) && (
        <div className={styles.again}>
          {onReplay && <button type="button" onClick={onReplay}>Ver otra vez el golpe final</button>}
          {onFilm && <button type="button" onClick={onFilm}>Vídeo de tu mejor jugada</button>}
        </div>
      )}
    </section>
  )
}

const newsLink = (item: ResultNews): { readonly to: string; readonly text: string } | undefined => {
  if (item.kind === 'carta') return { to: '/', text: 'Abrirla' }
  if (item.kind === 'libro') return { to: `/atlas?libro=${item.faction}`, text: 'Leerla' }
  if (item.kind === 'sello') return { to: '/album#pasaporte', text: 'Ver el pasaporte' }
  return undefined
}

function NewsArt({ item, portrait }: { readonly item: ResultNews; readonly portrait?: string }) {
  if (item.kind === 'carta' && item.faction) {
    return <span className={styles.envelope} style={{ '--wax': FACTION_BY_ID[item.faction].accentColor } as CSSProperties}><i><FactionSigil faction={item.faction} size="small" decorative /></i></span>
  }
  if (item.kind === 'libro' && item.faction) return <img className={styles.photo} src={withBase(`/assets/territorios/${item.faction}.webp`)} alt="" />
  if (item.kind === 'medalla') return <MedalBadge medal={item.medal} size={40} />
  if (item.kind === 'sello' && portrait) return <img className={styles.stamp} src={withBase(portrait)} alt="" />
  return <span className={styles.seal}>{item.faction ? <FactionSigil faction={item.faction} decorative /> : item.icon ?? '❄'}</span>
}

interface ResultAccountProps {
  readonly match: MatchState
  readonly me: PlayerId
  readonly won: boolean
  /** Una prueba desde otro turno (G20): ni premios ni historial. */
  readonly practice: boolean
  readonly isPvp: boolean
  readonly history: readonly HealthSnapshot[]
  readonly bestPlay?: BestPlay
  readonly advice?: string
  readonly leagueNote?: string
  readonly tally: RecordSummary
  readonly streak: number
  readonly achievements: readonly Achievement[]
  readonly onReplay?: () => void
  readonly onFilm?: () => void
  /** Lo que va por delante de todo: en un duelo, la revancha. */
  readonly lead?: ReactNode
  /** Lo que cierra: la encuesta y los archivos de la partida. */
  readonly children: ReactNode
}

/**
 * El relato de la partida, de lo que más apetece a lo que menos: quién brilló,
 * qué te llevas, qué hay de nuevo y cómo fue. Antes era una tira sin títulos
 * con el reto contado tres veces y los logros dos (captura del propietario, 1 ene.).
 */
export function ResultAccount({ match, me, won, practice, isPvp, history, bestPlay, advice, leagueNote, tally, streak, achievements, onReplay, onFilm, lead, children }: ResultAccountProps) {
  const rewards = useCollection((state) => state.recentRewards)
  const progress = useProgress((state) => state.recent)
  const combos = useKeepsakes((state) => state.freshCombos)
  const ledger = resultLedger(rewards, progress, achievements, match.concededBy === me && !practice ? HONOR_SHARDS : 0)
  const faction = rewards[0]?.faction
  const own = COMMANDER_BY_ID[match.players[me].commanderId]
  const combo = practice ? undefined : combos[0]
  const showTally = !practice && tally.played > 1
  const showStreak = won && !isPvp && !practice && streak > 1
  return (
    <div className={styles.account} data-testid="relato-partida">
      {lead}
      {advice && <p className={styles.advice} data-testid="defeat-advice"><strong>Para la próxima:</strong> {advice}</p>}
      {!practice && leagueNote && <p className={styles.league} data-testid="nota-liga">{leagueNote}</p>}
      <Best match={match} me={me} bestPlay={bestPlay} onReplay={onReplay} onFilm={onFilm} />
      {ledger.lines.length > 0 && (
        <section aria-label="Lo que te llevas">
          <h3>Lo que te llevas</h3>
          <div className={styles.ledger} data-testid="cuenta-partida">
            <div className={styles.total}>
              {ledger.packs > 0 && faction && <span className={styles.pack} aria-hidden="true"><img src={withBase('assets/interface/sobre-nexo-v1.webp')} alt="" /><img src={withBase(essenceArtLarge(faction))} alt="" /></span>}
              <p>
                <strong>{ledger.packs > 0 && faction ? `${amountText({ packs: ledger.packs, shards: 0 })} de ${FACTION_LABELS[faction]}` : amountText(ledger)}</strong>
                {ledger.packs > 0 && ledger.shards > 0 && <span className={styles.shards}>y {amountText({ packs: 0, shards: ledger.shards })}</span>}
                {ledger.lines.length === 1 && <span>{ledger.lines[0]!.kind ? `${ledger.lines[0]!.kind}: ` : ''}{ledger.lines[0]!.name}</span>}
              </p>
              {ledger.packs > 0 && faction && <Link to={`/album?abrir=${faction}`} data-testid="sobres-ganados">{ledger.packs === 1 ? 'Abrirlo' : 'Abrirlos'}</Link>}
            </div>
            {ledger.lines.length > 1 && (
              <ul className={styles.lines} aria-label="De dónde sale cada cosa">
                {ledger.lines.map((line) => <li key={`${line.kind ?? ''}${line.name}`}><span>{line.kind && <i>{line.kind}</i>}{line.name}</span><b>{amountText(line)}</b></li>)}
              </ul>
            )}
          </div>
        </section>
      )}
      {(ledger.news.length > 0 || combo) && (
        <section aria-label="Lo nuevo">
          <h3>Lo nuevo</h3>
          {combo && (
            <Link to="/album#combinaciones" className={styles.combo} data-testid="combinacion-nueva">
              {combo.cards.map((id) => CARD_BY_ID[id] && <img key={id} src={miniArt(CARD_BY_ID[id].art.webp)} alt="" />)}
              <span><strong>{combos.length === 1 ? 'Combinación nueva' : `${combos.length} combinaciones nuevas`}</strong><span>{combo.cards.map((id) => CARD_BY_ID[id]?.name.split(' · ')[0]).join(' + ')}: {comboDeed(combo)}</span></span>
            </Link>
          )}
          {ledger.news.length > 0 && (
            <ul className={styles.news} data-testid="progreso-partida">
              {ledger.news.map((item) => {
                const link = newsLink(item)
                const body = <><NewsArt item={item} portrait={own?.art.webp} /><span><strong>{item.title}</strong><span>{item.detail}</span>{link && <em>{link.text} →</em>}</span></>
                return <li key={`${item.kind}-${item.title}`} data-kind={item.kind}>{link ? <Link to={link.to}>{body}</Link> : <div>{body}</div>}</li>
              })}
            </ul>
          )}
        </section>
      )}
      {(history.length > 1 || showTally || showStreak) && (
        <section aria-label="Cómo fue">
          <h3>Cómo fue</h3>
          <HealthChart history={history} me={me} />
          {(showTally || showStreak) && (
            <p className={styles.tally}>
              {showStreak && <StreakEmblem streak={streak} />}
              {showTally && <span>Llevas <strong>{tally.won}</strong> {tally.won === 1 ? 'victoria' : 'victorias'} de <strong>{tally.played}</strong> escaramuzas · {tally.winRate}%</span>}
            </p>
          )}
        </section>
      )}
      {children}
    </div>
  )
}
