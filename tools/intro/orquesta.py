"""Orquesta sintetizada para la presentación: todo se calcula aquí, sin muestras ajenas.

Cada función coloca un sonido en la mezcla: tambores, metales, coro, cuerda, arpa,
campanas y los efectos (acero, fuego, viento, trueno). La partitura está en partitura.py."""
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, sosfiltfilt
from scipy.io import wavfile
SR=48000; DUR=96.8; N=int(SR*DUR); B=.6; rng=np.random.default_rng(7)
dry=np.zeros((N,2)); wet=np.zeros((N,2))
def hz(m): return 440*2**((m-69)/12)
def filt(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo/(SR/2),'low',output='sos'),x,axis=0)
    if hi: x=sosfilt(butter(o,hi/(SR/2),'high',output='sos'),x,axis=0)
    return x
DES=0. # desplaza un acto entero sin tener que reescribir sus tiempos
def put(x,t,g=1,pan=0,send=.3):
    i=int((t+DES)*SR); 
    if i<0 or i>=N: return
    x=x[:N-i]; 
    if x.ndim==1: a=(pan+1)*np.pi/4; x=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2
    dry[i:i+len(x)]+=x*g; wet[i:i+len(x)]+=x*g*send
def tt(d): return np.arange(int(d*SR))/SR
def env(d,a,r,p=1.0):
    t=tt(d); e=np.clip(t/max(a,1e-4),0,1)**p*np.clip((d-t)/max(r,1e-4),0,1); return e
def saws(f,d,n=7,det=.12,vib=0,seed=0):
    t=tt(d); r=np.random.default_rng(seed+int(f*10)); out=np.zeros((len(t),2))
    for k in range(n):
        c=(k-(n-1)/2)/max(1,(n-1)/2); ff=f*2**(c*det/12); ph=2*np.pi*ff*t+r.uniform(0,6.28)
        if vib: ph=ph+vib*np.sin(2*np.pi*(5+r.uniform(-.5,.5))*t+r.uniform(0,6.28))*np.clip(t/.5,0,1)
        s=np.zeros_like(t); h=1
        while h*ff<9000 and h<28: s+=np.sin(ph*h)/h; h+=1
        a=(c*.8+1)*np.pi/4; out+=np.stack([s*np.cos(a),s*np.sin(a)],1)
    return out/n**.6
_cache={}
def taiko(f=62,d=1.5,v=1,bright=.5):
    k=(f,d,round(v,1),bright)
    if k not in _cache:
        t=tt(d); s=np.sin(2*np.pi*(f*t+f*1.1*(1-np.exp(-t*26))/26*1.6))*np.exp(-t*4.2)
        s+=.45*np.sin(2*np.pi*f*1.62*t)*np.exp(-t*9)
        n=filt(rng.standard_normal(len(t)),2600*bright+500,120)*np.exp(-t*48)*.75
        _cache[k]=np.tanh((s*1.2+n)*1.6)*.8
    return _cache[k]*v
def boom(t0,g=1):
    t=tt(5); s=np.sin(2*np.pi*(31*t+70*(1-np.exp(-t*7))/7))*np.exp(-t*.95); n=filt(rng.standard_normal(len(t)),420)*np.exp(-t*2.6)*2.4
    c=filt(rng.standard_normal(len(t)),9000,1600)*np.exp(-t*5)*.28
    put(np.tanh((s*1.3+n)*1.4)+c,t0,.95*g,0,.55)
def metal(t0,g=1,base=310):
    t=tt(3.2); s=sum(np.sin(2*np.pi*base*r*t+i)*np.exp(-t*(1.6+i*.75))/(1+i*.35) for i,r in enumerate((1,1.51,2.27,2.94,3.76,5.1,6.63)))
    put(s*.22,t0,g,.25,.9)
def braam(t0,m,d=2.3,g=1):
    x=saws(hz(m),d,9,.22,0,3)+.8*saws(hz(m+12),d,7,.18,0,4)+.35*saws(hz(m+19),d,5,.15,0,5)
    t=tt(d); lo=filt(x,420); hi=filt(x,2600); w=(np.exp(-t*2.3)*np.clip(t/.05,0,1))[:,None]; x=np.tanh((lo*(1-w*.6)+hi*w)*2.1)
    put(x*env(d,.035,d*.6)[:,None],t0,.36*g,0,.5)
def pad(t0,ms,d,g=1,lo=1500):
    for i,m in enumerate(ms): put(filt(saws(hz(m),d,7,.14,.12,i),lo,90)*env(d,min(.9,d*.35),min(1.1,d*.4))[:,None],t0,.075*g,0,.7)
def choir(t0,ms,d,g=1,a=.45):
    for i,m in enumerate(ms):
        x=saws(hz(m),d,9,.2,.32,20+i); y=np.zeros_like(x)
        for f,w,q in ((640,1,.16),(1080,.6,.13),(2550,.22,.1),(3300,.1,.1)):
            y+=w*sosfilt(butter(2,[f*(1-q)/(SR/2),f*(1+q)/(SR/2)],'band',output='sos'),x,axis=0)
        put((y+.12*filt(x,500))*env(d,a,min(.9,d*.5))[:,None],t0,.33*g,0,.95)
def stac(t0,m,g=1,d=.26,lo=2300,pan=0):
    k=('s',m,d,lo)
    if k not in _cache:
        t=tt(d); _cache[k]=filt(saws(hz(m),d,6,.13,0,9),lo,80)*(np.clip(t/.008,0,1)*np.exp(-t*9)*np.clip((d-t)/.04,0,1))[:,None]
    put(_cache[k],t0,.24*g,pan,.35)
def lead(t0,m,d,g=1):
    x=filt(saws(hz(m),d,8,.11,.3,40),3800,150)+.5*filt(saws(hz(m-12),d,6,.1,.25,41),2400); put(x*env(d,.09,.22)[:,None],t0,.13*g,0,.75)
def bell(t0,m,g=1,pan=0):
    t=tt(4); f=hz(m); s=np.sin(2*np.pi*f*t+1.6*np.exp(-t*3)*np.sin(2*np.pi*f*3.51*t))*np.exp(-t*1.5)+.3*np.sin(2*np.pi*f*2*t)*np.exp(-t*2.6); put(s,t0,.13*g,pan,1.1)
def riser(t1,d,g=1):
    n=int(d*SR); t=tt(d); x=rng.standard_normal((n,2)); out=np.zeros_like(x); K=24
    for k in range(K):
        a,b=int(n*k/K),int(n*(k+1)/K); f=300*(24**(k/K)); seg=sosfilt(butter(2,[f*.6/(SR/2),min(.95,f*1.5/(SR/2))],'band',output='sos'),x[max(0,a-2400):b],axis=0)[-(b-a):]; out[a:b]=seg
    tone=np.sin(2*np.pi*np.cumsum(110*2**(t/d*2))/SR)[:,None]*.18
    put((out*1.4+tone)*((t/d)**2.4)[:,None]*np.clip((d-t)/.02,0,1)[:,None],t1-d,.42*g,0,.3)
def whoosh(t1,g=.5):
    d=.55; t=tt(d); x=filt(rng.standard_normal((len(t),2)),5200,500)*(np.exp(-((t-.42)/.13)**2))[:,None]; put(x,t1-.42,g,0,.4)
# ---- acompañamiento y efectos ---
OST=[0,0,3,0,7,0,3,0]
def groove(t0,bars,lvl,root,minor=True):
    for b in range(bars):
        T=t0+b*4*B
        for q,v,f in ((0,1,56),(1.5,.55,74),(2,.8,62),(3,.6,74),(3.5,.75,66)): put(taiko(f,1.4,v,.45),T+q*B,.62*lvl,rng.uniform(-.25,.25),.4)
        if lvl>.8:
            for q in np.arange(0,4,.5): put(taiko(118,.5,.45,.95),T+q*B,.26*lvl*(1.3 if q%1==0 else .8),.45*(-1)**int(q*2),.35)
        if lvl>1.05:
            for q in (.25,.75,1.25,2.25,2.75,3.25,3.75): put(taiko(150,.35,.4,.95),T+q*B,.2,-.5,.35)
        third=3 if minor else 4
        for i in range(8):
            o=OST[i]; o=third if o==3 else o
            stac(T+i*B/2,root+12+o,1.05*lvl,pan=-.25); stac(T+i*B/2,root+24+o,.62*lvl,pan=.3)
            if lvl>.95: stac(T+i*B/2+B/4,root+24+(7 if i%2 else 0),.45*lvl,pan=.1)
def trueno(T,g=1):
    """Impacto grande: tambores apilados, chapa y sub que cae."""
    boom(T,1.15*g); metal(T,.55*g,220+rng.uniform(-30,60))
    for f,d in((44,0),(52,.012),(61,.02),(90,.03)): put(taiko(f,2,1,.7),T+d,.9*g,rng.uniform(-.4,.4),.6)
def rugido(T,d=1.6,g=1,base=70):
    """Voz de bestia: diente de sierra grave con temblor y formantes que se cierran."""
    t=tt(d); f=base*(1+.5*np.exp(-t*2.2))*(1-.25*t/d)*(1+.05*np.sin(2*np.pi*27*t)+.03*rng.standard_normal(len(t)).cumsum()/60)
    ph=2*np.pi*np.cumsum(f)/SR; x=sum(np.sin(ph*h+h)/h**.7 for h in range(1,26)); x*=.55+.45*np.sin(2*np.pi*31*t+3*np.sin(9*t))
    n=filt(rng.standard_normal(len(t)),3800,300)*1.4; y=np.zeros(len(t))
    for a,b,q in((430,.9,.3),(900,.8,.25),(1900,.45,.2)): y+=b*sosfilt(butter(2,[a*(1-q)/(SR/2),a*(1+q)/(SR/2)],'band',output='sos'),x+n*.8)
    put(np.tanh(y*1.1)*np.clip(t/.09,0,1)*np.clip((d-t)/(d*.5),0,1)**1.3,T,.55*g,0,.9)
def fuego(T,d,g=1):
    t=tt(d); x=filt(rng.standard_normal((len(t),2)),1500,70); m=1+.5*filt(rng.standard_normal(len(t)),9)*60; put(x*(np.clip(t/.25,0,1)*np.clip((d-t)/.6,0,1)*np.clip(m,.4,1.8))[:,None],T,.75*g,0,.3)
def acero(T,g=1):
    t=tt(3.5); s=sum(np.sin(2*np.pi*f*t*(1+.0006*np.sin(5*t)))*np.exp(-t*k)*a for f,k,a in((1240,1.4,1),(1873,1.9,.8),(2711,2.4,.7),(3989,3.2,.6),(5230,4.5,.5),(7110,7,.4))); put(s*.3+filt(rng.standard_normal(len(t)),12000,2500)*np.exp(-t*22)*.8,T,.55*g,.05,1)
def viento(T,d,g=1,lo=900):
    t=tt(d); x=filt(rng.standard_normal((len(t),2)),lo,180); put(x*((.6+.4*np.sin(2*np.pi*t/2.9+rng.uniform(0,6)))*np.clip(t/.6,0,1)*np.clip((d-t)/.7,0,1))[:,None],T,.32*g,0,.4)
def corno(t0,m,d,g=1):
    """Metales a dos octavas, el tema principal."""
    x=filt(saws(hz(m),d,9,.10,.18,50),1900,110)+.8*filt(saws(hz(m-12),d,7,.12,.1,51),1200)+.25*filt(saws(hz(m+12),d,5,.09,.2,52),4200,300)
    put(np.tanh(x*.9)*env(d,.06,.25)[:,None],t0,.17*g,0,.75)
def redoble(a,b,g=1,f0=70,f1=120,den=8):
    n=int((b-a)*den)
    for i in range(n): q=i/n; put(taiko(int(f0+(f1-f0)*q)//4*4,.6,round(.4+.6*q,1),.8),a+(b-a)*(i/n),(.12+.42*q)*g,(-1)**i*.35,.35)
def tema(T,notas,g=1,oct=0):
    q=0
    for m,l in notas: corno(T+q*B,m+oct,l*B*1.03,g); q+=l
def arpa(t0,m,g=1,pan=0,d=2.6):
    """Cuerda pulsada: Karplus-Strong por filtro recursivo."""
    from scipy.signal import lfilter
    k=('h',m,d)
    if k not in _cache:
        P=SR/hz(m); n=int(P); fr=P-n; b=np.zeros(int(d*SR)); b[:n]=np.random.default_rng(m).uniform(-1,1,n); b=filt(b,5200); c=.996**(hz(m)/220)
        den=np.zeros(n+3); den[0]=1; den[n]-=c*.5*(1-fr); den[n+1]-=c*.5; den[n+2]-=c*.5*fr; _cache[k]=lfilter([1],den,b)*np.clip((d-tt(d))/.4,0,1)
    put(_cache[k],t0,.34*g,pan,.8)
def cuerda(t0,m,d,g=1,at=.12):
    """Sección de violines en legato: capas desafinadas, vibrato que entra tarde y aire de arco."""
    x=filt(saws(hz(m),d,12,.13,.34,70),5200,180)+.55*filt(saws(hz(m),d,9,.2,.22,71),2600,150)+.10*filt(rng.standard_normal((int(d*SR),2)),6500,2500)
    put(x*env(d,at,min(.3,d*.4))[:,None],t0,.105*g,0,.8)
def plato(t1,d,g=1):
    """Plato con escobilla que crece hasta t1 y rompe."""
    t=tt(d+2.8); e=np.where(t<d,(t/d)**2.6,np.exp(-(t-d)*1.7)); x=filt(rng.standard_normal((len(t),2)),14000,3800); m=1+.3*np.sin(2*np.pi*6.1*t); put(x*(e*m)[:,None],t1-d,.17*g,0,.5)
def latido(T,g=1):
    put(taiko(44,1.1,.8,.05),T,g,0,.3); put(taiko(40,1.1,.5,.05),T+.24,.75*g,0,.3)
def sala(seg=4.2,caida=1.35):
    """Reverberación de templo: primeras reflexiones y cola que pierde agudos."""
    t=np.arange(int(seg*SR))/SR; r=np.random.default_rng(4); x=r.standard_normal((len(t),2)); g=filt(x,1500,120)*np.exp(-t*caida)[:,None]+.55*filt(x,7000,1500)*np.exp(-t*caida*2.2)[:,None]; g[:int(.018*SR)]=0
    for k in range(9): i=int(r.uniform(.012,.09)*SR); g[i,k%2]+=6*(.8**k)
    return g/np.sqrt((g**2).sum(0))
def mezcla(send=.62):
    ir=sala(); return dry+np.stack([fftconvolve(wet[:,c],ir[:,c])[:N] for c in(0,1)],1)*send
