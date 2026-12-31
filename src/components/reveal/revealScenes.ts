import type { FactionId } from '../../game/types'

/**
 * Las 28 escenas del revelado, una por facción, en GLSL.
 *
 * Todas nacen del borde de la carta. Reciben:
 *   p  posición respecto al centro de la carta (1 = alto de la pantalla)
 *   d  distancia al borde de la carta (negativa por dentro)
 *   t  segundos desde el estallido
 *   g  crecimiento, de 0 a 1 (rápido al principio)
 *   k  golpe del estallido, de 1 a 0
 *   W  poder según la rareza
 * y devuelven color premultiplicado; con alfa 0 la luz se suma a lo de detrás.
 */
export const REVEAL_LIBRARY = /* glsl */ `
precision highp float;
uniform vec2 uSize, uCard, uHalf;
uniform float uTime, uW;
uniform vec3 A, B, C;
out vec4 outColor;
#define W uW
const float PI = 3.14159265;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 h22(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.; a*=.5; } return s; }
/* Celdas: x distancia al centro, y distancia aproximada al borde, z azar de la celda. */
vec3 cells(vec2 p){ vec2 n=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),o=h22(n+g); float r=length(g+o-f); if(r<a){b=a;a=r;id=h2(n+g);} else if(r<b)b=r; } return vec3(a,b-a,id); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float box(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 u=p-a,v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.)); }
float line(float d,float w){ return smoothstep(w,w*.35,abs(d)); }
float halo(float d,float w){ return w/(abs(d)+w); }
/* Ruido sobre el ángulo que casa consigo mismo al dar la vuelta (a va de -PI a PI). */
float afbm(float a,float m,float o,float y){ float w=smoothstep(PI-.8,PI,abs(a))*.5; return mix(fbm(vec2(a*m+o,y)),fbm(vec2((a-2.*PI*sign(a))*m+o,y)),w); }
vec4 lux(vec3 c,float i){ return vec4(c*max(i,0.),0.); }
vec4 paint(vec3 c,float a){ a=clamp(a,0.,1.); return vec4(c*a,a); }
vec4 over(vec4 a,vec4 b){ return b+a*(1.-b.a); }
`

/** Paleta de la escena: fondo, cuerpo y brillo. */
export const REVEAL_PALETTE: Readonly<Record<FactionId, readonly [string, string, string]>> = {
  fury: ['#1a0604', '#ff3d08', '#ffd27a'], arcane: ['#07153a', '#2f8cff', '#c8f4ff'], nature: ['#0c1f09', '#5fae2f', '#e4ff9a'],
  order: ['#1c2c5e', '#e8b53c', '#fff6d2'], shadow: ['#08050d', '#6b2fa8', '#d9a7ff'], void: ['#05010d', '#8a1fe0', '#ffa9ff'],
  duna: ['#4a2c10', '#d99a3e', '#fff0bf'], fimbul: ['#0a2440', '#5fbdf0', '#f2fcff'], samsara: ['#4b0f2a', '#f0722c', '#ffe08a'],
  jade: ['#04251b', '#1fae7c', '#ffd978'], olimpo: ['#141b33', '#e6b84c', '#fffbe0'], sol: ['#3a1204', '#ffab1f', '#fff0a8'],
  bestiario: ['#120d05', '#d6861f', '#ffd98c'], plaga: ['#0b1605', '#74c21a', '#e4ff6e'], marea: ['#03202e', '#1da6b8', '#d8fff8'],
  forja: ['#170f0b', '#ff8a1f', '#ffe3a1'], goblins: ['#141806', '#9bd916', '#fff27a'], tercios: ['#1d120e', '#c8202a', '#ffd48a'],
  kalevala: ['#071a2b', '#2fd6a2', '#ffd58a'], orcos: ['#170a06', '#d8401a', '#ffb067'], corsarios: ['#04201d', '#3fc79b', '#dcffe9'],
  hongos: ['#120a24', '#9a4be0', '#7dfff0'], enanos: ['#15100d', '#ef9a3a', '#ffe7ad'], centauros: ['#2b1c0c', '#d6a13f', '#fff0c0'],
  minotauros: ['#1c0e08', '#d9732b', '#ffd38f'], colosos: ['#241304', '#e08a1c', '#ffe09a'], alba: ['#3a1420', '#f3bf55', '#fffdf0'],
  grillete: ['#0b0d10', '#b3202c', '#c9d3da'],

  genios: ["#071b25","#27b8b2","#e4c578"],
  licantropos: ["#11131f","#56647d","#d2dcf0"],
}

const scene = (body: string) => `vec4 fx(vec2 p,float d,float t,float g,float k){ vec4 o=vec4(0.); float a=atan(p.y,p.x), r=length(p); ${body} return o; }`

export const REVEAL_SCENES: Readonly<Record<FactionId, string>> = {
  // Costra de lava que se agrieta alrededor de la carta, con llamas.
  fury: scene(/* glsl */ `
    float R=g*.55*W, n=fbm(p*5.+3.); vec3 v=cells(p*6.+n*.8);
    float m=smoothstep(R,R-.10,d+(n-.5)*.35), cr=smoothstep(.16,.0,v.y), hot=exp(-d*3.2);
    float pulse=.65+.35*sin(t*2.2+v.z*20.+d*14.);
    vec3 rock=A*(1.2+2.2*noise(p*38.))*(.5+v.x);
    vec3 lava=mix(B*vec3(.75,.5,.5),C,cr*hot*pulse);
    o=paint(mix(rock,lava*1.25,max(cr*(.35+hot),hot*hot*.55*n)),m);
    float front=halo(d+(n-.5)*.35-R,.012)*(1.-g*.75); o+=lux(mix(B,C,.4),front*.9*step(-.02,d));
    float fl=0.; for(int i=0;i<3;i++){ float s=float(i); vec2 q=vec2(p.x*(4.+s*1.7)+s*9.,p.y*2.-t*(1.3+s*.5)); fl+=smoothstep(.42,.95,fbm(q)*1.35-max(d,0.)*(2.6-s*.5)/W-p.y*.12+k*.4)*.6; }
    fl*=smoothstep(-.7,.1,p.y+.5); o+=lux(mix(B,C,clamp(fl,0.,1.)),fl*1.1*g);`),
  // Círculos de conjuro que giran y arcos entre ellos.
  arcane: scene(/* glsl */ `
    for(int i=0;i<4;i++){ float s=float(i), R=(.50+s*.135)*g*(.85+.15*W), w=a+t*(mod(s,2.)<.5?.16:-.11)*(1.+s*.2); float n=24.+s*12.;
      float ring=line(r-R,.0035)+line(r-R-.042,.002); float c=fract(w/(2.*PI)*n), id=floor(w/(2.*PI)*n);
      vec2 q=vec2((c-.5)*2.*PI*R/n,r-R-.021); float b=1.; for(int j=0;j<3;j++){ vec2 u=(h22(vec2(id+s*40.,float(j)))-.5)*vec2(.026,.03), z=(h22(vec2(id+s*40.+9.,float(j)))-.5)*vec2(.026,.03); b=min(b,seg(q,u,z)); }
      float on=.35+.65*smoothstep(.4,1.,sin(t*1.6-id*.35+s)); o+=lux(mix(B,C,on),(ring*.9+smoothstep(.0045,.0015,b)*on*1.3+halo(r-R-.02,.006)*.35)*step(s*.12,g)); }
    vec2 hx=p*rot(t*.05); float tri=1.; for(int i=0;i<6;i++){ float z=float(i)*PI/3.; vec2 u=vec2(cos(z),sin(z))*.77*g, v=vec2(cos(z+2.*PI/3.),sin(z+2.*PI/3.))*.77*g; tri=min(tri,seg(hx,u,v)); } o+=lux(B,line(tri,.003)*.7+halo(tri,.004)*.25);
    for(int i=0;i<3;i++){ float s=float(i), z=h1(floor(t*7.+s*3.3)+s)*6.28; vec2 q=p*rot(-z); float y=q.y-(fbm(vec2(q.x*9.,t*9.+s*7.))-.5)*.13; o+=lux(C,halo(y,.0022)*smoothstep(0.,.05,q.x)*smoothstep(.95*g*W,.3,q.x)*step(.35,h1(floor(t*7.)+s*5.))*.9); }
    o+=lux(B,exp(-max(d,0.)*5.)*(.35+k));`),
  // Raíces que reptan hacia fuera y se llenan de hojas.
  nature: scene(/* glsl */ `
    float R=g*.66*W; vec2 q=vec2(a/(2.*PI)*20.,d*3.); q.x+=afbm(a,4.1,0.,d*4.)*1.9-.9; float root=0., sh=0.;
    for(int i=0;i<3;i++){ float s=float(i), c=fract(q.x*(1.+s*.8)+s*.37)-.5; float th=(.20-.05*s)*smoothstep(R*(1.-s*.12),0.,d)+.004; float b=smoothstep(th,th*.6,abs(c)); root=max(root,b*step(d,R)); sh=max(sh,b*(1.-abs(c)/th)*step(d,R)); }
    vec3 bark=mix(vec3(.10,.055,.025),vec3(.42,.27,.13),sh*(.55+.6*noise(vec2(q.x*30.,d*22.))));
    bark=mix(bark,B*.55,smoothstep(.45,.75,fbm(p*9.))*.8); o=paint(bark,root*step(-.01,d));
    vec2 lp=p*9.; vec2 id=floor(lp); vec4 lf=vec4(0.); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 c=id+vec2(i,j), e=h22(c); vec2 u=(lp-c-e)*rot(e.x*6.28+sin(t*1.3+e.y*9.)*.22); float dd=length(c/9.+e/9.)-.45, on=smoothstep(R,R-.25,dd)*step(e.y,.7); u/=.62*on+.001; float l=max(abs(u.y)-.30*(1.-u.x*u.x*1.0)*step(abs(u.x),1.),abs(u.x)-1.); float al=smoothstep(.06,-.02,l); vec3 co=mix(B*.45,C*.8,.25+.5*e.x+.25*u.y*2.)*(1.-.45*smoothstep(.05,.0,abs(u.y))); lf=over(lf,paint(co,al*on)); }
    o=over(o,lf*smoothstep(-.02,.02,d)); o+=lux(mix(B,C,.5),exp(-max(d,0.)*5.)*(.28+.8*k));
    vec3 v=cells(p*5.+vec2(sin(t*.3),t*.12)); o+=lux(C,smoothstep(.05,.0,v.x)*(.5+.5*sin(t*3.+v.z*40.))*1.4*g);`),
  // Rosetón de vidriera que se enciende panel a panel.
  order: scene(/* glsl */ `
    float R=.95*g*W, w=a+PI/2.; float lead=1., id=0., lum=0.; vec3 col=vec3(0.);
    float ring=floor((r-.30)/.13), n=ring<1.?12.:ring<3.?24.:36.; float u=w/(2.*PI)*n+.5*mod(ring,2.); id=floor(u)+ring*50.; float fx1=(fract(u)-.5)*2.*PI*r/n, fy=(fract((r-.30)/.13)-.5)*.13;
    float arch=length(vec2(fx1,max(fy+.01,0.)))-PI*r/n*.86; lead=min(PI*r/n-abs(fx1),.065-abs(fy)); lead=min(lead,abs(arch)*.9);
    float pick=h1(id*1.7+floor(arch<0.?1.:0.)*3.); col=pick<.3?vec3(.10,.22,.78):pick<.55?B:pick<.72?vec3(.70,.08,.12):pick<.86?vec3(.12,.52,.52):C;
    float on=smoothstep(0.,.25,g*1.35-r*.75-h1(id)*.18); lum=(.45+.55*sin(t*.9+h1(id)*20.)*.5+.3)*(.75+.5*noise(p*60.));
    float gl=smoothstep(.003,.008,lead); o=paint(col*lum*gl+vec3(.03,.025,.02)*(1.-gl),on*smoothstep(R+.02,R-.02,r)*.93); o+=lux(mix(B,C,.5),line(lead,.004)*on*.22);
    o+=lux(C,exp(-max(d,0.)*6.)*(.45+k)+halo(r-R,.008)*(1.-g)*1.6);`),
  // Humo de tinta con ojos que se abren.
  shadow: scene(/* glsl */ `
    float R=g*.75*W; vec2 q=p*2.6; q+=vec2(fbm(q+t*.22),fbm(q.yx-t*.18))*1.3; float s=fbm(q*1.5-normalize(p+.001)*t*.35), m=smoothstep(.25,.75,s+smoothstep(R,0.,d)*.75-.28);
    o=paint(mix(A*.6,B*.55,smoothstep(.45,.85,s)),m*.96*smoothstep(R+.25,R-.15,d)); o+=lux(B,pow(1.-abs(s-.5)*2.,9.)*.55*smoothstep(R,0.,d));
    vec2 lp=p*vec2(3.4,4.2)+vec2(.3,.1), id=floor(lp), e=h22(id), u=(fract(lp)-.5-(e-.5)*.4)/vec2(3.4,4.2); float bl=smoothstep(.0,.25,sin(t*.7+e.x*30.)+.25)*step(.36,e.y)*smoothstep(.6,1.,g)*smoothstep(R,R-.2,length(p)-.4)*smoothstep(.02,.06,d);
    float open=.017*bl*(1.-smoothstep(.96,1.,sin(t*2.3+e.y*40.))); for(int i=-1;i<=1;i+=2){ vec2 z=u-vec2(float(i)*.030,0.); z*=rot(float(i)*.28); float lid=abs(z.y)-open*(1.-pow(abs(z.x)/.024,2.)); float ey=smoothstep(.002,-.003,lid)*step(abs(z.x),.024)*step(.002,open); float pu=smoothstep(.0035,.0018,abs(z.x)+abs(z.y)*.22); o+=lux(mix(C,B,abs(z.x)/.03),ey*1.7); o=over(o,paint(A,pu*ey)); o+=lux(B,bl*.007/(length(z*vec2(1.,1.6))+.012)*.55); }
    o+=lux(B,exp(-max(d,0.)*7.)*(.5+k));`),
  // Agujero negro: el disco gira y la luz cae hacia la carta.
  void: scene(/* glsl */ `
    float R=.56, sw=a+1.6/(r+.12)-t*.55; float arm=afbm(a,2.2,(sw-a)*2.2,r*5.-t*.25)*1.25; float disk=smoothstep(1.15*g*W,.35,r)*smoothstep(.38,.60,r);
    o=paint(A*.5,smoothstep(1.35*g*W,.45,r)*.92); o+=lux(mix(B,C,smoothstep(.55,.95,arm)),pow(arm,2.6)*disk*1.7*g);
    float lens=halo(r-R*(.86+.14*g),.006); o+=lux(C,lens*.85*g+halo(r-R*1.07,.003)*.35*g); o+=lux(B,exp(-abs(r-R)*9.)*.5*g);
    vec2 q=vec2(sw/(2.*PI)*44.,log(r)*7.+t*1.4); vec2 id=floor(q), e=h22(id); float st=smoothstep(.10,.0,length((fract(q)-e)*vec2(.55,1.))); o+=lux(C,st*step(.55,e.x)*1.5*smoothstep(.45,.65,r)*g);
    float y=p.y+(fbm(vec2(p.x*3.,t*.7))-.5)*.05; o+=lux(mix(B,C,.6),halo(y,.0035)*smoothstep(1.3*W,.2,abs(p.x))*(.55+k*1.2)*smoothstep(-.01,.02,d));`),
  // Torbellino de arena con una banda de jeroglíficos de oro.
  duna: scene(/* glsl */ `
    float sw=log(r+.15)*2.6-t*.8; float s=afbm(a,3.6,sw*2.4,r*7.), gr=h2(floor(p*uSize.y*.5)+floor(t*14.)); float R=g*.9*W; float m=smoothstep(R,R-.45,d);
    o=paint(mix(A,B,.35+s*.9)*(.75+.5*gr),smoothstep(.33,.72,s+k*.4)*m*.9); o+=lux(C,pow(s,5.)*2.2*m);
    float f=afbm(a,13.,sw*9.,r*22.); o+=lux(mix(B,C,.6),smoothstep(.62,.8,f)*m*.55);
    for(int i=0;i<2;i++){ float q=float(i), Q=(.56+q*.24)*g, w=a-t*(q<.5?.13:-.09), n=q<.5?26.:38.; float id=floor(w/(2.*PI)*n); vec2 u=vec2((fract(w/(2.*PI)*n)-.5)*2.*PI*Q/n,r-Q); float z=h1(id+q*70.), gl; 
      if(z<.2)gl=min(abs(length(u-vec2(0,.012))-.011),box(u+vec2(0,.012),vec2(.002,.016))); else if(z<.4)gl=abs(box(u,vec2(.012,.008+z*.03))); else if(z<.6)gl=min(abs(length(u*vec2(.6,1.2))-.010),length(u)-.004); else if(z<.8)gl=abs(u.y-abs(fract(u.x*70.)-.5)*.018)*.8+step(.018,abs(u.x)); else gl=min(seg(u,vec2(-.01,-.018),vec2(0,.018)),seg(u,vec2(.01,-.018),vec2(0,.018)));
      float band=smoothstep(.038,.034,abs(u.y)); o=over(o,paint(A*.55,band*.72*g)); o+=lux(mix(B,C,.6),(smoothstep(.0035,.001,gl)*1.15*(.6+.4*sin(t*1.5-id*.4))+line(abs(u.y)-.036,.002)*.8)*band*g); }`),
  // Agujas de hielo que crecen desde el borde.
  fimbul: scene(/* glsl */ `
    for(int i=0;i<4;i++){ float s=3.-float(i), n=22.+s*7., w=a+s*.9+h1(s)*.5, u=w/(2.*PI)*n, id=floor(u)+s*60.; float e=h1(id), len=(.16+.50*e*e+.10*s)*W*smoothstep(0.,.55+.45*h1(id+3.),g)*(1.+.0*t); float y=d+.05, x=(fract(u)-.5+(e-.5)*.35*clamp(y/len,0.,1.))*2.*(1.+y*.5); float wd=.98*(1.-pow(clamp(y/len,0.,1.),1.6)); float in_=smoothstep(.0,.09,wd-abs(x))*step(y,len);
      float face=x<(e-.5)*.4?.42:.95; vec3 c=mix(A*1.3+B*.25,mix(B,C,.55),face*(.45+.55*clamp(y/len,0.,1.))); c+=C*(line(x-(e-.5)*.4,.05)*.5+smoothstep(.16,.0,wd-abs(x))*.45); c*=.72+.4*noise(vec2(x*5.,y*24.)+id); o=over(o,paint(c,in_*(.90-.10*s))); o+=lux(C,pow(max(0.,sin(t*1.2+id*2.3)),40.)*in_*.8); }
    vec3 v=cells(p*13.); float fr=smoothstep(.30,.0,v.y)*smoothstep(g*.95*W,.1,d)*.20; o+=lux(C,fr); o+=lux(B,exp(-max(d,0.)*6.)*(.3+k));`),
  // Mandala de pétalos que se abre por capas.
  samsara: scene(/* glsl */ `
    for(int i=0;i<6;i++){ float s=5.-float(i), n=10.+s*4., R=(.50+s*.115)*smoothstep(s*.07,.65+s*.06,g)*(.88+.12*W), w=a+t*(mod(s,2.)<.5?.07:-.055)+s*.3; float u=(fract(w/(2.*PI)*n)-.5)*2.; float id=floor(w/(2.*PI)*n); float tip=R*(1.-.17*pow(abs(u),1.7)-.03*(1.-smoothstep(0.,.5,abs(u))*1.)); float x=r-tip; float in_=smoothstep(.004,-.002,x);
      vec3 c=mix(A,mod(s,3.)<1.?B:mod(s,3.)<2.?vec3(.86,.16,.36):C*.92,.30+.70*smoothstep(-.20,.0,x)); c*=.65+.35*(1.-abs(u)); c+=C*line(x+.018,.004)*.8+C*smoothstep(.10,.0,abs(u))*smoothstep(-.13,-.02,x)*.35; o=over(o,paint(c,in_*.96)); o+=lux(C,line(x,.004)*.9+halo(x,.004)*.16); float dt=length(vec2(u*PI*R/n,r-R*.90))-.006; o+=lux(C,smoothstep(.003,.0,dt)*(.6+.4*sin(t*2.+id))); }
    o+=lux(C,exp(-max(d,0.)*8.)*(.3+k));`),
  // Dragón de oro que rodea la carta entre nubes de jade.
  jade: scene(/* glsl */ `
    float R=1.1*g*W; vec2 cp=p*vec2(5.,6.)+vec2(t*.10,0.); float cl=0.; for(int i=0;i<2;i++){ vec2 q=cp+float(i)*vec2(.5,.5), f=fract(q)-.5; float rr=length(f); cl=max(cl,smoothstep(.5,.48,rr)*(.35+.65*smoothstep(.06,.0,abs(fract(rr*8.)-.5)-.25))); } float mk=smoothstep(R,R-.4,d)*smoothstep(.35,.62,fbm(p*2.3+t*.07)+.12); o=paint(mix(A,B,cl*.75),mk*.88);
    float L=2.*PI, hd=-t*.55-k*1.0; float bestZ=-9.; for(int i=0;i<2;i++){ float s=float(i), w=mod(a-hd+s*PI,L); float len=L*.80*g, al=w/len; float path=.60+.055*sin(a*5.+t*1.2+s*2.)+s*.17*W; float th=.045*(1.-.75*al)*smoothstep(1.,.92,al)*(1.-.4*s)*smoothstep(0.,.03,w)+.0005; float x=(r-path)/th; if(al<1.){ float body=smoothstep(1.,.86,abs(x)); vec2 sc=vec2(w*path/th*1.35,x*2.2); vec2 f=fract(sc+vec2(0.,.5*mod(floor(sc.x),2.)))-.5; float sl=smoothstep(.55,.2,length(f+vec2(-.18,0.))); vec3 c=mix(vec3(.42,.20,.02),C,(.25+.75*sl)*sqrt(max(0.,1.-x*x))); c=mix(c,B*.9,smoothstep(.35,.9,-x)*.35); o=over(o,paint(c,body)); float fin=smoothstep(1.75,1.,x+.45*abs(fract(w*16.)-.5)*2.)*step(.9,x); o=over(o,paint(vec3(.85,.20,.08),fin)); o+=lux(C,halo(max(abs(x)-1.,0.)*th,.004)*.22); }
      float ha=hd-s*PI; vec2 c0=vec2(cos(ha),sin(ha))*(.60+.055*sin(ha*5.+t*1.2+s*2.)+s*.17*W); vec2 q=(p-c0)*rot(-(ha-PI/2.))/(1.-.4*s); q.x=-q.x; float hdz=min(box(q-vec2(-.012,0.),vec2(.040,.026))-.012,box(q-vec2(-.065,-.004),vec2(.030,.012))-.010); float horn=min(seg(q,vec2(.015,.03),vec2(.075,.075)),seg(q,vec2(.0,.03),vec2(.045,.09)))-.0045; float mane=seg(q,vec2(.03,-.02),vec2(.10,-.05+.01*sin(t*4.)))-.009; float wh=abs(q.y+.02-.02*sin(q.x*60.+t*6.))+step(.0,q.x+.09)+step(q.x,-.19); hdz=min(hdz,horn); o=over(o,paint(vec3(.85,.20,.08),smoothstep(.003,0.,mane)*g)); o=over(o,paint(mix(vec3(.55,.28,.04),C,smoothstep(-.03,.035,q.y)),smoothstep(.003,0.,hdz)*g)); o+=lux(C,halo(wh,.0016)*.8*g); o=over(o,paint(vec3(1.,.15,.05),smoothstep(.010,.006,length(q-vec2(-.028,.018)))*g)); o+=lux(C,halo(length(q-vec2(-.028,.018)),.005)*.3*g); }
    o+=lux(B,exp(-max(d,0.)*7.)*(.35+k));`),
  // Tormenta: nubes y rayos ramificados.
  olimpo: scene(/* glsl */ `
    float c=fbm(p*2.8+vec2(t*.12,-t*.05)), c2=fbm(p*5.5-vec2(t*.2,0.)); float R=1.*g*W; float m=smoothstep(R,R-.5,d)*smoothstep(.32,.68,c+.12); float fl=0.; for(int i=0;i<3;i++) fl+=step(.72,h1(floor(t*5.+float(i)*1.7)+float(i)*9.))*exp(-fract(t*5.+float(i)*1.7)*3.)*.5;
    o=paint(mix(A,vec3(.62,.64,.78),c*c2*1.5)*(1.+fl),m*.92); o+=lux(vec3(.7,.75,1.),pow(c2,3.)*fl*1.4*m);
    for(int i=0;i<6;i++){ float s=float(i), sl=floor(t*2.1+s*.37), z=h1(sl*3.1+s*7.)*6.28, ph=fract(t*2.1+s*.37), li=exp(-ph*4.5)+.12*step(.5,fract(ph*17.)); if(s>3.+W*2.)continue; z=(h1(sl*3.1+s*7.)-.5)*2.6+(mod(s,2.)<.5?0.:PI); vec2 q=p*rot(-z); float y=q.y, am=.5; for(int j=0;j<4;j++){ y+=(noise(vec2(q.x*(5.*pow(2.2,float(j)))+sl*9.+s*4.,sl))-.5)*.20*am; am*=.55; } float L=(.75+.6*h1(sl+s))*W; float ma=smoothstep(.10,.25,q.x)*smoothstep(L,L*.6,q.x); o+=lux(mix(B,C,.75),(halo(y,.0030)*1.25+line(y,.005)*1.5)*ma*li*g);
      float b0=.30+.25*h1(sl+s*2.); float y2=y-(q.x-b0)*(h1(sl*1.3+s)>.5?.55:-.55)+(noise(vec2(q.x*22.,sl))-.5)*.05; o+=lux(mix(B,C,.6),halo(y2,.0018)*step(b0,q.x)*smoothstep(b0+.42,b0+.1,q.x)*li*g); }
    float R2=.62*g, w=atan(abs(p.x),-p.y), n=17.; float lf=1.; vec3 lc=B; for(int j=-1;j<=1;j++){ float id=floor(w/PI*n)+float(j); if(id<0.||id>n-3.)continue; float z=(id+.5)/n*PI; for(int h=-1;h<=1;h+=2){ vec2 c=vec2(sin(z),-cos(z))*(R2+float(h)*.022); vec2 v=(vec2(abs(p.x),p.y)-c)*rot(-(z+float(h)*-.55)); float x=v.x/.050; float l=abs(v.y)-.0165*(1.-x*x)*(1.-.35*x); l=max(l,abs(v.x)-.050); if(l<lf){ lf=l; lc=mix(vec3(.42,.24,.05),C,.45+.45*sign(v.y)*float(h)*.6+.25*x); lc*=1.-.4*smoothstep(.003,.0,abs(v.y)); } } } lf=min(lf,max(abs(r-R2)-.0035,-step(w,PI*.84)+.5)); o=over(o,vec4(vec3(0.),smoothstep(.02,0.,lf)*.5*g)); o=over(o,paint(lc,smoothstep(.002,-.001,lf)*g)); o+=lux(C,exp(-max(d,0.)*7.)*(.4+k)+halo(lf,.003)*.12*g);`),
  // Calendario solar: anillos de grecas escalonadas que giran.
  sol: scene(/* glsl */ `
    for(int i=0;i<4;i++){ float s=float(i), R0=(.47+s*.135), R=R0*smoothstep(s*.10,.55+s*.1,g)*(.9+.1*W), w=a+t*(mod(s,2.)<.5?.10:-.08), n=20.+s*8.; float u=fract(w/(2.*PI)*n), id=floor(w/(2.*PI)*n), v=(r-R)/.115; if(v<0.||v>1.)continue; vec2 q=floor(vec2(u*8.,v*6.)); float z; if(mod(s,2.)<.5){ float st=abs(q.x-3.5); z=step(q.y,4.-floor(st))*step(.5,q.y); z=max(z,step(q.y,.5)); } else { z=(q.y<.5||q.y>4.5)?1.:((q.x<1.)||(q.y>2.5&&q.y<3.5&&q.x<6.)||(q.x>4.5&&q.x<6.&&q.y<3.5&&q.y>1.5)||(q.x>2.&&q.x<6.&&q.y>1.5&&q.y<2.5&&q.x>4.))?1.:0.; }
      vec2 e=fract(vec2(u*8.,v*6.)); float bev=.72+.28*step(e.y,.75)*step(.18,e.x); vec3 gold=mix(vec3(.45,.20,.03),C,.35+.55*noise(p*34.)+.2*sin(a*3.+t)); vec3 cc=z>.5?gold*bev:mix(mod(id,3.)<1.?vec3(.03,.42,.38):mod(id,3.)<2.?vec3(.55,.07,.04):A*1.2,A,.25); o=over(o,paint(cc,.97)); o+=lux(C,z*pow(max(0.,sin(w*2.-t*1.8+s)),12.)*.55); }
    float n=20., R=(1.02)*g*(.9+.1*W), u=abs(fract((a+t*.10)/(2.*PI)*n)-.5)*2., st=floor((1.-u)*4.)/4.; float v=(r-R)/.13; float in_=step(0.,v)*step(v,st); o=over(o,paint(mix(B*.8,C,1.-v),in_*.95)); o+=lux(mix(B,C,.5),exp(-max(d,0.)*5.)*(.55+k*1.3)+halo(r-R,.005)*.3*g+pow(afbm(a,6.,0.,r*4.-t),3.)*smoothstep(1.2*g*W,.3,r)*.9);`),
  // Zarpazos que rasgan la oscuridad y ojos en la maleza.
  bestiario: scene(/* glsl */ `
    float R=1.1*g*W; float bush=afbm(a,7.,0.,r*3.+sin(t*.6)*.1); o=paint(A*(.7+bush),smoothstep(R,R-.35,d)*.80);
    for(int h=0;h<3;h++){ float s=float(h), on=smoothstep(.10+s*.42,.22+s*.42,t), sg=mod(s,2.)<.5?1.:-1.; vec2 q=p*rot(sg*(.62+.2*s)); if(s>.5+W)continue; for(int i=0;i<4;i++){ float j=float(i)-1.5, x=q.x-j*.125-.05*sg*q.y*q.y*3.-.02*j*sin(q.y*2.), L=(.88-.10*abs(j))*(.75+.25*W), y=q.y; float top=mix(L,-L,on); float wd=.024*(1.-pow(abs(y)/L,2.))*step(top,y)*step(abs(y),L)*(1.+.35*noise(vec2(y*26.,j+s*8.))); float gash=smoothstep(wd,wd*.55,abs(x))*step(.0005,wd); float deep=smoothstep(wd*.5,0.,abs(x))*step(.0005,wd); float cool=.45+.55*exp(-max(t-.3-s*.42,0.)*.55); o=over(o,paint(mix(B,C,deep)*(.55+cool)*(.75+.5*fbm(vec2(x*50.,y*7.-t))),gash)); o+=lux(B,step(.0005,wd)*halo(max(abs(x)-wd,0.),.006)*.55*cool); } }
    vec2 lp=p*vec2(2.7,3.7)+vec2(.1,.6), id=floor(lp), e=h22(id+4.), u=(fract(lp)-.5-(e-.5)*.4)/vec2(2.7,3.7); float bl=step(.50,e.x)*smoothstep(.6,1.,g)*smoothstep(.06,.14,d)*smoothstep(-.2,.2,sin(t*.5+e.y*20.)); for(int i=-1;i<=1;i+=2){ vec2 z=(u-vec2(float(i)*.024,0.))*rot(float(i)*-.35); float ey=smoothstep(.002,-.002,abs(z.y)-.010*(1.-pow(z.x/.016,2.)))*step(abs(z.x),.016); o=over(o,paint(mix(C,B,abs(z.x)/.016)*1.25*(1.-smoothstep(.0032,.0016,abs(z.x)+abs(z.y)*.2)),ey*bl)); o+=lux(B,bl*halo(length(z),.006)*.16); }
    o+=lux(B,exp(-max(d,0.)*7.)*(.35+k));`),
  // Limo que rezuma, gotea y burbujea.
  plaga: scene(/* glsl */ `
    float f=0.; vec2 q=p; float w=fbm(p*3.+t*.15); float R=.16*g*W+.05*w; float dr=0.; for(int i=0;i<9;i++){ float s=float(i), x=(s/8.-.5)*(uHalf.x*2.4), L=(.18+.42*h1(s+2.))*g*W*(1.+.12*sin(t*.8+s*2.)), y0=-uHalf.y*.9; vec2 e=vec2(x+.02*sin(t+s),y0-L); dr+=.0016/(pow(seg(p,vec2(x,y0),e),2.)*1.0+.0006)*.55; dr+=.0010/(dot(p-e,p-e)+.0006)*.9; }
    float gal=exp(-max(d,0.)*(9./(.35+W*g)))*1.7+dr*.5+(w-.5)*.55; for(int i=0;i<14;i++){ float s=float(i), z=h1(s)*6.28, y=fract(t*(.10+.12*h1(s+5.))+h1(s+8.)); vec2 c=vec2(cos(z)*(uHalf.x+.12+.30*h1(s+1.)*W),-uHalf.y*.9+y*1.5*h1(s+3.)); gal+=.0009/(dot(p-c,p-c)+.0005)*g*(1.-y)*.9; }
    float in_=smoothstep(.62,.74,gal); vec2 dg=vec2(dFdx(gal),dFdy(gal))*uSize.y*.06; float sh=clamp(.45+dot(normalize(vec3(-dg,1.)),normalize(vec3(-.5,.7,.6)))*.6,0.,1.3); vec3 c=mix(A*1.6,B,sh)*(.7+.5*smoothstep(.6,2.,gal)); c+=C*pow(max(0.,dot(normalize(vec3(-dg,.8)),normalize(vec3(-.4,.7,.7)))),22.)*1.2; for(int j=0;j<2;j++){ vec2 bq=p*(8.+float(j)*9.)+vec2(sin(t*.4)*.2,-t*(.25+.2*float(j))); bq.x+=.5*mod(floor(bq.y),2.); vec2 bi=floor(bq), be=h22(bi); float br=.10+.26*be.x; vec2 bp=fract(bq)-.5-(h22(bi+7.)-.5)*(1.-2.*br); float bl=length(bp); float inb=smoothstep(br,br-.05,bl)*step(.35,be.y); c=mix(c,mix(B*1.25,A*1.8,smoothstep(-.7,.7,(bp.x*.5-bp.y)/br)),inb*.75); c+=C*inb*(smoothstep(br-.09,br-.01,bl)*.55*smoothstep(-.2,.9,-bp.y/br)+smoothstep(.30,.0,length(bp/br-vec2(-.35,.42)))*1.3); } o=paint(c,in_*.97); o+=lux(B,smoothstep(.15,.65,gal)*(1.-in_)*.55);
    float mi=fbm(p*2.2+vec2(t*.1,-t*.16)); o+=lux(mix(A,B,.6),smoothstep(.45,.9,mi)*smoothstep(1.1*g*W,.1,d)*.55);`),
  // Dos olas que se levantan a los lados, con cáusticas y espuma.
  marea: scene(/* glsl */ `
    float sc=smoothstep(1.35*g*W,.2,r); vec2 cq=p*7.; float ca=0.; for(int i=0;i<3;i++){ cq+=vec2(sin(cq.y*1.1+t*1.1+float(i)),cos(cq.x*1.2-t*.9))*.55; ca+=pow(1.-abs(sin(cq.x+cq.y*.6)*cos(cq.y*.8)),7.); } o=paint(mix(A,B*.55,.4+p.y*.3),sc*.86); o+=lux(mix(B,C,.6),ca*.30*sc);
    for(int i=0;i<4;i++){ float s=float(i), y0=-.60+s*-.035+(.62-.13*s)*g*W*.72, ax=abs(p.x), cr=y0*.55-.42+.75*pow(min(ax/.95,1.9),1.6)*g*W*(1.-.13*s)+.030*sin(p.x*(7.+s*2.)+t*(1.5+s*.3)*(mod(s,2.)<.5?1.:-1.)+s*2.)+.012*sin(p.x*19.-t*2.4+s); float x=p.y-cr; float in_=smoothstep(.003,-.003,x); float fo=smoothstep(-.055-.05*fbm(vec2(p.x*9.+t*.6,s)),-.0,x+fbm(p*17.+vec2(t*.9*(mod(s,2.)<.5?1.:-1.),0.))*.05); vec3 c=mix(A*1.2,B,.20+.18*s+.55*exp(x*5.)); c+=C*.18*pow(abs(sin(p.x*30.+x*46.+fbm(p*8.)*7.)),9.)*exp(x*4.); c=mix(c,C,fo*.92); o=over(o,paint(c,in_*.94)); o+=lux(C,line(x,.006)*.35); }
    o+=lux(mix(B,C,.4),exp(-max(d,0.)*6.)*(.35+k));`),
  // Engranajes al rojo que encajan y giran.
  forja: scene(/* glsl */ `
    o=paint(A,smoothstep(1.3*g*W,.3,r)*.85); for(int i=0;i<8;i++){ float s=float(i); vec2 c=i==0?vec2(0.):vec2(cos(s*.898+.45),sin(s*.898+.45)*.86)*(.70+.16*h1(s)); float Rg=i==0?.52:.16+.10*h1(s+3.); c*=mix(.4,1.,g); Rg*=smoothstep(s*.05,.45+s*.05,g)*(.9+.1*W); vec2 q=p-c; float n=floor(Rg*78.), dir=mod(s,2.)<.5?1.:-1., sp=(i==0?.12:.12*.52/max(Rg,.05))*dir; float w=atan(q.y,q.x)+t*sp+s, l=length(q); float th=smoothstep(-.35,.35,cos(w*n))*.026; float ex=l-(Rg-.026+th), hol=Rg*.66-l, arms=abs(sin(w*2.5))*l-Rg*.10; float dsk=max(ex,min(hol,arms)); dsk=min(dsk,l-Rg*.24); dsk=max(dsk,Rg*.09-l); float in_=smoothstep(.002,-.002,dsk); float hot=smoothstep(-.02,0.,ex)*.9+.35*smoothstep(.55,.8,fbm(q*9.+s)); hot*=.55+.45*sin(t*1.4+s*2.)*.5+.3; vec3 m=mix(vec3(.10,.085,.08),vec3(.46,.38,.32),.5+.5*sin(w*3.+l*60.)*.25+noise(q*80.)*.25-.1); m=mix(m,mix(B,C,hot),clamp(hot,0.,.92)); m+=C*line(dsk+.004,.003)*.35; o=over(o,vec4(vec3(0.),smoothstep(.035,-.01,dsk)*.5)); o=over(o,paint(m,in_)); }
    float f=fbm(vec2(p.x*6.,p.y*3.-t*1.6)); o+=lux(mix(B,C,.35),smoothstep(.5,.95,f*1.3-max(d,0.)*2.2/W+k*.6)*1.1*g+exp(-max(d,0.)*7.)*(.3+k));`),
  // Fuegos y petardos goblin estallando por turnos.
  goblins: scene(/* glsl */ `
    float sm=fbm(p*3.+vec2(t*.12,-t*.1)); o=paint(mix(A,vec3(.20,.22,.10),sm),smoothstep(1.2*g*W,.2,d)*smoothstep(.35,.7,sm+.1)*.8);
    for(int i=0;i<9;i++){ float s=float(i), pe=1.7+.8*h1(s), ti=t/pe+h1(s+2.), id=floor(ti), f=fract(ti); vec2 e=h22(vec2(id,s*3.)); if(s>3.+W*4.)continue; float z=e.x*6.28; vec2 c=vec2(cos(z)*(uHalf.x+.10+.45*e.y),sin(z)*(uHalf.y*.7+.15*e.y)); vec2 q=p-c; float l=length(q), w=atan(q.y,q.x), R=(1.-exp(-f*5.))*(.20+.20*h1(id+s))*W; float hu=h1(id*2.+s); vec3 co=hu<.3?B:hu<.55?vec3(1.,.48,.08):hu<.78?C:vec3(.55,.2,1.); float fade=pow(1.-f,1.2)*1.5*step(.05,t); 
      for(int j=0;j<2;j++){ float jj=float(j), n=18.-jj*6., u=w/(2.*PI)*n+jj*.5; float cid=floor(u); float rr=R*(1.-jj*.4)*(.85+.3*h1(cid+id)); vec2 dp=vec2((fract(u)-.5)*2.*PI*l/n,l-rr); o+=lux(co,fade*(.0026/(length(dp)+.0018))*1.3); o+=lux(co,fade*smoothstep(.006,.0,abs(dp.x))*smoothstep(rr*.25,rr,l)*step(l,rr)*.45); } float star=.5+.5*cos(w*9.); o=over(o,paint(mix(vec3(1.,.42,.05),C,smoothstep(.075,.02,l)),smoothstep(.0,-.004,l-(.05+.045*star)*smoothstep(0.,.05,f)*W)*smoothstep(.20,.12,f)*step(.05,t))); }
    float f=fbm(vec2(p.x*8.,p.y*3.4-t*2.3)), f2=fbm(vec2(p.x*15.+4.,p.y*6.-t*3.4)); float fl=smoothstep(.38,1.05,f*1.15+f2*.45-max(d,0.)*(3.4-W)+k*.7); o+=lux(mix(vec3(.10,.42,.02),mix(B,C,smoothstep(.55,1.,fl)),smoothstep(.08,.55,fl)),fl*1.15*g); o+=lux(vec3(1.,.45,.06),pow(max(0.,f2-.42)*2.4,2.)*exp(-max(d,0.)*5.)*g);`),
  // Aspa de Borgoña ondeando entre humo de pólvora y fogonazos.
  tercios: scene(/* glsl */ `
    vec2 q=p; q.y+=.022*sin(p.x*5.+t*1.7)+.012*sin(p.x*11.-t*2.3); float fold=.78+.28*sin(p.x*5.+t*1.7+1.2)+.10*sin(p.x*13.-t*2.); float ex=max(abs(q.x)-.98*g*W,abs(q.y)-.66*g); ex+=.05*(noise(vec2(q.y*22.,3.))-.4)*step(.5,abs(q.x)); float cloth=smoothstep(.006,-.004,ex); float x=1.; for(int i=-1;i<=1;i+=2){ vec2 u=q*rot(float(i)*.60); float kn=.018*abs(fract(u.x*9.)-.5)*2.; float c2=abs(u.y)-.036-kn*.7; c2=min(c2,seg(vec2(mod(u.x,.111)-.055,abs(u.y)),vec2(0.,.03),vec2(float(i)*.03,.085))-.011); x=min(x,c2); } vec3 li=mix(vec3(.74,.60,.38),vec3(.93,.84,.64),fbm(q*8.)); li=mix(li,B*.95,smoothstep(.004,-.003,x)); li*=fold*(.93+.14*(noise(q*vec2(420.,40.))-.5)+.14*(noise(q*vec2(40.,420.))-.5)); o=paint(li*.82,cloth);
    float s0=fbm(p*2.4+vec2(-t*.22,-t*.06)), s1=fbm(p*4.8+vec2(t*.3,-t*.1)); float sm=smoothstep(.45,.85,s0*.7+s1*.5+smoothstep(-.1,-.7,p.y)*.35+k*.3); o=over(o,paint(mix(A*1.6,vec3(.72,.66,.60),s1*1.1),sm*.62*g));
    for(int i=0;i<6;i++){ float s=float(i), pe=2.1+h1(s), ti=t/pe+h1(s+4.)*.6, f=fract(ti), sd=mod(s,2.)<.5?-1.:1.; vec2 c=vec2(sd*(uHalf.x+.16+.42*h1(floor(ti)+s)),-.12-.30*h1(floor(ti)*2.+s)); float l=length((p-c)*vec2(.75,1.)); o+=lux(mix(vec3(1.,.42,.08),C,exp(-f*14.)),exp(-f*11.)*(.035/(l+.02))*1.5*step(.1,t)); } o+=lux(C,exp(-max(d,0.)*7.)*(.35+k));`),
  // Aurora boreal y cuerdas de kantele que vibran.
  kalevala: scene(/* glsl */ `
    o=paint(A*.8,smoothstep(1.4*g*W,.3,r)*.86); for(int i=0;i<5;i++){ float s=float(i), y0=-.22+s*.16+.13*sin(p.x*1.7+t*.23+s*1.4)+.08*fbm(vec2(p.x*2.2+s*4.,t*.2)); float y=p.y-y0, st=.45+.55*fbm(vec2(p.x*16.+s*30.+fbm(vec2(p.x*3.,t*.3))*4.,t*.35)); float cu=smoothstep(-.012,.015,y)*exp(-max(y,0.)*(4.6-W))*st*g; vec3 c=mix(B,mix(vec3(.20,.45,1.),vec3(.75,.25,.95),fract(s*.4)),clamp(y*2.1,0.,1.)); o+=lux(c,cu*1.05); o+=lux(C,line(y,.004)*.18*st*g); }
    for(int i=0;i<7;i++){ float s=float(i), z=-.27+s*.09; vec2 q=p*rot(-.12); float pl=exp(-mod(t*.8+h1(s)*4.,4.)*1.4); float y=q.y-z*1.35-.016*pl*sin(q.x*(14.+s*3.))*sin(t*(24.+s*3.)); o+=lux(C,(line(y,.0022)*.7+halo(y,.002)*.45*pl)*smoothstep(1.1*g*W,.4,abs(q.x))); }
    float R=.60*g, n=24., w=a-t*.07, id=floor(w/(2.*PI)*n); vec2 u=vec2((fract(w/(2.*PI)*n)-.5)*2.*PI*R/n,r-R); float e=h1(id), b=seg(u,vec2(0.,-.02),vec2(0.,.02)); b=min(b,seg(u,vec2(0.,.02-.02*step(.5,e)),vec2(.014*(e>.3?1.:-1.),.008-.02*step(.5,e)))); b=min(b,e>.6?seg(u,vec2(0.,-.02),vec2(-.012,-.006)):seg(u,vec2(0.,0.),vec2(.012,-.012))); float on=.35+.65*smoothstep(.2,1.,sin(t*1.7-id*.6)); o+=lux(C,(smoothstep(.0035,.001,b)*1.2+halo(b,.002)*.3)*on*g);
    vec2 sp=p*24.; o+=lux(C,smoothstep(.08,0.,length(fract(sp)-h22(floor(sp))))*step(.86,h2(floor(sp)))*(.5+.5*sin(t*3.+h2(floor(sp))*40.))*g); o+=lux(B,exp(-max(d,0.)*6.)*(.3+k));`),
  // El suelo se parte en losas y salta.
  orcos: scene(/* glsl */ `
    float R=g*.72*W; vec2 q=p*3.4; vec3 v=cells(q); float lift=(.5+.5*v.z)*smoothstep(R,0.,d)*(.6+k*1.6); q=p*3.4*(1.-lift*.06)+lift*vec2(0.,.12); v=cells(q); float dd=d; float m=smoothstep(R+.02,R-.10,dd+(v.z-.5)*.28); float gap=.05+.10*smoothstep(R,0.,dd); float slab=smoothstep(gap,gap+.03,v.y); float tilt=.55+.75*fract(v.z*7.)+.25*sin(v.z*50.+p.x*6.); vec3 st=mix(vec3(.10,.065,.05),vec3(.40,.27,.20),fbm(q*3.+v.z*9.))*tilt; st*=.8+.35*noise(q*26.); st+=vec3(.45,.30,.20)*smoothstep(gap+.10,gap+.03,v.y)*.45*step(gap,v.y); vec3 fire=mix(B,C,smoothstep(gap,0.,v.y)*(.5+.5*sin(t*3.+v.z*9.))); o=paint(mix(fire*1.1,st,slab),m*.97); o+=lux(B,(1.-slab)*m*.35);
    float w=a/(2.*PI)*16.+fbm(p*4.)*2.2; float jag=abs(fract(w)-.5+(noise(vec2(d*26.,floor(w)))-.5)*.35); float cr=smoothstep(.05*smoothstep(R*1.7,R*.5,d),0.,jag)*step(R*.7,d)*step(d,R*1.7); o=over(o,paint(A*.4,cr*.95)); o+=lux(B,cr*.5);
    float du=fbm(p*3.+normalize(p+.001)*-t*.4); o=over(o,paint(vec3(.34,.22,.15)*(.6+du),smoothstep(.5,.85,du+k*.35)*smoothstep(1.2*g*W,.2,d)*.62)); o+=lux(mix(B,C,.3),exp(-max(d,0.)*7.)*(.35+k));`),
  // Timón fantasma entre bancos de niebla y mar.
  corsarios: scene(/* glsl */ `
    float f0=fbm(p*vec2(1.7,3.4)+vec2(t*.16,0.)), f1=fbm(p*vec2(2.6,5.2)-vec2(t*.22,.6)); float R=1.3*g*W; o=paint(mix(A,B*.45,f0),smoothstep(R,R-.6,d)*.88);
    float w=a+.55*sin(t*.33)+(1.-g)*4., RR=.66*g*(.92+.08*W), l=r; float rim=min(abs(l-RR)-.030,abs(l-RR*.60)-.016); float n=8., u=(fract(w/(2.*PI)*n)-.5)*2.*PI/n; vec2 q=vec2(l*cos(u),l*sin(u)); float sp=max(abs(q.y)-.012-.008*abs(sin(q.x*28.)),l-RR); float han=max(abs(q.y)-(.014+.010*sin(clamp((q.x-RR)/.17,0.,1.)*PI)),abs(q.x-RR-.085)-.085); float wh=min(min(rim,sp),han); float gr=noise(vec2(w*40.,l*8.))*.4+noise(vec2(l*90.,w*6.))*.35; vec3 wd=mix(vec3(.10,.065,.035),vec3(.50,.34,.18),gr+.18*sin(l*70.)); wd=mix(wd,vec3(.78,.60,.25),smoothstep(.003,0.,min(abs(abs(l-RR)-.026)-.003,length(vec2(l-RR,l*u))-.013))); o=over(o,vec4(vec3(0.),smoothstep(.03,0.,wh)*.45)); o=over(o,paint(wd*(.65+.45*sin(a+1.)),smoothstep(.002,-.002,wh)*smoothstep(0.,.3,g))); o+=lux(B,halo(max(wh,0.),.007)*.34*g);
    o=over(o,paint(mix(B*.55,C*.82,f1),smoothstep(.42,.80,f1+smoothstep(.1,-.6,p.y)*.30)*.78*g)); for(int i=0;i<3;i++){ float s=float(i), y=p.y+.36+s*.055-.018*sin(p.x*(9.-s*2.)+t*(1.2+s*.3))-.01*sin(p.x*21.-t*1.7+s); o=over(o,paint(mix(A*.7,B*.6,.25*s+exp(y*22.)*.7),smoothstep(.003,-.003,y)*.90*g)); o+=lux(C,line(y,.003)*.35*g); }
    for(int i=0;i<4;i++){ float s=float(i); vec2 c=vec2((h1(s)-.5)*1.9,.10+.32*h1(s+3.))+vec2(sin(t*.4+s*2.),cos(t*.5+s))*.05; float l2=length(p-c); o+=lux(mix(B,C,.6),(.007/(l2+.004))*.55*g*(.75+.25*sin(t*3.+s*5.))); } o+=lux(B,exp(-max(d,0.)*6.)*(.35+k));`),
  // Red de micelio por la que viaja la luz, con setas.
  hongos: scene(/* glsl */ `
    float R=g*.95*W; o=paint(A,smoothstep(R,R-.4,d)*.86); for(int i=0;i<3;i++){ float s=float(i), z=4.+s*4.; vec2 q=p*z+s*7.+fbm(p*5.+s)*.8; vec3 v=cells(q); float th=.075-.012*s; float e=smoothstep(th,0.,v.y)*smoothstep(R,R-.2,d+(v.z-.5)*.1); float pu=smoothstep(.75,1.,sin(r*20.-t*3.2+s*2.+v.z*2.)); o+=lux(mix(B,C,.35+.65*pu),e*(.32+1.25*pu)*(.9-.22*s)); o+=lux(C,smoothstep(.09,.0,v.x)*pu*.55*smoothstep(R,R-.3,d)); }
    for(int i=0;i<13;i++){ float s=float(i), sd=mod(s,2.)<.5?-1.:1., x=sd*(uHalf.x+.02+.62*h1(s*3.1)*W), hh=(.13+.24*h1(s+2.))*smoothstep(.15+.5*h1(s+7.),1.,g)*(.8+.2*W), cr=hh*(.40+.25*h1(s+5.)); vec2 q=p-vec2(x,-.52); q.x-=.012*sin(t*.9+s)*q.y/.3; float stm=max(abs(q.x)-cr*.16*(1.2-.4*q.y/max(hh,.01)),max(q.y-hh,-q.y-.2)); vec2 u=q-vec2(0.,hh); float cap=max(length(u*vec2(1.,1.25))-cr,-u.y-.012+.012*cos(u.x/cr*3.)); vec3 cc=mod(s,3.)<1.?vec3(.08,.62,.68):B; o=over(o,paint(mix(vec3(.30,.22,.36),vec3(.82,.76,.86),.5+q.x/cr*2.),smoothstep(.002,-.002,stm)*step(.01,hh))); vec3 co=mix(cc*.30,mix(cc,C,.45),smoothstep(-cr*.3,cr*.95,u.y+u.x*.35)); vec2 dq=u/cr*4.5; co=mix(co,C,smoothstep(.28,.2,length(fract(dq)-.5))*step(.45,h2(floor(dq)+s))*.75); o=over(o,paint(co,smoothstep(.002,-.002,cap)*step(.01,hh))); o+=lux(C,exp(-abs(u.y+.012)*75.)*step(abs(u.x),cr*.95)*step(u.y,.0)*.75*g*step(.01,hh)); o+=lux(cc,halo(max(cap,0.),.007)*.22*g); }
    o+=lux(mix(B,C,.4),exp(-max(d,0.)*6.)*(.35+k));`),
  // Portón de piedra que se abre en marcos con runas.
  enanos: scene(/* glsl */ `
    for(int i=0;i<5;i++){ float s=4.-float(i), on=smoothstep(s*.11,.50+s*.10,g), th=.115; float R=(.045+s*th)*on; vec2 hf=uHalf+R; float b=box(p,hf), ins=-b; if(b>th||b<0.){ continue; } bool vert=abs(p.x)-uHalf.x>abs(p.y)-uHalf.y; float al=vert?p.y:p.x, L=.155, ofs=mod(s,2.)*.5; float u=al/L+ofs, id=floor(u)+s*31.+(vert?100.:0.)+(vert?sign(p.x):sign(p.y))*7.; float fx1=(fract(u)-.5)*L, fy=b-th*.5; float e=h1(id); float bl=box(vec2(fx1,fy),vec2(L*.5-.006,th*.5-.006))+.004*noise(p*60.); float in_=smoothstep(.002,-.002,bl); vec3 st=mix(vec3(.13,.11,.10),vec3(.44,.38,.33),.25+.45*fbm(p*11.+e*9.)+.25*e); float ed=smoothstep(-.012,-.002,bl); st*=1.+ed*(p.y>0.?(fy>0.?.55:-.4):(fy>0.?-.4:.5)); vec2 q=vec2(fx1,fy); float ru=min(seg(q,vec2(-.018,-.028),vec2(-.018,.028)),e<.33?min(seg(q,vec2(-.018,.028),vec2(.018,.0)),seg(q,vec2(.018,.0),vec2(-.018,-.01))):e<.66?min(seg(q,vec2(-.018,.0),vec2(.018,.026)),seg(q,vec2(-.018,.0),vec2(.018,-.026))):min(seg(q,vec2(.018,-.028),vec2(.018,.028)),seg(q,vec2(-.018,.01),vec2(.018,-.01)))); float li=smoothstep(.05,.9,sin(t*1.5-s*.9-u*.35))*.8+.35+k; o=over(o,paint(mix(vec3(.02),st,in_),.98*step(.01,on))); o+=lux(mix(B,C,.45),(smoothstep(.0055,.002,ru)*1.35+halo(ru,.003)*.34)*li*in_*on); }
    float gl=fbm(p*5.-vec2(0.,t*.4)); o+=lux(B,exp(-max(d,0.)*12.)*(.8+k*1.4)); o+=lux(mix(B,C,.4),pow(gl,3.)*smoothstep(1.2*g*W,.3,r)*.7);`),
  // Hierba alta que se dobla al galope y flechas que cruzan.
  centauros: scene(/* glsl */ `
    float R=1.3*g*W; float du=fbm(p*vec2(1.6,4.)+vec2(-t*.75,0.)); o=paint(mix(A,B*.75,du+p.y*.35),smoothstep(R,R-.6,d)*.80); o+=lux(mix(B,C,.4),smoothstep(.60,.85,fbm(p*vec2(1.2,16.)+vec2(-t*1.7,0.)))*.5*smoothstep(R,.2,d));
    float su=length(p-vec2(.52,.22)); o+=lux(C,(.05/(su+.05))*.8*g);
    for(int i=0;i<8;i++){ float s=float(i), pe=1.25+.8*h1(s), ti=t/pe+h1(s+3.), f=fract(ti), id=floor(ti); vec2 c=vec2(-1.15+2.5*f,-.10+.55*h1(id+s*3.)+.32*f*(1.-f)-.12*f); float sl=.32*(1.-2.*f)-.12; vec2 q=(p-c)*rot(atan(sl,2.5)); float sh=seg(q,vec2(-.10,0.),vec2(0.))-.0022; float hd=max(abs(q.y)-(.018-q.x)*.42,max(-q.x-.004,q.x-.018)); float fe=max(abs(abs(q.y)-.006)-.004,abs(q.x+.09)-.016); o+=lux(C,exp(-abs(q.y)*200.)*smoothstep(-.65,-.05,q.x)*step(q.x,-.02)*.55*g); o=over(o,paint(vec3(.96,.86,.62),smoothstep(.002,0.,min(sh,min(hd,fe)))*g)); }
    for(int i=0;i<6;i++){ float s=float(i), z=16.+s*7., gu=.6+.4*sin(p.x*2.2-t*2.6+s*.4); float base=-.56+(5.-s)*.055; float hh0=(.34-.030*s)*g*(.75+.25*W); float yy=(p.y-base)/hh0; float bend=pow(max(yy,0.),1.7)*(.055+.095*gu); float u=(p.x-bend)*z+s*3.7, id=floor(u); float e=h1(id+s*90.), hh=.55+.45*e; float wd=.46*(1.-clamp(yy/hh,0.,1.)); float bl=smoothstep(0.,.10,wd-abs(fract(u)-.5))*step(yy,hh); vec3 c=mix(A*1.3,mix(B,C,.30+.4*e),clamp(yy/hh,0.,1.)*(.55+.45*gu)); c*=.55+.09*s; o=over(o,paint(c,bl)); if(yy<0.)o=over(o,paint(A*.9,1.)); }
    o+=lux(C,exp(-max(d,0.)*6.)*(.3+k));`),
  // Laberinto que se traza y fuego que lo recorre.
  minotauros: scene(/* glsl */ `
    float R=g*1.05*W; float z=11.; vec2 q=p*z+.5, id=floor(q), f=fract(q)-.5; float e=h2(id); float w=1.; bool ho=e<.5; w=min(w,ho?abs(f.y+.5):abs(f.x+.5)); float e1=h2(id+vec2(0.,1.)), e2=h2(id+vec2(1.,0.)); if(e1<.5)w=min(w,abs(f.y-.5)); if(e2>=.5)w=min(w,abs(f.x-.5)); w=min(w,length(abs(f)-.5)); float in_=smoothstep(R+.02,R-.10,d+(h2(id+5.)-.5)*.22); float wall=smoothstep(.19,.165,w), top=smoothstep(.15,.12,w); vec3 st=mix(vec3(.22,.12,.07),vec3(.66,.44,.28),fbm(p*13.)*.8+.25*h2(id)); vec3 fl=mix(vec3(.035,.018,.012),vec3(.10,.055,.035),noise(p*40.)); 
      vec2 qs=q+vec2(-.12,.16), is=floor(qs), fs=fract(qs)-.5; float ws=1.; ws=min(ws,h2(is)<.5?abs(fs.y+.5):abs(fs.x+.5)); if(h2(is+vec2(0.,1.))<.5)ws=min(ws,abs(fs.y-.5)); if(h2(is+vec2(1.,0.))>=.5)ws=min(ws,abs(fs.x-.5)); fl*=1.-.7*smoothstep(.20,.12,ws);
      float md=abs(id.x)+abs(id.y); float wave=smoothstep(.35,1.,sin(md*.55-t*2.3+h2(id)*1.2)); float fi=fbm(vec2(q.x*1.5,q.y*1.5-t*2.)); vec3 fc=mix(B,C,smoothstep(.45,.75,fi))*wave*(.5+fi)*1.45; vec3 c=mix(fl+fc*(1.-wall),mix(st*.42,st,top),wall); c+=B*wave*wall*.35; o=paint(c,in_*.97);
      o+=lux(mix(B,C,.3),halo(d-R,.02)*(1.-g)+exp(-max(d,0.)*7.)*(.4+k)); `),
  // Ámbar con un gran amonites y huesos dentro.
  colosos: scene(/* glsl */ `
    float R=g*.98*W; float n=fbm(p*2.4+fbm(p*3.)*1.3); float m=smoothstep(R,R-.12,d+(n-.5)*.35); vec3 am=mix(A*1.4,B,smoothstep(.2,.75,n)); am=mix(am,C,pow(smoothstep(.45,.9,n+.18*sin(t*.5+p.x*3.)),2.)*.75); vec3 v=cells(p*7.+n*2.); am+=C*smoothstep(.13,.10,v.x)*step(.72,v.z)*.45; am+=C*line(v.y,.035)*.14; o=paint(am*.88,m*.94);
    float lr=log(max(r,.02)/.74)/.205, sp=(a-t*.05)/(2.*PI)-lr/ (2.*PI)*1.0; float arm=fract(lr/(2.*PI)*1.55+(a+t*.05)/(2.*PI)); float in_=smoothstep(.84*g,.80*g,r); float tube=sin(arm*PI); float cham=pow(abs(sin((a+t*.05)*11.+arm*2.6+2.*sin(arm*6.28)*.35)),.5); vec3 sh=mix(vec3(.28,.15,.06),vec3(.93,.80,.57),pow(tube,.65)*(.42+.58*cham)); sh*=.80+.35*noise(vec2(a*20.,r*50.)); sh=mix(sh,C,.12+.10*sin(a*2.+t)); sh*=smoothstep(0.,.10,arm)*smoothstep(1.,.93,arm)*.6+.4; o=over(o,paint(sh*.90,in_)); o+=lux(C,halo(r-.82*g,.006)*.30*g);
    for(int i=0;i<10;i++){ float s=float(i), sd=mod(s,2.)<.5?-1.:1., yy=-.40+floor(s/2.)*.20; vec2 q=vec2(p.x*sd,p.y-yy); float gx=(.80+.10*sin(s*3.))*g; float cx=q.x-.66, ar=abs(length(q-vec2(.60,.10-.17))-.30); float th=.020*smoothstep(1.02,.60,q.x); float rb=max(ar-th,-(q.x-.62)); rb=max(rb,-(q.y+.02)); if(gx<.5)continue; o=over(o,paint(mix(vec3(.45,.33,.20),vec3(.97,.90,.73),smoothstep(th,0.,ar)),smoothstep(.003,-.002,rb)*smoothstep(.55,1.,g))); }
    o+=lux(mix(B,C,.4),exp(-max(d,0.)*6.)*(.4+k)+halo(d+(n-.5)*.35-R,.010)*(1.-g)*1.2);`),
  // Dos alas de luz y un sol que se abre tras la carta.
  alba: scene(/* glsl */ `
    float su=r; float co=afbm(a,3.,0.,r*3.-t*.35); o=paint(mix(A,B,.35),smoothstep(1.2*g*W,.1,d)*.70); o+=lux(B,smoothstep(1.1*g*W,.25,su)*(.35+.35*co)); o+=lux(C,halo(su-.62*g,.006)*.65*g+halo(su-.66*g,.002)*.4*g);
    vec2 q=vec2(abs(p.x),p.y+.10); float op=smoothstep(.05,1.,g)*(1.+.025*sin(t*1.3)); for(int l=0;l<3;l++){ float s=float(l); vec2 u=q-vec2(uHalf.x*.70,-.02); float w=atan(u.y,u.x), rr=length(u); float n=9.+s*3., a0=-.50+s*.05, a1=mix(-.40,1.30,op); float f=(w-a0)/(a1-a0); if(f<0.||f>1.)continue; float id=floor(f*n), ff=fract(f*n)-.5; float len=(.98-s*.27)*(.52+.48*sin((id+.5)/n*2.2+.35))*op*(.72+.28*W); float x=rr/len; float half_=.5*(1.-pow(clamp((x-.72)/.28,0.,1.),2.)); float in_=step(x,1.)*smoothstep(half_,half_-.10,abs(ff)); float sha=.62+.38*smoothstep(-.5,.45,ff); vec3 c=mix(B*1.05,mix(vec3(1.,.90,.70),C,.6),smoothstep(.25,.85,x))*(.35+.75*sha); c*=1.-.30*smoothstep(.04,.0,abs(ff)); c*=.95+.05*sin(x*46.+abs(ff)*22.); c=mix(c,B*.55,.55*smoothstep(.42,.05,x)); o=over(o,paint(c,in_*.98)); o+=lux(C,in_*smoothstep(.10,.0,1.-x)*.35); }
    o+=lux(C,exp(-max(d,0.)*5.)*(.55+k*1.3)+pow(max(0.,1.-abs(p.x)*9.),2.)*smoothstep(-.1,.7,p.y)*.35*g);`),
  // Cadenas que cruzan la pantalla, se tensan y se rompen.
  grillete: scene(/* glsl */ `
    float s0=fbm(p*2.6+vec2(t*.10,-t*.16)); float R=1.3*g*W; o=paint(mix(A,B*.38,smoothstep(.45,.85,s0)),smoothstep(R,R-.5,d)*.90); o+=lux(B,smoothstep(.55,.9,s0)*.45*smoothstep(R,.0,d));
    for(int i=0;i<7;i++){ float s=float(i); if(s>3.+W*2.6)continue; float z=.35+s*.93+.3*h1(s+4.), of=(h1(s+1.)-.5)*.55; vec2 q=p*rot(z); q.y-=of; float snap=smoothstep(1.6+s*.35,1.9+s*.35,t)*step(3.,s+W); float ten=exp(-t*2.6)*.05*sin(t*38.+s)*sin(q.x*3.); q.y+=ten+snap*(q.x>0.?1.:-1.)*pow(abs(q.x)+.02,.6)*.10*sin(t*1.1+s); float gapx=snap*.13*(1.+.2*sin(t+s)); float x=q.x+(q.x>0.?-gapx:gapx)*1.; float cut=step(gapx,abs(q.x)); float L=.082; x+=t*.012*(mod(s,2.)<.5?1.:-1.); float u=x/L, id=floor(u); vec2 f=vec2((fract(u)-.5)*L,q.y); float a1=abs(box(f,vec2(.022,.0))-.022)-.0088; vec2 f2=vec2((fract(u+.5)-.5)*L,q.y); float a2=box(f2,vec2(.036,.0052))-.0042; float reach=step(abs(q.x),1.5*g); float i1=smoothstep(.002,-.002,a1), i2=smoothstep(.002,-.002,a2); vec3 me=mix(vec3(.12,.13,.15),vec3(.74,.79,.84),.30+.55*smoothstep(-.03,.03,q.y+f.x*.3)+.25*noise(q*70.)); me=mix(me,vec3(.36,.15,.08),smoothstep(.5,.75,fbm(q*9.+s))*.75); me*=.55+.45*smoothstep(0.,-.006,a1); vec3 m2=mix(vec3(.10,.11,.13),vec3(.88,.92,.95),smoothstep(.007,-.004,abs(q.y-.002)))*.8; o=over(o,vec4(vec3(0.),smoothstep(.028,0.,min(a1,a2))*.55*cut*reach)); o=over(o,paint(me,i1*cut*reach)); o=over(o,paint(m2,i2*cut*reach)); o+=lux(mix(B,C,.35),snap*halo(length(vec2(abs(q.x)-gapx,q.y)),.006)*exp(-max(t-1.75-s*.35,0.)*2.)*2.2); }
    o+=lux(B,exp(-max(d,0.)*6.)*(.5+k*1.2));`),

  genios: scene(/* glsl */ `
    for(int i=0;i<4;i++){ float s=float(i), R=(.50+s*.135)*g*(.85+.15*W), w=a+t*(mod(s,2.)<.5?.16:-.11)*(1.+s*.2); float n=24.+s*12.;
      float ring=line(r-R,.0035)+line(r-R-.042,.002); float c=fract(w/(2.*PI)*n), id=floor(w/(2.*PI)*n);
      vec2 q=vec2((c-.5)*2.*PI*R/n,r-R-.021); float b=1.; for(int j=0;j<3;j++){ vec2 u=(h22(vec2(id+s*40.,float(j)))-.5)*vec2(.026,.03), z=(h22(vec2(id+s*40.+9.,float(j)))-.5)*vec2(.026,.03); b=min(b,seg(q,u,z)); }
      float on=.35+.65*smoothstep(.4,1.,sin(t*1.6-id*.35+s)); o+=lux(mix(B,C,on),(ring*.9+smoothstep(.0045,.0015,b)*on*1.3+halo(r-R-.02,.006)*.35)*step(s*.12,g)); }
    vec2 hx=p*rot(t*.05); float tri=1.; for(int i=0;i<6;i++){ float z=float(i)*PI/3.; vec2 u=vec2(cos(z),sin(z))*.77*g, v=vec2(cos(z+2.*PI/3.),sin(z+2.*PI/3.))*.77*g; tri=min(tri,seg(hx,u,v)); } o+=lux(B,line(tri,.003)*.7+halo(tri,.004)*.25);
    for(int i=0;i<3;i++){ float s=float(i), z=h1(floor(t*7.+s*3.3)+s)*6.28; vec2 q=p*rot(-z); float y=q.y-(fbm(vec2(q.x*9.,t*9.+s*7.))-.5)*.13; o+=lux(C,halo(y,.0022)*smoothstep(0.,.05,q.x)*smoothstep(.95*g*W,.3,q.x)*step(.35,h1(floor(t*7.)+s*5.))*.9); }
    o+=lux(B,exp(-max(d,0.)*5.)*(.35+k));`),
  licantropos: scene(/* glsl */ `
    float R=g*.75*W; vec2 q=p*2.6; q+=vec2(fbm(q+t*.22),fbm(q.yx-t*.18))*1.3; float s=fbm(q*1.5-normalize(p+.001)*t*.35), m=smoothstep(.25,.75,s+smoothstep(R,0.,d)*.75-.28);
    o=paint(mix(A*.6,B*.55,smoothstep(.45,.85,s)),m*.96*smoothstep(R+.25,R-.15,d)); o+=lux(B,pow(1.-abs(s-.5)*2.,9.)*.55*smoothstep(R,0.,d));
    vec2 lp=p*vec2(3.4,4.2)+vec2(.3,.1), id=floor(lp), e=h22(id), u=(fract(lp)-.5-(e-.5)*.4)/vec2(3.4,4.2); float bl=smoothstep(.0,.25,sin(t*.7+e.x*30.)+.25)*step(.36,e.y)*smoothstep(.6,1.,g)*smoothstep(R,R-.2,length(p)-.4)*smoothstep(.02,.06,d);
    float open=.017*bl*(1.-smoothstep(.96,1.,sin(t*2.3+e.y*40.))); for(int i=-1;i<=1;i+=2){ vec2 z=u-vec2(float(i)*.030,0.); z*=rot(float(i)*.28); float lid=abs(z.y)-open*(1.-pow(abs(z.x)/.024,2.)); float ey=smoothstep(.002,-.003,lid)*step(abs(z.x),.024)*step(.002,open); float pu=smoothstep(.0035,.0018,abs(z.x)+abs(z.y)*.22); o+=lux(mix(C,B,abs(z.x)/.03),ey*1.7); o=over(o,paint(A,pu*ey)); o+=lux(B,bl*.007/(length(z*vec2(1.,1.6))+.012)*.55); }
    o+=lux(B,exp(-max(d,0.)*7.)*(.5+k));`),
}

/** Programa completo: la carga común, la escena de la facción y la onda. */
export const revealFragment = (faction: FactionId): string => `#version 300 es
${REVEAL_LIBRARY}
${REVEAL_SCENES[faction]}
void main(){
  vec2 p=(gl_FragCoord.xy-uCard)/uSize.y; float d=box(p,uHalf);
  float t=uTime-.42, r=length(p); vec4 o=vec4(0.);
  if(t<0.){
    // Carga: todo se recoge hacia la carta antes de estallar.
    float c=clamp(uTime/.42,0.,1.), R=mix(1.3,.12,c*c), an=atan(p.y,p.x);
    o+=lux(mix(B,C,.5),halo(r-R,.010)*c*.9+exp(-max(d,0.)*(14.-9.*c))*c*c*.9);
    o+=lux(C,pow(mix(noise(vec2(an*14.,r*9.+uTime*16.)),noise(vec2((an-2.*PI*sign(an))*14.,r*9.+uTime*16.)),smoothstep(PI-.4,PI,abs(an))*.5),6.)*c*smoothstep(R+.5,R,r)*2.2);
  } else {
    float g=1.-exp(-t*(1.9+.3*W)), k=exp(-t*3.4);
    o=fx(p,d,t,g,k);
    float R=t*(1.5+.35*W);
    o+=lux(mix(B,C,.6),halo(d-R,.012+.02*t)*exp(-t*2.6)*1.3*step(0.,d));
    o+=lux(C,exp(-t*9.)*exp(-max(d,0.)*2.2)*1.5);
    // Solo las míticas: una segunda onda, más lenta y ancha.
    if(W>1.15){ float t2=max(t-.38,0.); o+=lux(C,halo(r-t2*1.15,.02+.03*t2)*exp(-t2*1.7)*step(.001,t2)*step(0.,d)*.9); }
  }
  // La ficha de texto queda a la derecha: allí la escena baja para poder leer.
  float tx=smoothstep(uHalf.x+.05,uHalf.x+.40,p.x)*smoothstep(.60,.30,abs(p.y));
  o*=1.-.58*tx*smoothstep(.3,1.5,t);
  float vi=smoothstep(1.25,.45,length((gl_FragCoord.xy/uSize.xy-.5)*vec2(1.25,1.15)));
  o*=mix(.55,1.,vi);
  o.rgb=o.rgb/(1.+max(0.,max(o.r,max(o.g,o.b))-.85)*.55);
  // La luz lleva su propia opacidad: un color premultiplicado mayor que su alfa
  // no es válido y cada navegador lo compone a su manera.
  o.rgb=min(o.rgb,vec3(1.)); outColor=vec4(o.rgb,clamp(max(o.a,max(o.r,max(o.g,o.b))),0.,1.));
}`
