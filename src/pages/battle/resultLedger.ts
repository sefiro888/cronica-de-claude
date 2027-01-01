import type { ProgressNote } from '../../progress/store'
import type { Achievement } from '../../store/achievements'
import type { PackReward } from '../../store/collection'

/** Una línea de la cuenta: por qué se cobra y cuánto. */
export interface LedgerLine {
  readonly name: string
  /** De qué es: «Reto de hoy», «Misión», «Logro»… */
  readonly kind?: string
  readonly packs: number
  readonly shards: number
}

export type NewsKind = Exclude<ProgressNote['kind'], 'mision' | 'desafio' | 'conquista'> | 'logro'

export interface ResultNews extends Pick<ProgressNote, 'faction' | 'medal'> {
  readonly kind: NewsKind
  readonly title: string
  readonly detail: string
  /** El dibujo del logro. */
  readonly icon?: string
}

export interface ResultLedger {
  readonly lines: readonly LedgerLine[]
  readonly packs: number
  readonly shards: number
  readonly news: readonly ResultNews[]
}

const LOGRO = 'Logro'

/** Lo que pide algo de ti va delante: una página por leer y una carta por abrir. */
const NEWS_ORDER: readonly NewsKind[] = ['carta', 'libro', 'rango', 'logro', 'medalla', 'sello', 'temporada']

/**
 * La cuenta de la partida, con cada cosa una sola vez. El reto salía tres veces
 * (en los motivos de los sobres, en su propia línea y en la misión) y cada
 * logro, dos: la pantalla final parecía repetirse. Aquí lo que se cobra va en
 * las líneas y lo que se estrena, en las novedades; nada está en los dos sitios.
 */
export const resultLedger = (rewards: readonly PackReward[], progress: readonly ProgressNote[], achievements: readonly Achievement[], honorShards = 0): ResultLedger => {
  const lines: LedgerLine[] = []
  const feats: PackReward[] = []
  for (const reward of rewards) {
    const [kind, name] = reward.reason.includes(': ') ? reward.reason.split(/: (.*)/s) : [undefined, reward.reason]
    if (kind === LOGRO) feats.push(reward)
    else lines.push({ name: name!, ...(kind ? { kind } : {}), packs: reward.amount, shards: 0 })
  }
  // Los logros tienen su placa abajo, con su dibujo y lo que pedían: en la cuenta van juntos.
  const featPacks = feats.reduce((sum, { amount }) => sum + amount, 0)
  if (featPacks > 0) lines.push({ name: feats.length === 1 ? '1 logro nuevo' : `${feats.length} logros nuevos`, packs: featPacks, shards: 0 })
  for (const note of progress) {
    if (note.kind === 'mision' || note.kind === 'desafio') lines.push({ kind: note.kind === 'mision' ? 'Misión' : 'Desafío', name: note.title, packs: 0, shards: note.shards ?? 0 })
  }
  if (honorShards > 0) lines.push({ name: 'Rendición con honor', packs: 0, shards: honorShards })

  const rank = progress.find(({ kind }) => kind === 'rango')
  const news: ResultNews[] = achievements.map(({ name, description, icon }) => ({ kind: 'logro', title: name, detail: description, icon }))
  for (const { kind, title, detail, faction, medal } of progress) {
    if (kind === 'mision' || kind === 'desafio') continue
    // La primera victoria con un pueblo trae siempre su primer rango: se cuenta en una placa.
    if (kind === 'conquista') {
      if (!rank) news.push({ kind: 'rango', title, detail, faction })
      continue
    }
    const first = kind === 'rango' && progress.some((note) => note.kind === 'conquista')
    news.push({ kind, title, detail: first ? `${detail}, tras tu primera victoria` : detail, faction, medal })
  }
  return {
    lines,
    packs: lines.reduce((sum, line) => sum + line.packs, 0),
    shards: lines.reduce((sum, line) => sum + line.shards, 0),
    news: news.map((item, index) => ({ item, index })).sort((a, b) => NEWS_ORDER.indexOf(a.item.kind) - NEWS_ORDER.indexOf(b.item.kind) || a.index - b.index).map(({ item }) => item),
  }
}

/** «2 sobres», «1 sobre», «10 Esquirlas». */
export const amountText = ({ packs, shards }: Pick<LedgerLine, 'packs' | 'shards'>): string =>
  [packs > 0 ? `${packs} ${packs === 1 ? 'sobre' : 'sobres'}` : '', shards > 0 ? `${shards} ${shards === 1 ? 'Esquirla' : 'Esquirlas'}` : ''].filter(Boolean).join(' y ')
