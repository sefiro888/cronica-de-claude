"""Banda sonora de la presentación. python partitura.py <salida.wav>

100 pulsos por minuto: pulso 0,6 s, compás 2,4 s. Re menor que se abre a re mayor en el remolino.
Los golpes caen donde los planos los tienen: 8,4 estalla el Nexo; 14,4 + 2,4·n embestidas (se entra a
los 0,8 s y la criatura aterriza a los 1,8); 30 y 32,4, otras dos; 40,8 rompe la ola de Jade; 46,5 se
encienden los ojos de la Serpiente del Mundo; 48 + 1,2·n los cuatro duelos; 61,4 salta la bestia; 65,45 se
rasga el sobre; 70,8, 75 y 76,2 invocación, hechizo y golpe al Nexo; 81,6 revienta; 88,8 y 91,4 el título.
"""
import sys
from orquesta import *
import orquesta as O
i_=lambda a,b,n: np.linspace(a,b,n)
# I · 0–4,8 · oro y cristal en la oscuridad
t=tt(8.6); dr=filt(saws(hz(26),8.6,9,.1,0,1),190)+.7*filt(saws(hz(38),8.6,7,.08,0,2),300)
put(dr*(np.clip(t/2.2,0,1)*(.75+.25*np.sin(2*np.pi*t/4.8))*(1+.6*np.clip((t-4.8)/3.6,0,1)))[:,None],0,.27,0,.5); viento(0,9,.5,1400)
for k in range(7): latido(k*1.2,.85+.05*k)
for T,m,p in((.6,74,-.3),(1.2,81,.4),(1.8,77,.1),(2.4,86,-.4),(3.0,81,.3),(3.6,84,0),(4.2,77,-.2)): bell(T,m,.75,p)
for k,m in enumerate((62,69,74,77,81,86)): arpa(.55+.3*k,m,.55,(-1)**k*.35)
acero(.35,.13); pad(2.2,(50,57,62),3.2,.7,900); cuerda(2.4,69,2.5,.5,.9); cuerda(3.6,65,1.6,.35,.7)
# II · 4,8–9,6 · se juntan los fragmentos y prende (8,4)
pad(4.8,(38,50,57,65),3.8,1.3); choir(4.8,(50,57,62),3.7,.75,1.6); tema(4.8,[(62,1),(65,1),(69,2)],.6); tema(7.2,[(70,1),(72,1)],.8)
for k in range(24): arpa(4.8+k*.15,(50,57,62,65,69,74,77,81)[k%8]+(12 if k>15 else 0),.25+.02*k,np.sin(k*.9)*.6)
for k in range(5): whoosh(5.2+k*.62,.25+.08*k)
redoble(6.6,8.34,1.0,60,110,10); riser(8.38,3.2,1.2); plato(8.4,2.4,1.3)
trueno(8.4,1.25); acero(8.4,.5); choir(8.4,(50,57,62,65,69,74),2.6,1.15,.04); braam(8.4,38,2.6,.9); boom(8.4,1)
for k in range(22): bell(8.45+k*.05,int(rng.choice([86,89,93,98,81])),.35*(1-k/26),rng.uniform(-.9,.9))
# III · 9,6–14,4 · despiertan los treinta
pad(9.6,(34,46,53,58,65),2.6,1.5); pad(12,(36,48,55,60,67),2.6,1.6); choir(9.6,(58,62,65,70),2.5,.9,.2); choir(12,(60,64,67,72),2.5,1.1,.2)
tema(9.6,[(62,1),(65,1),(70,2),(72,1),(67,1),(76,2)],1.0); q=0
for m,l in((74,2),(77,2),(76,2),(79,2)): cuerda(9.6+q*B,m,l*B*1.06,1.0,.2); q+=l
for k in range(30): # una campana y un golpe de arpa por portal, de dentro afuera
    T=10.55+1.75*(k//2)/15; p=(-1)**k*(.15+.8*(k//2)/15); bell(T,(74,77,81,86,89,93)[k//2%6]-(12 if k%4>1 else 0),.42,p); arpa(T,(62,65,69,74,77,81,86)[k//2%7],.6,p)
for x in(9.6,10.8,12,13.2): put(taiko(48,1.6,1,.4),x,.9,0,.5); put(taiko(62,1.2,.7,.5),x+.9,.45,.2,.4)
redoble(13.2,14.36,1.1,70,130,10); riser(14.38,2.2,1.2); plato(14.4,1.6,1.1)
# IV · 14,4–24 · cuatro embestidas: el portal traga (0,8 s) y el mundo ruge
for b,(r,v,mi,ml) in enumerate(((38,(50,57,62,65,69),True,[(74,1.5),(77,.5),(81,2)]),(34,(46,53,58,62,65),False,[(82,1),(81,1),(77,2)]),(43,(50,55,58,62,67),True,[(79,1.5),(82,.5),(86,2)]),(33,(45,52,57,61,64),False,[(85,1),(81,1),(76,2)]))):
    T=14.4+b*2.4; groove(T,1,.98+.04*b,r,mi); trueno(T,.7); braam(T,r if r<36 else r-0,.9,.6); x=filt(rng.standard_normal((int(.8*SR),2)),7000,500); put(x*((np.linspace(0,1,len(x))**3.2)[:,None]),T,.55,0,.25)
    trueno(T+.8,1.05); choir(T+.8,v,1.7,1.0,.04); braam(T+.8,r-(12 if r>40 else 0),1.6,.75); pad(T,v,2.5,1.2); tema(T,ml,.95,-12); boom(T+.8,.5); whoosh(T+1.78,.5); trueno(T+1.8,1.0); boom(T+1.8,.8) # y a los 1,8 s aterriza la criatura
acero(15.95,.4); acero(16.2,.35); fuego(16.2,1.0,1.3); rugido(16.25,.9,.6,48)            # orcos: las dos hachas y el fuego
viento(17.6,1.8,1.0,2000); rugido(18.1,1.3,.5,150); rugido(18.6,1.0,.45,92)            # licántropos: aúlla y cae
viento(20,1.5,.8,1300); [bell(20.5+.1*k,m,.8) for k,m in enumerate((74,81,86,90,93))]; fuego(21,.9,.9) # Quinto Sol
viento(22.4,1.7,.9,3000); [bell(22.9+.07*k,m,.6,(-1)**k*.5) for k,m in enumerate((81,86,89,93,98,101,105))] # Genios: humo y monedas
redoble(22.8,23.95,1.0,70,140,10); riser(23.98,1.8,1.2); plato(24,1.4,1.1)
# V · 24–62,4 · las criaturas: dieciséis compases que van de la embestida al salto de la bestia
F_=lambda r:{38:(50,57,62,65,69),36:(48,55,60,64,67),34:(46,53,58,62,65),33:(45,52,57,61,64),43:(50,55,58,62,67),41:(53,60,65,69,72)}[r]
AC=[ # segundo, tónica, manera, melodía
 (24.0,38,'marcha',[(74,1.5),(77,.5),(81,2)]),(26.4,36,'marcha',[(84,1),(79,1),(76,2)]),   # serpiente marina
 (28.8,34,'marcha',[(77,1.5),(82,.5),(86,2)]),(31.2,33,'marcha',[(85,1),(81,1),(76,2)]),   # colosos · minotauros
 (33.6,38,'pesado',[(74,2),(77,1),(76,1)]),(36.0,43,'pesado',[(79,1.5),(82,.5),(86,2)]),   # mamut
 (38.4,41,'suave',[(81,3),(84,1)]),(40.8,43,'marcha',[(86,1.5),(82,.5),(79,2)]),           # Jade: la calma y la ola
 (43.2,34,'acecho',[(77,2),(74,2)]),(45.6,33,'marcha',[(76,1.5),(81,2.5)]),                # Serpiente del Mundo
 (48.0,38,'marcha',[(86,1),(84,.5),(81,.5),(89,2)]),(50.4,36,'marcha',[(88,1),(84,1),(91,2)]), # los cuatro duelos
 (52.8,33,'marcha',[(88,1),(85,1),(81,2)]),(55.2,34,'acecho',[(82,2),(81,2)]),             # el toro alado · Fenrir
 (57.6,43,'acecho',[(82,1),(79,1),(86,2)]),(60.0,33,'marcha',[(88,1),(85,1),(93,2)])]     # la bestia
for b,(T,r,como,ml) in enumerate(AC):
    v=F_(r); mi=r in(38,43); n=1.06+.018*b
    if como=='marcha': groove(T,1,n,r,mi)
    elif como=='pesado':
        for q,g in((0,1),(1,.6),(2,.95),(3,.6)): put(taiko(44,2,1,.5),T+q*B,1.0*g,0,.55); put(taiko(88,.7,.7,.8),T+q*B+.45,.3*g,.4,.35)
        for i in range(8): stac(T+i*B/2,r+(0,0,12,0,7,0,12,3)[i],1.35,.28,1500,-.2); stac(T+i*B/2,r+12+(0,0,12,0,7,0,12,3)[i],.8,.26,2300,.3)
    elif como=='suave':
        for k in range(16): arpa(T+k*.15,(53,60,65,69,72,77,81,84)[k%8],.8,np.sin(k)*.6)
        [latido(T+x,1) for x in(0,1.2)]
    else:
        for q,g in((0,1),(1.5,.45),(2,.85),(3,.5),(3.5,.6)): put(taiko(48,1.8,1,.35),T+q*B,.95*g,0,.5)
        for k in range(16): stac(T+k*B/4,r+12+(0,1,0,3)[k%4],(.35+.05*k)*1.1,.2,1100+70*k,(-1)**k*.35)
        braam(T,r-(12 if r>36 else 0),2.3,.55)
    s=como=='suave'; pad(T,v,2.6,1.7 if s else 1.3); choir(T,v,2.55,.65 if s else .55 if como=='acecho' else .8+.02*b,.5 if s else .08 if como!='acecho' else .9); tema(T,ml,(.7 if como=='acecho' else .97)+.02*b,-12); q=0
    for m,l in ml: cuerda(T+q*B,m,l*B*1.05,(.7 if b<4 or como=='acecho' else 1.0)+.25*s,.08); q+=l
    if como=='marcha' and b>=7:
        q=0
        for m,l in ml: lead(T+q*B,m,l*B*1.05,.8); q+=l
for T,g,m in((24,1,26),(28.8,.95,34),(31.2,.9,33),(33.6,1.15,26),(40.8,1,31),(43.2,.8,34),(48,.95,38),(49.2,.8,38),(50.4,.9,36),(51.6,.85,36),(52.8,.95,33),(55.2,.85,34),(57.6,.8,31)): trueno(T,g); braam(T,m,1.9 if T<48 else 1.0,.8); whoosh(T,.5); riser(T,1.0,.45)
viento(24,4.6,.7,2600); trueno(26.0,.5); boom(26.9,.9)                                    # el relámpago y la embestida contra la cámara
boom(29.5,.6); trueno(30,1.2); boom(30,1); rugido(30.05,1.7,1.0,42); rugido(30.1,1.2,.5,95)   # el huevo se abre y ruge el rey
boom(31.9,.6); trueno(32.4,1.3); boom(32.4,1); rugido(32.5,1.2,.7,60); [put(taiko(70+9*k,.5,.6,.9),32.45+.09*k,.5,(-1)**k*.5) for k in range(8)] # revienta el muro
rugido(35.3,1.7,.55,46); fuego(33.6,4.6,.5); boom(35.5,.9); acero(35.5,.15)               # mamut: barrita a los 1,9 s
boom(38.4,.6); viento(38.4,4.7,1.5,700); viento(39.0,4.0,1.3,2400); rugido(39.2,1.5,.6,110); riser(40.78,1.5,.8); trueno(40.8,1.3); boom(40.8,1); rugido(40.9,1.6,.6,72); viento(40.8,2.3,1.6,3200) # Jade: viene el agua, pasa el dragón y rompe
viento(43.2,4.6,1.0,1500); riser(46.42,2.6,.9); trueno(46.45,1.1); rugido(46.5,1.3,.6,52); fuego(46.5,1.2,.7) # se le encienden los ojos
rugido(47.7,.9,.8,64); boom(48,.8); whoosh(49.18,.9); acero(49.2,.3); choir(49.2,(57,61,64,69,73),1.2,1.1,.03); viento(49.9,1.2,1.8,4200); [bell(50.4+.04*k,m,.5,(-1)**k*.5) for k,m in enumerate((93,98,101,105,110))]; boom(51.6,1.1); acero(51.6,.45); trueno(51.6,.8) # fauces, flecha, aliento de hielo, martillo
viento(52.8,2.2,1.4,3200); trueno(53.7,.7); rugido(53.0,1.2,.6,58)                       # el toro: vapor y relámpago
viento(55.2,2.4,1.3,2100); acero(56.9,.12)                                               # el lobo: viento y cadena
redoble(58.8,61.4,1.15,60,170,11); trueno(61.42,1.2); acero(61.42,.3); riser(62.26,2.0,1.4); corte=(62.26,62.4) # salta
O.DES=2.4 # los actos VI y VII se escribieron antes de que entrara el compás del toro
# VI · 60–67,2 · el sobre late y se rasga (63,05)
boom(60,.9); [latido(60+x,g) for x,g in((0,1),(.95,1.05),(1.75,1.1),(2.35,1.2),(2.75,1.2))]; pad(60,(38,50,57),3.1,1.0,700); cuerda(60.6,69,1.3,.35,.5); cuerda(61.8,70,1.3,.5,.4); riser(63.02,2.6,1.3); plato(63.05,1.9,1.5)
for k in range(12): arpa(60.3+k*.22,(62,65,69,70,74,77,81,82,86,89,93,94)[k],.35+.05*k,np.sin(k)*.6)
for k in range(12): put(filt(rng.standard_normal(int(.05*SR)),9000,2500)*np.exp(-tt(.05)*60),62.1+.9*(k/12)**.8,.2+.05*k,(-1)**k*.4,.3)
R=63.05; trueno(R,1.3); acero(R,.9); boom(R,.9); choir(R,(58,62,65,70,74),2.2,1.15,.03); choir(R+2,(60,64,67,72,76),2.2,1.1,.2); pad(R,(34,46,53,58,65),2.3,1.6); pad(R+2,(36,48,55,60,67),2.2,1.6); tema(R,[(65,1),(70,1),(74,1.33),(72,1),(76,1),(79,1.5)],1.1); q=0
for m,l in((82,2),(86,1.33),(84,1),(88,2.5)): cuerda(R+q*B,m,l*B*1.05,1.0,.1); q+=l
for k in range(7): T=R+.95+.26*k; whoosh(T,.5); bell(T+.1,(81,86,89,93,94,98,101)[k],.8,(k-3)*.25); arpa(T+.1,(69,74,77,81,82,86,89)[k],1.0,(k-3)*.25)
for k in range(30): bell(R+.1+k*.07,int(rng.choice([82,86,89,94,98])),.32*(1-k/34),rng.uniform(-.9,.9))
for x in(1.2,2.4,3.0,3.6): put(taiko(50,1.6,1,.45),R+x,.8,0,.5)
redoble(65.6,67.1,1.0,70,140,12)
O.DES=21.6 # la carta cae en 49,2 de su acto
whoosh(48.5,.5); riser(49.18,1.1,.8); trueno(49.2,1.5); boom(49.2,.9); braam(49.2,26,1.2,1.0); choir(49.2,(50,57,62,65,69),1.3,1.1,.03); [bell(49.2+.05*k,m,.6,(-1)**k*.4) for k,m in enumerate((86,89,93,98,101))]; redoble(49.6,50.35,1.0,80,150,14)
for k in range(8): put(taiko(118,.5,.6,.9),48.0+k*.3,.35,(-1)**k*.4)
O.DES=2.4
# VII · 69,6–81,6 · la batalla y el asedio
for b,(r,v,mi,ml) in enumerate(((38,(50,57,62,65,69),True,[(74,1.5),(77,.5),(81,1),(86,1)]),(34,(46,53,58,62,65),False,[(82,1),(81,1),(79,1),(77,1)]),(38,(50,57,62,65,69),True,[(86,1.5),(84,.5),(81,1),(89,1)]),(36,(48,55,60,64,67),False,[(88,1.5),(86,.5),(84,2)]),(33,(45,52,57,61,64),False,[(85,1),(88,1),(93,2)]))):
    T=69.6+b*2.4; groove(T,1,1.2+.025*b,r,mi); trueno(T,.9); braam(T,r-(12 if r>36 else 0),2.2,.8); choir(T,v,2.5,1.0+.05*b,.05); pad(T,v,2.6,1.3); tema(T,ml,1.15+.05*b,-12); q=0
    for m,l in ml: cuerda(T+q*B,m,l*B*1.05,1.0,.06); lead(T+q*B,m-(12 if b<2 else 0),l*B*1.05,.75); q+=l
for T in(70.8,72,73.2): trueno(T,.8); whoosh(T,.5)
boom(70.3,.5); choir(72.6,(62,69,74,77,81),1.1,1.3,.03); [bell(72.6+.05*k,m,.7,(-1)**k*.5) for k,m in enumerate((86,90,93,98,102))]; trueno(72.6,.8); acero(73.8,.6); trueno(73.8,1.1); boom(73.8,.8) # pisa, hechizo y golpe al Nexo
fuego(74.4,3.4,.9); trueno(76.55,1.1); acero(76.55,.4) # el puño del coloso
whoosh(79.18,1); trueno(79.2,1.8); boom(79.2,1.3); acero(79.2,.5); viento(79.2,2.2,1.4,3000); [bell(79.22+.055*k,int(rng.choice([86,89,93,98,101,105])),.55*(1-k/30),rng.uniform(-.9,.9)) for k in range(28)] # revienta el Nexo
redoble(78.6,81.4,1.3,70,180,13); riser(81.5,3.4,1.6); plato(81.55,2.6,1.4)
O.DES=28.8 # el remolino y el título conservan los tiempos con que se escribieron
# VIII · 55,2–60 · el remolino, en mayor
trueno(55.2,1.35); acero(55.2,.4)
for T,r,v,d in((55.2,38,(50,57,62,66,69),1.2),(56.4,43,(55,59,62,67,71),1.2),(57.6,40,(52,59,64,67,71),1.2),(58.8,45,(57,61,64,69,73),.95)): choir(T,v,d*1.1,1.2,.05); pad(T,v,d*1.15,1.5); boom(T,.9); braam(T,r-12 if r>42 else r,d,.85)
groove(55.2,1,1.28,38,False); groove(57.6,.9 and 1,1.32,40,True); tema(55.2,[(66,1),(69,1),(74,1),(79,1),(78,1),(76,1),(81,1.6)],1.4); q=0
for m,l in((78,1),(81,1),(86,1),(91,1),(90,1),(88,1),(93,1.6)): cuerda(55.2+q*B,m,l*B*1.06,1.2,.06); lead(55.2+q*B,m,l*B*1.05,1.0); q+=l
for k in range(30): arpa(55.2+k*.15,(62,66,69,74,78,81,86,90)[k%8],.55,np.sin(k*.8)*.7)
for k in range(8): whoosh(55.6+k*.55,.4)
redoble(57.9,59.7,1.5,70,180,14); riser(59.72,3.2,1.7); plato(59.7,2.2,1.4)
print('primera parte'); O.DES=0; A=mezcla(); f=np.ones(N); L=int(.03*SR)
for a,b in(corte,(88.52,88.8)): a,b=int(a*SR),int(b*SR); f[a:a+L]=np.linspace(1,.03,L); f[a+L:b]=.03
b=int(88.8*SR); f[b:]=np.exp(-np.arange(N-b)/SR*6)*.03; A*=f[:,None]; O.dry[:]=0; O.wet[:]=0; O.DES=28.8
# IX · 60–67,2 · el título
T=60; trueno(T,1.6); metal(T,1,392); boom(T,1); braam(T,26,3.4,1.2); braam(T,38,3.2,1); choir(T,(50,57,62,66,69,74),2.8,1.35,.04); pad(T,(38,50,57,62,66),2.9,1.7); tema(T,[(74,2),(78,1),(81,1.33)],1.5); q=0
for m,l in((86,2),(90,1),(93,1.33)): lead(T+q*B,m,l*B,1.0); cuerda(T+q*B,m,l*B*1.05,1.2,.05); q+=l
for k in range(9): put(taiko(56,1.4,1,.6),T+k*.3,.75 if k%2==0 else .45,(-1)**k*.3,.4)
U=62.6; trueno(U,1.5); metal(U,.9,588); choir(U,(50,57,62,69,74,78),4.2,1.4,.04); choir(U,(38,45,50),4.2,1,.05); pad(U,(38,50,57,62,66,69),4.9,1.7); tema(U,[(86,3),(81,1),(78,1),(74,3)],1.2); braam(U,38,3.4,1); plato(U,1.2,1.2); q=0
for m,l in((90,3),(86,1),(81,1),(78,3)): cuerda(U+q*B,m,l*B*1.06,.9,.1); q+=l
for k in range(34): bell(U+k*.055,int(rng.choice([86,90,93,98,81,102])),.45*(1-k/38),rng.uniform(-.9,.9))
for k,m in enumerate((62,66,69,74,78,81,86,90)): arpa(64.4+k*.12,m,.9,(k-3.5)*.2)
bell(65.4,86,1.1,-.2); bell(66,90,1.0,.3); latido(65.6,.8); latido(66.6,.55)
A+=mezcla()
# El sonido propio de cada vídeo —rugidos, agua, pisadas— va por debajo de la orquesta, que se aparta un poco cuando ruge.
import os, subprocess, imageio_ffmpeg
CLIPS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','local','gemini')
def real(nombre,T,ini,dur,vel=1.,k=.55):
    ruta=os.path.join(CLIPS,nombre+'.mp4')
    if not os.path.exists(ruta): print('sin sonido propio:',nombre); return
    r=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-i',ruta,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; x=np.frombuffer(r,np.float32).reshape(-1,2).astype(float)
    n=int(dur*SR); s=(ini*SR+np.arange(n)*vel).clip(0,len(x)-1); x=np.stack([np.interp(s,np.arange(len(x)),x[:,c]) for c in(0,1)],1); x=filt(x,None,45)
    x*=(np.clip(np.arange(n)/(.05*SR),0,1)*np.clip((n-np.arange(n))/(.12*SR),0,1))[:,None]; m=np.sqrt(sosfiltfilt(butter(1,4/(SR/2),'low',output='sos'),(x**2).mean(1)).clip(1e-12)); i=int(T*SR)
    mus=np.sqrt((A[i:i+n]**2).mean()); ref=np.percentile(m,80); x=np.tanh(x/ref*.5)/.5; A[i:i+n]*=(1-.24*np.clip(m/ref,0,1))[:,None]; A[i:i+n]+=x*mus*k; print(nombre,T,round(20*np.log10(k),1),'dB')
for q in(('nexo',.05,.05,6.3,.972,.5),('nexo',8.35,8.12,1.2,.972,.6),('serpiente-marina',24,.55,4.8,1,.7),('mamut',33.6,1.7,4.8,1,.72),('serpiente-del-mundo',43.2,5,4.8,1,.7),('toro-alado',52.8,1.2,2.4,1,.4),('lobo-de-fenrir',55.2,.05,2.4,.92,.45),('bestia',57.6,2.95,4.62,1.06,.85),('sobre',65.38,4.43,4.2,1.05,.55),('asedio',76.8,.55,4.3,1.02,.55)): real(*q)
# máster: nivel por acto, compresión, limitador
t=np.arange(N)/SR; A*=np.interp(t,[0,4.8,8.3,8.4,14.3,14.4,24,38.3,38.5,40.7,40.8,43.1,43.3,46.4,46.5,55.1,55.3,59.9,62.2,62.4,65.4,65.45,69.6,72,84,88.8,96.8],[.55,.6,.8,1,.85,.95,1,1,.82,.85,1,1,.8,.92,1.05,1.05,.82,1,1.12,.65,.85,1.05,1,1.05,1.14,1.2,1.1])[:,None]
A=sosfiltfilt(butter(2,26/(SR/2),'high',output='sos'),A,axis=0); A/=np.percentile(np.abs(A),99.7)
e=np.sqrt(sosfiltfilt(butter(1,5/(SR/2),'low',output='sos'),(A**2).mean(1)).clip(1e-9)); A*=(1/(1+np.maximum(0,e-.17)*1.8))[:,None]
A=np.tanh(A/np.percentile(np.abs(A),99.6)*1.05)*.93; o=int(1.3*SR); k=int(96*SR); A[k-o:k]*=np.linspace(1,0,o)[:,None]**1.4; A=A[:k]
wavfile.write(sys.argv[1],SR,(A*32767).astype(np.int16)); print([round(float(np.sqrt((A[int(a*SR):int((a+2.4)*SR)]**2).mean())),2) for a in np.arange(0,95.5,2.4)])
