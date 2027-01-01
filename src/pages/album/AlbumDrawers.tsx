import { useMemo } from 'react'
import { SCENARIO_ENVIRONMENTS } from '../../battle/scenarioEnvironments'
import { Drawers } from '../../components/Drawers'
import { ProfileShowcase } from '../../components/ProfileShowcase'
import { StandardCloth } from '../../components/standard/StandardCloth'
import { useProfile } from '../../components/useProfile'
import { CARD_BY_ID, FACTION_BY_ID, LEGEND_CARDS, type CardDefinition, type FactionId } from '../../game'
import { ART_VARIANTS, artVariantPath } from '../../presentation/artVariants'
import { readPassport } from '../../progress/passport'
import { useProgress } from '../../progress/store'
import { isCardDiscovered, useCollection } from '../../store/collection'
import { useKeepsakes } from '../../store/keepsakes'
import { miniArt, withBase } from '../../utils/assets'
import { commanderFace } from '../../utils/commanderArt'
import { essenceArt } from '../../utils/essences'
import styles from './AlbumDrawers.module.css'
import { ComboBook } from './ComboBook'
import { LegendHall } from './LegendHall'
import { PassportBook } from './PassportBook'
import { StandardStudio } from './StandardStudio'
import { VariantHall } from './VariantHall'

const Picture = ({ src }: { readonly src: string }) => <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />

/**
 * Lo del Álbum que no se mira a diario. Estaba entre los sobres y las cartas y
 * las dejaba a cinco pantallas de distancia: ahora son seis puertas que dicen
 * cómo va cada cosa sin abrirlas.
 */
export function AlbumDrawers({ faction = 'fury', onOpen }: {
  readonly faction?: FactionId
  readonly onOpen: (card: CardDefinition, discovered: boolean) => void
}) {
  const owned = useCollection((state) => state.owned)
  const variants = useCollection((state) => state.artVariants)
  const standard = useKeepsakes((state) => state.standard)
  const combos = useKeepsakes((state) => state.combos)
  const scenarios = useProgress((state) => state.scenarios)
  const commanderWins = useProgress((state) => state.commanderWins)
  const passport = useMemo(() => readPassport(scenarios, commanderWins), [scenarios, commanderWins])
  const { commander, title } = useProfile()

  const legends = LEGEND_CARDS.filter((card) => isCardDiscovered(card.id, owned))
  const got = Object.keys(variants)
  const combo = CARD_BY_ID[combos[0]?.cards[0] ?? '']
  const stamped = passport.pages.find(({ place }) => place && place.wins > 0) ?? passport.pages.find((page) => page.faction === faction)
  const show = (card: CardDefinition) => onOpen(card, true)

  return (
    <div className={styles.drawers}>
      <Drawers label="Más de tu álbum" drawers={[
        {
          id: 'estandarte', title: 'Tu estandarte', note: standard ? 'Ondea el tuyo' : `Ondea el de ${FACTION_BY_ID[faction].name}`, tint: FACTION_BY_ID[faction].accentColor,
          art: <StandardCloth faction={faction} standard={standard} className={styles.cloth} />, children: <StandardStudio faction={faction} />,
        },
        {
          id: 'leyendas', title: 'Sala de las Leyendas', note: `${legends.length} de ${LEGEND_CARDS.length} halladas`, tint: '#e9c46a',
          art: <Picture src={legends[0] ? miniArt(legends[0].art.webp) : withBase(essenceArt(faction))} />, children: <LegendHall owned={owned} onOpen={onOpen} />,
        },
        {
          id: 'laminas', title: 'Láminas alternativas', note: `${got.length} de ${ART_VARIANTS.length} conseguidas`, tint: '#c79bff',
          art: <Picture src={withBase(artVariantPath(got[0] ?? ART_VARIANTS[0]!.cardId))} />, children: <VariantHall onOpen={onOpen} />,
        },
        {
          id: 'combinaciones', title: 'Cuaderno de combinaciones', note: combos.length ? `${combos.length} ${combos.length === 1 ? 'descubierta' : 'descubiertas'}` : 'Aún en blanco', tint: '#7fdba4',
          art: combo ? <Picture src={miniArt(combo.art.webp)} /> : <svg className={styles.glyph} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2ZM5 18a2 2 0 0 1 2-2h11M9 8h5M9 11h3" /></svg>,
          children: <ComboBook onOpen={show} />,
        },
        {
          id: 'pasaporte', title: 'Pasaporte del Nexo', note: `${passport.stamped} de ${passport.total} sellos`, tint: '#e0a46a',
          art: stamped?.place && <Picture src={withBase(SCENARIO_ENVIRONMENTS[stamped.place.id].panorama.replace(/\.webp$/, '-low.webp'))} />, children: <PassportBook />,
        },
        {
          id: 'perfil', title: 'Tu perfil', note: title.label, tint: '#7fc4ff',
          art: commander && <Picture src={commanderFace(commander)} />, children: <ProfileShowcase />,
        },
      ]} />
    </div>
  )
}
