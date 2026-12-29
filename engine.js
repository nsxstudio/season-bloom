'use strict';
(() => {
const $ = id => document.getElementById(id), canvas = $('gl'), body = document.body;
const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, preserveDrawingBuffer: false});
if (!gl) { body.textContent = 'This page needs WebGL2. Please open it in a recent Chrome or Safari.'; return; }
const q = new URLSearchParams(location.search), clean = s => (s || '').replace(/[^A-Za-z .'-]/g, '').slice(0, 18);
const state = {to: clean(q.get('to')), scene: SCENES[q.get('scene')] ? q.get('scene') : 'cherry',
  season: ['spring','summer','autumn','winter'].includes(q.get('season')) ? q.get('season') : 'all', code: q.get('code') === '1'};

const VS = `#version 300 es
layout(location=0) in vec2 c; layout(location=1) in vec3 P; layout(location=2) in vec3 U; layout(location=3) in vec3 V;
layout(location=4) in vec3 C; layout(location=5) in vec3 I;
uniform mat4 vp; uniform vec3 eye, tint[8]; uniform float size[8], clock, time, now, wind, frost, melt, far;
out vec2 uv; out vec3 col; out float glow;
void cull(){ gl_Position=vec4(2.,2.,2.,1.); }
void main(){
  int m=int(I.z);
  if(size[m]<.005){cull(); return;}
  float born=I.y, leave=fract(I.z)*100., h1=fract(sin(dot(floor(P*9.),vec3(12.9,78.2,37.7)))*43758.5);
  if(m==1&&now>12.3){born=12.35+.27*(P.y-.8)+.45*h1; leave=0.;}
  if(leave>.5&&now>leave+(m==5?.7:0.)){cull(); return;}
  float age=time-born-.2*fract(float(gl_InstanceID)*.6180339887);
  if(age<=0.){cull(); return;}
  float g=clamp(age/.35,0.,1.); g*=2.-g;
  if(m==5) g=smoothstep(0.,.7,age)*(1.-smoothstep(leave,leave+.7,now));
  float ground=-.045*dot(P.xz,P.xz)+.05*sin(1.3*P.x+1.)*sin(1.1*P.z);
  float k=.022*pow(length(P.xz)+.3*max(P.y-1.2,0.),1.3)*step(.5,P.y), ph=clock*1.6755+.9*P.x+.6*P.y;
  vec3 p=P+vec3(k*sin(ph),.35*k*sin(ph+1.),.6*k*cos(ph+2.));
  p.x+=wind*sin(clock*6.+P.y*3.)*.03*step(.5,P.y);
  vec3 w=p+(U*c.x+V*c.y)*g*1.04;
  if(m==4&&w.y>ground+.01){w.x+=(sin(clock*1.6755+P.x*1.5)*.18+wind*.12)*(w.y-ground); w.y=ground+(w.y-ground)*(1.-.75*frost);}
  vec3 n=normalize(cross(U,V)+1e-9), v=normalize(eye-w);
  float f=dot(n,v), s=c.x*.5+.5; if(f<0.){s=1.-s; n=-n;}
  float lam=dot(n,normalize(vec3(-.45,.8,.55)));
  col=C*tint[m];
  if(m==2){
    vec3 green=mix(vec3(.3,.52,.1),vec3(.06,.36,.1),clamp((time-born-.5)/1.5,0.,1.));
    vec3 red=h1<.25?vec3(1,.36,.03):h1<.5?vec3(.95,.1,.03):h1<.75?vec3(1,.58,.08):vec3(.75,.04,.05);
    float when=7.3+.28*max(P.y-1.,0.)+.5*h1;
    col=mix(green,red,smoothstep(when,when+.9,now))*(.75+.5*h1);}
  if(m==4){
    float when=9.9+.8*h1+.1*length(P.xz);
    col=mix(col,vec3(.38,.46,.59),smoothstep(when,when+.8,now)*(1.-melt));}
  glow=0.;
  if(m!=5){
    glow=exp(-age/.5);
    float top=clamp(max(col.r,max(col.g,col.b)),.2,1.);
    col=mix(col,vec3(1,.55,.62)*top,.85*glow)*(1.+2.2*exp(-age/.4));}
  col*=.24+.95*max(lam,0.)+.22*max(-lam,0.)+.3*abs(f)+.55*pow(1.-abs(f),3.);
  col*=1.-.4*smoothstep(far+1.5,far+8.,length(eye-w));
  uv=(vec2(mod(I.x,16.),floor(I.x/16.))+vec2(s,.5-c.y*.5))/vec2(16,6);
  gl_Position=vp*vec4(w,1);
}`;
const FS = `#version 300 es
precision highp float; uniform sampler2D atlas; in vec2 uv; in vec3 col; in float glow;
layout(location=0) out vec4 o; layout(location=1) out vec4 e;
void main(){
  float tall=1./max(fwidth(uv.y*6.),1e-5), fill=.025+.405*clamp(1.-(tall-7.)/26.,0.,1.);
  float a=texture(atlas,uv).a;
  vec3 x=col*mix(fill,1.,a);
  o=vec4(x*.5,1); e=vec4(x*(.25+glow)*a,1);
}`;
const QUAD = `#version 300 es
out vec2 q; void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; gl_Position=vec4(q*2.-1.,0,1); }`;
const BLUR = `#version 300 es
precision highp float; uniform sampler2D tex; uniform vec2 step_; in vec2 q; out vec4 o;
void main(){ o=texture(tex,q)*.227; for(int i=1;i<5;i++){ float w=i==1?.195:i==2?.122:i==3?.054:.016; o+=(texture(tex,q+step_*float(i))+texture(tex,q-step_*float(i)))*w; } }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D tex, tight, mid, haze, words; uniform vec3 dim, pale; uniform float clock, aspect; in vec2 q; out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float drift(vec2 p){ return noise(p)*.68+noise(p*2.3+11.)*.32; }
vec3 smoke(vec2 p, float t){
  vec3 light=vec3(0);
  float up=.030*t-p.y;
  for(int i=0;i<2;i++){ float k=float(i), scale=k<.5?.5:.66;
    float wx=noise(vec2(.55*p.x+.01*t,.5*up+.3*k)*5.)-.5, wy=noise(vec2(.55*p.x+.2,.5*up-.012*t)*5.+9.)-.5;
    float f=drift(vec2(scale*p.x+.3*wx,.62*scale*up+.28*wy)*6.5+k*17.);
    f=clamp((f-.5)*1.7+.55,0.,1.);
    float body=clamp((f-.45)/.35,0.,1.)*(1.-.7*clamp((f-.75)/.35,0.,1.));
    float rim=exp(-pow((f-.52)/.09,2.)), fold=exp(-pow((f-.85)/.08,2.));
    light+=(k<.5?.85:.38)*(dim*.55*body+pale*(.85*rim+.55*fold)); }
  vec2 w=p*1.7-vec2(0,.012*t);
  return light*(.15+1.25*texture(words,w).a+.5*textureLod(words,w,4.).a);
}
void main(){
  vec2 p=vec2(q.x*aspect,q.y); vec4 base=texture(tex,q); vec3 sky=vec3(0);
  if(base.a<.99){ sky=smoke(p,clock);
  if(clock>13.5) sky=mix(sky,smoke(p,clock-15.),smoothstep(13.5,15.,clock));
  for(int i=0;i<22;i++){ float k=float(i);
    vec2 d=p-vec2(hash(vec2(k,1))*aspect,hash(vec2(k,2))+sin(clock*.4189+k)*.015);
    float tw=pow(.5+.5*sin(clock*2.0944+k*7.),2.);
    vec2 a=abs(d)*540.;
    sky+=(pale*.5+.5)*tw*(exp(-a.x/8.-pow(a.y/1.7,2.))+exp(-a.y/8.-pow(a.x/1.7,2.))+.7*exp(-dot(a,a)/9.)); }
  }
  vec3 img=base.rgb*2.+texture(tight,q).rgb*.7+texture(mid,q).rgb*.6+texture(haze,q).rgb*.5;
  float peak=max(max(img.r,img.g),max(img.b,1e-4)); img*=(1.-exp(-1.6*peak))/peak;
  img+=(1.-img)*.35*clamp((peak-1.5)/3.,0.,1.);
  img+=(1.-img)*clamp(sky,0.,1.)*(1.-base.a);
  img=mix(img,smoothstep(0.,1.,img),.3);
  vec2 v=q*2.-1.; img*=1.-.3*pow(dot(v,v)*.5,1.5);
  o=vec4(img,1);
}`;
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  const u = {}; return {p, u: n => u[n] ??= gl.getUniformLocation(p, n)};
}
const main = program(VS, FS), blur = program(QUAD, BLUR), post = program(QUAD, POST);
function target(w, h, count, depth) {
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  const tex = [...Array(count)].map((_, i) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); return t;
  });
  let d = null;
  if (depth) {
    d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  return {fb, tex, w, h, depth: d};
}
const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
let scenePass, levels = [];
function resize(w, h) {
  gl.activeTexture(gl.TEXTURE7);
  for (const t of [scenePass, ...levels.flat()]) if (t) { t.tex.forEach(x => gl.deleteTexture(x)); gl.deleteFramebuffer(t.fb); gl.deleteRenderbuffer(t.depth); }
  canvas.width = w; canvas.height = h; scenePass = target(w, h, 2, true);
  levels = [4, 8, 16].map(d => [0, 1].map(() => target(Math.max(1, w / d | 0), Math.max(1, h / d | 0), 1)));
}

const art = document.createElement('canvas'); art.width = 2048; art.height = 768;
const a2 = art.getContext('2d'); a2.font = 'bold 108px monospace'; a2.textAlign = 'center'; a2.textBaseline = 'middle'; a2.fillStyle = '#fff';
for (let i = 0; i < 96; i++) a2.fillText(i === 95 ? '♥' : String.fromCharCode(32 + i), i % 16 * 128 + 64, (i / 16 | 0) * 128 + 68);
const atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, atlas);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art); gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

const corners = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corners);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
let phrase = '';
class Batch {
  constructor(max) {
    this.data = new Float32Array(max * 15); this.n = 0; this.t = 0; this.max = max;
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 1; i <= 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 60, (i - 1) * 12); gl.vertexAttribDivisor(i, 1); }
  }
  index(ch) { return ch === '♥' ? 95 : ch.charCodeAt(0) - 32; }
  letter(p, U, V, c, born = -9, mode = 0, ch) {
    if (ch === undefined) { do ch = this.index(phrase[this.t++ % phrase.length]); while (!ch); }
    if (this.n >= this.max) return;
    const d = this.data, o = this.n++ * 15;
    d.set(p, o); d.set(U, o + 3); d.set(V, o + 6); d.set(c, o + 9); d[o + 12] = ch; d[o + 13] = born; d[o + 14] = mode;
  }
  put(x, y, z, ux, uy, uz, vx, vy, vz, r, g, b) {
    if (this.n >= this.max) return;
    let ch;
    do ch = phrase.charCodeAt(this.t++ % phrase.length) - 32; while (!ch);
    const d = this.data, o = this.n++ * 15;
    d[o] = x; d[o+1] = y; d[o+2] = z; d[o+3] = ux; d[o+4] = uy; d[o+5] = uz; d[o+6] = vx; d[o+7] = vy; d[o+8] = vz;
    d[o+9] = r; d[o+10] = g; d[o+11] = b; d[o+12] = ch; d[o+13] = -9; d[o+14] = 0;
  }
  upload() { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 15); }
  draw() { gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); }
}
const still = new Batch(160000), live = new Batch(30000), words = gl.createTexture();
const {sin, cos, PI, min, max} = Math;
function setPhrase() {
  phrase = 'I love you ' + (state.to.trim() ? state.to.trim() + ' ' : '');
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d'); x.scale(2, 2); x.font = 'bold 17px monospace'; x.fillStyle = '#fff';
  const step = 512 / Math.max(1, Math.round(512 / x.measureText(phrase).width));
  for (let j = 0; j < 22; j++) for (let i = -1; i * step < 512; i++) x.fillText(phrase, i * step + j * 41 % step, j * 512 / 22 + 17, step);
  bind(1, words); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
}
function swap() {
  setPhrase();
  let k = 0;
  for (let i = 0; i < still.n; i++) { let ch; do ch = still.index(phrase[k++ % phrase.length]); while (!ch); still.data[i * 15 + 12] = ch; }
  still.upload();
}
function build() { setPhrase(); SCENES.cherry.init(still); still.upload(); showCode(); }

function path(k, t) {
  let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1], h = b[0] - a[0], s = (t - a[0]) / h;
  return a.slice(1).map((v, n) => {
    const c = n + 1, d = (b[c] - v) / h;
    const gap = j => k[j+1][0] - k[j][0], rise = j => (k[j+1][c] - k[j][c]) / gap(j);
    const edge = (h0, h1, l, r) => { const m = ((2*h0 + h1) * l - h0 * r) / (h0 + h1);
      return m * l <= 0 ? 0 : l * r < 0 && Math.abs(m) > 3 * Math.abs(l) ? 3 * l : m; };
    const slope = j => {
      const z = k.length - 1;
      if (j === 0) return edge(gap(0), gap(1), rise(0), rise(1));
      if (j === z) return edge(gap(z-1), gap(z-2), rise(z-1), rise(z-2));
      const l = rise(j-1), r = rise(j), u = 2*gap(j) + gap(j-1), v = gap(j) + 2*gap(j-1);
      return l * r > 0 ? (u + v) / (u / l + v / r) : 0; };
    return (2*s**3-3*s*s+1)*v + (s**3-2*s*s+s)*h*slope(i) + (-2*s**3+3*s*s)*b[c] + (s**3-s*s)*h*slope(i+1);
  });
}
function viewProj(eye, at, aspect) {
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const z = norm(eye.map((v, i) => v - at[i])), x = norm([z[2], 0, -z[0]]), y = [z[1]*x[2]-z[2]*x[1], z[2]*x[0]-z[0]*x[2], z[0]*x[1]-z[1]*x[0]];
  const f = 2.2 * min(1, aspect * 1.5), rows = [x, y, z].map(a => [...a, -(a[0]*eye[0] + a[1]*eye[1] + a[2]*eye[2])]);
  const R = [rows[0].map(v => v * f / aspect), rows[1].map(v => v * f), rows[2].map((v, i) => -v * 1.002 - (i === 3 ? .1 : 0)), rows[2].map(v => -v)];
  return new Float32Array([0,1,2,3].flatMap(c => R.map(r => r[c])));
}

let yaw = 0, pitch = 0, zoom = 1, wind = 0, auto = true, touched = 0;
const points = new Map();
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); points.set(e.pointerId, [e.clientX, e.clientY]); if (body.classList.contains('hidden')) { body.classList.add('peek'); setTimeout(() => body.classList.remove('peek'), 2500); } };
canvas.onpointermove = e => {
  const p = points.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1];
  if (points.size === 2) {
    const o = [...points].find(([id]) => id !== e.pointerId)[1], was = Math.hypot(p[0]-o[0], p[1]-o[1]), is = Math.hypot(e.clientX-o[0], e.clientY-o[1]);
    if (is > 0) zoom = min(2.5, max(.4, zoom * was / is));
  } else { yaw -= dx * .007; pitch = min(.9, max(-.6, pitch + dy * .005)); wind = max(-4, min(4, wind + dx * .03)); }
  points.set(e.pointerId, [e.clientX, e.clientY]); touched = performance.now();
};
canvas.onpointerup = canvas.onpointercancel = e => points.delete(e.pointerId);
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = min(2.5, max(.4, zoom * Math.exp(e.deltaY * .001))); touched = performance.now(); }, {passive: false});

function showCode() {
  const s = SCENES[state.scene], esc = (s.init + '\n\n' + s.update).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  $('code').innerHTML = esc.replace(/\b(const|let|for|if|else|return|of)\b|\b(\d*\.?\d+)\b/g, (m, k) => k ? `<b>${m}</b>` : `<i>${m}</i>`);
}
function url() {
  const p = new URLSearchParams({season: state.season, code: state.code ? 1 : 0});
  if (state.to.trim()) p.set('to', state.to.trim());
  return location.href.split('?')[0] + '?' + p;
}
function pills(box, items, key) {
  box.innerHTML = '';
  for (const [id, label] of items) {
    const b = document.createElement('button'); b.textContent = label; b.className = state[key] === id ? 'on' : '';
    b.onclick = () => { state[key] = id; refresh(); };
    box.append(b);
  }
}
function refresh() {
  pills($('seasons'), ['all','spring','summer','autumn','winter'].map(s => [s, s[0].toUpperCase() + s.slice(1)]), 'season');
  body.classList.toggle('code', state.code); $('codeBtn').className = state.code ? 'on' : '';
}
let typing;
$('name').value = state.to;
$('name').oninput = e => { state.to = e.target.value = clean(e.target.value); clearTimeout(typing); typing = setTimeout(swap, 150); };
$('share').onclick = async () => {
  const link = url(); let copied = true;
  try { await navigator.clipboard.writeText(link); } catch { copied = false; }
  if (navigator.share) { try { await navigator.share({url: link}); } catch {} }
  if (copied) toast('Link Copied!');
  else if (!navigator.share) prompt('Copy this link', link);
};
$('codeBtn').onclick = () => { state.code = !state.code; refresh(); };
$('auto').onclick = () => { auto = !auto; $('auto').className = auto ? 'on' : ''; };
$('hide').onclick = () => body.classList.add('hidden');
$('pill').onclick = () => body.classList.remove('recipient', 'hidden', 'peek');
if (state.to) body.classList.add('recipient');

let T = 0, camT = 0, last = performance.now(), prev = [], scrubbing = false;
const bar = $('scrub');
const scrub = e => { const r = bar.getBoundingClientRect(); T = camT = min(14.999, max(0, (e.clientX - r.left) / r.width * 15)); };
bar.onpointerdown = e => { bar.setPointerCapture(e.pointerId); scrubbing = true; scrub(e); };
bar.onpointermove = e => { if (scrubbing) scrub(e); };
bar.onpointerup = bar.onpointercancel = () => scrubbing = false;
let saving = false;
function render(W, H, now, dt) {
  if (!scenePass || canvas.width !== W || canvas.height !== H) resize(W, H);
  const scene = SCENES.cherry;
  live.n = live.t = 0;
  const look = scene.update(live, T, state.season); live.upload();
  if (!saving && auto && !points.size && now - touched > 2000) { const k = Math.exp(-dt); yaw *= k; pitch *= k; zoom = 1 + (zoom - 1) * k; }
  wind *= Math.exp(-dt * 2);
  let [az, el, d, ...at] = path(scene.getCamera(camT, state.season), camT);
  az += yaw; el = min(1.4, max(0, el + pitch)); d = Math.exp(d) * zoom;
  const eye = [at[0] + sin(az) * cos(el) * d, at[1] + sin(el) * d, at[2] + cos(az) * cos(el) * d];

  gl.bindFramebuffer(gl.FRAMEBUFFER, scenePass.fb); gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
  gl.useProgram(main.p); bind(0, atlas); gl.uniform1i(main.u('atlas'), 0);
  gl.uniformMatrix4fv(main.u('vp'), false, viewProj(eye, at, W / H)); gl.uniform3fv(main.u('eye'), eye);
  gl.uniform3fv(main.u('tint'), look.tint); gl.uniform1fv(main.u('size'), look.size);
  gl.uniform1f(main.u('clock'), T); gl.uniform1f(main.u('time'), look.time); gl.uniform1f(main.u('now'), look.now);
  gl.uniform1f(main.u('wind'), wind); gl.uniform1f(main.u('frost'), look.frost); gl.uniform1f(main.u('melt'), look.melt); gl.uniform1f(main.u('far'), d);
  still.draw(); live.draw();

  gl.disable(gl.DEPTH_TEST); gl.useProgram(blur.p); gl.uniform1i(blur.u('tex'), 0);
  let source = scenePass.tex[1];
  for (const [a, b] of levels) {
    for (const [out, src, x, y] of [[a, source, 1 / a.w, 0], [b, a.tex[0], 0, 1 / a.h]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.viewport(0, 0, out.w, out.h);
      bind(0, src); gl.uniform2f(blur.u('step_'), x * .8, y * .8); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    source = b.tex[0];
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(post.p);
  [['tex', scenePass.tex[0]], ['tight', levels[0][1].tex[0]], ['mid', levels[1][1].tex[0]], ['haze', levels[2][1].tex[0]], ['words', words]]
    .forEach(([n, t], i) => { bind(i + 1, t); gl.uniform1i(post.u(n), i + 1); });
  gl.uniform3fv(post.u('dim'), look.dim); gl.uniform3fv(post.u('pale'), look.pale);
  gl.uniform1f(post.u('clock'), T); gl.uniform1f(post.u('aspect'), W / H);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

}
function progress() {
  $('fill').style.width = T / 15 * 100 + '%';
  if (state.code) { const c = $('code'); c.scrollTop = T / 15 * (c.scrollHeight - c.clientHeight); }
}
function frame(now) {
  const dt = min(.05, max(0, (now - last) / 1000)); last = now;
  if (!saving) {
    if (!scrubbing) T = (T + dt) % 15;
    if (auto) camT = T;
    const dpr = min(devicePixelRatio || 1, 1.25);
    render(max(1, canvas.clientWidth * dpr | 0), max(1, canvas.clientHeight * dpr | 0), now, dt);
    progress();
  }
  requestAnimationFrame(frame);
}

function codeLines(x) {
  x.font = '18px monospace';
  return (SCENES.cherry.init + '\n\n' + SCENES.cherry.update).split('\n').flatMap(line => line.match(/.{1,62}/g) || ['']).map(line => {
    let left = 18;
    return line.split(/(\b(?:const|let|for|if|else|return|of)\b|\b\d*\.?\d+\b)/).map(text => {
      const part = {text, left, color: /^(const|let|for|if|else|return|of)$/.test(text) ? '#ff7fa8' : /^\d*\.?\d+$/.test(text) ? '#ffd28a' : '#d8c2cb'};
      left += x.measureText(text).width;
      return part;
    });
  });
}
function compose(x, H, lines) {
  x.fillStyle = '#000'; x.fillRect(0, 0, 1080, 1920); x.drawImage(canvas, 0, 0, 1080, H);
  x.save(); x.scale(1.5, 1.5);
  x.font = 'italic 700 30px system-ui, sans-serif'; x.letterSpacing = '4px'; x.textAlign = 'right';
  x.fillStyle = 'rgba(255,255,255,.28)'; x.fillText('NSX', 696, H / 1.5 - 24); x.letterSpacing = '0px';
  if (!lines) return x.restore();
  x.fillStyle = '#0a0609'; x.fillRect(0, 832, 720, 448);
  x.save(); x.beginPath(); x.rect(0, 834, 720, 446); x.clip();
  x.font = '18px monospace'; x.textAlign = 'left';
  const top = 862 - T / 15 * max(0, lines.length * 28 - 420);
  for (let i = max(0, (820 - top) / 28 | 0); i < lines.length && top + i * 28 < 1300; i++)
    for (const part of lines[i]) { x.fillStyle = part.color; x.fillText(part.text, part.left, top + i * 28); }
  x.restore();
  x.fillStyle = '#4a1d2a'; x.fillRect(0, 832, 720, 2);
  x.restore();
}
function download(blob, ext) {
  const name = state.to.trim().replace(/\s+/g, '-'), link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'season-bloom' + (name ? '-' + name : '') + ext;
  body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function mp4(samples, description) {
  const join = parts => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
  const u32 = (...v) => { const d = new DataView(new ArrayBuffer(v.length * 4)); v.forEach((n, i) => d.setUint32(i * 4, n >>> 0)); return new Uint8Array(d.buffer); };
  const u16 = (...v) => new Uint8Array(v.flatMap(n => [n >> 8 & 255, n & 255]));
  const str = t => new TextEncoder().encode(t);
  const box = (type, ...parts) => { const data = join(parts); return join([u32(data.length + 8), str(type), data]); };
  const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);
  const count = samples.length, length = count * 1000, matrix = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824);
  const keys = samples.flatMap((s, i) => s.key ? [i + 1] : []);
  const shifts = samples.flatMap((s, i) => [1, Math.round(s.time * .03) - i * 1000]);
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
  const avc1 = box('avc1', u16(0, 0, 0, 1), new Uint8Array(16), u16(1080, 1920), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 65535), box('avcC', description));
  const moov = offset => box('moov',
    full('mvhd', 0, u32(0, 0, 30000, length, 65536), u16(256, 0), u32(0, 0), matrix, u32(0, 0, 0, 0, 0, 0, 2)),
    box('trak',
      full('tkhd', 7, u32(0, 0, 1, 0, length, 0, 0), u16(0, 0, 0, 0), matrix, u32(1080 * 65536, 1920 * 65536)),
      box('mdia',
        full('mdhd', 0, u32(0, 0, 30000, length), u16(0x55c4, 0)),
        full('hdlr', 0, u32(0), str('vide'), u32(0, 0, 0), str('Video\0')),
        box('minf',
          full('vmhd', 1, u32(0, 0)),
          box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl',
            full('stsd', 0, u32(1), avc1),
            full('stts', 0, u32(1, count, 1000)),
            full('ctts', 0x01000000, u32(count, ...shifts)),
            full('stss', 0, u32(keys.length, ...keys)),
            full('stsc', 0, u32(1, 1, count, 1)),
            full('stsz', 0, u32(0, count, ...samples.map(s => s.data.length))),
            full('stco', 0, u32(1, offset)))))));
  const head = moov(ftyp.length + moov(0).length + 8);
  const total = samples.reduce((n, s) => n + s.data.length, 8);
  return new Blob([ftyp, head, u32(total), str('mdat'), ...samples.map(s => s.data)], {type: 'video/mp4'});
}

async function exportVideo() {
  const button = $('save');
  const base = {width: 1080, height: 1920, framerate: 30, bitrate: 16_000_000, latencyMode: 'quality', avc: {format: 'avc'}};
  button.disabled = true;
  let config;
  search: for (const extra of [{bitrateMode: 'constant'}, {}]) {
    for (const codec of ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a']) {
      const candidate = {...base, ...extra, codec};
      try { if ((await VideoEncoder.isConfigSupported(candidate)).supported) { config = candidate; break search; } } catch {}
    }
  }
  if (!config) { button.disabled = false; return recordLive(); }
  clearTimeout(typing); swap();
  const out = document.createElement('canvas'); out.width = 1080; out.height = 1920;
  const x = out.getContext('2d'), code = state.code, H = code ? 1248 : 1920, lines = code && codeLines(x);
  const saved = {T, camT, yaw, pitch, zoom}, samples = [];
  let encoder, description, failure;
  saving = true; prev = []; body.classList.add('saving');
  try {
    encoder = new VideoEncoder({
      output: (chunk, meta) => {
        if (meta?.decoderConfig?.description) {
          const d = meta.decoderConfig.description;
          description = new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));
        }
        const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
        samples.push({data, key: chunk.type === 'key', time: chunk.timestamp});
      },
      error: e => failure = e
    });
    encoder.configure(config);
    for (let i = 0; i < 450; i++) {
      if (failure) throw failure;
      T = camT = i / 30; yaw = pitch = wind = 0; zoom = 1;
      render(1080, H, performance.now(), 1 / 30);
      compose(x, H, lines);
      const picture = new VideoFrame(out, {timestamp: Math.round(i * 1e6 / 30), duration: Math.round(1e6 / 30)});
      encoder.encode(picture, {keyFrame: i % 15 === 0});
      picture.close();
      button.textContent = (i / 4.5 | 0) + '%';
      progress();
      do await new Promise(r => setTimeout(r, 0)); while (encoder.encodeQueueSize > 4 && !failure);
    }
    await encoder.flush();
    if (failure || samples.length !== 450 || !description) throw failure || new Error('Incomplete video');
    const file = mp4(samples, description);
    download(file, '.mp4');
    toast(`Saved ${(file.size / 1048576).toFixed(1)} MB${config.bitrateMode ? '' : ' (variable bitrate)'}`);
    button.textContent = '100%';
  } catch (e) {
    console.error(e);
    toast('Could not save the video');
  }
  if (encoder && encoder.state !== 'closed') encoder.close();
  ({T, camT, yaw, pitch, zoom} = saved); prev = []; saving = false; last = performance.now();
  body.classList.remove('saving'); button.textContent = 'Save'; button.disabled = false;
}
$('save').onclick = () => window.VideoEncoder ? exportVideo() : recordLive();
function toast(text) {
  $('toast').textContent = text; $('toast').classList.add('on');
  setTimeout(() => $('toast').classList.remove('on'), 2200);
}
function recordLive() {
  if (saving) return;
  const type = window.MediaRecorder && ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
  const out = document.createElement('canvas'); out.width = 1080; out.height = 1920;
  if (!type || !out.captureStream) return toast('This browser cannot save video');
  clearTimeout(typing); swap();
  const x = out.getContext('2d'), stream = out.captureStream(30), track = stream.getVideoTracks()[0];
  const chunks = [], lines = codeLines(x), code = state.code, H = code ? 1248 : 1920, name = state.to.trim().replace(/\s+/g, '-');
  const saved = {T, camT, yaw, pitch, zoom};
  let recorder, cancelled = false, start;
  const hidden = () => { if (document.hidden) cancelled = true; };
  const finish = () => {
    ({T, camT, yaw, pitch, zoom} = saved); prev = []; saving = false; last = performance.now();
    document.removeEventListener('visibilitychange', hidden);
    stream.getTracks().forEach(t => t.stop());
    body.classList.remove('saving'); $('save').textContent = 'Save'; $('save').disabled = false;
  };
  const paint = i => {
    T = camT = i / 30; yaw = pitch = wind = 0; zoom = 1;
    render(1080, H, performance.now(), 1 / 30);
    compose(x, H, code && lines);
    progress(); track.requestFrame?.();
  };
  const tick = () => {
    if (cancelled) return recorder.stop();
    const i = (performance.now() - start) * .03 | 0;
    if (i >= 450) return recorder.stop();
    paint(i);
    $('save').textContent = (i / 4.5 | 0) + '%';
    setTimeout(tick, max(0, start + (i + 1) / .03 - performance.now()));
  };
  try {
    recorder = new MediaRecorder(stream, {mimeType: type, videoBitsPerSecond: 16_000_000});
    saving = true; prev = []; body.classList.add('saving'); $('save').disabled = true;
    document.addEventListener('visibilitychange', hidden);
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      finish();
      if (cancelled) return toast('Saving stopped. Keep this tab open.');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(chunks, {type}));
      link.download = 'season-bloom' + (name ? '-' + name : '') + (type.includes('mp4') ? '.mp4' : '.webm');
      body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    };
    paint(0); recorder.start(250); start = performance.now(); tick();
  } catch { finish(); toast('Could not start recording'); }
}
refresh(); build(); requestAnimationFrame(frame);
})();
