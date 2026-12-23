import { useEffect, useState } from 'react'
import type { CardDefinition } from '../game'
import { buildCardDemo } from './cardDemo'
import type { MiniFrame } from './miniFrame'
import { MiniReel } from './MiniReel'

/**
 * «Explícame esta carta». Buscar la mejor demostración ensaya decenas de
 * jugadas: se hace después de pintar, para que abrirla no dé un tirón.
 */
export default function CardDemo({ card }: { readonly card: CardDefinition }) {
  const [frames, setFrames] = useState<readonly MiniFrame[] | null>()
  useEffect(() => {
    const timer = window.setTimeout(() => setFrames(buildCardDemo(card) ?? null), 30)
    return () => window.clearTimeout(timer)
  }, [card])
  if (frames === null) return <p>Esta carta da Esencia cada turno: se juega y ya está trabajando para ti.</p>
  return <MiniReel key={card.id} frames={frames ?? []} label={`Cómo funciona ${card.name}`} autoPlay compact />
}
