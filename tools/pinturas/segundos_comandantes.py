"""Retratos de los segundos comandantes: de `docs/arte-conceptual` al juego.

Los originales (1024×1536) se quedan en `docs/arte-conceptual/segundos-comandantes`,
uno por facción. Aquí se guardan con el nombre de su comandante y con un dibujo
sencillo de reserva, que solo sale si el WebP no llega a cargarse.

    python tools/pinturas/segundos_comandantes.py

Después: `python tools/arte/miniaturas.py` y `python tools/pinturas/caras.py`.
"""
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ / 'docs/arte-conceptual/segundos-comandantes'
DESTINO = RAIZ / 'public/assets/cards/art'

# facción: (id, fondo, trazos del dibujo de reserva)
RETRATOS = {
    'duna': ('nebet-cartografa-de-las-dunas', '#7a4a1c', '<path d="M0 430q100-60 200 0t200 0v170H0z" fill="#d99a3d"/><path d="M60 330l90-60 80 50 110-90" fill="none" stroke="#ffe0a0" stroke-width="10" stroke-dasharray="22 16"/><circle cx="340" cy="230" r="18" fill="#3fc7b8"/>'),
    'fimbul': ('eldrik-herrero-de-la-escarcha', '#16263c', '<path d="M200 130v300M130 210h140M90 380q20 110 110 110t110-110" fill="none" stroke="#9fd8f2" stroke-width="24"/><circle cx="200" cy="110" r="30" fill="none" stroke="#9fd8f2" stroke-width="16"/>'),
    'samsara': ('viren-barquero-de-la-rueda', '#2b1f55', '<path d="M60 400q140 110 280 0l-30 80H90z" fill="#8a5a2c"/><path d="M200 380q-60-80 0-150 60 70 0 150z" fill="#ffb45e"/><path d="M110 460L300 170" stroke="#c9a06a" stroke-width="12"/>'),
    'jade': ('shen-luo-maestro-de-las-esclusas', '#1d3a2c', '<circle cx="200" cy="270" r="120" fill="none" stroke="#59b987" stroke-width="26"/><path d="M200 150v240M80 270h240M115 185l170 170M285 185L115 355" stroke="#59b987" stroke-width="16"/><path d="M0 480q100-40 200 0t200 0v120H0z" fill="#8fe0c0"/>'),
    'olimpo': ('melanto-alfarero-de-los-juramentos', '#243a66', '<path d="M130 190q-70-10-60-90 40 60 90 60h80q50 0 90-60 10 80-60 90v110q-30 90-70 90t-70-90z" fill="#c8693a"/><path d="M90 470h220v40H90z" fill="#e9d9b8"/>'),
    'sol': ('tecuan-guardian-del-eclipse', '#4a1420', '<circle cx="200" cy="220" r="130" fill="#ffb13d"/><circle cx="200" cy="220" r="104" fill="#120a10"/><path d="M60 520h280l-50-90h-40v-50H150v50h-40z" fill="#8a5a24"/>'),
    'bestiario': ('odran-pastor-de-grifos', '#2f4a3a', '<path d="M200 0v240" stroke="#c4a171" stroke-width="12"/><ellipse cx="200" cy="330" rx="76" ry="100" fill="#efe3cc"/><path d="M90 430q110 90 220 0l-20 70H110z" fill="#6d5030"/>'),
    'plaga': ('morbel-sepulturero-del-pantano', '#20281a', '<path d="M190 80h20v280h-20z" fill="#8c6a3f"/><path d="M130 350h140v80q-20 90-70 110-50-20-70-110z" fill="#7f8a72"/><circle cx="90" cy="150" r="10" fill="#c5e36a"/><circle cx="320" cy="220" r="8" fill="#c5e36a"/>'),
    'marea': ('brum-piloto-de-arrecifes', '#0f4a55', '<path d="M200 120l110 230H90z" fill="none" stroke="#e8d9b0" stroke-width="16"/><path d="M110 350q90 50 180 0" fill="none" stroke="#e8d9b0" stroke-width="16"/><path d="M0 470q100-50 200 0t200 0v130H0z" fill="#3fb5b0"/>'),
    'forja': ('yrsa-sopladora-de-vidrio', '#3a1710', '<circle cx="150" cy="300" r="96" fill="#ff9a3c"/><circle cx="125" cy="270" r="26" fill="#ffe2a8"/><path d="M235 270l150-90" stroke="#b9b2a8" stroke-width="16"/>'),
    'goblins': ('pizca-jefa-de-evacuacion', '#3b2a4a', '<path d="M120 90v380" stroke="#8f7a55" stroke-width="16"/><path d="M128 100h190l-50 60 50 60H128z" fill="#ff8a2a"/><circle cx="130" cy="500" r="48" fill="#55503f"/><circle cx="280" cy="500" r="48" fill="#55503f"/>'),
    'tercios': ('ines-de-lujan-maestra-de-puentes', '#1a2536', '<path d="M0 300q200 90 400 0" fill="none" stroke="#c9a56a" stroke-width="14"/><path d="M50 316v90M125 338v80M200 344v80M275 338v80M350 316v90" stroke="#8d6b3e" stroke-width="16"/><path d="M0 450q100-40 200 0t200 0v150H0z" fill="#38577a"/>'),
    'kalevala': ('ailikki-zurcidora-de-auroras', '#141a3a', '<path d="M0 180q100-110 200-20t200-40v90q-100 80-200 10T0 280z" fill="#58e39a"/><path d="M40 200l320-60" stroke="#f4fff8" stroke-width="8" stroke-dasharray="26 18"/><path d="M0 500h400v100H0z" fill="#33507a"/>'),
    'hongos': ('velo-mensajera-de-las-esporas', '#0f3a44', '<path d="M200 260Q80 110 50 240t150 80zM200 260q120-150 150-20T200 320z" fill="#efe9dc"/><circle cx="200" cy="390" r="46" fill="#ffc457"/><circle cx="110" cy="470" r="10" fill="#8ff0e0"/><circle cx="300" cy="450" r="12" fill="#8ff0e0"/>'),
    'enanos': ('sigrun-escucha-de-las-vetas', '#1b2030', '<path d="M260 0l60 170-50 130 70 140-40 160h100V0z" fill="#2f7de0"/><path d="M130 140v130q0 40 30 40t30-40V140M160 310v170" fill="none" stroke="#d8dde6" stroke-width="18"/>'),
    'minotauros': ('ardea-trazadora-del-laberinto', '#4a1518', '<path d="M80 480V160h240v260H140V220h120v140h-60v-80" fill="none" stroke="#d9b0a0" stroke-width="22"/><path d="M200 280l60 80 60-200" fill="none" stroke="#ff4b45" stroke-width="8"/>'),
    'colosos': ('kirr-vigia-del-risco', '#6b3a34', '<path d="M200 200Q90 70 20 170q90 10 120 90zM200 200q110-130 180-30-90 10-120 90z" fill="#c8413a"/><path d="M120 330h160l40 270H80z" fill="#5b4a38"/><ellipse cx="170" cy="318" rx="24" ry="30" fill="#f0e2c4"/><ellipse cx="228" cy="318" rx="24" ry="30" fill="#f0e2c4"/>'),
    'alba': ('beltran-custodio-de-los-nombres', '#3a4258', '<path d="M90 130h220v170q-20 130-110 180-90-50-110-180z" fill="#d9d2c0"/><path d="M140 210h120M140 250h120M140 290h80" stroke="#7d6f55" stroke-width="12"/><path d="M230 330l80-80 20 20-80 80z" fill="#8f95a2"/>'),
    'grillete': ('nara-cerrajera-del-motin', '#17251f', '<path d="M70 0v600M150 0v600M330 0v600" stroke="#3c4a42" stroke-width="18"/><rect x="180" y="280" width="120" height="110" rx="12" fill="#b98d3e"/><path d="M205 280v-50a35 35 0 0 1 70 0" fill="none" stroke="#d8dde0" stroke-width="16"/><circle cx="240" cy="330" r="14" fill="#17251f"/>'),
}

if __name__ == '__main__':
    for faccion, (nombre, fondo, trazos) in RETRATOS.items():
        with Image.open(ORIGEN / f'{faccion}.webp') as retrato:
            retrato.convert('RGB').save(DESTINO / f'{nombre}.webp', 'WEBP', quality=76, method=6)
        (DESTINO / f'{nombre}.svg').write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><rect width="400" height="600" fill="{fondo}"/>{trazos}</svg>\n', 'utf8')
        print(nombre, (DESTINO / f'{nombre}.webp').stat().st_size // 1024, 'KB')
