import{a as e,n as t,t as n}from"./jsx-runtime-n5LQ9ujS.js";import{U as r}from"./three.core-Co-9pgkG.js";import{p as i}from"./Texture-DmHbyFFd.js";var a=e(t(),1),o=n(),s=`
varying vec2 vUv;
uniform vec2 uSize;
void main() {
  vUv = uv;
  // Siempre de cara, pero sin tumbarse: una llama vista desde arriba sigue subiendo.
  vec4 root = modelViewMatrix * vec4(0., 0., 0., 1.);
  vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
  root.xyz += vec3(position.x * uSize.x, 0., 0.) + up * (position.y + .5) * uSize.y;
  gl_Position = projectionMatrix * root;
}`,c=`
varying vec2 vUv;
uniform float uTime, uSeed;
uniform vec3 uCore, uTip;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float t = uTime + uSeed;
  float y = vUv.y;
  // La base está sujeta a la mecha; solo la punta baila.
  float sway = (noise(vec2(uSeed, y * 2.2 - t * 1.9)) - .5) * y * .75;
  float x = (vUv.x - .5) * 2. + sway;
  float width = mix(.62, .02, pow(y, .85)) * (.82 + .3 * noise(vec2(y * 3.4 - t * 3.1, uSeed * 3.)));
  float body = smoothstep(width, width * .25, abs(x)) * smoothstep(0., .1, y) * smoothstep(1., .5, y);
  float heart = smoothstep(width * .62, 0., abs(x)) * smoothstep(.62, .06, y);
  vec3 color = mix(uTip, uCore, clamp(heart * 1.2 + (1. - y) * .25, 0., 1.));
  gl_FragColor = vec4(color * (1. + heart * .7), body);
  #include <colorspace_fragment>
}`;function l({position:e,size:t=.34,core:n=`#fff0b4`,tip:l=`#ff7a24`,light:u=`#ffad63`,intensity:d=.75,distance:f=3.2,reducedMotion:p=!1}){let m=(0,a.useRef)(null),h=(0,a.useMemo)(()=>Math.abs(Math.sin(e[0]*12.9+e[2]*78.2)*43.7),[e]),g=(0,a.useRef)(null),_=(0,a.useMemo)(()=>({uTime:{value:0},uSeed:{value:h},uSize:{value:[t*.8,t*1.7]},uCore:{value:new r(n)},uTip:{value:new r(l)}}),[h,t,n,l]);return i(({clock:e})=>{if(p)return;let t=e.elapsedTime;g.current&&(g.current.uniforms.uTime.value=t),m.current&&(m.current.intensity=d*(.86+.09*Math.sin(t*9.1+h)+.07*Math.sin(t*17.3+h*2)+.05*Math.sin(t*3.7+h*5)))}),(0,o.jsxs)(`group`,{position:[...e],children:[(0,o.jsxs)(`mesh`,{raycast:()=>null,frustumCulled:!1,children:[(0,o.jsx)(`planeGeometry`,{args:[1,1]}),(0,o.jsx)(`shaderMaterial`,{ref:g,vertexShader:s,fragmentShader:c,uniforms:_,transparent:!0,depthWrite:!1,blending:2,toneMapped:!1})]}),(0,o.jsx)(`pointLight`,{ref:m,position:[0,t*.5,0],color:u,intensity:d,distance:f,decay:2})]})}export{l as t};