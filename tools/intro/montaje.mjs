/**
 * Montaje de la presentación: junta los planos rodados, los funde al compás y les pone luz,
 * rótulos y sonido.   node tools/intro/montaje.mjs <carpeta de cine> [--de s] [--a s] [--paso n] [--escala k] [--parte i/n]
 * Escribe <carpeta>/montaje/00000.jpg…; codifica.mjs hace el vídeo con ellos.
 *
 * Por qué en WebGL y no con filtros de ffmpeg: el resplandor, el desenfoque radial de los cortes y
 * la sacudida tienen que caer en el fotograma exacto del golpe de timbal.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { chromium } from 'playwright'

const args = process.argv.slice(2), opt = (name, base) => { const i = args.indexOf('--' + name); return i < 0 ? base : args.splice(i, 2)[1] }
const de = +opt('de', 0), a = +opt('a', 96), paso = +opt('paso', 1), escala = +opt('escala', 1), [parte, partes] = opt('parte', '0/1').split('/').map(Number), salida = opt('salida', 'montaje'), guion = opt('guion', ''), cine = args[0]

/** Cada plano: segundo en que entra, carpeta de fotogramas, color del fogonazo, fuerza del corte (0 = limpio) y, si hacen falta, fotograma inicial y contraste (más de 1 oscurece los medios sin apagar los blancos). */
export const PLANOS = [
  [0, 'tomas/g-nexo', [1, .75, .4], 0], [9.6, '3d/sala', [.6, .75, 1], .7],
  // Cuatro tableros: la mesa ya se ve viva dentro del portal y la cámara entra en ella. Por eso el segundo corte es flojo: no es un corte, se cruza el cristal.
  [14.4, '3d/umbral-el-que-vuelve-de-la-pila', [1, .5, .2], .8], [15.2, 'tomas/j-orcos', [1, .45, .15], .5],
  [16.8, '3d/umbral-licantropos-soberano-del-eclipse', [.6, .8, 1], .7], [17.6, 'tomas/j-licantropos', [.75, .86, 1], .5],
  [19.2, '3d/umbral-murcielago-del-ocaso-ofrendado', [1, .8, .45], .7], [20, 'tomas/j-sol', [1, .82, .45], .5],
  [21.6, '3d/umbral-genios-palacio-flotante', [.5, .6, 1], .7], [22.4, 'tomas/j-genios', [.65, .45, 1], .5],
  [24, 'tomas/g-serpiente', [.4, .9, 1], 1], [28.8, 'tomas/j-colosos', [1, .75, .4], .9], [31.2, 'tomas/j-minotauros', [1, .5, .25], .9],
  [33.6, 'tomas/g-mamut', [1, .5, .2], 1], [38.4, 'tomas/j-jade', [.45, 1, .7], .6], [43.2, 'tomas/g-jormun', [.7, .82, .95], .7],
  // Los duelos entran cuatro décimas antes del compás para que lo que caiga en él sea el golpe y no el corte.
  [47.6, 'tomas/j-fauces', [1, .5, .2], .35], [48.8, 'tomas/j-flecha', [1, .8, .45], .35], [50, 'tomas/j-aliento', [.6, .88, 1], .35], [51.2, 'tomas/j-martillo', [1, .65, .3], .35],
  [52.8, 'tomas/g-toro', [.8, .7, 1], 1], [55.2, 'tomas/g-fenrir', [.75, .88, 1], .7], [57.6, 'tomas/g-bestia', [.45, 1, .75], .7],
  [62.4, 'tomas/g-sobre', [.5, .7, 1], 0],
  // La partida: una sola mesa y cortes casi limpios, que se siga la jugada.
  [69.6, 'tomas/j-invoca', [1, .85, .6], .6], [72, 'tomas/j-mueve', [1, .85, .6], .2], [73.2, 'tomas/j-hechizo', [1, .88, .5], .2], [75.6, 'tomas/j-nexo', [1, .85, .5], .25],
  [76.8, 'tomas/g-asedio', [1, .6, .3], 1], [81, 'tomas/j-estallido', [.75, .5, 1], .35],
  [84, '3d/vortice', [1, .9, .65], 1.2], [88.8, '3d/titulo', [.6, .78, 1], 1.4],
]
/** Golpes que no coinciden con un corte: estalla el Nexo; aterrizan las seis criaturas; un relámpago; rompe la ola de Jade; los ojos de la Serpiente del Mundo; los cuatro duelos; el salto de la bestia; el sobre se rasga; en la partida, la invocación, el hechizo y el golpe al Nexo; el puño del coloso; revienta el Nexo rival; la segunda línea del título. */
export const GOLPES = [[8.4, .7, [.5, .72, 1]],
  [16.2, .5, [1, .5, .2]], [18.6, .45, [.78, .88, 1]], [21, .5, [1, .82, .4]], [23.4, .45, [.65, .45, 1]], [26, .25, [.7, .9, 1]], [30, .6, [1, .78, .4]], [32.4, .6, [1, .55, .3]], [40.8, .5, [.5, 1, .75]],
  [46.5, .4, [1, .85, .5]], [48, .6, [1, .5, .2]], [49.2, .5, [1, .8, .45]], [50.4, .5, [.6, .88, 1]], [51.6, .7, [1, .65, .3]], [61.4, .35, [.4, 1, .75]], [65.45, .7, [1, .85, .55]],
  [70.8, .45, [1, .85, .55]], [75, .3, [1, .88, .5]], [76.2, .4, [1, .8, .45]], [78.95, .4, [1, .7, .35]], [81.6, 1, [.75, .5, 1]], [91.4, .4, [.5, .74, 1]]]
/** Rótulos. g: grande y centrado · p: abajo a la izquierda, nombre y, encima en pequeño, la facción. El sexto dato es la altura, si no vale la de siempre; el séptimo, una banda de sombra detrás, para fondos con mucho detalle. */
export const ROTULOS = [
  ['g', 5.7, 8.25, 'Un solo Nexo'], ['g', 11.2, 14.2, 'Treinta pueblos'],
  ['p', 15.4, 16.78, 'Orcos'], ['p', 17.8, 19.18, 'Licántropos'], ['p', 20.2, 21.58, 'Quinto Sol'], ['p', 22.6, 23.98, 'Genios'],
  ['p', 24.4, 28.6, 'Anguila del Pozo Salado', 'Marea'], ['p', 29.15, 31.16, 'Tiranosaurio Rex', 'La Era de los Colosos'], ['p', 31.55, 33.56, 'Titán de los Pasajes', 'Reyes Minotauro'],
  ['p', 34, 38.2, 'Mamut de Ceniza Ardiente', 'Furia'], ['p', 38.8, 43.1, 'Inundación del Río', 'Jade'],
  ['p', 43.7, 47.4, 'Serpiente del Mundo', 'Fimbul'], ['p', 55.5, 57.56, 'Lobo de Fenrir', 'Fimbul'], ['p', 57.95, 61.3, 'La Bestia de los Eslabones', 'Proscritos del Grillete'],
  ['g', 66.2, 69.2, 'Descubre'], ['g', 69.95, 71.9, 'Invoca', '', 300], ['g', 77.2, 80.9, 'Conquista'], ['g', 85, 88.3, 'Más de mil cuatrocientas cartas', '', undefined, .74],
]

/** Negros: [empieza a caer, ya es negro, empieza a volver, ya se ve]. */
export const NEGROS = [[-1, -1, 0, .9], [62.26, 62.3, 62.4, 62.95], [88.52, 88.6, 88.77, 88.8], [95, 95.9, 99, 99]]
/** Otro guion para pruebas y muestras, con la misma forma: { planos, golpes, rotulos, negros }. */
const G = guion ? JSON.parse(fs.readFileSync(guion, 'utf8')) : { planos: PLANOS, golpes: GOLPES, rotulos: ROTULOS, negros: NEGROS }

const PAGE = String.raw`<!doctype html><style>@font-face{font-family:Cinzel;font-weight:700;src:url(/cinzel700.ttf)}</style><canvas id=c></canvas><script type=module>
const c=document.getElementById('c'),gl=c.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true});gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear')
const VS='#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}'
const prog=fs=>{const P=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec2 v;out vec4 o;'+fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(P,h)}gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);const L={};return{P,u:(k,...x)=>{const l=L[k]??=gl.getUniformLocation(P,k);typeof x[0]==='string'?gl.uniform1i(l,+x[0]):gl['uniform'+x.length+'f'](l,...x)}}}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
// 1 · escena: sacudida, golpe de zoom, desenfoque radial y separación de color
const ESC=prog(\`uniform sampler2D A,B;uniform float uMix,uZoom,uZoomB,uRad,uCro,uRot,uLuz;uniform vec2 uSh,uCen;
vec3 lin(vec3 k){return pow(k,vec3(2.2));}
vec2 enc(vec2 q,float z){q-=.5;q.x*=16./9.;float s=sin(uRot),k=cos(uRot);q=mat2(k,-s,s,k)*q;q.x*=9./16.;return q/z+.5+uSh;}
float azar(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 s=vec3(0);float j=azar(gl_FragCoord.xy);vec2 d=(v-uCen);const int N=20;
 for(int i=0;i<N;i++){float k=(float(i)+j)/float(N)-.5;vec2 q=uCen+d*(1.+k*uRad);vec2 e=d*uCro;vec2 a=enc(q,uZoom);
  vec3 m=vec3(texture(A,a+e).r,texture(A,a).g,texture(A,a-e).b);if(uMix>0.){vec2 b=enc(q,uZoomB);m=mix(m,vec3(texture(B,b+e).r,texture(B,b).g,texture(B,b-e).b),uMix);}s+=lin(m);}
 o=vec4(pow(s/float(N),vec3(uLuz)),1);}\`)
// 2 · rótulo sobre la escena, con sombra propia para que se lea sobre cualquier lámina
const ROT=prog(\`uniform sampler2D A,T;uniform float uTx,uSomb,uBar,uEsq,uBan;void main(){vec3 k=texture(A,v).rgb;vec4 t=texture(T,vec2(v.x,1.-v.y));float s=0.;for(int i=0;i<16;i++){float a=float(i)*2.399,r=sqrt(float(i)+.5)/4.*.034;s+=textureLod(T,vec2(v.x,1.-v.y)+vec2(cos(a)*9./16.,sin(a))*r,3.).a;}k*=1.-uSomb*clamp(s/16.*1.5,0.,1.);{vec2 e=(v-vec2(.20,.145))/vec2(.30,.135);k*=1.-uEsq*exp(-dot(e,e));e=(v-vec2(.5,.255))/vec2(.72,.10);e*=e;k*=1.-uBan*exp(-dot(e,e));}
 vec3 c=pow(t.rgb/max(t.a,.001),vec3(2.2));float b=exp(-pow((v.x+v.y*.35-uBar)/.045,2.));c*=1.02+1.3*b;k=mix(k,c,t.a*uTx);o=vec4(k,1);}\`)
// 3 · lo que brilla de más, para el resplandor
const BRI=prog(\`uniform sampler2D A;uniform float uUmb;void main(){vec3 k=min(textureLod(A,v,0.).rgb,vec3(6));float l=max(k.r,max(k.g,k.b));o=vec4(k*smoothstep(uUmb,uUmb+.55,l),1);}\`)
// 4 · final: resplandor, destello anamórfico, fogonazo, viñeta, curva y grano
const FIN=prog(\`uniform sampler2D A,G;uniform float uGlow,uFl,uAna,uNeg,uT,uVin,uGra;uniform vec3 uCol;uniform vec2 uCen;
float azar(vec3 q){q=fract(q*.1031);q+=dot(q,q.zyx+31.32);return fract((q.x+q.y)*q.z);}
vec3 g(float l,float r){vec3 s=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.7854+l;s+=textureLod(G,v+vec2(cos(a)*9./16.,sin(a))*r,l).rgb;}return s/8.;}
void main(){vec3 k=texture(A,v).rgb;vec3 b=g(1.,.002)*.30+g(2.,.0045)*.28+g(3.,.009)*.24+g(4.,.018)*.20+g(5.,.036)*.18+g(6.,.07)*.16;k+=b*uGlow;
 vec3 an=vec3(0);for(int i=-10;i<=10;i++){float x=float(i)/10.;an+=textureLod(G,v+vec2(x*.42,0),4.).rgb*exp(-x*x*3.);}k+=an/21.*uAna*vec3(.6,.8,1.2);
 vec2 d=v-uCen;d.x*=16./9.;float r=length(d);k+=uCol*uFl*(.42+1.1*exp(-r*r*3.2));k=mix(k,vec3(dot(k,vec3(.3,.6,.1))),clamp(uFl*.18,0.,.4));
 vec2 w=v-.5;k*=1.-uVin*smoothstep(.18,.62,dot(w,w)*1.7);
 k*=1.02;k=k*(1.+k*.16)/(1.+k*.30);k=pow(max(k,0.),vec3(1./2.2));k=mix(k,k*k*(3.-2.*k),.30);float l=dot(k,vec3(.3,.59,.11));k=l+(k-l)*1.07;k+=mix(vec3(-.004,.0,.014),vec3(.010,.004,-.008),smoothstep(.1,.8,l))*(1.-l);
 k+=(azar(vec3(gl_FragCoord.xy,uT*97.))-.5)*uGra*(1.-.6*l);k*=uNeg;o=vec4(k,1);}\`)
let W,H,texE,texR,texG,texT;const mk=(w,h,mip)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
const im=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.MIRRORED_REPEAT);return t}
const put=(n,t)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t)},pinta=d=>{gl.bindFramebuffer(gl.FRAMEBUFFER,d?.f??null);gl.viewport(0,0,d?.w??W,d?.h??H);gl.drawArrays(gl.TRIANGLES,0,3)}
const T2=document.createElement('canvas').getContext('2d');const TA=im(),TB=im();const carga=async(u,t)=>{const r=await fetch(u);if(!r.ok)return false;const b=await createImageBitmap(await r.blob(),{imageOrientation:'flipY',colorSpaceConversion:'none'});gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close();return true}
const suave=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},az=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)-.5}
// Rótulos de marfil y luz: letra clara, sin degradado metálico, y un halo del color de la escena.
const tinte=(C,k,al)=>'rgba('+C.map(q=>Math.round(255*(1-k+k*q))).join(',')+','+al+')',ES={}
function rotulo(R,t,C){const[tipo,t0,t1,txt,sobre,alto=812]=R,k=W/1920,x=t-t0,s=1-suave(t1-.32,t1,t),M=txt.toUpperCase();T2.canvas.width=W;T2.canvas.height=H;T2.save();T2.scale(k,k);T2.textBaseline='middle'
 const letra=(q,X,y,al)=>{T2.globalAlpha=al;T2.shadowColor='rgba(0,0,0,.85)';T2.shadowBlur=14*k;T2.shadowOffsetY=2*k;T2.fillStyle='#fffaf0';T2.fillText(q,X,y);T2.shadowOffsetY=0;T2.shadowColor=tinte(C,.75,.8);T2.shadowBlur=30*k;T2.fillText(q,X,y);T2.shadowColor='transparent';const g=T2.createLinearGradient(0,y-50,0,y+50);g.addColorStop(0,'#ffffff');g.addColorStop(1,tinte(C,.26,1));T2.fillStyle=g;T2.fillText(q,X,y)}
 if(tipo==='g'){const L=[...M],tam=txt.length>20?64:txt.length>12?92:124;T2.font='700 '+tam+'px Cinzel';const esp=tam*(.26+.05*x),an=L.map(q=>T2.measureText(q).width),tot=an.reduce((a,b)=>a+b,0)+esp*(L.length-1);let cx=960-tot/2;const y=alto
  for(let i=0;i<L.length;i++){const f=Math.abs(i-(L.length-1)/2)/(L.length/2),e=suave(f*.34,f*.34+.46,x),z=1.22-.22*(1-(1-e)**3);if(e>0){T2.save();T2.translate(cx+an[i]/2,y);T2.scale(z,z);const bl=(1-e)*18+(1-s)*10;if(bl>.3)T2.filter='blur('+bl.toFixed(1)+'px)';T2.textAlign='center';letra(L[i],0,0,e*s);T2.restore()}cx+=an[i]+esp}
  const a=suave(.2,1.1,x),lar=(tot*.5+60)*a,yy=y+tam*.86,g=T2.createLinearGradient(960-lar,0,960+lar,0);g.addColorStop(0,tinte(C,.6,0));g.addColorStop(.5,'rgba(255,255,255,.95)');g.addColorStop(1,tinte(C,.6,0));T2.globalAlpha=a*s;T2.fillStyle=g;T2.fillRect(960-lar,yy,2*lar,2)
 }else{const tam=sobre?54:74,y=sobre?934:914,e=suave(0,.34,x),e2=suave(.10,.5,x),ic=sobre?186:196,X=84+ic+22-(1-e)*46,im=ES[pueblo(sobre||txt)]
  if(im){T2.save();T2.globalAlpha=e2*s;const z=ic*(1.35-.35*e2);T2.shadowColor=tinte(C,.8,.7);T2.shadowBlur=26*k;T2.drawImage(im,84+ic/2-z/2,912-z/2,z,z);T2.restore()}
  T2.font='700 '+tam+'px Cinzel';T2.letterSpacing=(sobre?6:18)+'px';const w=T2.measureText(M).width;if(e<1)T2.filter='blur('+((1-e)*10).toFixed(1)+'px)';letra(M,X,y,e*s);T2.filter='none'
  if(sobre){T2.font='700 28px Cinzel';T2.letterSpacing='9px';T2.globalAlpha=e2*s;T2.shadowColor='rgba(0,0,0,.95)';T2.shadowBlur=10*k;T2.fillStyle=tinte(C,.42,1);T2.fillText(sobre.toUpperCase(),X+2,y-58);T2.shadowColor='transparent'}
  const lar=(w+90)*suave(.1,.8,x),g=T2.createLinearGradient(X,0,X+w+90,0);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,tinte(C,.6,0));T2.globalAlpha=e*s;T2.fillStyle=g;T2.fillRect(X,y+tam*.74,lar,2)}
 T2.restore();gl.bindTexture(gl.TEXTURE_2D,texT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,T2.canvas);gl.generateMipmap(gl.TEXTURE_2D);return x/(t1-t0)}
const PU={furia:'fury',licántropos:'licantropos','quinto sol':'sol','la era de los colosos':'colosos','reyes minotauro':'minotauros','proscritos del grillete':'grillete'},pueblo=q=>PU[q=q.toLowerCase()]??q
const faltan=new Set()
window.monta=async(M)=>{W=1920*M.k;H=1080*M.k;c.width=W;c.height=H;texE=mk(W,H);texR=mk(W,H);texG=mk(W>>1,H>>1,true);texT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);for(const q of new Set(M.R.filter(r=>r[0]==='p').map(r=>pueblo(r[4]||r[3])))){const i=new Image;i.src='/esencias/'+q+'.png';await i.decode();ES[q]=i}await document.fonts.load('700 60px Cinzel','Á');const img=async(i,t,tex)=>{const[t0,dir,,,desde=0]=M.P[i],n=desde+Math.max(0,Math.round((t-t0)*30)),L=M.F[dir]??[];if(!L.length){if(!faltan.has(dir)){faltan.add(dir);console.log('falta',dir)}gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([30,30,60,255]));return}await carga('/'+dir+'/'+L[Math.min(n,L.length-1)],tex)}
const FUND=.10
for(const f of M.frames){const t=f/30;let i=M.P.length-1;while(M.P[i][0]>t+1e-4)i--;const[t0,,col,fz,,luz=1]=M.P[i],sig=M.P[i+1],dt=t-t0;await img(i,t,TA)
 // Entrada con empuje: el plano llega grande y desenfocado hacia el centro y se asienta en cinco fotogramas.
 let zoom=1+.16*fz*Math.exp(-dt*11),rad=.30*fz*Math.exp(-dt*13),fl=.50*fz*Math.exp(-dt*13),cro=.0045*fz*Math.exp(-dt*7),sac=.013*fz*Math.exp(-dt*5.5),ana=.5+1.6*fz*Math.exp(-dt*5),C=[...col],mz=0,zb=1
 // …y se va acelerando hacia el siguiente: los dos movimientos juntos hacen un solo gesto.
 if(sig&&sig[3]>.4){const q=sig[0]-t;if(q<.134){const e=1-q/.134;rad+=.34*sig[3]*e*e;zoom*=1+.10*sig[3]*e*e}}
 for(const[g,h,k]of M.G){const d=t-g;if(d>=-1e-4&&d<2.5){fl+=.70*h*Math.exp(-d*8.5);cro+=.006*h*Math.exp(-d*6);sac+=.017*h*Math.exp(-d*5);rad+=.20*h*Math.exp(-d*10);ana+=2*h*Math.exp(-d*3.5);C=k}}
 const base=1.004+sac*1.6;gl.useProgram(ESC.P);put(0,TA);put(1,TB);ESC.u('A','0');ESC.u('B','1');ESC.u('uMix',mz);ESC.u('uZoom',zoom*base);ESC.u('uZoomB',zb);ESC.u('uRad',rad);ESC.u('uCro',cro+.0006);ESC.u('uRot',az(f*1.7+3)*sac*.7);ESC.u('uSh',az(f*3.1)*sac*1.3,az(f*5.3+9)*sac*1.7);ESC.u('uLuz',luz);ESC.u('uCen',.5,.5);pinta(texE)
 const R=M.R.find(r=>t>=r[1]&&t<r[2]);let ult=texE;if(R){const q=rotulo(R,t,col);gl.useProgram(ROT.P);put(0,texE.t);put(1,texT);ROT.u('A','0');ROT.u('T','1');ROT.u('uTx',1);ROT.u('uSomb',R[0]==='g'?.86:.80);ROT.u('uEsq',R[0]==='g'?0:.62*suave(0,.35,t-R[1])*(1-suave(R[2]-.32,R[2],t)));ROT.u('uBan',(R[6]||0)*suave(0,.5,t-R[1])*(1-suave(R[2]-.4,R[2],t)));ROT.u('uBar',-.2+1.7*suave(.18,.72,q));pinta(texR);ult=texR}
 gl.useProgram(BRI.P);put(0,ult.t);BRI.u('A','0');BRI.u('uUmb',.55);pinta(texG);gl.bindTexture(gl.TEXTURE_2D,texG.t);gl.generateMipmap(gl.TEXTURE_2D)
 let neg=1;for(const[a,b,k,d]of M.N)if(t>=a&&t<d)neg*=t<b?1-suave(a,b,t):t<k?0:suave(k,d,t)
 gl.useProgram(FIN.P);put(0,ult.t);put(1,texG.t);FIN.u('A','0');FIN.u('G','1');FIN.u('uGlow',.62);FIN.u('uAna',ana*.55);FIN.u('uFl',Math.min(1.5,fl));FIN.u('uCol',...C);FIN.u('uCen',.5,.52);FIN.u('uNeg',neg);FIN.u('uT',(f%997)/31+1);FIN.u('uVin',.62);FIN.u('uGra',.020);pinta(null)
 const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.97));await fetch('/guarda/'+String(f).padStart(5,'0')+'.jpg',{method:'POST',body:b})}};window.lista=1</script>`.replaceAll('\\`', '`')

const dest = path.join(cine, salida); fs.mkdirSync(dest, { recursive: true })
const server = http.createServer((request, response) => {
  const url = decodeURIComponent(request.url)
  if (request.method === 'POST') { const chunks = []; request.on('data', (chunk) => chunks.push(chunk)).on('end', () => { fs.writeFileSync(path.join(dest, path.basename(url)), Buffer.concat(chunks)); response.end() }) }
  else if (url === '/') { response.setHeader('content-type', 'text/html; charset=utf-8'); response.end(PAGE) }
  else fs.readFile(cine + url, (error, data) => { response.statusCode = error ? 404 : 200; response.end(data) })
}).listen(0)
const F = {}; for (const [, dir] of G.planos) { const full = path.join(cine, dir); F[dir] = fs.existsSync(full) ? fs.readdirSync(full).filter((name) => /\.(png|jpg)$/.test(name)).sort() : [] }
let frames = []; for (let f = Math.round(de * 30); f < Math.round(a * 30); f += paso) frames.push(f)
const trozo = Math.ceil(frames.length / partes); frames = frames.slice(parte * trozo, (parte + 1) * trozo)
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
const page = await browser.newPage(); page.on('pageerror', (error) => console.log('ERROR', error.message)); page.on('console', (message) => (message.type() === 'error' || message.text().startsWith('falta')) && console.log(message.text().slice(0, 900)))
await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction('window.lista'); const inicio = Date.now()
await page.evaluate((M) => window.monta(M), { P: G.planos, G: G.golpes, R: G.rotulos, N: G.negros, F, frames, k: escala })
console.log(frames.length, 'fotogramas en', ((Date.now() - inicio) / 1000).toFixed(1), 's'); await browser.close(); server.close()
