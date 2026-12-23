// A real-looking loupe over a photograph: magnifies, bends light at the rim, and can show a second photo through the glass.
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D A,N,B;uniform vec2 res,c,wc;uniform vec4 rect;uniform float R,zoom,wr,px,ed;out vec4 o;
vec3 at(sampler2D t,vec2 p){vec2 u=(p-rect.xy)/rect.zw,k=clamp(u,.004,.996);
 vec2 e=min(u,1.-u);float m=min(e.x,e.y),f=ed*(1.-smoothstep(0.,.07,m));
 vec3 s=texture(t,k).rgb;return f>0.?mix(s,textureLod(t,k,6.5).rgb,f):s;}
vec3 base(vec2 p){float d=length(p-wc);vec3 a=at(A,p);
 if(wr>0.){a=mix(at(N,p),a,smoothstep(wr-px,wr+px,d));}return a;}
float ring(float d,float w){return smoothstep(0.,px*1.5,d)*(1.-smoothstep(w-px*1.5,w,d));}
vec3 metal(vec2 n,float t){float l=dot(n,normalize(vec2(-.6,-.8)));float b=sin(t*3.1416);
 return vec3(.045,.05,.062)+b*(.10+.75*pow(max(l,0.),10.)+.28*pow(max(-l,0.),14.))*vec3(1.,.98,.95);}
void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec3 col=base(p);
 if(wr>0.){float w=10.*px,d=length(p-wc)-wr;col=mix(col,metal((p-wc)/max(wr,1.),clamp(d/w,0.,1.)),ring(d,w));}
 if(R>1.){vec2 q=p-c;float d=length(q)/R,W=.052;
  float sh=length(p-c-vec2(.07,.13)*R)/R;col*=1.-.55*(1.-smoothstep(.86,1.34,sh));
  if(d<1.){float g=(1.+.55*pow(d,7.))/zoom,k=.012*pow(d,4.);
   vec3 s=vec3(at(B,c+q*g*(1.-k)).r,at(B,c+q*g).g,at(B,c+q*g*(1.+k)).b);
   s*=1.-.5*smoothstep(.86,1.,d);
   float hl=smoothstep(.12,0.,abs(d-.9))*pow(max(dot(q/max(length(q),1.),normalize(vec2(-.6,-.8))),0.),7.);
   s+=hl*.22;col=mix(col,s,1.-smoothstep(1.-2.*px/R,1.,d));}
  float e=(d-1.)*R;col=mix(col,metal(q/max(length(q),1.),clamp(e/(W*R),0.,1.)),ring(e+px,W*R));}
 o=vec4(col,1);}`;
export const load = u => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = u; });

export async function Lens(cv, o) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) throw new Error('no webgl2');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), u = Object.fromEntries(['res', 'c', 'wc', 'rect', 'R', 'zoom', 'wr', 'px', 'ed', 'A', 'N', 'B'].map(n => [n, U(n)]));
  const tex = async src => {
    const im = await load(src), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  };
  const T = {}; for (const k in o.imgs) T[k] = await tex(o.imgs[k]);
  const first = Object.keys(o.imgs)[0];
  const L = { base: first, next: first, inside: o.inside || first, x: 0, y: 0, R: 0, zoom: o.zoom || 1.3, wipe: 0, wx: 0, wy: 0, rect: [0, 0, 1, 1], w: 1, h: 1, on: false };
  L.size = () => { const d = Math.min(devicePixelRatio, 2); L.w = cv.clientWidth; L.h = cv.clientHeight; L.d = d; cv.width = L.w * d; cv.height = L.h * d; L.rect = o.fit(L.w, L.h); };
  L.draw = () => {
    const d = L.d; gl.viewport(0, 0, cv.width, cv.height);
    ['base', 'next', 'inside'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[L[k]]); gl.uniform1i(u['ANB'[i]], i); });
    gl.uniform2f(u.res, cv.width, cv.height); gl.uniform2f(u.c, L.x * d, L.y * d); gl.uniform2f(u.wc, L.wx * d, L.wy * d); gl.uniform4f(u.rect, ...L.rect.map(v => v * d));
    gl.uniform1f(u.R, L.R * d); gl.uniform1f(u.zoom, L.zoom); gl.uniform1f(u.wr, L.wipe * d); gl.uniform1f(u.px, d); gl.uniform1f(u.ed, o.soft ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  new IntersectionObserver(e => L.on = e[0].isIntersecting).observe(cv);
  L.size(); return L;
}
