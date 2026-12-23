import type { CardDefinition } from '../../game/types';
import { artVariantPath, artVariantTitle } from '../../presentation/artVariants';
import { CRAFT_COST, isCardDiscovered, useCollection } from '../../store/collection';
import { withBase } from '../../utils/assets';
import styles from './ArtVariantPanel.module.css';

/** Lámina alternativa de la carta: se consigue con Esquirlas y después se alterna cuando se quiera. */
export function ArtVariantPanel({ card }: { readonly card: CardDefinition }) {
  const shown = useCollection((state) => state.artVariants[card.id]);
  const shards = useCollection((state) => state.shards);
  const discovered = useCollection((state) => isCardDiscovered(card.id, state.owned));
  const craft = useCollection((state) => state.craftArtVariant);
  const show = useCollection((state) => state.showArtVariant);
  const title = artVariantTitle(card.id);
  if (!title || !discovered) return null;
  const got = shown !== undefined;
  const cost = CRAFT_COST[card.rarity];
  const missing = cost - shards;
  return (
    <section className={styles.panel} data-got={got || undefined} data-testid="lamina-alternativa">
      <img src={withBase(artVariantPath(card.id))} alt={got ? `Lámina alternativa: ${title}` : ''} draggable={false} />
      <div>
        <h3>Lámina alternativa</h3>
        <strong>{title}</strong>
        {got ? (
          <button type="button" aria-pressed={shown} onClick={() => show(card.id, !shown)}>{shown ? 'Volver a la original' : 'Usar esta lámina'}</button>
        ) : (
          <>
            <button type="button" disabled={missing > 0} onClick={() => craft(card.id)}>Descubrir por {cost} Esquirlas</button>
            <small>{missing > 0 ? `Te faltan ${missing}. Las cartas repetidas de los sobres dan Esquirlas.` : `Tienes ${shards}.`}</small>
          </>
        )}
      </div>
    </section>
  );
}
