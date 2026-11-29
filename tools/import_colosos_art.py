"""Publica el arte conceptual de Colosos en el formato de cartas y galería."""
import json
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
source = root / 'docs/arte-conceptual/colosos'
card_art = root / 'public/assets/cards/art'
full_art = root / 'public/assets/cards/art-full'
card_art.mkdir(parents=True, exist_ok=True)
full_art.mkdir(parents=True, exist_ok=True)
cards = json.loads((root / 'src/game/colososData.json').read_text(encoding='utf-8'))
ids = [card['id'] for card in cards] + ['turia-la-madre-de-la-manada']
for card_id in ids:
    with Image.open(source / f'{card_id}.png') as original:
        rgb = original.convert('RGB')
        ImageOps.fit(rgb, (640, 640), method=Image.Resampling.LANCZOS, centering=(0.5, 0.42)).save(
            card_art / f'{card_id}.webp', 'WEBP', quality=84)
        ImageOps.contain(rgb, (1280, 1280), method=Image.Resampling.LANCZOS).save(
            full_art / f'{card_id}.webp', 'WEBP', quality=85)
    (card_art / f'{card_id}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">'
        f'<rect width="640" height="640" fill="#16302e"/>'
        f'<circle cx="320" cy="320" r="200" fill="#f0b45a" opacity=".16"/>'
        f'<text x="320" y="322" fill="#ffd98a" font-size="26" text-anchor="middle">'
        f'{card_id.replace("-", " ")}</text></svg>', encoding='utf-8')
print(f'Importadas {len(ids)} ilustraciones; originales conservados.')
