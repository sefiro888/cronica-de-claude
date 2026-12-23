"""Recortes del arte existente para menús: una criatura por facción (portada).

La ilustración de la carta es un cuadrado centrado y a las figuras altas les
corta la cabeza; aquí se parte de la lámina completa y se elige la altura.
Uso, desde la raíz: python tools/pinturas/recortes.py
"""
import os
import re

from PIL import Image

ALTURA = dict(fury=.38, arcane=.40, nature=.46, order=.42, shadow=.38, void=.36, duna=.24, fimbul=.25, samsara=.29,
              jade=.28, olimpo=.34, sol=.42, bestiario=.50, plaga=.25, marea=.25, forja=.27, goblins=.28, corsarios=.24,
              hongos=.28, enanos=.36, centauros=.42, minotauros=.24, colosos=.28, orcos=.26, tercios=.24, kalevala=.30,
              alba=.30, grillete=.24)
CARTAS = 'public/assets/cards'
texto = open('src/pages/home/worldAtlas.ts', encoding='utf8').read()
criaturas = dict(re.findall(r"(\w+): '([^']+)'", texto[texto.index('WORLD_CREATURES'):]))
os.makedirs('public/assets/territorios', exist_ok=True)
for faccion, carta in criaturas.items():
    lamina = f'{CARTAS}/art-full/{carta}.webp'
    im = Image.open(lamina if os.path.exists(lamina) else f'{CARTAS}/art/{carta}.webp').convert('RGB')
    alto = round(im.width / 1.35)
    y = min(max(0, round(ALTURA[faccion] * im.height - alto / 2)), im.height - alto)
    im.crop((0, y, im.width, y + alto)).resize((648, 480), Image.LANCZOS).save(
        f'public/assets/territorios/{faccion}.webp', quality=82, method=6)
