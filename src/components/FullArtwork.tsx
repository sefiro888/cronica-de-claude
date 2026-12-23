import { useMemo, useState } from 'react';
import type { CardDefinition } from '../game/types';
import { withBase } from '../utils/assets';

/** El original conserva la composición; las importaciones antiguas pueden
 * carecer de él y necesitan tanto el recorte como el respaldo vectorial. */
export function FullArtwork({ card, className, onRatio }: {
  readonly card: CardDefinition;
  readonly className?: string;
  /** Proporción real de la ilustración (ancho entre alto) en cuanto se conoce. */
  readonly onRatio?: (ratio: number) => void;
}) {
  const sources = useMemo(() => [...new Set([
    card.art.webp.replace('/cards/art/', '/cards/art-full/'),
    card.art.webp,
    card.art.fallback,
  ].map(withBase))], [card.art.webp, card.art.fallback]);
  const [sourceIndex, setSourceIndex] = useState(0);
  return (
    <img
      className={className}
      src={sources[Math.min(sourceIndex, sources.length - 1)]}
      alt={card.art.alt}
      draggable={false}
      onLoad={(event) => {
        const { naturalWidth, naturalHeight } = event.currentTarget;
        if (naturalWidth && naturalHeight) onRatio?.(naturalWidth / naturalHeight);
      }}
      onError={() => setSourceIndex((current) => Math.min(current + 1, sources.length - 1))}
    />
  );
}
