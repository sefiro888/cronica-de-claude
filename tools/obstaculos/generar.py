"""blender -b --python generar.py -- <salida> <fotos> <id,id…|todos> [ruina|cobertura]"""
import sys, os, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import taller, disenos
sal, fot, ids, *que = sys.argv[sys.argv.index('--') + 1:]
os.makedirs(sal, exist_ok=True); os.makedirs(fot, exist_ok=True)
for k in (list(disenos.DISENOS) if ids == 'todos' else ids.split(',')):
    for i, n in enumerate(('ruina', 'cobertura')):
        if que and que[0] != n: continue
        t = time.time()
        try:
            taller.limpia(); taller.SAL.clear(); taller.R.seed(hash_ := sum(ord(c) * (j + 7) for j, c in enumerate(k)) + i); taller.trozo(0)
            disenos.DISENOS[k][i]()
            taller.hornea(f'{k}-{n}', sal, 9000 if i == 0 else 6000, 1024, fot)
            print('TIEMPO', k, n, round(time.time() - t, 1))
        except Exception:
            print('FALLO', k, n); traceback.print_exc()
