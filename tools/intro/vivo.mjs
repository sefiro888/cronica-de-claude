/**
 * Ilustraciones vivas para la presentación: cámara de verdad sobre la pintura.
 *
 *   node vivo.mjs <carpeta de cine> [toma…] [--paso n] [--escala 0.5]
 *
 * Usa el mismo principio que src/components/living: corre el agua, sube el fuego,
 * giran las nubes, y las figuras no se doblan. Aquí hay además recorrido de cámara,
 * desenfoque de movimiento (varias exposiciones por fotograma) y meteorología.
 * Escribe <cine>/tomas/<toma>/00000.jpg… a 30 fotogramas por segundo.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const { chromium } = createRequire(`${ROOT}/`)('playwright')
const [cine, ...rest] = process.argv.slice(2)
const flag = (name, fallback) => { const i = rest.indexOf(`--${name}`); return i < 0 ? fallback : Number(rest.splice(i, 2)[1]) }
const step = flag('paso', 1), scale = flag('escala', 1)

/** c: centro del encuadre (0–1), s: ancho visible, d: profundidad (acercamiento), r: giro en grados. [inicio, fin] */
export const TOMAS = {
  volcan: { arte: 'aliento-de-la-montana-despierta', seg: 1.65, c: [[.50, .52], [.62, .19]], s: [.98, .84], d: [.02, .34], r: [0, -1.5], brasas: 1.2, luz: [1, .42, .14], curva: 'sale' },
  serpiente: { arte: 'anguila-del-pozo-salado', seg: 2.4, c: [[.46, .66], [.69, .17]], s: [.86, .72], d: [.0, .40], r: [2.5, -2], lluvia: .7, rayo: .9, luz: [.3, .95, .9], curva: 'ambas' },
  ventisca: { arte: 'el-contraataque-del-invierno', seg: 1.65, c: [[.58, .20], [.45, .60]], s: [.98, .82], d: [.30, .05], r: [-2, 1.5], nieve: 1.5, luz: [.8, .9, 1], curva: 'sale' },
  grulla: { arte: 'grulla-del-tercer-amanecer', seg: 2.4, c: [[.66, .80], [.62, .22]], s: [.78, .98], d: [.42, .06], r: [3, 0], brasas: 1.5, luz: [1, .6, .2], curva: 'sale' },
  corsario: { arte: 'corsarios-corsario-de-las-mil-tormentas', seg: 2.4, c: [[.36, .78], [.52, .22]], s: [.86, .80], d: [.0, .36], r: [-4, 2], lluvia: 1.5, rayo: 1.4, luz: [.45, .95, .85], curva: 'ambas', mece: 1 },
  ballena: { arte: 'ballena-cosmica-del-horizonte-invertido', seg: 2.4, c: [[.26, .34], [.62, .46]], s: [.62, .98], d: [.34, .04], r: [-3, 2], polvo: 1, luz: [.8, .45, 1], curva: 'sale' },
  mamut: { arte: 'mamut-de-ceniza-ardiente', seg: 2.4, c: [[.60, .64], [.54, .23]], s: [.80, .90], d: [.44, .10], r: [4, -1], brasas: 1.6, luz: [1, .38, .12], curva: 'sale', pasos: [0, .62, 1.24, 1.86] },
  arena: { arte: 'sentencia-de-luz-y-arena', seg: 1.65, c: [[.50, .12], [.50, .55]], s: [.70, .98], d: [.40, .02], r: [0, 0], arena: 1.4, luz: [1, .74, .34], curva: 'sale' },
  brasa: { arte: 'precio-de-la-ultima-brasa', seg: 1.25, c: [[.54, .70], [.72, .18]], s: [.76, .94], d: [.36, .04], r: [-3, 1], brasas: 1.8, luz: [1, .40, .10], curva: 'sale' },
  aurora: { arte: 'puente-de-raices-y-aurora', seg: 1.65, c: [[.52, .56], [.66, .17]], s: [.96, .82], d: [.0, .36], r: [0, 1.5], polvo: .7, luz: [.35, 1, .6], curva: 'ambas' },
  coral: { arte: 'gigante-de-coral-guardian', seg: 2.4, c: [[.40, .78], [.56, .24]], s: [.80, .98], d: [.40, .04], r: [2, -1], espuma: 1.2, luz: [.55, .95, 1], curva: 'sale' },
  alba: { arte: 'amanecer-en-la-herida-del-cielo', seg: 1.25, c: [[.53, .73], [.53, .16]], s: [.98, .78], d: [.0, .42], r: [0, 4], brasas: .8, luz: [1, .84, .5], curva: 'entra' },
  hongos: { arte: 'umbral-de-los-susurros', seg: 1.25, c: [[.52, .60], [.53, .46]], s: [.98, .50], d: [.0, .46], r: [-2, 1], polvo: 1.4, luz: [.4, .95, 1], curva: 'entra' },
  toro: { arte: 'toro-de-la-hybris', seg: 1.25, c: [[.50, .80], [.66, .47]], s: [.62, .92], d: [.50, .06], r: [4, -1], polvo: 1.6, luz: [1, .82, .5], curva: 'sale', pasos: [0, .42, .84] },
  picas: { arte: 'picas-a-traves-de-la-niebla', seg: 1.25, c: [[.30, .40], [.62, .36]], s: [.54, .94], d: [.34, .10], r: [-2, 0], polvo: .9, luz: [1, .62, .4], curva: 'sale' },
  orco: { arte: 'vorak-rompe-puertas', seg: 1.25, c: [[.40, .74], [.58, .25]], s: [.74, .86], d: [.44, .08], r: [6, -2], brasas: 1.5, luz: [1, .5, .18], curva: 'sale', pasos: [0, .40, .80, 1.2] },
  oso: { arte: 'oso-del-lago-quebrado', seg: 1.25, c: [[.72, .82], [.62, .44]], s: [.56, .92], d: [.50, .08], r: [-5, 1], nieve: 1.4, luz: [.7, .88, 1], curva: 'sale', pasos: [0, .50, 1.0] },
  antorchas: { arte: 'juramento-de-las-siete-antorchas', seg: 1.25, c: [[.50, .47], [.50, .46]], s: [.98, .46], d: [.0, .44], r: [-14, 12], brasas: 1.6, luz: [1, .8, .4], curva: 'entra' },
}

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uArt,uFlow,uData; uniform vec2 uC,uV,uRes,uShake; uniform float uS,uD,uR,uT,uBrasas,uNieve,uLluvia,uArena,uPolvo,uEspuma,uRayo,uPeso,uLodK; uniform vec3 uLuz; out vec4 o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} vec2 h22(vec2 p){float n=h2(p);return vec2(n,h2(p+n*17.3+3.1));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
float L; vec3 art(vec2 u){return textureLod(uArt,u,L).rgb;}
vec3 corre(vec2 u,vec2 v,float per,float al){float d=noise(u*vec2(11.,8.))*.9,a=fract(uT/per+d),b=fract(a+.5);return mix(art(u-v*(a-.5)*al),art(u-v*(b-.5)*al),abs(2.*a-1.));}
void main(){
 vec2 p=(gl_FragCoord.xy/uRes*2.-1.)*vec2(uRes.x/uRes.y,-1.)+uShake; float c=cos(uR),s=sin(uR); p=mat2(c,s,-s,c)*p;
 float asp=uRes.x/uRes.y; vec2 AR=vec2(1.,2./3.); // la pintura mide 1 × 1,5
 vec2 w=uS*.5/asp*AR, uv0=uC+p*w; L=uLodK;
 // Cámara que avanza: lo cercano crece más que lo lejano desde el punto de fuga.
 vec2 q=uv0; for(int i=0;i<6;i++){float z=textureLod(uData,q,0.).r; q=uV+(uv0-uV)/(1.+uD*(z-.12))+vec2(sin(uT*.7),cos(uT*.6))*.0015*(z-.3);}
 vec2 uv=clamp(q,.002,.998); vec3 F=textureLod(uFlow,uv,0.).rgb,D=textureLod(uData,uv,0.).rgb; vec2 v=(F.rg*255.-128.)/127.; v*=smoothstep(.02,.07,length(v)); v*=vec2(1.,.667);
 float fu=F.b,mg=D.g,ni=D.b,sp=length(v);
 uv+=vec2(noise(uv*vec2(70.,60.)+vec2(0.,uT*3.4))-.5,noise(uv*vec2(60.,80.)+vec2(9.,uT*3.8))-.5)*fu*.0075;
 vec3 k=sp<.004?art(uv):mix(corre(uv,v,5.5,.060),corre(uv,v,1.35,.046),smoothstep(.34,.66,sp));
 k+=smoothstep(.5,.9,sp)*(1.-fu)*smoothstep(.62,.92,noise(uv*vec2(260.,190.)-v*uT*46.))*.13*(k+.25);
 float be=.62+.75*noise(vec2(uT*6.5,floor(uv.x*8.)+floor(uv.y*9.)*7.))*noise(vec2(uT*2.4,uv.x*9.)),gl=textureLod(uFlow,uv,4.5).b;
 k*=1.+fu*(be*1.6-.45); k+=uLuz*gl*(be-.30)*.50;
 float pu=.5+.5*sin(uT*1.9+uv.y*7.),ve=smoothstep(.48,.85,fbm(uv*vec2(20.,24.)+vec2(uT*.5,-uT*.9))); vec3 au=textureLod(uArt,uv,5.5).rgb; float ar=textureLod(uData,uv,4.5).g;
 k+=k*mg*(pu*.35+ve*.85)+au*ar*(.08+.34*pu);
 float vl=smoothstep(.40,.86,fbm(uv*vec2(3.6,4.6)+vec2(-uT*.07,uT*.015)))*ni*(1.-D.r); k=mix(k,au*1.35+.04,vl*.34);
 if(uRayo>0.){float a=floor(uT*1.25),r=h2(vec2(a,3.)),ph=fract(uT*1.25);float b=step(.30,r)*(exp(-ph*15.)+.8*exp(-abs(ph-.13)*42.)),at=.55+.4*h2(vec2(a,7.));k+=(k*vec3(.8,.95,1.25)+vec3(.02,.03,.05))*b*uRayo*(.5+1.9*ni+1.2*mg)*exp(-abs(uv.x-at)*1.9);}
 // Meteorología en capas, cada una a su distancia de la cámara.
 vec2 cam=(uC-vec2(.5))*vec2(asp*2.,-3.)/uS;
 #define CAPA(n,esc,vel) for(int i=0;i<n;i++){float f=float(i),z=(esc)*(1.+f*.62);vec2 g=vec2(p.x,-p.y)*z*.5+cam*z*.5*(1.15-f*.22)-(vel)*uT*(1.-f*.12)+f*31.7;vec2 id=floor(g),e=h22(id+f*13.);vec2 c_=fract(g)-.22-.56*h22(id+f*7.+2.);
 if(uBrasas>0.){CAPA(4,5.,vec2(.9+sin(uT*.8+f)*.3,1.9)) if(e.x<.34){float l=length(c_*vec2(1.,.8)),li=.4+.6*sin(uT*(2.+e.y*5.)+e.x*60.);k+=mix(vec3(1.,.30,.05),vec3(1.,.80,.40),e.y)*(.0011/(l*l+.0006))*.42*max(0.,li)*uBrasas*smoothstep(.4,.08,l)*(f<1.?.55:1.);}}}
 if(uNieve>0.){CAPA(5,3.2,vec2(6.2+f*.5,-1.6+sin(uT*2.+f)*.5)) if(e.x<.62){float l=length(c_),r=.035+.05*e.y;k+=vec3(.92,.96,1.)*smoothstep(r,r*.2,l)*uNieve*(.30+.12*f);}}k=mix(k,vec3(.86,.90,.96),smoothstep(.45,.9,fbm(vec2(p.x*1.4-uT*2.6,p.y*2.6+uT*.4)))*.22*uNieve);}
 if(uLluvia>0.){for(int i=0;i<4;i++){float f=float(i),z=7.+f*5.;vec2 g=vec2(p.x+p.y*-.20,-p.y*.14)*z+vec2(cam.x*z*.4,uT*(5.4+f*.5))+f*17.;vec2 id=floor(g),e=h22(id+f*5.);vec2 c_=fract(g)-vec2(.2+.6*e.y,.5);k+=vec3(.62,.78,.86)*smoothstep(.045,.0,abs(c_.x))*smoothstep(.5,.0,abs(c_.y))*step(e.x,.55)*.26*uLluvia*(.5+.2*f);}}
 if(uArena>0.){CAPA(5,6.,vec2(5.2,.5+sin(uT*1.3+f)*.4)) if(e.x<.5){float l=length(c_*vec2(.35,1.));k+=vec3(1.,.80,.46)*smoothstep(.05+.03*e.y,.0,l)*uArena*.30;}}k=mix(k,vec3(.94,.68,.34),smoothstep(.42,.9,fbm(vec2(p.x*1.1-uT*1.9,p.y*3.2+uT*.2)))*.26*uArena);}
 if(uPolvo>0.){CAPA(4,4.2,vec2(.25,.32)) if(e.x<.4){float l=length(c_),li=.5+.5*sin(uT*(1.+e.y*3.)+e.x*50.);k+=mix(uLuz,vec3(1.),.4)*(.0009/(l*l+.0007))*.36*li*uPolvo*smoothstep(.4,.05,l);}}}
 if(uEspuma>0.){CAPA(5,4.5,vec2(-1.6-f*.3,.7-uT*.9)) if(e.x<.5){float l=length(c_),r=.018+.035*e.y;k+=vec3(.86,.97,1.)*smoothstep(r,r*.1,l)*uEspuma*.5;}}}
 o=vec4(k*uPeso,1.);}`

const PAGE = `<!doctype html><canvas id=c></canvas><script type=module>
const c=document.getElementById('c'),gl=c.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear')
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}
const pr=f=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const P=pr(${JSON.stringify(FRAG)}),Q=pr('#version 300 es\\nprecision highp float;uniform sampler2D t;uniform vec2 r;out vec4 o;void main(){vec3 k=texture(t,gl_FragCoord.xy/r).rgb;o=vec4(k,1);}')
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
const tex=async(u,part)=>{let b=await createImageBitmap(await(await fetch(u)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});if(part!==undefined)b=await createImageBitmap(b,0,part*b.height/2,b.width,b.height/2);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);t.w=b.width;return t}
const E={sale:x=>1-(1-x)**2.6,entra:x=>x**2.2,ambas:x=>x*x*x*(x*(6*x-15)+10)*.82+x*.18},mix=(a,b,t)=>a+(b-a)*t,rn=s=>{const x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x)}
window.toma=async(n,T,W,H,step,sub)=>{c.width=W;c.height=H;const A=[await tex('/mapas/'+T.arte+'-arte.png'),await tex('/mapas/'+T.arte+'.png',0),await tex('/mapas/'+T.arte+'.png',1)];const ac=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,ac);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,ac,0)
A.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});const U=k=>gl.getUniformLocation(P,k),N=Math.round(T.seg*30);const e=E[T.curva]
for(let f=0;f<N+T.cola;f+=step){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(P);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);['uArt','uFlow','uData'].forEach((k,i)=>gl.uniform1i(U(k),i));gl.uniform2f(U('uRes'),W,H);gl.uniform1f(U('uPeso'),1/sub);gl.uniform3f(U('uLuz'),...T.luz)
for(const k of['Brasas','Nieve','Lluvia','Arena','Polvo','Espuma','Rayo'])gl.uniform1f(U('u'+k),T[k.toLowerCase()]??0)
for(let j=0;j<sub;j++){const t=(f+(j+.5)/sub*.55)/30,x=t/T.seg,q=x<1?e(x):1+(x-1)*.4,L=(a)=>mix(a[0],a[1],q);let sx=0,sy=0,ro=0;for(const g of T.pasos??[]){const d=t-g;if(d>=0){const m=Math.exp(-d*7)*.045;sy+=m*Math.sin(d*46);sx+=m*.5*Math.sin(d*37+1)}}const hm=.0035;sx+=hm*(Math.sin(t*1.9)+Math.sin(t*3.1+1));sy+=hm*(Math.sin(t*2.3+2)+Math.sin(t*2.9));if(T.mece){ro=.035*Math.sin(t*1.7);sy+=.03*Math.sin(t*1.5)}
const cx=mix(T.c[0][0],T.c[1][0],q),cy=mix(T.c[0][1],T.c[1][1],q),S=L(T.s),hw=S/2,hh=S*.375/2;gl.uniform2f(U('uC'),Math.min(1-hw,Math.max(hw,cx)),Math.min(1-hh,Math.max(hh,cy)));gl.uniform2f(U('uV'),cx,cy);gl.uniform1f(U('uS'),S);gl.uniform1f(U('uD'),L(T.d));gl.uniform1f(U('uR'),L(T.r)*Math.PI/180+ro);gl.uniform1f(U('uT'),t+(T.t0??4));gl.uniform2f(U('uShake'),sx,sy);gl.uniform1f(U('uLodK'),Math.max(0,Math.log2(A[0].w*S/W)));gl.drawArrays(gl.TRIANGLES,0,3)}
gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(Q);gl.uniform1i(gl.getUniformLocation(Q,'t'),3);gl.uniform2f(gl.getUniformLocation(Q,'r'),W,H);gl.drawArrays(gl.TRIANGLES,0,3)
const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.96));await fetch('/guarda/'+n+'/'+String(f).padStart(5,'0')+'.jpg',{method:'POST',body:b})}A.forEach(t=>gl.deleteTexture(t));gl.deleteTexture(ac)};window.lista=1</script>`

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = http.createServer((request, response) => {
    const url = decodeURIComponent(request.url)
    if (request.method === 'POST') {
      const [, , toma, file] = url.split('/'), chunks = []
      request.on('data', (chunk) => chunks.push(chunk)).on('end', () => { fs.mkdirSync(`${cine}/tomas/${toma}`, { recursive: true }); fs.writeFileSync(`${cine}/tomas/${toma}/${file}`, Buffer.concat(chunks)); response.end() })
    } else if (url === '/') { response.setHeader('content-type', 'text/html'); response.end(PAGE) } else fs.readFile(cine + url, (error, data) => { response.statusCode = error ? 404 : 200; response.end(data) })
  }).listen(0)
  const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] })
  const page = await browser.newPage(); page.on('pageerror', (error) => console.log('ERROR', error.message)); page.on('console', (message) => message.type() === 'error' && console.log(message.text().slice(0, 800)))
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction('window.lista')
  for (const name of rest.length ? rest : Object.keys(TOMAS)) {
    const start = Date.now(); await page.evaluate(([n, T, w, h, st, sub]) => window.toma(n, T, w, h, st, sub), [name, { cola: 12, ...TOMAS[name] }, 1920 * scale, 1080 * scale, step, scale < 1 ? 6 : 14]); console.log(name, ((Date.now() - start) / 1000).toFixed(1), 's')
  }
  await browser.close(); server.close()
}
