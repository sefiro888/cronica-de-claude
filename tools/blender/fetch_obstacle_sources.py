"""Download the CC0 Poly Haven scan sources used by generate_scanned_obstacles.py."""
from hashlib import md5
from pathlib import Path
from urllib.request import Request, urlopen
import json

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / 'assets-source' / 'polyhaven'
ASSETS = ('rock_07', 'rock_moss_set_01', 'namaqualand_rocks_01',
          'tree_stump_01', 'wooden_barrels_01')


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
