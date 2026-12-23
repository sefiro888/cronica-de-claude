/**
 * «Pintura viva»: anima una ilustración fija sin deformar sus figuras.
 *
 * El movimiento sale de un mapa hecho a mano (tools/pinturas/mapas.py): el agua
 * y las nubes fluyen, el fuego tiembla y la magia late; lo demás se queda quieto
 * y solo se separa en profundidad al mover la cámara.
 */
export const LIVING_VERTEX = `#version 300 es
in vec2 at; void main(){ gl_Position=vec4(at,0.,1.); }`

export const LIVING_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uArt, uFlow, uDepth;
uniform vec2 uSize, uArtSize, uFocus, uLook;
uniform float uTime, uStorm, uEmbers, uZoom;
uniform vec3 uTint;
out vec4 outColor;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 h22(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.; a*=.5; } return s; }

/* El nivel se fija a mano: con derivadas automáticas saldrían líneas de un píxel
   allí donde la corriente cambia de fase. */
float uLod;
vec3 art(vec2 uv){ return textureLod(uArt,uv,uLod).rgb; }
/* Dos copias desfasadas de la corriente que se funden: nunca se ve el salto. */
vec3 flowing(vec2 uv,vec2 v,float period,float reach){
  float o=noise(uv*vec2(9.,6.))*.9, a=fract(uTime/period+o), b=fract(a+.5);
  return mix(art(uv-v*(a-.5)*reach),art(uv-v*(b-.5)*reach),abs(2.*a-1.));
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);
  float cover=max(uSize.x/uArtSize.x,uSize.y/uArtSize.y)*uZoom;
  uLod=max(0.,-log2(cover)-.15);
  vec2 shown=uSize/(uArtSize*cover);
  vec2 uv=px/uSize*shown+(1.-shown)*uFocus;
  // Profundidad: lo cercano se mueve más que lo lejano.
  vec2 look=uLook*.018+vec2(sin(uTime*.13),cos(uTime*.11)*.5)*.0035;
  vec2 q=uv; for(int i=0;i<3;i++) q=uv+look*(textureLod(uDepth,q,0.).r-.42);
  uv=clamp(q,.001,.999);
  vec3 map=textureLod(uFlow,uv,0.).rgb, deep=textureLod(uDepth,uv,0.).rgb;
  vec2 v=(map.rg*255.-128.)/127.; v*=smoothstep(.02,.07,length(v));
  float fire=map.b, magic=deep.g, mist=deep.b, speed=length(v);
  // El aire caliente ondula por encima de las llamas.
  uv+=vec2(noise(uv*vec2(90.,60.)+vec2(0.,uTime*3.2))-.5,noise(uv*vec2(70.,80.)+vec2(9.,uTime*3.6))-.5)*fire*.0055;
  vec3 slow=flowing(uv,v,9.,.052), fast=flowing(uv,v,1.7,.030);
  vec3 col=speed<.004?art(uv):mix(slow,fast,smoothstep(.40,.62,speed));
  // Destellos que bajan con el agua.
  float falls=smoothstep(.55,.9,speed)*(1.-fire);
  col+=falls*smoothstep(.62,.92,noise(uv*vec2(330.,60.)-vec2(0.,uTime*7.)))*.16;
  // Fuego: tiembla a su aire en cada hoguera y tiñe lo que tiene alrededor.
  float beat=.62+.75*noise(vec2(uTime*5.5,floor(uv.x*14.)+floor(uv.y*9.)*7.))*noise(vec2(uTime*2.1,uv.x*9.));
  float glow=textureLod(uFlow,uv,4.2).b;
  col*=1.+fire*(beat*1.5-.55); col+=vec3(1.,.36,.07)*glow*(beat-.35)*.42;
  // Magia: un latido lento con vetas que la recorren.
  float pulse=.5+.5*sin(uTime*1.15+uv.y*5.), vein=smoothstep(.5,.85,fbm(uv*vec2(26.,20.)+vec2(uTime*.35,-uTime*.6)));
  vec3 aura=textureLod(uArt,uv,4.6).rgb; float around=textureLod(uDepth,uv,4.).g;
  col+=col*magic*(pulse*.28+vein*.60)+aura*around*(.05+.26*pulse);
  // Niebla propia, por delante de lo lejano.
  float veil=smoothstep(.42,.86,fbm(uv*vec2(3.2,5.)+vec2(-uTime*.030,uTime*.006)))*mist;
  col=mix(col,mix(vec3(.72,.76,.84),aura*1.35+.05,.72),veil*.30);
  // Tormenta: relámpagos que encienden las nubes.
  if(uStorm>0.){ float s=floor(uTime*.55), r=h2(vec2(s,3.)), ph=fract(uTime*.55); float bolt=step(.45,r)*(exp(-ph*16.)+.7*exp(-abs(ph-.14)*38.)); float at=.30+.62*h2(vec2(s,7.)); col+=col*vec3(.75,.92,1.25)*bolt*uStorm*(.35+2.2*mist+1.4*magic)*exp(-abs(uv.x-at)*2.6); }
  // Pavesas en tres distancias.
  if(uEmbers>0.) for(int i=0;i<3;i++){ float k=float(i), z=9.+k*7.; vec2 p=px/uSize.y*z+uLook*(.9-k*.25); p.y+=uTime*(.55+k*.22); p.x+=sin(p.y*.7+k*3.+uTime*.3)*.55+uTime*.10; vec2 id=floor(p), e=h22(id+k*31.); if(e.x>.30)continue; vec2 c=fract(p)-.2-.6*h22(id+k*11.+4.); float l=length(c*vec2(1.,.75)), life=.5+.5*sin(uTime*(1.5+e.y*3.)+e.x*60.); col+=mix(vec3(1.,.36,.06),vec3(1.,.78,.36),e.y)*(.0016/(l*l+.0010))*.32*life*uEmbers*smoothstep(.45,.10,l); }
  col*=mix(vec3(1.),uTint*1.5,.10);
  outColor=vec4(col,1.);
}`
