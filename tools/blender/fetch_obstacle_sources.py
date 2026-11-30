"""Download the CC0 Poly Haven scan sources used by generate_scanned_obstacles.py."""
from hashlib import md5
from pathlib import Path
from urllib.request import Request, urlopen
import json
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / 'assets-source' / 'polyhaven'
ASSETS = ('rock_07', 'rock_moss_set_01', 'namaqualand_rocks_01',
          'tree_stump_01', 'wooden_barrels_01', 'large_iron_gate',
          'ornate_war_hammer', 'antique_ceramic_vase_01',
          'wooden_handle_saber', 'kite_shield', 'rusted_wheel_rim_01',
          'root_cluster_01', 'dead_tree_trunk', 'dry_branches_medium_01',
          'lambis_shell')


def read(url):
    with urlopen(Request(url, headers={'User-Agent': 'CronicasDelNexo/1.0'}), timeout=60) as response:
        return response.read()


for asset in ASSETS:
    entry = json.loads(read(f'https://api.polyhaven.com/files/{asset}'))['gltf']['1k']['gltf']
    sources = {f'{asset}.gltf': entry, **entry['include']}
    for name, source in sources.items():
        target = DEST / asset / name
        if target.exists() and md5(target.read_bytes()).hexdigest() == source['md5']:
            continue
        data = read(source['url'])
        if md5(data).hexdigest() != source['md5']:
            raise ValueError(f'Checksum mismatch: {asset}/{name}')
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        print(f'{asset}/{name}: {len(data)} bytes')

# Las variantes de roca mantienen la microtextura real del escaneo. Solo cambia
# su pigmento; las normales y el relieve del original se conservan.
original = ImageOps.grayscale(Image.open(DEST / 'rock_moss_set_01' / 'textures' / 'rock_moss_set_01_diff_1k.jpg'))
for name, dark, light in (
    ('frost', (30, 50, 64), (207, 220, 225)),
    ('jade', (15, 49, 37), (126, 166, 130)),
):
    channels = [original.point(lambda value, lo=dark[i], hi=light[i]: round(lo + (hi - lo) * value / 255)) for i in range(3)]
    Image.merge('RGB', channels).save(DEST / 'rock_moss_set_01' / 'textures' / f'{name}_rock.png')
