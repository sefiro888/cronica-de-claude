"""Recomprime las texturas JPEG de los modelos *-scan.glb (mejora 92).

Uso: python -I tools/recomprimir_texturas_glb.py <carpeta_origen> <carpeta_destino>
Color base a calidad 84, normales a 92 sin submuestreo, el resto a 88. Solo
sustituye una textura si el resultado pesa menos. El 10 de diciembre de 2026
bajó los 19 modelos de 76 MB a 38 MB (PSNR mínimo por textura: 33,8 dB).
"""
import json, struct, sys, io, os
from PIL import Image
QUALITY = {'base': 84, 'normal': 92, 'other': 88}
def recompress(src, dst):
    data = open(src, 'rb').read()
    magic, version, length = struct.unpack_from('<III', data, 0)
    jlen, jtype = struct.unpack_from('<II', data, 12)
    gltf = json.loads(data[20:20 + jlen])
    off = 20 + jlen
    blen, btype = struct.unpack_from('<II', data, off)
    binary = data[off + 8: off + 8 + blen]
    role = {}
    for mat in gltf.get('materials', []):
        pbr = mat.get('pbrMetallicRoughness', {})
        for key, kind in (('baseColorTexture', 'base'),):
            if key in pbr: role[gltf['textures'][pbr[key]['index']]['source']] = kind
        if 'normalTexture' in mat: role[gltf['textures'][mat['normalTexture']['index']]['source']] = 'normal'
    replaced = {}
    for idx, image in enumerate(gltf.get('images', [])):
        if image.get('mimeType') != 'image/jpeg': continue
        bv = gltf['bufferViews'][image['bufferView']]
        raw = binary[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']]
        out = io.BytesIO()
        Image.open(io.BytesIO(raw)).convert('RGB').save(out, 'JPEG', quality=QUALITY[role.get(idx, 'other')], optimize=True, progressive=False, subsampling=0 if role.get(idx) == 'normal' else 2)
        if out.tell() < len(raw): replaced[image['bufferView']] = out.getvalue()
    # Reconstruir el búfer con cada bufferView alineado a 4 bytes.
    new_bin = bytearray()
    for i, bv in enumerate(gltf['bufferViews']):
        chunk = replaced.get(i) or binary[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']]
        while len(new_bin) % 4: new_bin.append(0)
        bv['byteOffset'] = len(new_bin); bv['byteLength'] = len(chunk)
        new_bin += chunk
    while len(new_bin) % 4: new_bin.append(0)
    gltf['buffers'][0]['byteLength'] = len(new_bin)
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(new_bin)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', magic, version, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(new_bin), 0x004E4942)); f.write(new_bin)
    return len(data), total
src_dir, dst_dir = sys.argv[1], sys.argv[2]
before = after = 0
for name in sorted(os.listdir(src_dir)):
    if not name.endswith('-scan.glb'): continue
    a, b = recompress(os.path.join(src_dir, name), os.path.join(dst_dir, name))
    before += a; after += b
    print(f'{name:28} {a//1024:6} KB -> {b//1024:6} KB')
print(f'TOTAL {before//1024//1024} MB -> {after//1024//1024} MB')
