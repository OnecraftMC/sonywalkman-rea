"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[847],{4847:(e,t,a)=>{a.r(t),a.d(t,{createTvScene:()=>R,loadTvModel:()=>A});var n=a(5269),i=a(9625),o=a(6883),r=a(7987),s=a(3701),v=a(3014);let c=encodeURI("/static/models/Sony Tv.glb"),l=[.045,.05,.06],u=[.02,.018,.017],m=[6,3.4,1.5],p=[.5,.3,.16],f=[.8,.9,1.1],h=[.16,.17,.2],d=[1.7,1.8,2],w="#ffb072",b=2.6,x=[1.15,.05,1.6],y="#a9bbdc",g=.9,P=[-5,3,2],M="#ffe2c4",S=.9,F=[-2,5,-4],N={center:{value:new n.I9Y},reach:{value:new n.I9Y(1,1)}},T=new n.GYF(new Uint8Array([0,0,0,255]),1,1);T.needsUpdate=!0;let C={map:{value:T},hasMap:{value:0},crop:{value:new n.IUQ(0,0,1,1)},noise:{value:T},hasNoise:{value:0},staticMix:{value:0},power:{value:0},time:{value:0},ambient:{value:1}},I=null;function A(){return I??=new o.B().setMeshoptDecoder(r.f).loadAsync(c).then(e=>{var t,a;let i,o,r,s=e.scene,v=(t=s,i=new Set,o=[],t.traverse(e=>{if(e instanceof n.eaF){for(let t of[e.material].flat())if(!i.has(t)&&t instanceof n._4j){for(let e of(i.add(t),o.push(t),t.envMapIntensity=1,[t.map,t.normalMap,t.roughnessMap]))e&&(e.anisotropy=8);"Screen"===t.name&&function(e){e.color.set("#0a1216"),e.roughness=.12,e.metalness=0,e instanceof n.uSd&&(e.transmission=0,e.clearcoat=1,e.clearcoatRoughness=.04,e.specularIntensity=.5);let t={value:new n.Q1f("#13242c")};e.onBeforeCompile=e=>{Object.assign(e.uniforms,{tubeCenter:N.center,tubeReach:N.reach,tubeGlow:t,tvPicture:C.map,tvHasPicture:C.hasMap,tvCrop:C.crop,tvNoise:C.noise,tvHasNoise:C.hasNoise,tvStatic:C.staticMix,tvPower:C.power,tvTime:C.time,tvAmbient:C.ambient}),e.vertexShader=e.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vTubePosition;").replace("#include <begin_vertex>","#include <begin_vertex>\nvTubePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;"),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
        varying vec3 vTubePosition;
        uniform vec2 tubeCenter;
        uniform vec2 tubeReach;
        uniform vec3 tubeGlow;
        uniform sampler2D tvPicture;
        uniform float tvHasPicture;
        uniform vec4 tvCrop;
        uniform sampler2D tvNoise;
        uniform float tvHasNoise;
        uniform float tvStatic;
        uniform float tvPower;
        uniform float tvTime;
        uniform float tvAmbient;
        float tvHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        // -1 to 1 across the screen's face, which is the programmes' shape (1080 x 1000), so they fill it.
        vec2 tubePoint = (vTubePosition.xy - tubeCenter) / tubeReach;
        totalEmissiveRadiance += tubeGlow * (1.0 - smoothstep(0.1, 1.2, length(tubePoint)));
        if (tvPower > 0.0) {
          // The tube's curve: straight lines in the picture bow outwards, as projected onto a bulging
          // face. Scaled so the corners land on the frame's corners: the picture covers all the glass
          // (the surround rounds its corners off), and nothing outside the frame is ever sampled.
          vec2 tvPoint = tubePoint * (1.0 + ${H.toFixed(5)} * tubePoint.yx * tubePoint.yx) / ${(1+H).toFixed(5)};
          vec2 tvUv = clamp(tvPoint * 0.5 + 0.5, 0.0, 1.0);

          // Changing channel: bands of the picture tear sideways under the static.
          float tvTear = (tvHash(vec2(floor(tvUv.y * 90.0), floor(tvTime * 24.0))) - 0.5) * 0.06 * tvStatic;
          vec2 tvAt = tvCrop.xy + vec2(tvUv.x + tvTear, tvUv.y) * tvCrop.zw;
          vec2 tvFringe = vec2((${j.toFixed(5)} + 0.004 * tvStatic) * tvCrop.z, 0.0);
          vec3 tvImage = vec3(
            texture2D(tvPicture, tvAt + tvFringe).r,
            texture2D(tvPicture, tvAt).g,
            texture2D(tvPicture, tvAt - tvFringe).b
          ) * tvHasPicture;

          // Snow from the tape, or drawn here until the tape has a frame.
          float tvGrain = tvHash(floor(tvUv * vec2(320.0, 240.0)) + floor(tvTime * 30.0) * 7.31);
          vec3 tvSnow = mix(vec3(tvGrain), texture2D(tvNoise, tvUv).rgb, tvHasNoise);
          tvImage = mix(tvImage, tvSnow, tvStatic);

          // Scanlines, faded out where they'd be finer than a few pixels and only shimmer.
          float tvLines = tvUv.y * ${U.toFixed(5)};
          float tvScan = mix(1.0, 0.74 + 0.26 * cos(tvLines * 6.2831853), 1.0 - smoothstep(0.25, 0.6, fwidth(tvLines)));
          // Brightest in the middle of the tube, with a faint mains flicker and a hum bar rolling up it.
          float tvVignette = 1.0 - 0.3 * dot(tubePoint, tubePoint) * 0.5;
          float tvHum = 1.0 - tvAmbient * 0.04 * (0.5 + 0.5 * sin((tvUv.y - tvTime * 0.08) * 6.2831853));
          float tvFlicker = 1.0 + tvAmbient * 0.012 * sin(tvTime * 377.0);

          totalEmissiveRadiance += tvImage * tvScan * tvVignette * tvHum * tvFlicker * tvPower * ${D.toFixed(5)};
        }`)},e.customProgramCacheKey=()=>"picture-tube",e.needsUpdate=!0}(t)}}}),o),c=(r=[],((a=s).traverse(e=>{e.userData.cabinet&&r.push(e.userData.cabinet)}),r.length)?new n.NRn(new n.Pq0().fromArray(r[0].min),new n.Pq0().fromArray(r[0].max)):new n.NRn().setFromObject(a,!0));return s.position.sub(c.getCenter(new n.Pq0)),s.updateMatrixWorld(!0),s.traverse(e=>{if(e instanceof n.eaF&&[e.material].flat().some(e=>"Screen"===e.name)){let t=new n.NRn().setFromObject(e,!0);N.center.value.set((t.min.x+t.max.x)/2,(t.min.y+t.max.y)/2),N.reach.value.set((t.max.x-t.min.x)/2,(t.max.y-t.min.y)/2)}}),{model:s,materials:v,size:c.getSize(new n.Pq0)}}).catch(e=>{throw I=null,e})}function R(e,{model:t,materials:a,size:o},{getFrame:r,isInstant:c,broadcast:N}){let I,A,H,U,j,D,_,k,z,q=new i.JeP({canvas:e,antialias:!0,alpha:!0});q.setPixelRatio((0,v.iL)(2)),q.outputColorSpace=n.er$,q.toneMapping=n.FV,q.toneMappingExposure=1.25;let G=new n.Z58,O=new i.BdL(q),$=(I=new n.Z58,A=e=>new n.V9B({color:new n.Q1f(e[0],e[1],e[2])}),(H=new n.eaF(new n.iNn(24,12,24),A(l))).material.side=n.hsX,H.position.y=3,(U=new n.eaF(new n.bdM(24,24),A(u))).rotation.x=-Math.PI/2,U.position.y=-2.9,(j=new n.eaF(new n.Gu$(1.4,24,16),A(m))).position.set(7,-.5,6),(D=new n.eaF(new n.bdM(10,9),A(p))).position.set(11.9,1,4),D.rotation.y=-Math.PI/2,(_=new n.eaF(new n.bdM(8,5),A(f))).position.set(-11.9,4,1),_.rotation.y=Math.PI/2,(k=new n.eaF(new n.bdM(16,9),A(h))).position.set(-3,3.5,11.9),k.rotation.y=Math.PI,(z=new n.eaF(new n.bdM(7,5),A(d))).position.set(-5,5,11.8),z.rotation.y=Math.PI,I.add(H,U,j,D,_,k,z),I),E=O.fromScene($,.03).texture;for(let e of($.traverse(e=>{e instanceof n.eaF&&(e.geometry.dispose(),e.material.dispose())}),a))e.envMap=E;O.dispose();let L=new n.Pq0(...x).multiply(o),B=new n.HiM(w,b*L.lengthSq(),0,2);B.position.copy(L);let V=new n.ZyN(y,g);V.position.set(...P);let Z=new n.ZyN(M,S);Z.position.set(...F),G.add(B,V,Z,t);let Q=new n.ubm(20,1,.1,100),Y={x:0,y:0},W={x:0,y:0},J=0,K=10,X=0;function ee(){let e=-W.x*n.cj9.lerp(.05,.12,J),t=-W.y*n.cj9.lerp(.025,.06,J);Q.position.setFromSphericalCoords(K,Math.PI/2-t,e),Q.lookAt(0,0,0),q.render(G,Q)}function et(e){if(!N)return!1;let t=N.update(e),{state:a}=N;return C.map.value=a.picture??T,C.hasMap.value=+!!a.picture,C.crop.value.fromArray(a.crop),C.noise.value=a.noise??T,C.hasNoise.value=+!!a.noise,C.staticMix.value=a.staticMix,C.power.value=a.power,C.time.value=a.time,C.ambient.value=+!c(),t}let ea=(0,s.u)(()=>{var e;let t,a,n,i;return e=performance.now(),t=X?Math.min((e-X)/1e3,.1):1/60,a=c()?1:1-Math.exp(-6*t),W.x+=(Y.x-W.x)*a,W.y+=(Y.y-W.y)*a,(n=5e-4>Math.abs(Y.x-W.x)&&5e-4>Math.abs(Y.y-W.y))&&(W.x=Y.x,W.y=Y.y),X=n?0:e,i=et(e),void(ee(),(!n||i)&&en())}),en=ea.request,ei=N?.onFrame(en);function eo(){!function(){let t=e.clientWidth,a=e.clientHeight;if(!t||!a)return;q.setSize(t,a,!1);let i=r();K=a/Math.min(i.width/o.x,i.height/o.y)/(2*Math.tan(n.cj9.degToRad(10)))+o.z/2,Q.aspect=t/a,Q.far=K+3*o.length();let s=i.left+i.width/2-t/2,v=i.top+i.height/2-a/2;Q.setViewOffset(t,a,-s,-v,t,a),Q.updateProjectionMatrix()}(),et(performance.now()),ee()}let er=new ResizeObserver(eo);er.observe(e),eo();let es=(0,v.Tr)(()=>{q.setPixelRatio((0,v.iL)(2)),eo()}),ev=e=>n.cj9.clamp(e,-1,1);return{setOrbit(e,t){Y.x=ev(e),Y.y=ev(t),en()},nudgeOrbit(e,t){Y.x=ev(Y.x+e),Y.y=ev(Y.y+t),en()},setExpansion(e){J=n.cj9.clamp(e,0,1),en()},resize:eo,dispose(){for(let e of(es(),ei?.(),ea.dispose(),er.disconnect(),C.map.value=T,C.noise.value=T,C.hasMap.value=C.hasNoise.value=C.power.value=C.staticMix.value=0,G.remove(t),a))e.envMap=null;E.dispose(),q.dispose()}}}let H=.08,U=240,j=.0012,D=1.15}}]);