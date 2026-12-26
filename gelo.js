// Gélo : une gélule 3D dessinée par shader, dont les deux moitiés se rejoignent au scellage.
const G = { yaw: 0, spin: 0, tour: 0, gap: 0, x: 0, y: 0, tx: 0, ty: 0, place() {} };
(() => {
  const cv = $('#mascot'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: false }); if (!gl) return;
  const fs = `precision highp float;uniform vec2 R,L;uniform float Y,Q,T;
  mat2 r(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
  vec3 turn(vec3 p){p.y+=.05*sin(T*1.5);p.xy*=r(.16);p.yz*=r(L.y*.2);p.xz*=r(Y+L.x*.5);return p;}
  float seg(vec3 p,float a,float b,float k){p.y-=clamp(p.y,a,b);return length(p)-k;}
  vec2 map(vec3 w){vec3 p=turn(w);float g=Q*.38;
   vec3 a=p-vec3(0,g,0);float t=max(seg(a,-.7,.75,.8),-a.y);vec3 b=p+vec3(0,g,0);float u=max(seg(b,-.75,.7,.76),b.y);
   vec2 d=t<u?vec2(t,1.):vec2(u,2.);vec3 e=vec3(abs(a.x)-.28,a.y-.55,a.z-.7);float f=length(e)-.19;if(f<d.x)d=vec2(f,3.);
   vec3 m=a-vec3(0,.2,.79);m.y-=m.x*m.x*1.1;f=(length(m/vec3(.2,.04,.06))-1.)*.04;if(f<d.x)d=vec2(f,4.);return d;}
  void main(){vec2 u=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);vec3 o=vec3(0,0,6.),d=normalize(vec3(u,-3.));float t=3.8;vec2 h;bool ok=false;
   for(int i=0;i<80;i++){h=map(o+d*t);if(h.x<.002){ok=true;break;}t+=h.x*.9;if(t>8.5)break;}if(!ok){gl_FragColor=vec4(0);return;}
   vec3 p=o+d*t;vec2 e=vec2(.003,0);vec3 n=normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)),q=turn(p);
   vec3 c=h.y<1.5?vec3(.02,.68,.36):vec3(.92,.98,.94);if(h.y>1.5&&h.y<2.5){vec2 k=abs(vec2(q.x,q.y+Q*.38+.68));if(q.z>0.&&(max(k.x,k.y*3.)<.26||max(k.x*3.,k.y)<.26))c=vec3(.95,.55,.25);}
   if(h.y>2.5){vec3 k=normalize(vec3(q.x-sign(q.x)*.28,q.y-Q*.38-.55,q.z-.7));c=mix(vec3(1),vec3(.01,.12,.08),smoothstep(.82,.86,dot(k,normalize(vec3(L.x*.45,L.y*.4,1.)))));}if(h.y>3.5)c=vec3(.01,.12,.08);
   vec3 g=normalize(vec3(-.5,.8,.9));c=c*(.35+.75*max(dot(n,g),0.))+pow(max(dot(reflect(d,n),g),0.),50.)*.6+pow(1.-max(dot(n,-d),0.),3.)*vec3(.2,.95,.55)*.5;gl_FragColor=vec4(c,1);}`;
  const P = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(P, x) };
  sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'); sh(gl.FRAGMENT_SHADER, fs); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const [uR, uL, uY, uQ, uT] = ['R', 'L', 'Y', 'Q', 'T'].map(n => gl.getUniformLocation(P, n)), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, lim = v => Math.max(-1, Math.min(1, v));
  addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); G.tx = lim((e.clientX - b.x - b.width / 2) / innerWidth * 2); G.ty = lim(-(e.clientY - b.y - b.height / 2) / innerHeight * 2) });
  (function draw(t) { requestAnimationFrame(draw); const b = cv.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > innerHeight) return; const k = Math.min(devicePixelRatio, 1.25), w = b.width * k | 0, h = b.height * k | 0; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h) }
    G.x += (G.tx - G.x) * .1; G.y += (G.ty - G.y) * .1; G.yaw += (G.spin - G.yaw) * .1; gl.uniform2f(uR, w, h); gl.uniform2f(uL, G.x, G.y); gl.uniform1f(uY, G.yaw); gl.uniform1f(uQ, G.gap); gl.uniform1f(uT, calm ? 0 : t / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3) })(0);
  G.place = () => { const best = $$('.stage').filter(s => s.offsetHeight).map(s => { const r = s.getBoundingClientRect(); return [Math.abs(r.top + r.height / 2 - innerHeight / 2), s] }).sort((a, b) => a[0] - b[0])[0]?.[1]; if (best && cv.parentNode !== best) { best.append(cv); G.spin = 'spin' in best.dataset ? G.tour : 0 } };
  addEventListener('scroll', G.place, { passive: true }); addEventListener('resize', G.place);
})();

