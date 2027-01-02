import{r as e}from"./assets-D71c5jan.js";import{$a as t,$i as n,Aa as r,Qr as i,U as a,Vn as o,eo as s,ft as c,nr as l,pr as u,to as d}from"./three.core-Co-9pgkG.js";var f={"aether-citadel":`stone`,caldera:`basalt`,sanctuary:`moss`,duna:`sand`,fimbul:`ice`,grove:`forest`,shore:`tide`,"puerto-corsarios":`tide`,"puerta-profunda":`stone`,"caverna-micelio":`moss`,"llanura-centauros":`forest`,"laberinto-minotauros":`stone`,"bastion-orcos":`basalt`,foundry:`forge`,"jade-court":`glaze`,"wheel-ghat":`sandstone`,"solar-court":`stone`,"bestiary-ravine":`forest`,"valle-colosos":`forest`,"bastion-alba":`stone`,"acropolis-olimpo":`stone`,"baluarte-tercios":`sand`,"umbral-vacio":`moss`,"cripta-plaga":`moss`,"desguace-goblin":`forge`,"lago-kalevala":`forest`,"ciudadela-alba":`stone`,"carcel-grillete":`basalt`,"corte-de-las-lamparas":`glaze`,"claro-de-la-luna":`forest`},p={caldera:1.6,grove:2,sanctuary:2,"carcel-grillete":2.4,shore:2.2,"puerta-profunda":2,"llanura-centauros":1.9,"laberinto-minotauros":1.6,"puerto-corsarios":1.8,"desguace-goblin":1.7,"baluarte-tercios":1.5,"lago-kalevala":1.5,foundry:1.7,"bastion-orcos":1.5,"cripta-plaga":1.3,"bestiary-ravine":1.3,"umbral-vacio":1.5,"ciudadela-alba":.72,"bastion-alba":.85,duna:.85},m=(e,t)=>`/assets/obstacles/${e}-${t}.glb`,h={spoils:[`/assets/obstacles/despojos-1.glb`,`/assets/obstacles/despojos-2.glb`,`/assets/obstacles/despojos-3.glb`],gate:[`/assets/obstacles/puerta-enana.glb`],sprout:[`/assets/obstacles/brote-micelio.glb`]},g={orcos:h.spoils,enanos:h.gate,hongos:h.sprout},_=e=>g[e]??[],v=(e,t)=>Math.abs(e.x*73856093+e.y*19349663+t*83492791)%1e3/1e3,y=e=>(e.x+e.y*2)%3,b={basalt:{grain:[5,5,5],tone:.48,relief:.02,cracks:[2.3,.17,.9,`#050404`,.7],pores:[26,.66,.5],rough:[.62,.95],shine:.4},granite:{grain:[6,6,6],tone:.38,relief:.018,cracks:[2.6,.05,.9,`#1d1a17`,.65],pores:[34,.62,.55],stain:[`#4d5a31`,3.1,.64,.5],rough:[.72,.98],shine:.22},limestone:{grain:[3,15,3],tone:.3,own:.42,relief:.016,cracks:[2.2,.045,.9,`#4a3520`,.55],pores:[22,.6,.8],stain:[`#6b4f2e`,2.4,.58,.45],rough:[.8,1],shine:.16},marble:{grain:[2.4,2.4,2.4],tone:.14,relief:.004,cracks:[1.7,.16,.05,`#7d8494`,.55],rough:[.16,.4],shine:.75,through:.1,own:.36},brick:{grain:[8,8,8],tone:.36,relief:.018,cracks:[4.2,.05,.7,`#3b2618`,.5],pores:[30,.58,.8],rough:[.84,1],shine:.1},earth:{grain:[9,9,9],tone:.55,relief:.04,pores:[17,.55,.9],rough:[.92,1],shine:.06},sand:{grain:[30,30,30],tone:.14,relief:.004,pores:[80,.62,.5],rough:[.9,1],shine:.12,own:.4,rim:.03},wood:{grain:[2.2,30,30],tone:.46,relief:.012,cracks:[1.4,.05,.8,`#1c0f06`,.6],rough:[.52,.84],shine:.34,own:.4},bark:{grain:[20,4.5,20],tone:.58,relief:.034,cracks:[5.5,.16,1.1,`#150c05`,.75],stain:[`#5c7a2e`,3.4,.56,.7],rough:[.84,1],shine:.16,own:.46,rim:.2},iron:{grain:[9,9,9],tone:.34,relief:.01,pores:[30,.62,.7],stain:[`#6d3414`,4.6,.52,.75],rough:[.38,.72],metal:.95,shine:1.05},steel:{grain:[3,52,52],tone:.2,relief:.0035,pores:[22,.74,.5],rough:[.16,.42],metal:1,shine:1.35},brass:{grain:[11,11,11],tone:.24,relief:.007,pores:[18,.7,.6],stain:[`#3c4a35`,4.2,.66,.5],rough:[.16,.44],metal:1,shine:1.5},gold:{grain:[8,8,8],tone:.16,relief:.005,rough:[.1,.3],metal:1,shine:1.7},ice:{grain:[3,3,3],tone:.26,relief:.018,cracks:[3.4,.075,.4,`#f6fcff`,.95],pores:[15,.68,.5],rough:[.03,.24],shine:1.25,through:.46,rim:.55,clear:.34},crystal:{grain:[5,5,5],tone:.3,relief:.002,cracks:[2.6,.08,0,`#ffffff`,.35],rough:[.02,.12],shine:1.9,through:.62,rim:.5,clear:.58},bone:{grain:[12,5,12],tone:.34,own:.34,relief:.01,cracks:[7,.06,.8,`#3d2a16`,.6],pores:[38,.64,.6],stain:[`#5b3f20`,3.2,.52,.55],rough:[.5,.8],shine:.35,through:.06},shell:{grain:[4,4,4],tone:.12,relief:.005,pores:[44,.58,.9],rough:[.34,.62],shine:.55,through:.16},leaf:{grain:[7,24,7],tone:.34,relief:.006,rough:[.34,.62],shine:.55,through:.5},petal:{grain:[16,5,5],tone:.14,relief:.003,rough:[.5,.76],shine:.3,through:.55},flesh:{grain:[5,5,5],tone:.2,relief:.006,rough:[.2,.48],shine:.7,through:.5},cloth:{grain:[24,24,24],tone:.1,relief:.003,stain:[`#8a7450`,2.1,.62,.22],rough:[.9,1],shine:.08,through:.3,own:.34},rope:{grain:[34,9,34],tone:.44,relief:.01,rough:[.88,1],shine:.1,own:.4},lacquer:{grain:[6,6,6],tone:.1,relief:.001,rough:[.05,.16],shine:1.25},feather:{grain:[7,44,7],tone:.18,relief:.004,rough:[.56,.84],shine:.24,through:.34,own:.42},ink:{grain:[4,4,4],tone:.3,relief:.014,rough:[.03,.14],shine:1.7,rim:.35},chitin:{grain:[7,7,7],tone:.18,relief:.004,rough:[.1,.28],metal:.45,shine:1.45},scales:{grain:[34,34,34],tone:.26,relief:.008,rough:[.12,.34],metal:.5,shine:1.35},paper:{grain:[22,22,22],tone:.1,relief:.003,stain:[`#4a3722`,2.6,.6,.42],rough:[.86,1],shine:.08,through:.08},silk:{grain:[70,5,70],tone:.14,relief:.002,rough:[.34,.56],shine:.55,through:.2},fur:{grain:[5,44,44],tone:.62,relief:.02,rough:[.72,.96],shine:.16,rim:.3},water:{grain:[5,3,5],tone:.34,relief:.03,cracks:[3.6,.2,-.5,`#f2fffb`,.8],rough:[.02,.16],shine:1.5,through:.55,rim:.35,clear:.72,flow:[0,1.5,-.5]},moon:{grain:[3.4,3.4,3.4],tone:.44,relief:.03,pores:[7,.6,1],rough:[.95,1],shine:0,own:1.15,rim:.12},obsidian:{grain:[4,4,4],tone:.24,relief:.004,cracks:[3.1,.07,.3,`#6a4a9c`,.35],rough:[.03,.16],shine:1.6,rim:.4}},x=`
  float grit_(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float lump_(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(grit_(i), grit_(i + vec3(1., 0., 0.)), f.x), mix(grit_(i + vec3(0., 1., 0.)), grit_(i + vec3(1., 1., 0.)), f.x), f.y),
      mix(mix(grit_(i + vec3(0., 0., 1.)), grit_(i + vec3(1., 0., 1.)), f.x), mix(grit_(i + vec3(0., 1., 1.)), grit_(i + vec3(1., 1., 1.)), f.x), f.y), f.z);
  }`,S=`vec3(-.5215, .7422, .4212)`,C=`
  varying vec3 vBody, vLaid, vCell; varying float vMirror;
  uniform vec3 rimColor, grain, streak, crackInk, stainInk, floorTint, floorGlow, burnInk, flow;
  uniform vec4 cracks, pores, stain, gloss, own;
  uniform float relief, tone, veins, heat, worn, crumb, clear, floorOn, clock, burning; uniform sampler2D floorMap; uniform mat3 floorUv;
  float tone_, fine_, crack_, stain_, pore_, high_, hollow_, ember_, slab_;
  ${x}
  /** Lo que se repite más deprisa que los píxeles se borra: la bandera chisporroteaba como un televisor sin antena. */
  float keep_(float often) { return 1. - smoothstep(.28, .85, often); }
  float pace_(vec3 p) { vec3 w = fwidth(p); return max(w.x, max(w.y, w.z)); }
  /** Un cielo de mentira para los brillos: suelo oscuro, horizonte claro y una ventana grande a la izquierda. Sin algo que reflejar, el latón es una mancha amarilla. */
  vec3 studio_(vec3 r, float rough) {
    vec3 c = mix(vec3(.085, .070, .056), vec3(.36, .39, .46), smoothstep(-.30, .28, r.y));
    c = mix(c, vec3(.70, .78, .92), smoothstep(.15, .95, r.y));
    float line = abs(r.y - .06) * mix(8., 2.6, rough);
    c += vec3(.46, .42, .35) * exp(-line * line) * (1. - rough * .6) * .6;
    c += vec3(1., .92, .80) * pow(max(dot(r, ${S}), 0.), mix(70., 4., rough)) * mix(3.4, .55, rough);
    return c + rimColor * pow(max(dot(r, vec3(.77, .23, -.60)), 0.), mix(26., 4., rough)) * mix(.9, .25, rough);
  }`,w=`#include <color_fragment>
  {
    // Entre losa y losa hay una junta por la que se ve lo de abajo: lo que esperaba hundido asomaba como un marco.
    if (vCell.y < -.004 && max(abs(vCell.x), abs(vCell.z)) > .455) discard;
    vec3 at = vBody + flow * clock, q = at * grain; float w = pace_(q);
    tone_ = (lump_(q) - .5) * .56 * keep_(w) + (lump_(q * 2.07 + 3.1) - .5) * .29 * keep_(w * 2.07) + (lump_(q * 4.3 + 7.7) - .5) * .15 * keep_(w * 4.3);
    tone_ = clamp(tone_ * 1.75 + .5, 0., 1.);
    fine_ = .5 + (lump_(q * 3.3 + 5.) - .5) * keep_(w * 3.3);
    float split = abs(lump_(at * streak * cracks.x + tone_ * .55) - .5) * 2.;
    crack_ = cracks.w * (1. - smoothstep(0., cracks.y, split));
    pore_ = pores.w * smoothstep(pores.y, pores.y + .14, lump_(at * pores.x + 3.)) * keep_(pace_(at * pores.x));
    high_ = (tone_ - .5) + (fine_ - .5) * .4 - crack_ * cracks.z - pore_ * pores.z;
    // La sombra de los huecos, según lo hondos que sean: a una tela le salían las mismas manchas que a una roca.
    hollow_ = mix(1., clamp(.72 + high_ * .75, .22, 1.06), clamp(.12 + relief * 60., 0., 1.));
    slab_ = floorOn > .5 && floorOn < 1.5 ? step(.5, vLaid.z) : 0.;
    if (floorOn > 1.5) diffuseColor.rgb *= textureLod(floorMap, (floorUv * vec3(.5, .5, 1.)).xy, 5.).rgb * floorTint * 1.5;
    else if (floorOn > .5) diffuseColor.rgb = mix(diffuseColor.rgb * textureLod(floorMap, (floorUv * vec3(.5, .5, 1.)).xy, 5.).rgb * floorTint * 1.35, texture2D(floorMap, (floorUv * vec3(vLaid.xy, 1.)).xy).rgb * floorTint, slab_);
    ember_ = burning * smoothstep(.07, .42, vColor.r - vColor.b * 1.3) * (1. - slab_);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.032, .024, .022), ember_);
    stain_ = stain.z * smoothstep(stain.y, stain.y + .17, lump_(at * stain.x + 11.) + (1. - hollow_) * .22) * (1. - slab_);
    diffuseColor.rgb *= mix(1., mix(1. - tone, 1. + tone * .75, tone_) * mix(1., hollow_, .8), 1. - slab_ * .9);
    diffuseColor.rgb = mix(diffuseColor.rgb, crackInk, clamp(crack_ * veins, 0., 1.) * (1. - slab_));
    diffuseColor.rgb = mix(diffuseColor.rgb, stainInk * mix(.55, 1.3, fine_), stain_);
    // Se deshace en polvo por donde es más floja, no toda a la vez.
    if (worn > 0. && lump_(at * crumb * 7. + 2.) * .6 + lump_(at * crumb * 19.) * .4 < worn * 1.2 - .1) discard;
  }`,T=`#include <normal_fragment_maps>
  {
    // Una pieza reflejada (la otra hoja de la puerta) enseña la cara contraria y recibía la luz por detrás.
    normal *= vMirror;
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
    float det = dot(px, r1) * faceDirection * vMirror, bump = high_ * relief * (1. - slab_ * .8);
    // Con tope: una pieza lejana junta muchos poros en un píxel y el relieve se volvía nieve.
    float most = length(px) * 1.1, up = clamp(dFdx(bump), -most, most), down = clamp(dFdy(bump), -most, most);
    vec3 tilt = abs(det) * normal - sign(det) * (up * r1 + down * r2);
    normal = dot(tilt, tilt) > 1e-20 ? normalize(tilt) : normal;
  }`,E=`#include <emissivemap_fragment>
  {
    vec3 eye = normalize(vViewPosition), key = normalize((viewMatrix * vec4(${S}, 0.)).xyz);
    float nv = clamp(abs(dot(normal, eye)), 0., 1.), lit = clamp(dot(normal, key) * .62 + .38, 0., 1.);
    lit *= lit;
    // La luz propia también tiene lado: igual por todas partes borraba el volumen.
    totalEmissiveRadiance += diffuseColor.rgb * (1. - metalnessFactor * .4) * own.x * (.14 + 1.55 * lit);
    totalEmissiveRadiance += diffuseColor.rgb * own.y * (.34 + .66 * pow(1. - nv, 1.5)) * (.55 + .45 * tone_);
    vec3 bounce = inverseTransformDirection(reflect(-eye, normal), viewMatrix), f0 = mix(vec3(.045), diffuseColor.rgb, metalnessFactor);
    vec3 mirror = f0 + (max(vec3(1. - roughnessFactor), f0) - f0) * pow(1. - nv, 5.), glare = mirror * studio_(bounce, roughnessFactor) * gloss.w * mix(1., hollow_, .8) * (1. - slab_);
    totalEmissiveRadiance += glare + rimColor * pow(1. - nv, 3.4) * own.z * (.3 + .7 * lit);
    if (slab_ > .5) totalEmissiveRadiance += diffuseColor.rgb * floorGlow;
    float hot = heat * max(ember_ * (.35 + .95 * tone_), crack_ * own.w);
    // Casi sin verde: el revelado de la mesa aclara lo muy brillante y la lava salía color crema.
    totalEmissiveRadiance += burnInk * (hot + hot * hot * .24) + vec3(.10, .075, .03) * hot * hot;
    if (clear > 0.) diffuseColor.a = clamp(vColor.a * mix(clear, 1., pow(1. - nv, 1.7)) + crack_ * veins * .45 + max(glare.r, glare.b) * .8 + (1. - hollow_) * .25, 0., 1.);
  }`,D=(()=>{let e=new c(new Uint8Array([255,255,255,255]),1,1,i);return e.needsUpdate=!0,e})(),O={map:null,uv:new l,tint:new a(`#857e72`),glow:new a(0,0,0)},k=new d(0,1,0,0),A=(e,t,{along:n=`x`,floor:r,veinsBurn:i=0,embers:o=!1,burn:c,sway:f,chain:p,tweak:m}={})=>{let h={...b[e],...m},{grain:[g,_,v],cracks:y,pores:x,stain:S,rough:[A,j],metal:M=0,shine:N=.3,own:P=.28,through:F=0,rim:I=.12,clear:L=0,flow:R=[0,0,0],streak:z=[1,1,1]}=h,B=new u({vertexColors:!0,transparent:L>0,side:2,roughness:1,metalness:M});B.forceSinglePass=!0;let V={rimColor:{value:new a(t)},grain:{value:n===`y`?new s(_,g,v):n===`z`?new s(_,v,g):new s(g,_,v)},streak:{value:new s(...z)},tone:{value:h.tone},relief:{value:h.relief},cracks:{value:y?new d(y[0],y[1],y[2],1):k},crackInk:{value:new a(y?.[3]??`#000000`)},veins:{value:y?.[4]??0},pores:{value:x?new d(x[0],x[1],x[2],1):k},stain:{value:S?new d(S[1],S[2],S[3],0):k},stainInk:{value:new a(S?.[0]??`#000000`)},gloss:{value:new d(A,j,M,N)},own:{value:new d(P,F,I,i)},heat:{value:0},worn:{value:0},crumb:{value:h.crumb??1},clock:{value:0},clear:{value:L},burning:{value:+!!o},burnInk:{value:c?new a(c).multiplyScalar(1.7):new a(1.9,.235,.014)},flow:{value:new s(...R)},floorOn:{value:r===`slab`?1:r===`chip`?2:0},floorMap:{value:D},floorUv:{value:new l},floorTint:{value:new a(O.tint)},floorGlow:{value:new a(0,0,0)},apart:{value:p===void 0?new s(1.37,.61,.93):new s(-p,0,0)},sway:{value:f?new d(f[0],f[1],f[2],+(f[3]===`y`)):new d}};return B.userData.knobs={heat:V.heat,worn:V.worn,clock:V.clock,setFloor:e=>{V.floorMap.value=e.map??D,V.floorUv.value.copy(e.uv),V.floorTint.value.copy(e.tint),V.floorGlow.value.copy(e.glow)}},B.onBeforeCompile=e=>{Object.assign(e.uniforms,V),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec3 laid; varying vec3 vBody, vLaid, vCell; varying float vMirror; uniform vec4 sway; uniform vec3 apart; uniform float clock;
float wind_(vec3 p) { return mix(p.x, p.y, sway.w) * sway.y - clock * sway.z + p.y * .9 * (1. - sway.w); }`).replace(`#include <beginnormal_vertex>`,`#include <beginnormal_vertex>
        if (sway.x > 0.) { float a = wind_(position), far_ = abs(mix(position.x, position.y, sway.w)); objectNormal.x -= (1. - sway.w) * objectNormal.z * sway.x * far_ * sway.y * (cos(a) + cos(a * 2.3 + 1.)); }`).replace(`#include <project_vertex>`,`#include <project_vertex>
        {
          vec4 stands_ = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            stands_ = instanceMatrix * stands_;
          #endif
          vCell = mat3(modelMatrix) * stands_.xyz / length(modelMatrix[1].xyz);
        }`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        vLaid = laid;
        // Cada copia lleva su propio trozo de dibujo: veinte eslabones con la misma mancha parecían de molde.
        vBody = position; vMirror = 1.;
        #ifdef USE_INSTANCING
          vMirror = determinant(mat3(instanceMatrix)) < 0. ? -1. : 1.;
          vBody += float(gl_InstanceID) * apart;
        #endif
        if (sway.x > 0.) { float a = wind_(position), far_ = abs(mix(position.x, position.y, sway.w)); transformed += mix(vec3(0., 0., 1.), vec3(1., 0., .4), sway.w) * (sin(a) + .45 * sin(a * 2.3 + 1.)) * sway.x * far_; }`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>${C}`).replace(`#include <color_fragment>`,w).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = slab_ > .5 ? .82 : clamp(mix(gloss.x, gloss.y, fine_ * .55 + tone_ * .45) + crack_ * .2 + stain_ * .4, .03, 1.);`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
metalnessFactor = gloss.z * (1. - stain_) * (1. - slab_);`).replace(`#include <normal_fragment_maps>`,T).replace(`#include <emissivemap_fragment>`,E)},B.customProgramCacheKey=()=>`materia-de-entrada`,B},j={dust:[0,4],flame:[4,4],smoke:[8,4],splash:[12,4]},M=`/assets/terrain/humo-atlas-v1.webp`,N,P=()=>(N||(N=typeof document>`u`?D:new r().load(e(M)),N.colorSpace=``,N.minFilter=o),N),F=`
  attribute vec4 color;
  varying vec4 vInk; varying vec2 vAt; varying float vWhich, vHigh;
  void main() {
    // La última fila de la matriz de cada copia no sirve para colocarla: por ahí viajan su tinte y cuánto se ve.
    vInk = color * vec4(instanceMatrix[0].w, instanceMatrix[1].w, instanceMatrix[2].w, instanceMatrix[3].w);
    vAt = uv; vWhich = float(gl_InstanceID);
    vec3 spot = (instanceMatrix * vec4(position, 1.)).xyz;
    vHigh = spot.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.);
  }`,I=`
  varying vec4 vInk; varying vec2 vAt; varying float vWhich, vHigh;
  uniform float time, bite, solid, puff, reveal, burns, thick, lights, cold; uniform vec2 grain, drift, sheet; uniform sampler2D smoke;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
  }
  void main() {
    float a = vInk.a; vec3 ink = vInk.rgb;
    if (puff > 1.5) {
      float which = sheet.x + mod(vWhich * 3. + floor(vWhich / sheet.y), sheet.y), life = clamp(a / thick, 0., 1.);
      bool flame = sheet.x > 3.5 && sheet.x < 4.5; vec2 at = vAt;
      // El dibujo está quieto: lo que da vida a la llama es el aire, que la retuerce hacia arriba.
      if (flame) at.x += ((noise(vec2(at.x * 2.4 + vWhich * 3.7, at.y * 2.2 - time * 11.)) - .5) * .34 + (noise(vec2(at.x * 6. + vWhich, at.y * 5. - time * 19.)) - .5) * .13) * at.y;
      vec4 s = texture2D(smoke, (vec2(mod(which, 4.), 3. - floor(which / 4.)) + clamp(at, .012, .988)) / 4.);
      if (flame) {
        // Del rojo oscuro de las puntas al amarillo del corazón. Con más verde en las puntas parecían palomitas.
        float f = clamp((s.r - (1. - life) * .62) / (1. - (1. - life) * .30), 0., 1.);
        ink *= mix(vec3(3.6 * pow(f, 1.5), 2.2 * pow(f, 3.1), .62 * pow(f, 6.5)), vec3(1.25 * pow(f, 2.3) + .03 * f, 1.15 * pow(f, 5.6), 3.3 * pow(f, 1.7) + .05 * f), cold);
        a = smoothstep(.03, .42, f) * min(1., thick) * smoothstep(-.02, .06, vHigh);
      } else {
        float cut = (1. - life) * .66;
        a = smoothstep(cut, cut + .78 - .30 * (1. - life), s.a) * min(1., thick) * smoothstep(0., .22, life);
        // Y no se corta contra la losa: una bocanada plana clavada en el suelo dejaba una raya.
        a *= sheet.x < 11.5 ? smoothstep(-.03, .20, vHigh) : 1.;
        // En el polvo, cada bocanada apenas tiene luz y sombra propias: con ellas, cada una era una bola.
        float key = sheet.x < .5 ? mix(.52, s.r, .42) : s.r, sky = sheet.x < .5 ? mix(.74, s.b, .45) : s.b;
        ink = ink * (sky * vec3(.50, .54, .62) + key * vec3(1.14, 1.07, .97)) + mix(vec3(.5), ink, .5) * s.g * (sheet.x > 11.5 ? .75 : .16);
        float fire = burns * smoothstep(.34, .80, life);
        ink = mix(ink, vec3(3.0 * pow(s.r, 1.2), .85 * pow(s.r, 2.3), .07 * pow(s.r, 4.)) + vec3(.30, .028, .002), clamp(fire * (.45 + s.a), 0., 1.));
      }
    } else if (puff > .5) {
      float d = length(vAt * 2. - 1.);
      a *= pow(smoothstep(1., 0., d), 1.6);
    } else if (bite > 0.) {
      // Cada copia muerde por otro sitio: ocho franjas de nieve con el mismo dibujo se leían como una reja.
      vec2 at = vAt * grain + vWhich * vec2(3.7, 1.9);
      float n = noise(at + drift * time) * .62 + noise(at * 2.1 - drift * time * .6 + 4.) * .38;
      a *= mix(1., smoothstep(.30, .66, n), bite);
    }
    a *= smoothstep(reveal, reveal - .12, vAt.x);
    if (a < .004) discard;
    if (lights > .5) { gl_FragColor = vec4(ink * a, 0.); return; }
    gl_FragColor = vec4(ink, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Por encima de 1 deslumbra, pero no tapa más.
    gl_FragColor = vec4(gl_FragColor.rgb * a, min(a, 1.) * solid);
  }`,L=({solid:e,grain:r=[1,1],drift:i=[0,0],bite:a=0,puff:o,burns:s=!1,cold:c=!1,thick:l=1,lights:u=!1})=>new n({vertexShader:F,fragmentShader:I,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,side:2,...u?{blending:5,blendEquation:100,blendSrc:208,blendDst:201,blendSrcAlpha:200,blendDstAlpha:201}:{blending:1},uniforms:{time:{value:0},reveal:{value:2},solid:{value:e},bite:{value:a},puff:{value:typeof o==`string`?2:+!!o},burns:{value:+!!s},cold:{value:+!!c},thick:{value:l},lights:{value:+!!u},sheet:{value:new t(...typeof o==`string`?j[o]:[0,1])},smoke:{value:P()},grain:{value:new t(...r)},drift:{value:new t(...i)}}}),R=`
  varying vec3 vAt, vFrom;
  void main() { vAt = position; vFrom = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,z=`
  varying vec3 vAt, vFrom;
  uniform mat4 projectionMatrix, modelViewMatrix;
  uniform float time, open, wide, deep, square, glowing, stars, sunk; uniform vec3 wallHigh, wallLow, bottom, glow;
  ${x}
  float rim(vec2 p) {
    float a = atan(p.y, p.x), ragged = square > .5 ? 0. : .085 * sin(a * 5. + 1.) + .055 * sin(a * 11. + 2.3) + .035 * sin(a * 19.);
    return (square > .5 ? max(abs(p.x), abs(p.y)) : length(p)) - wide * open * (1. + ragged);
  }
  void main() {
    float edge = rim(vAt.xz);
    if (edge > 0.) discard;
    vec3 way = normalize(vAt - vFrom), at = vAt; float leap = deep / max(.05, -way.y) / 20.; bool wall = false;
    for (int i = 0; i < 20; i++) { at += way * leap; if (rim(at.xz) > 0.) { wall = true; break; } }
    // Un paso fino más: a saltos, la pared salía con escalones.
    if (wall) { vec3 back = at - way * leap; for (int i = 0; i < 4; i++) { vec3 half_ = (back + at) * .5; if (rim(half_.xz) > 0.) at = half_; else back = half_; } }
    float down = clamp(-at.y / deep, 0., 1.); vec3 c;
    float rough = lump_(at * vec3(9., 15., 9.)) * .6 + lump_(at * vec3(21., 33., 21.)) * .4;
    if (wall) {
      c = mix(wallHigh, wallLow, down) * mix(.45, 1.35, rough) * mix(1., .22, down);
      // La pared del fondo recibe la luz; la de este lado queda en sombra.
      c *= .55 + .9 * smoothstep(.2, -.6, at.z / max(.1, wide));
    } else c = bottom * mix(.5, 1.3, rough);
    if (glowing > 0.) {
      float crust = lump_(vec3(at.xz * 6. + vec2(time * .35, 0.), time * .5)) * .6 + lump_(vec3(at.xz * 13. - time * .2, time * .7)) * .4;
      c = wall ? c + glow * pow(down, 1.5) * 1.5 * (.5 + rough) : mix(glow * vec3(1.9, 1.15, .7), bottom, smoothstep(.44, .60, crust));
      c += glow * .22 * (1. - down);
    }
    if (stars > .5 && !wall) { vec2 s = at.xz * 24.; vec3 cell = vec3(floor(s), 3.); float lit = step(.86, grit_(cell)); c += vec3(.8, .75, 1.) * lit * smoothstep(.32, .0, length(fract(s) - .5)) * (1.2 + sin(time * 9. + grit_(cell + 5.) * 40.)); c += vec3(.28, .09, .5) * lump_(vec3(at.xz * 3.4, time * .4)); }
    // El borde se ensombrece: si no, el recorte se veía a dientes de sierra.
    gl_FragColor = vec4(c * smoothstep(.004, -.030, edge), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Lo que asoma por el hueco se ve hasta el canto de abajo de la losa. Más hondo, asomarían las tripas de la mesa.
    vec4 mouth = projectionMatrix * modelViewMatrix * vec4(vAt + way * (min(-at.y, sunk) / max(.05, -way.y)), 1.);
    gl_FragDepth = sunk > 0. ? mouth.z / mouth.w * .5 + .5 : gl_FragCoord.z;
  }`,B=({wide:e,deep:t,square:r=!1,walls:[i,o],bottom:s,glow:c,stars:l=!1},u=0)=>new n({vertexShader:R,fragmentShader:z,side:2,depthFunc:u?1:3,uniforms:{time:{value:0},open:{value:0},wide:{value:e},deep:{value:t},square:{value:+!!r},glowing:{value:+!!c},stars:{value:+!!l},sunk:{value:u},wallHigh:{value:new a(i)},wallLow:{value:new a(o)},bottom:{value:new a(s)},glow:{value:new a(c??`#000000`)}}}),V=e=>`/assets/nexus/${e}.glb`;export{B as a,v as c,p as d,f,A as i,_ as l,O as n,L as o,m as p,M as r,h as s,V as t,y as u};