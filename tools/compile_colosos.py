"""Compila el catálogo de Colosos desde sus dos dosieres, sin tocar el arte original."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
core = (ROOT / 'docs/FACCION_COLOSOS.md').read_text(encoding='utf-8')
section = core.split('## 4. Las 31 cartas', 1)[1].split('## 5.', 1)[0]
blocks = re.findall(r'^#### `([^`]+)`\n(.*?)(?=^#### `|\Z)', section, re.M | re.S)
rarities = {'Común': 'common', 'Infrecuente': 'uncommon', 'Rara': 'rare', 'Mítica': 'mythic'}

def field(body, key):
    match = re.search(r'\*\*' + re.escape(key) + r'\*\*:?\s*([^\n]+)', body)
    return match.group(1).strip() if match else ''

def clean(value):
    return re.sub(r'\*', '', value).strip(' ·')

cards = []
for index, (card_id, body) in enumerate(blocks, 594):
    type_text = field(body, 'Tipo')
    if card_id.startswith('cria-'):
        card_type = 'unit'
    elif 'Fuente' in type_text:
        card_type = 'mana'
    elif 'Unidad' in type_text:
        card_type = 'unit'
    elif 'Estructura' in type_text:
        card_type = 'structure'
    else:
        card_type = 'instant'
    rule = clean(field(body, 'Reglas')).split(' · ')[0]
    flavor = clean(field(body, 'Sabor')).split(' · ')[0].strip('«»') or 'La vida encuentra camino.'
    name = clean(field(body, 'Nombre')).split(' · ')[0] or card_id.replace('-', ' ').capitalize()
    rarity = re.search(r'\*\*Rareza\*\*:?\s*([^·\n]+)', body)
    rarity = rarities.get(rarity.group(1).strip() if rarity else '', 'common')
    cost_text = re.search(r'\*\*Coste\*\*:?\s*([^·\n]+)', body)
    cost_text = cost_text.group(1) if cost_text else ''
    gen = re.search(r'(\d+) gen', cost_text)
    amber = re.search(r'(\d+) ámbar', cost_text)
    stats = re.search(r'\*\*ATQ/VID\*\*:?\s*(\d+)\s*/\s*(\d+)', body)
    movement = re.search(r'\*\*Movimiento\*\*\s*(\d+)', body)
    range_ = re.search(r'\*\*Alcance\*\*\s*(\d+)', body)
    resistance = re.search(r'\*\*Resistencia\*\*:?\s*(\d+)', body)
    card = dict(id=card_id, name=name, type=card_type, subtype=clean(type_text.split('—')[-1]).split(' · ')[0] or 'Instinto', rarity=rarity,
                generic=int(gen.group(1)) if gen else 0, amber=int(amber.group(1)) if amber else 0,
                rules=rule, flavor=flavor, collectorNumber=index)
    if card_type == 'unit':
        card.update(attack=int(stats.group(1)) if stats else 1, health=int(stats.group(2)) if stats else 1,
                    range=int(range_.group(1)) if range_ else 1, movement=int(movement.group(1)) if movement else 1)
    if card_type == 'structure':
        card['resistance'] = int(resistance.group(1)) if resistance else 4
    cards.append(card)

extra = [
    ('dimetrodon-vela-del-permico', 'Dimetrodón · Vela del Pérmico', 'Cazador', 'rare', 2, 1, 3, 4, 1, 2, 'Si comienza tu turno sin otra unidad aliada adyacente, obtiene +1 de Ataque hasta el final de ese turno.', 'Su vela cortó el horizonte antes de que existiera el primer dinosaurio.'),
    ('placerias-del-primer-valle', 'Placerias del Primer Valle', 'Herbívoro', 'uncommon', 1, 1, 2, 4, 1, 1, 'Rebaño. Cuando entra, una Cría aliada adyacente gana +0/+2 permanente.', 'Las primeras manadas ya sabían dejar a los pequeños en el centro.'),
    ('tiranosaurio-rex-el-ultimo-rey', 'Tiranosaurio rex · El Último Rey', 'Cazador', 'mythic', 5, 1, 7, 6, 1, 2, 'Depredar. Hambre. +1 de Ataque al atacar a una unidad con menos Vida que su Ataque.', 'No necesitaba rugir. El bosque callaba antes de verlo.'),
    ('estegosaurio-guardian-de-las-placas', 'Estegosaurio · Guardián de las Placas', 'Herbívoro', 'uncommon', 2, 1, 2, 6, 1, 1, 'Rebaño. La primera vez por turno que lo atacan cuerpo a cuerpo, inflige 1 de daño antes del golpe.', 'Cada placa es una advertencia. La cola es la respuesta.'),
    ('cretoxyrhina-el-tiburon-de-hierro', 'Cretoxyrhina · Tiburón de Hierro', 'Cazador', 'rare', 3, 1, 4, 4, 1, 2, 'Manada. +2 de Ataque al atacar a una unidad herida este turno.', 'Primero olió el rastro. Después el mar quedó en silencio.'),
    ('elasmosaurio-del-estrecho', 'Elasmosaurio del Estrecho', 'Cazador', 'uncommon', 2, 1, 3, 4, 2, 1, 'Ataca a dos casillas en línea recta si no hay obstáculo entre ambas.', 'Lo último que vio el pez fue una cabeza demasiado pequeña para semejante sombra.'),
    ('arquelon-escudo-del-mar', 'Arquelón · Escudo del Mar', 'Reptil marino', 'rare', 3, 1, 2, 7, 1, 1, 'Guardia. Una vez por turno, reduce en 1 el daño a otra unidad aliada adyacente.', 'Bajo su sombra cabía una generación entera.'),
    ('xiphactinus-fauces-de-plata', 'Xiphactinus · Fauces de Plata', 'Cazador', 'uncommon', 2, 1, 4, 2, 1, 2, 'Al destruir una unidad enemiga al atacar, recupera hasta 2 de su Vida.', 'En aquel mar, hasta los peces eran una amenaza enorme.'),
    ('parapuzosia-espiral-ancestral', 'Parapuzosia · Espiral Ancestral', 'Cefalópodo', 'uncommon', 1, 1, 1, 5, 1, 1, 'La primera vez por turno que sea atacada, se desplaza a una casilla libre adyacente si puede.', 'Su concha guardó cien mares antes de que cayera la estrella.'),
    ('megalodon-sombra-del-abismo', 'Megalodón · Sombra del Abismo', 'Cazador', 'mythic', 6, 1, 8, 7, 1, 1, 'Depredar. Hambre. Al atacar, inflige 1 de daño a otra unidad enemiga adyacente al objetivo.', 'No se veía llegar. El océano entero parecía hundirse.'),
    ('smilodon-colmillos-del-ocaso', 'Smilodon · Colmillos del Ocaso', 'Cazador', 'rare', 2, 1, 4, 3, 1, 2, 'Manada. Puede moverse 1 casilla más si termina junto a una unidad enemiga herida.', 'Nunca corría detrás de todos. Elegía al que flaqueaba.'),
    ('mamut-el-viejo-colmillo', 'Mamut · El Viejo Colmillo', 'Herbívoro', 'mythic', 4, 1, 3, 8, 1, 1, 'Guardia. Rebaño. Los otros Herbívoros aliados adyacentes no pueden ser desplazados por efectos enemigos.', 'La ventisca lo cubrió. La manada siguió caminando detrás.'),
]
for row in extra:
    card_id, name, subtype, rarity, gen, amber, attack, health, range_, movement, rule, flavor = row
    cards.append(dict(id=card_id, name=name, type='unit', subtype=subtype, rarity=rarity, generic=gen, amber=amber,
                      attack=attack, health=health, range=range_, movement=movement, rules=rule, flavor=flavor,
                      collectorNumber=594 + len(cards)))

output = ROOT / 'src/game/colososData.json'
output.write_text(json.dumps(cards, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'{len(cards)} Colosos definidos; arte pendiente: {[card["id"] for card in cards if not (ROOT / "docs/arte-conceptual/colosos" / (card["id"] + ".png")).exists()]}')
