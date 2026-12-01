"""Build the playable complement from the retained faction dossiers and artwork.

The original drafts remain untouched. Rules below deliberately use effects that the
engine already resolves; they are the first playable tuning pass, not a balance lock.
"""

import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
drafts = json.loads((ROOT / 'tools/datos/siete-facciones-borradores.json').read_text(encoding='utf-8'))['cards']
drafts += [card for card in json.loads((ROOT / 'tools/datos/dosieres-borradores.json').read_text(encoding='utf-8'))['cards'] if card['faction'] == 'orcos']
art = {entry['id']: ROOT / entry['candidate'] for entry in json.loads((ROOT / 'tools/datos/arte-borrador.json').read_text(encoding='utf-8'))['entries']}
active = (ROOT / 'src/game/cards.ts').read_text(encoding='utf-8')
existing = set(re.findall(r"(?:id: |\"id\": )['\"]([^'\"]+)['\"]", active))
set_names = {'orcos': 'NEX-20 · La Horda de Ceniza', 'corsarios': 'NEX-21 · Corsarios de la Niebla', 'hongos': 'NEX-22 · Pueblo de los Hongos Luminosos', 'enanos': 'NEX-23 · Puertas Profundas', 'centauros': 'NEX-24 · Grandes Llanuras', 'minotauros': 'NEX-25 · Reyes Minotauro'}
subtypes = {'orcos': 'Orco', 'corsarios': 'Corsario', 'hongos': 'Micelio', 'enanos': 'Enano', 'centauros': 'Centauro', 'minotauros': 'Minotauro'}
vfx = {
    'orcos': {'summonEffect': 'fury-cracks', 'attackEffect': 'rage-flare', 'impactEffect': 'heavy-impact', 'deathEffect': 'ash-burst'},
    'corsarios': {'summonEffect': 'water-surge', 'attackEffect': 'water-slash', 'impactEffect': 'water-impact', 'deathEffect': 'card-destroy'},
    'hongos': {'summonEffect': 'vine-growth', 'attackEffect': 'nature-leaves', 'impactEffect': 'vine-growth', 'deathEffect': 'nature-burst'},
    'enanos': {'summonEffect': 'forge-anvil', 'attackEffect': 'heavy-impact', 'impactEffect': 'heavy-impact', 'deathEffect': 'card-destroy'},
    'centauros': {'summonEffect': 'nature-leaves', 'attackEffect': 'heavy-impact', 'impactEffect': 'heavy-impact', 'deathEffect': 'card-destroy'},
    'minotauros': {'summonEffect': 'heavy-impact', 'attackEffect': 'heavy-impact', 'impactEffect': 'heavy-impact', 'deathEffect': 'card-destroy'},
}
flavor_lines = {
    'orcos': ['La ceniza recuerda qué manos encendieron la guerra.', 'Ningún botín se reparte antes de contar a los caídos.', 'El hierro robado aún lleva las marcas de sus antiguos dueños.'],
    'corsarios': ['Una luz en la bruma puede ser un puerto o una trampa.', 'El mar devuelve las promesas que nadie quiso cumplir.', 'Bajo la cubierta, hasta el silencio tiene precio.'],
    'hongos': ['Las raíces llevan noticias que nadie pronuncia en voz alta.', 'La caverna respira con todos sus habitantes.', 'Una espora puede encontrar el camino a casa.'],
    'enanos': ['La piedra guarda mejor los juramentos que la memoria.', 'Tras cada puerta hay una historia que merece defensa.', 'El eco anuncia a quien llega antes que sus pasos.'],
    'centauros': ['El horizonte cambia de dueño con cada galope.', 'La hierba se cierra tras el paso de la caravana.', 'Nunca apuntan al lugar donde está el enemigo.'],
    'minotauros': ['En la arena, cada paso puede ser el último.', 'Los cuernos conocen la medida exacta de un corredor.', 'Quien entra en el laberinto acepta sus leyes.'],
}


def passive(effect_id, value=None):
    return {'kind': 'passive', 'id': effect_id, **({'value': value} if value is not None else {})}


def ability(faction, kind, index, source_rules):
    """Return executable text/effects/keywords, matched to an existing engine path."""
    rules = source_rules.lower()
    if kind == 'unit':
        if faction == 'orcos':
            variants = [
                ('Con 3 Trofeos: +1 de Ataque.', [passive('horde-threshold-attack', 1)], []),
                ('Cuando esta unidad es destruida, ganas 1 Trofeo adicional.', [passive('horde-extra-trophy-on-death', 1)], []),
            ]
        elif faction == 'corsarios':
            variants = [
                ('Al entrar, crea Niebla en su casilla.', [passive('entry-mist-self')], []),
                ('Saqueo: roba 1 carta.', [passive('corsair-loot-draw')], []),
                ('Si ataca desde Niebla, gana +1 Ataque durante ese ataque.', [passive('corsair-mist-attack', 1)], []),
                ('Al entrar, crea Niebla en hasta dos casillas.', [passive('corsair-entry-mist', 2)], []),
                ('Saqueo: gana escudo 1.', [passive('corsair-loot-shield')], []),
            ]
        elif faction == 'hongos':
            variants = [
                ('Si comparte red con otra pieza, gana +1 Ataque durante su ataque.', [passive('mycelium-node'), passive('mycelium-network-attack', 1)], []),
                ('Al entrar, cura 2 a otra unidad aliada de su red.', [passive('mycelium-node'), passive('mycelium-entry-heal', 2)], []),
                ('Mientras comparta red con otra pieza, tiene +1 Alcance.', [passive('mycelium-node'), passive('mycelium-network-range', 1)], []),
                ('Al entrar, otra unidad aliada de su red gana +1/+1 permanente.', [passive('mycelium-node'), passive('mycelium-entry-buff', 1)], []),
                ('Si comparte red con otra pieza, tiene +1 Vida máxima.', [passive('mycelium-node'), passive('mycelium-network-health')], []),
            ]
        elif faction == 'enanos':
            variants = [
                ('Al entrar, crea una puerta cerrada en una casilla vacía adyacente.', [passive('dwarf-entry-gate', 1)], []),
                ('Mientras esté adyacente a una puerta propia cerrada, tiene +1 Ataque.', [passive('dwarf-adjacent-gate-attack', 1)], []),
                ('Puedes cambiar el estado de una puerta propia adicional durante tu turno.', [passive('dwarf-extra-gate-toggle')], []),
            ]
        elif faction == 'centauros':
            variants = [
                ('En marcha: +1 Ataque durante su ataque.', [passive('centaur-marching-attack', 1)], []),
                ('Retirada: tras atacar, puede retroceder una casilla.', [passive('centaur-retreat')], []),
                ('La primera unidad aliada que se mueve cada turno gana +1 Ataque.', [passive('centaur-first-move-buff')], []),
                ('Al moverse, gana escudo 1.', [passive('centaur-move-shield')], []),
            ]
        else:
            variants = [
                ('Carga: +1 Ataque durante el ataque.', [passive('minotaur-charge-attack', 1)], []),
                ('La primera unidad aliada que carga cada turno gana +1 Ataque.', [passive('minotaur-first-charge-buff')], []),
            ]
        text, effects, keywords = variants[index % len(variants)]
        if 'guard' in rules or 'guardi' in rules:
            text = 'Guardián. ' + text
            keywords = [*keywords, 'guard']
        if 'impulso' in rules:
            text = 'Impulso. ' + text
            keywords = [*keywords, 'impulse']
        if 'golpe veloz' in rules:
            text = 'Golpe veloz. ' + text
            keywords = [*keywords, 'swift-strike']
        return text, effects, keywords
    if kind == 'instant':
        if faction == 'orcos':
            variants = [
                ('Inflige 3 de daño a una pieza enemiga.', [{'kind': 'damage', 'amount': 3, 'target': 'enemy-piece'}]),
                ('Tus unidades ganan +1 de Ataque hasta el final del turno.', [{'kind': 'buff-all-allies-attack', 'amount': 1}]),
                ('Roba 2 cartas.', [{'kind': 'draw', 'amount': 2}]),
            ]
        elif faction == 'corsarios':
            variants = [
                ('Crea Niebla en hasta dos casillas elegidas.', [passive('corsair-choose-mist', 2)]),
                ('Roba 2 cartas.', [{'kind': 'draw', 'amount': 2}]),
                ('Inflige 2 de daño a una pieza enemiga.', [{'kind': 'damage', 'amount': 2, 'target': 'enemy-piece'}]),
            ]
        elif faction == 'hongos':
            variants = [
                ('Cura 3 de Vida a una unidad aliada.', [{'kind': 'heal-unit', 'amount': 3}]),
                ('Tus unidades ganan escudo 1.', [{'kind': 'shield-all-allies', 'amount': 1}]),
                ('Roba 2 cartas.', [{'kind': 'draw', 'amount': 2}]),
            ]
        elif faction == 'enanos':
            variants = [
                ('Crea una puerta cerrada en una casilla vacía.', [passive('dwarf-spell-gate', 1)]),
                ('Tus unidades ganan escudo 1.', [{'kind': 'shield-all-allies', 'amount': 1}]),
                ('Inflige 3 de daño a una pieza enemiga.', [{'kind': 'damage', 'amount': 3, 'target': 'enemy-piece'}]),
            ]
        elif faction == 'centauros':
            variants = [
                ('Una unidad aliada puede moverse de nuevo este turno.', [{'kind': 'refresh-move'}]),
                ('Tus unidades ganan +1 de Ataque hasta el final del turno.', [{'kind': 'buff-all-allies-attack', 'amount': 1}]),
                ('Inflige 2 de daño a una pieza enemiga.', [{'kind': 'damage', 'amount': 2, 'target': 'enemy-piece'}]),
            ]
        else:
            variants = [
                ('Inflige 3 de daño a una pieza enemiga.', [{'kind': 'damage', 'amount': 3, 'target': 'enemy-piece'}]),
                ('Inflige 1 de daño a todas las unidades enemigas.', [{'kind': 'damage-all-enemies', 'amount': 1}]),
                ('Tus unidades ganan +1 de Ataque hasta el final del turno.', [{'kind': 'buff-all-allies-attack', 'amount': 1}]),
            ]
        text, effects = variants[index % len(variants)]
        return text, effects, []
    if faction == 'orcos':
        variants = [('Al comienzo de tu turno, escruta 1.', [passive('start-scry', 1)]), ('Al comienzo de tu turno, cura 1 a una unidad aliada dañada.', [passive('start-heal-unit', 1)])]
    elif faction == 'corsarios':
        variants = [('Al comienzo de tu turno, crea Niebla en una casilla elegida.', [passive('corsair-start-mist', 1)]), ('Saqueo: inflige 1 de daño al Nexo enemigo.', [passive('corsair-loot-nexus')]), ('Saqueo: roba 1 carta.', [passive('corsair-loot-draw')])]
    elif faction == 'hongos':
        variants = [('Al comienzo de tu turno, si comparte red con otra pieza, roba 1 carta.', [passive('mycelium-node'), passive('mycelium-start-draw-connected', 1)]), ('Al comienzo de tu turno, cura 1 a otra unidad aliada dañada de su red.', [passive('mycelium-node'), passive('mycelium-start-heal-network', 1)]), ('La primera unidad aliada que entra en su red cada turno gana escudo 1.', [passive('mycelium-node'), passive('mycelium-entry-shield')])]
    elif faction == 'enanos':
        variants = [('Al comienzo de tu turno, cura 1 de Vida a tu Nexo por puerta propia cerrada, máximo 2.', [passive('dwarf-start-heal-closed-gates', 2)]), ('La primera unidad aliada que muevas cada turno gana escudo 1.', [passive('dwarf-first-move-shield')]), ('Al comienzo de tu turno, repara 1 de Resistencia a una estructura aliada dañada.', [passive('start-repair-structure', 1)])]
    elif faction == 'centauros':
        variants = [('La primera unidad aliada que muevas cada turno gana escudo 1.', [passive('dwarf-first-move-shield')]), ('Al comienzo de tu turno, escruta 1.', [passive('start-scry', 1)]), ('Al comienzo de tu turno, si controlas al menos 3 unidades, roba 1 carta.', [passive('start-draw-if-three-units', 1)])]
    else:
        variants = [('Al comienzo de tu turno, cura 1 a una unidad aliada dañada.', [passive('start-heal-unit', 1)]), ('Al comienzo de tu turno, si controlas al menos 3 unidades, roba 1 carta.', [passive('start-draw-if-three-units', 1)]), ('Al comienzo de tu turno, escruta 1.', [passive('start-scry', 1)])]
    text, effects = variants[index % len(variants)]
    return text, effects, []


cards = []
per_faction = {faction: 0 for faction in set_names}
for draft in drafts:
    faction = draft['faction']
    if faction not in set_names or draft['type'] == 'mana':
        continue
    card_id = draft.get('sourceId', draft['id'])
    if card_id in existing:
        continue
    index = per_faction[faction]
    per_faction[faction] += 1
    name = draft.get('name') or ''
    if not name or '�' in name:
        name = ' '.join(word.capitalize() if i == 0 or word not in {'de', 'del', 'la', 'las', 'los', 'el', 'y', 'en', 'por'} else word for i, word in enumerate(card_id.removeprefix(faction + '-').split('-')))
    rule, effects, keywords = ability(faction, draft['type'], index, draft.get('rules', ''))
    source_cost = draft.get('cost') or {}
    colored = source_cost.get('colored', 1)
    if isinstance(colored, dict):
        colored = colored.get(faction, 1)
    cost = {'generic': max(0, source_cost.get('generic', 0)), 'colored': {faction: max(1, colored)}}
    rarity = draft.get('rarity', 'common')
    if rarity not in {'common', 'uncommon', 'rare', 'mythic'}:
        rarity = 'common'
    card = {'id': card_id, 'name': name, 'faction': faction, 'type': draft['type'], 'subtype': subtypes[faction] if draft['type'] == 'unit' else 'Conjuro' if draft['type'] == 'instant' else 'Lugar', 'rarity': rarity, 'cost': cost, 'rules': rule, 'flavor': flavor_lines[faction][index % 3], 'keywords': keywords, 'collectorNumber': 639 + len(cards), 'aiTags': ['board'] if draft['type'] == 'unit' else ['support'] if draft['type'] == 'structure' else ['value'], 'unique': rarity == 'mythic', 'effects': effects, 'vfx': vfx[faction], 'set': set_names[faction]}
    for stat in ('attack', 'health', 'range', 'movement', 'resistance'):
        if stat in draft and draft[stat] is not None:
            card[stat] = draft[stat]
    if draft['type'] == 'unit':
        for stat, default in [('attack', 2), ('health', 3), ('range', 1), ('movement', 2)]:
            card.setdefault(stat, default)
    elif draft['type'] == 'structure':
        card.setdefault('resistance', 4)
    cards.append(card)
    source = art.get(draft['id'])
    if not source or not source.is_file():
        raise FileNotFoundError(f'No illustration for {card_id}: {source}')
    destination = ROOT / 'public/assets/cards/art' / f'{card_id}.webp'
    if source.resolve() != destination.resolve():
        shutil.copyfile(source, destination)
    # The complete artwork is also available for the full card viewer.
    full = ROOT / 'public/assets/cards/art-full' / f'{card_id}.webp'
    full.parent.mkdir(parents=True, exist_ok=True)
    if source.resolve() != full.resolve():
        shutil.copyfile(source, full)
    (ROOT / 'public/assets/cards/art' / f'{card_id}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="960" viewBox="0 0 640 960"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#1a2228"/><stop offset="1" stop-color="#455752"/></linearGradient></defs><rect width="640" height="960" fill="url(#g)"/><text x="320" y="480" text-anchor="middle" fill="#d5c9aa" font-size="25" font-family="serif">{faction.upper()}</text></svg>',
        encoding='utf-8',
    )

assert len(cards) == 110, (len(cards), per_faction)
(ROOT / 'src/game/factionComplements.json').write_text(json.dumps(cards, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('Added', len(cards), 'playable card definitions:', per_faction)
