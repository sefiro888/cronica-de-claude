"""Pasa la Cinzel de @fontsource (WOFF) a TTF, que es lo que lee Blender.
python fuente.py <salida.ttf> [peso]"""
import struct, sys, zlib, os
AQUI = os.path.dirname(os.path.abspath(__file__))
peso = sys.argv[2] if len(sys.argv) > 2 else '900'
d = open(os.path.join(AQUI, '..', '..', 'node_modules', '@fontsource', 'cinzel', 'files', f'cinzel-latin-{peso}-normal.woff'), 'rb').read()
_, sabor, _, n = struct.unpack('>4s4sIH', d[:14])
T = []
for i in range(n):
    tag, off, comp, orig, chk = struct.unpack('>4sIIII', d[44 + 20 * i:64 + 20 * i])
    c = d[off:off + comp]; T.append((tag, chk, zlib.decompress(c) if comp < orig else c))
e = 1; b = 0
while e * 2 <= n: e *= 2; b += 1
cab = sabor + struct.pack('>HHHH', n, e * 16, b, n * 16 - e * 16); pos = 12 + 16 * n; dirs = b''; datos = b''
for tag, chk, c in T:
    dirs += tag + struct.pack('>III', chk, pos + len(datos), len(c)); datos += c + b'\0' * (-len(c) % 4)
open(sys.argv[1], 'wb').write(cab + dirs + datos)
