import{a as e,n as t,t as n}from"./jsx-runtime-n5LQ9ujS.js";import{$a as r,$i as i,U as a,eo as o,er as s,to as c}from"./three.core-Co-9pgkG.js";import{c as l,f as u,g as d}from"./Texture-DHwuuAVq.js";function f(){return f=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var n=arguments[t];for(var r in n)({}).hasOwnProperty.call(n,r)&&(e[r]=n[r])}return e},f.apply(null,arguments)}var p=e(t()),m=parseInt(`185`.replace(/\D+/g,``)),h=class extends i{constructor(){super({uniforms:{time:{value:0},pixelRatio:{value:1}},vertexShader:`
        uniform float pixelRatio;
        uniform float time;
        attribute float size;  
        attribute float speed;  
        attribute float opacity;
        attribute vec3 noise;
        attribute vec3 color;
        varying vec3 vColor;
        varying float vOpacity;

        void main() {
          vec4 modelPosition = modelMatrix * vec4(position, 1.0);
          modelPosition.y += sin(time * speed + modelPosition.x * noise.x * 100.0) * 0.2;
          modelPosition.z += cos(time * speed + modelPosition.x * noise.y * 100.0) * 0.2;
          modelPosition.x += cos(time * speed + modelPosition.x * noise.z * 100.0) * 0.2;
          vec4 viewPosition = viewMatrix * modelPosition;
          vec4 projectionPostion = projectionMatrix * viewPosition;
          gl_Position = projectionPostion;
          gl_PointSize = size * 25. * pixelRatio;
          gl_PointSize *= (1.0 / - viewPosition.z);
          vColor = color;
          vOpacity = opacity;
        }
      `,fragmentShader:`
        varying vec3 vColor;
        varying float vOpacity;
        void main() {
          float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
          float strength = 0.05 / distanceToCenter - 0.1;
          gl_FragColor = vec4(vColor, strength * vOpacity);
          #include <tonemapping_fragment>
          #include <${m>=154?`colorspace_fragment`:`encodings_fragment`}>
        }
      `})}get time(){return this.uniforms.time.value}set time(e){this.uniforms.time.value=e}get pixelRatio(){return this.uniforms.pixelRatio.value}set pixelRatio(e){this.uniforms.pixelRatio.value=e}},g=e=>e&&e.constructor===Float32Array,_=e=>[e.r,e.g,e.b],v=e=>e instanceof r||e instanceof o||e instanceof c,y=e=>Array.isArray(e)?e:v(e)?e.toArray():[e,e,e];function b(e,t,n){return p.useMemo(()=>{if(t!==void 0){if(g(t))return t;if(t instanceof a){let n=Array.from({length:e*3},()=>_(t)).flat();return Float32Array.from(n)}else if(v(t)||Array.isArray(t)){let n=Array.from({length:e*3},()=>y(t)).flat();return Float32Array.from(n)}return Float32Array.from({length:e},()=>t)}return Float32Array.from({length:e},n)},[t])}var x=p.forwardRef(({noise:e=1,count:t=100,speed:n=1,opacity:r=1,scale:i=1,size:o,color:c,children:m,..._},v)=>{p.useMemo(()=>l({SparklesImplMaterial:h}),[]);let x=p.useRef(null),S=d(e=>e.viewport.dpr),C=y(i),w=p.useMemo(()=>Float32Array.from(Array.from({length:t},()=>C.map(s.randFloatSpread)).flat()),[t,...C]),T=b(t,o,Math.random),E=b(t,r),D=b(t,n),O=b(t*3,e),k=b(c===void 0?t*3:t,g(c)?c:new a(c),()=>1);return u(e=>{x.current&&x.current.material&&(x.current.material.time=e.clock.elapsedTime)}),p.useImperativeHandle(v,()=>x.current,[]),p.createElement(`points`,f({key:`particle-${t}-${JSON.stringify(i)}`},_,{ref:x}),p.createElement(`bufferGeometry`,null,p.createElement(`bufferAttribute`,{attach:`attributes-position`,args:[w,3]}),p.createElement(`bufferAttribute`,{attach:`attributes-size`,args:[T,1]}),p.createElement(`bufferAttribute`,{attach:`attributes-opacity`,args:[E,1]}),p.createElement(`bufferAttribute`,{attach:`attributes-speed`,args:[D,1]}),p.createElement(`bufferAttribute`,{attach:`attributes-color`,args:[k,3]}),p.createElement(`bufferAttribute`,{attach:`attributes-noise`,args:[O,3]})),m||p.createElement(`sparklesImplMaterial`,{transparent:!0,pixelRatio:S,depthWrite:!1}))}),S=.5,C=(0,p.createContext)(1),w=()=>(0,p.useContext)(C),T=(e,t)=>Math.max(1,Math.round(e*t)),E=n();function D({count:e=100,...t}){return(0,E.jsx)(x,{count:T(e,w()),...t})}export{f as a,m as i,S as n,C as r,D as t};