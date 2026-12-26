import{a as e,n as t,t as n}from"./jsx-runtime-n5LQ9ujS.js";import{$i as r,Ar as i,Hi as a,Ln as o,Or as s,Qr as c,U as l,Vn as u,Wa as d,Xi as f,co as p,eo as m,ft as h,kr as g,rr as _,to as v}from"./three.core-Co-9pgkG.js";import{p as y,y as b}from"./Texture-DmHbyFFd.js";import{n as x,t as S}from"./reflectionSkip-DO07K7yT.js";import{t as C}from"./usePageVisibility-BgL8W6zB.js";import{o as w}from"./scenarioMood-DSGmeHTK.js";var T=e(t(),1),E,D=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};function O(){if(E)return E;let e=new Uint8Array(512*512*4);for(let t=0;t<512;t+=1)for(let n=0;n<512;n+=1){let r=n/512*5,i=t/512*5,a=Math.floor(r),o=Math.floor(i),s=1/0,c=1/0;for(let e=o-1;e<=o+1;e+=1)for(let t=a-1;t<=a+1;t+=1){let n=(t+5)%5,a=(e+5)%5,o=t+.2+D(n,a)*.6,l=e+.2+D(n+31,a+17)*.6,u=Math.hypot(r-o,i-l);u<s?(c=s,s=u):u<c&&(c=u)}let l=c-s,u=Math.min(1,Math.max(0,Math.sin(r*7+i*3)*1.8+.6)),d=Math.max(0,1-l/.009)*u,f=Math.max(0,1-l/.045)*.035+(.5+.5*Math.sin(r*Math.PI*2/5+Math.cos(i*Math.PI*2/5)))*.085,p=D(n,t),m=(t*512+n)*4;e[m]=d*255,e[m+1]=Math.min(1,f+p*.07)*255,e[m+2]=p>.992?(p-.992)/.008*255:0,e[m+3]=255}let t=new h(e,512,512,c);return t.colorSpace=``,t.wrapS=t.wrapT=a,t.magFilter=o,t.minFilter=u,t.generateMipmaps=!0,t.anisotropy=8,t.needsUpdate=!0,E=t,t}var k,A;function j(){if(k)return k;let e=new Uint8Array(256*256*4);for(let t=0;t<256;t+=1)for(let n=0;n<256;n+=1){let r=n/256*Math.PI*2,i=t/256*Math.PI*2,a=Math.sin(i*35+Math.sin(r*3)*.65),o=(Math.sin(r*3+Math.cos(i*2))*.5+.5)*22+a*1.5+D(n,t)*14,s=(t*256+n)*4;e[s]=141+o,e[s+1]=166+o,e[s+2]=180+o,e[s+3]=255}return k=new h(e,256,256,c),k.colorSpace=f,k.wrapS=k.wrapT=a,k.magFilter=o,k.minFilter=u,k.generateMipmaps=!0,k.anisotropy=8,k.needsUpdate=!0,k}function M(){if(A)return A;let e=new Uint8Array(16384*4);for(let t=0;t<128;t+=1)for(let n=0;n<128;n+=1){let r=e=>{let r=n/128*e,i=t/128*e,a=Math.floor(r),o=Math.floor(i),s=(r-a)*(r-a)*(3-2*(r-a)),c=(i-o)*(i-o)*(3-2*(i-o)),l=(t,n)=>D((a+t)%e,(o+n)%e),u=l(0,0)*(1-s)+l(1,0)*s,d=l(0,1)*(1-s)+l(1,1)*s;return u*(1-c)+d*c},i=r(3)*.5+r(7)*.32+r(19)*.18,a=Math.min(1,Math.max(0,(i-.36)/.24)),o=a*a*(3-2*a),s=(t*128+n)*4;e[s]=e[s+1]=e[s+2]=o*255,e[s+3]=255}return A=new h(e,128,128,c),A.colorSpace=``,A.wrapS=A.wrapT=a,A.magFilter=A.minFilter=o,A.needsUpdate=!0,A}var N=`
  uniform sampler2D uRipples;
  uniform sampler2D uIce;
  uniform sampler2D uReflection;
  uniform vec3 uColor;
  uniform float uHasReflection;
  uniform float uRadius;
  varying vec3 vWorld;
  varying vec4 vReflection;
  #include <fog_pars_fragment>
  void main() {
    vec3 field = texture2D(uIce, vWorld.xz * 0.071).rgb;
    vec2 slope = (texture2D(uRipples, vWorld.xz * 0.12).rg - 0.5) * 0.055;
    vec3 normal = normalize(vec3(slope.x, 1.0, slope.y));
    vec3 view = normalize(cameraPosition - vWorld);
    float fresnel = 0.12 + 0.62 * pow(1.0 - max(dot(view, normal), 0.0), 5.0);
    vec3 color = mix(uColor, vec3(0.32, 0.4, 0.45), field.g * 0.58);
    color = mix(color, uColor * 0.24, field.r * 0.68);
    color += vec3(0.07, 0.1, 0.12) * field.b * 0.4;
    if (uHasReflection > 0.5 && vReflection.w > 0.0) {
      vec2 uv = vReflection.xy / vReflection.w + slope * 0.004;
      vec3 reflected = texture2D(uReflection, clamp(uv, 0.001, 0.999)).rgb;
      color = mix(color, reflected, fresnel * (1.0 - field.g * 0.7 - field.r * 0.2));
    }
    vec3 moon = normalize(vec3(-0.35, 0.65, -0.68));
    float glint = pow(max(dot(reflect(-moon, normal), view), 0.0), 100.0);
    color += vec3(0.28, 0.37, 0.45) * glint * (1.0 - field.g) * 0.18;
    float alpha = 1.0 - smoothstep(uRadius * 0.73, uRadius, length(vWorld.xz));
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`,P=`
  uniform sampler2D uRipples;
  uniform sampler2D uReflection;
  uniform vec3 uColor;
  uniform vec3 uLightColor;
  uniform vec3 uLightDirection;
  uniform float uHasReflection;
  uniform float uTime;
  uniform float uRadius;
  varying vec3 vWorld;
  varying vec4 vReflection;
  #include <fog_pars_fragment>
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec2 p = vWorld.xz;
    float warp = noise(p * 0.31 + vec2(uTime * 0.006, 0.0)) * 3.8;
    float a = dot(p, vec2(0.32, 0.54)) - uTime * 0.65 + warp * 0.42;
    float b = dot(p, vec2(0.73, -0.21)) - uTime * 0.86 + warp;
    float c = dot(p, vec2(3.7, 2.2)) + uTime * 1.4 + noise(p * 0.93) * 4.3;
    float d = dot(p, vec2(8.3, -6.7)) - uTime * 1.7 + noise(p * 2.3) * 6.1;
    vec2 slope = vec2(0.32, 0.54) * cos(a) * 0.2 + vec2(0.73, -0.21) * cos(b) * 0.12
      + vec2(3.7, 2.2) * cos(c) * 0.036 + vec2(8.3, -6.7) * cos(d) * 0.011;
    vec2 fine = texture2D(uRipples, p * 0.19 + vec2(uTime * 0.006, -uTime * 0.008)).rg - 0.5;
    slope += fine * 0.4;
    vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 view = normalize(cameraPosition - vWorld);
    float fresnel = 0.18 + 0.7 * pow(1.0 - max(dot(view, normal), 0.0), 3.0);
    float trough = 0.72 + sin(a) * 0.15 + sin(b) * 0.08 + sin(c) * 0.035;
    vec3 color = uColor * trough;
    float sky = pow(max(dot(normal, normalize(vec3(-0.4, 0.8, 0.3))), 0.0), 9.0);
    color += vec3(0.016, 0.022, 0.026) * sky;
    if (uHasReflection > 0.5 && vReflection.w > 0.0) {
      vec2 uv = vReflection.xy / vReflection.w + slope * 0.018;
      vec3 reflected = texture2D(uReflection, clamp(uv, 0.001, 0.999)).rgb * 0.5;
      reflected += texture2D(uReflection, clamp(uv + vec2(0.0015, -0.001), 0.001, 0.999)).rgb * 0.25;
      reflected += texture2D(uReflection, clamp(uv + vec2(-0.0015, 0.001), 0.001, 0.999)).rgb * 0.25;
      color = mix(color, reflected, fresnel);
    }
    vec3 sun = normalize(uLightDirection);
    float glint = pow(max(dot(reflect(-sun, normal), view), 0.0), 95.0);
    color += uLightColor * glint * 0.28;
    float crest = smoothstep(0.92, 1.0, sin(a + fine.x * 0.8))
      * smoothstep(0.63, 0.85, noise(p * 4.5 + uTime * vec2(0.03, -0.05)))
      * smoothstep(0.3, 0.72, noise(p * 26.0 + vec2(uTime * 0.06, 0.0)));
    color += vec3(0.11, 0.14, 0.14) * crest;
    float alpha = 1.0 - smoothstep(uRadius * 0.75, uRadius, length(p));
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`,F=`
  uniform float uTime;
  uniform mat4 uReflectionMatrix;
  varying vec3 vWorld;
  varying vec4 vReflection;
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec2 p = world.xz;
    world.y += sin(dot(p, vec2(0.32, 0.54)) - uTime * 0.65) * 0.045
      + sin(dot(p, vec2(0.73, -0.21)) - uTime * 0.86) * 0.018;
    vWorld = world.xyz;
    vReflection = uReflectionMatrix * world;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`,I=n(),L;function R(){if(L)return L;let e=new Uint8Array(16384*4);for(let t=0;t<128;t+=1)for(let n=0;n<128;n+=1){let r=n/128*Math.PI*2,i=t/128*Math.PI*2,a=Math.cos(r*5+i*2)*.21+Math.cos(r*11-i*3)*.11,o=Math.cos(r*5+i*2)*.14-Math.cos(r*11-i*3)*.09+Math.sin(i*13+r)*.08,s=(t*128+n)*4;e[s]=(.5+a*.5)*255,e[s+1]=(.5+o*.5)*255,e[s+2]=e[s+3]=255}return L=new h(e,128,128,c),L.colorSpace=``,L.wrapS=L.wrapT=a,L.magFilter=L.minFilter=o,L.needsUpdate=!0,L}var z=`
  uniform mat4 uReflectionMatrix;
  varying vec3 vWorld;
  varying vec4 vReflection;
  #include <fog_pars_vertex>
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vReflection = uReflectionMatrix * world;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`,B=`
  uniform sampler2D uRipples;
  uniform sampler2D uReflection;
  uniform vec3 uColor;
  uniform vec3 uLightColor;
  uniform vec3 uLightDirection;
  uniform float uHasReflection;
  uniform float uTime;
  uniform float uRadius;
  varying vec3 vWorld;
  varying vec4 vReflection;
  #include <fog_pars_fragment>
  void main() {
    vec2 flow = vec2(uTime * 0.002, -uTime * 0.003);
    vec2 slope = texture2D(uRipples, vWorld.xz * 0.075 + flow).rg - 0.5;
    slope += (texture2D(uRipples, vWorld.xz * 0.14 - flow * 0.6).gr - 0.5) * 0.35;
    vec3 normal = normalize(vec3(slope.x * 0.22, 1.0, slope.y * 0.22));
    vec3 view = normalize(cameraPosition - vWorld);
    float fresnel = 0.09 + 0.65 * pow(1.0 - max(dot(view, normal), 0.0), 5.0);
    vec3 color = uColor * (0.8 + slope.y * 0.3);
    float crest = pow(1.0 - abs(sin(vWorld.z * 6.0 + sin(vWorld.x * 1.3) * 0.5 + uTime * 0.2)), 24.0);
    crest *= pow(0.5 + 0.5 * sin(vWorld.x * 2.7 - vWorld.z * 0.8), 2.0);
    color += vec3(0.006, 0.012, 0.016) * crest;
    if (uHasReflection > 0.5 && vReflection.w > 0.0) {
      vec2 uv = vReflection.xy / vReflection.w + slope * 0.007;
      vec3 reflected = texture2D(uReflection, clamp(uv, 0.001, 0.999)).rgb;
      color = mix(color, reflected, fresnel);
    }
    vec3 moon = normalize(uLightDirection);
    float glint = pow(max(dot(reflect(-moon, normal), view), 0.0), 70.0);
    color += uLightColor * glint * 0.24;
    float alpha = 1.0 - smoothstep(uRadius * 0.73, uRadius, length(vWorld.xz));
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;function V({quality:e,reducedMotion:t,level:n=-.72,radius:a=15,color:o=`#203849`,frozen:c=!1,ocean:u=!1,geometry:f,reflectBoard:h=n>-.5}){let{mood:E}=w(),D=(0,T.useRef)(null),k=(0,T.useRef)(null),A=C(),j=(0,T.useRef)(-1/0),M=(0,T.useRef)(1/60),L=(0,T.useMemo)(()=>e===`low`?void 0:new p(e===`high`?512:256,e===`high`?512:256),[e]),V=(0,T.useMemo)(()=>u?new i(a*2,a*2,e===`low`?48:128,e===`low`?48:128):void 0,[u,a,e]);(0,T.useEffect)(()=>()=>V?.dispose(),[V]);let H=(0,T.useMemo)(()=>({camera:new s,plane:new g,clip:new v,q:new v,direction:new m,look:new m,matrix:new _}),[]),U=(0,T.useRef)(H),W=(0,T.useMemo)(()=>new r({uniforms:{...d.clone(b.fog),uRipples:{value:R()},uReflection:{value:L?.texture??null},uIce:{value:c?O():null},uReflectionMatrix:{value:H.matrix},uHasReflection:{value:+!!L},uLightColor:{value:new l(E===`moonlight`?`#9ebede`:E===`dusk`?`#d1a2b5`:`#d9c3a0`)},uLightDirection:{value:new m(...E===`moonlight`?[-.35,.75,-.4]:[-.7,.63,.36])},uTime:{value:0},uRadius:{value:a},uColor:{value:new l(o)}},vertexShader:u?F:z,fragmentShader:c?N:u?P:B,fog:!0,transparent:!0,depthWrite:!1}),[L,H,a,o,c,u,E]);(0,T.useEffect)(()=>()=>W.dispose(),[W]),(0,T.useEffect)(()=>()=>L?.dispose(),[L]),y(({camera:r,gl:i,scene:a,clock:o},l)=>{if(!A.current||!D.current||!k.current||(k.current.uniforms.uTime.value=t||c?0:o.elapsedTime,!L||!(r instanceof s)||r.position.y<=n)||a.getObjectByName(`battle-event-effects`))return;let u=performance.now();M.current+=(Math.min(l,.1)-M.current)*.05;let d=Math.max(e===`high`?1e3/18:1e3/10,M.current>1/30?M.current*5e3:0);if(!t&&u-j.current<d)return;j.current=u;let f=U.current,p=f.camera;r.getWorldDirection(f.direction),f.look.copy(r.position).add(f.direction),f.look.y=n*2-f.look.y,p.position.copy(r.position),p.position.y=n*2-p.position.y,p.up.copy(r.up),p.up.y*=-1,p.lookAt(f.look),p.far=r.far,p.updateMatrixWorld(),p.projectionMatrix.copy(r.projectionMatrix),f.matrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(p.projectionMatrix).multiply(p.matrixWorldInverse),f.plane.set(new m(0,1,0),-n).applyMatrix4(p.matrixWorldInverse);let g=f.plane,_=f.clip.set(g.normal.x,g.normal.y,g.normal.z,g.constant),v=p.projectionMatrix.elements;f.q.set((Math.sign(_.x)+v[8])/v[0],(Math.sign(_.y)+v[9])/v[5],-1,(1+v[10])/v[14]),_.multiplyScalar(2/_.dot(f.q)),v[2]=_.x,v[6]=_.y,v[10]=_.z+1,v[14]=_.w;let y=i.getRenderTarget(),b=i.shadowMap.autoUpdate,S=i.xr.enabled;D.current.visible=!1;let C=h?[]:x.flatMap(e=>{let t=a.getObjectByName(e);return t?.visible?(t.visible=!1,[t]):[]});try{i.xr.enabled=!1,i.shadowMap.autoUpdate=!1,i.setRenderTarget(L),i.clear(),i.render(a,p)}finally{i.setRenderTarget(y),i.shadowMap.autoUpdate=b,i.xr.enabled=S,D.current.visible=!0;for(let e of C)e.visible=!0}});let G=f??V;return(0,I.jsxs)(`mesh`,{ref:D,name:L?S:void 0,position:[0,n,0],rotation:[-Math.PI/2,0,0],children:[G?(0,I.jsx)(`primitive`,{object:G,attach:`geometry`}):(0,I.jsx)(`circleGeometry`,{args:[a,e===`low`?48:80]}),(0,I.jsx)(`primitive`,{ref:k,object:W,attach:`material`})]})}export{M as i,j as n,O as r,V as t};