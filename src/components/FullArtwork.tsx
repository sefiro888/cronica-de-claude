import { useState } from 'react';
import type { CardDefinition } from '../game/types';
import { useCollection } from '../store/collection';
import { withBase } from '../utils/assets';

/** El original conserva la composición; las importaciones antiguas pueden
 * carecer de él y necesitan tanto el recorte como el respaldo vectorial. */
export function FullArtwork({ card, className, onRatio }: {
  readonly card: CardDefinition;
  readonly className?: string;
  /** Proporción real de la ilustración (ancho entre alto) en cuanto se conoce. */
  readonly onRatio?: (ratio: number) => void;
}) {
  // Al cambiar de lámina, `withBase` devuelve otra ruta: hay que volver a pedirla.
  useCollection((state) => state.artVariants[card.id]);
  const sources = [...new Set([
    card.art.webp.replace('/cards/art/', '/cards/art-full/'),
    card.art.webp,
    card.art.fallback,
  ].map(withBase))];
  // Los fallos se cuentan por lista de rutas: con otra lámina se empieza de nuevo por la primera.
  const first = sources[0]!;
  const [failed, setFailed] = useState({ first, count: 0 });
  const sourceIndex = failed.first === first ? failed.count : 0;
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
      onError={() => setFailed({ first, count: Math.min(sourceIndex + 1, sources.length - 1) })}
    />
  );
}
