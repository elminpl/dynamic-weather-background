/*
MIT License

Copyright (c) 2026 Fabio Scarparo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// Upstream source blobs: 20-util.js:b829dddd95c2fee73ff9906c3d05f7160b49521a, 30-astro.js:a190a6b38f0837590c37e19c5a7a93ea9da6c7ac, 40-sky-model.js:019fc24140b5f237681790a64e57c4c6f4131a1e, 50-shader.js:395e8edd286db27412555e5183e8eaf7ecef3805, 55-cinema.js:5f27b6a9c0656894feff1875c69cc7f32478d8e3, 60-renderer.js:f9347aa721e1fe69dd33046373134c02e5996d23
// WebGL host for the procedural sky shader.
// Renders a full-screen triangle at a scaled internal resolution and relies on compositor
// upscaling to keep fill-rate cost low. Cinema quality switches to WebGL 2, accumulating a
// reduced-resolution volumetric cloud pass in an RGBA16F history buffer before compositing.

// Poziomy Auto ograniczają jednocześnie liczbę próbek chmur i rozmiar bufora.
// Nie wybieramy automatycznie Cinema (dodatkowy przebieg i bufory historii).
const SKY_BUDGETS=[
  {tier:'lite',pixels:72000,fps:15,scale:.72},
  {tier:'lite',pixels:148000,fps:15},
  {tier:'low',pixels:245000,fps:30},
  {tier:'medium',pixels:480000,fps:30},
  {tier:'high',pixels:950000,fps:60}
];

// Dotyk nie mierzy mocy GPU; Auto może wybrać High, zachowując 30 FPS.
const TOUCH_BUDGETS=SKY_BUDGETS.map(b=>b.tier==='high'?{...b,fps:30}:b);

// Na desktopie utrzymujemy czytelność obrazu także przy wolniejszym GPU.
const DESKTOP_BUDGETS=[
  {tier:'low',pixels:720000,fps:15,cssScale:.72},
  {tier:'medium',pixels:1100000,fps:24,cssScale:.84},
  {tier:'medium',pixels:1650000,fps:30,cssScale:1},
  {tier:'high',pixels:2400000,fps:30,cssScale:1},
  {tier:'high',pixels:2400000,fps:60,cssScale:1}
];

class SkyPacing {
  // ui: 0 — brak dowodu, 1 — zapas GPU i szybki submit, 2 — zadanie poza draw/nawigacja.
  // Lokalne e/f/a/p/l/r/m: czas okna, FPS, odstępy, P95, spóźnienia, realizacja celu, busy.
  constructor(q,v){
    this.mode=q;
    this.desktop=q==='auto'&&!v;
    this.ceiling=q==='p30'?2:4;
    this.level=q==='p30'?1:3;
    this.hold=0;
    this.retry=[];
    this.reset();
  }
  reset(){
    this.next=0;
    this.start=null;
    this.stats='';this.bad=this.gpuBad=0;this.ui=0;this.cause='';
    this.stable=0;
  }
  get budgets(){return this.desktop?DESKTOP_BUDGETS:this.mode==='auto'?TOUCH_BUDGETS:SKY_BUDGETS}
  get budget(){return this.budgets[this.level]}
  get period(){return 1000/(this.mode==='p30'?15:this.budget.fps)}
  // Zachowaj fazę zegara na ekranach 60/90/120 Hz, bez nadrabiania zaległych klatek.
  due(t){
    if(t+.5<this.next)return false;
    this.next=this.next && t-this.next<this.period ? this.next+this.period : t+this.period;
    return true;
  }
  sample(t,b,g=null,ui=0){
    if(this.start===null || t-this.previous>5000){
      this.bad=this.gpuBad=0;this.ui=0;this.previous=t;this.start=t+4000;this.drawn=null;
      this.frames=this.blocked=0;this.gaps=[];
      this.stable=0;
      return;
    }

    this.previous=t;
    if(t<this.start){this.drawn=b?null:t;return}
    this.ui=Math.max(this.ui,ui);
    if(b)this.blocked++;
    else {
      this.frames++;
      if(this.drawn!=null)this.gaps.push(t-this.drawn);
      this.drawn=t;
    }
    const e=t-this.start;
    if(e<2000)return;
    const f=this.frames*1000/e;
    const a=this.gaps.sort((a,b)=>a-b);
    const p=a[Math.ceil(a.length*.95)-1]||0;
    const l=a.filter(ms=>ms>this.period*1.5+.5).length;
    this.stats=this.frames?f.toFixed(1)+' kl./s · '+Math.round(e/this.frames)+' ms'+(p?' · P95 '+Math.round(p)+' ms':''):'GPU zajęte';
    const r=f*this.period/1000;
    const m=this.blocked/Math.max(1,this.frames+this.blocked);
    const F=r<.82||m>.18||(l>=3&&l>a.length*.12),G=g>this.period*1.15;
    const U=this.ui===2||F&&(this.ui===1||g>0&&g<this.period*.8);
    const o=G||F&&!U;
    this.cause=G?'GPU':U?'UI':F?'klatki':'OK';
    this.stats+=' · '+this.cause;
    this.bad=o?this.bad+1:0;this.gpuBad=G?this.gpuBad+1:0;
    const A=this.mode==='auto';
    const s=!U&&!o&&(A?r>.94&&m<.08&&l<=Math.max(1,a.length*.08)&&p<=this.period*2+.5:r>.97&&m<.02&&l<=1&&p<=this.period*1.5+.5);
    const n=this.budgets[this.level+1];
    const h=!g||!n||g*n.pixels/this.budget.pixels*(n.tier===this.budget.tier?1:2.2)<800/(this.mode==='p30'?15:n.fps);
    this.headroom=h;
    this.stable=A&&this.level>=this.ceiling?0:s&&h?this.stable+1:A&&!o&&h?Math.max(0,this.stable-.25):0;
    // Bez timera wymagamy 12 s dowodów; pojedynczy wolny start nie uruchamia kaskady.
    if((this.gpuBad>=3||this.bad>=6) && t>=(this.downAt||0) && this.level>0){
      this.bad=this.gpuBad=0;
      this.retry[this.level]=t+300000;
      this.level--;this.next=t+this.period;this.drawn=null;
      this.downAt=t+20000;this.hold=t+60000;this.start=t+4000;
      this.stable=0;
    }else if(s&&h&&this.stable>=(g?15:30) && t>=this.hold && t>=(this.retry[this.level+1]||0) && this.level<this.ceiling){
      this.level++;this.next=t+this.period;this.drawn=null;
      this.stable=0;
      this.downAt=t+10000;this.hold=t+30000;this.start=t+4000;
    }

    this.start=Math.max(this.start,t);
    this.frames=this.blocked=0;this.gaps=[];this.ui=0;
  }
}

const QUALITY = {
  lite: { scale: 0.25, steps: 12, light: 1, fps: 15 },
  low: { scale: 0.34, steps: 16, light: 2, fps: 24 },
  medium: { scale: 0.5, steps: 26, light: 3, fps: 30 },
  high: { scale: 0.72, steps: 40, light: 4, fps: 60 },
  // cloud: cloud pass pixels per CSS pixel, whatever the screen density, up to maxCloudPx.
  cinema: { scale: 1, steps: 48, light: 5, fps: 30, dpr: 1.5, cloud: 0.75, maxCloudPx: 520000 },
};

// Temporal blend factor for cinema cloud history (0.86 corresponds to ~7-frame exponential decay).
const CLOUD_HISTORY = 0.86;

function halton(i, base) {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

// NASA/GSFC LROC i LOLA. Dekodowanie raz przed rejestracją karty HA.
// Testy efemeryd w Node nie tworzą kontekstu graficznego.
async function decodeLunarAtlas() {
  const bytes = Uint8Array.from(atob("@MOON@"), c => c.charCodeAt(0));
  const bitmap = await createImageBitmap(new Blob([bytes], {type: "image/webp"}));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return ctx.getImageData(0, 0, 256, 464).data;
}
const lunarAtlas = typeof document === "undefined" ? null : await decodeLunarAtlas();

class SkyRenderer {
  // Request WebGL 2 via options.webgl2 for cinema mode. Because a canvas locks in its
  // first context type permanently, the card selects this option before construction.
  constructor(canvas, options = {}) {
    this.retainFrame=options.retainFrame===true;
    this.canvas = canvas;
    this.wantGL2 = !!options.webgl2;
    this._onLostCb = options.onLost || null;
    this._onRestoredCb = options.onRestored || null;
    this.failed = false;
    this.lost = false;
    this.quality = null;
    this._onLost = (ev) => {
      ev.preventDefault();
      this.lost = true;
      this.fence = null;
      this._onLostCb?.();
    };
    this._onRestored = () => {
      this.lost = false;
      this._setup();
      const q = this.requested;
      this.quality = null;
      if (q) this.setQuality(q);
      this._onRestoredCb?.();
    };
    canvas.addEventListener("webglcontextlost", this._onLost);
    canvas.addEventListener("webglcontextrestored", this._onRestored);
    this._setup();
  }

  _setup() {
    const opts = {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      preserveDrawingBuffer: this.retainFrame,
      powerPreference: "low-power",
    };
    const types = this.wantGL2 ? ["webgl2", "webgl"] : ["webgl"];
    const open = (extra) => {
      for (const type of types) {
        let ctx = null;
        try {
          ctx = this.canvas.getContext(type, { ...opts, ...extra });
        } catch (e) {
          ctx = null;
        }
        if (ctx) return ctx;
      }
      return null;
    };
    // Probe for hardware acceleration first. When only a software renderer is available
    // (e.g. VMs or unaccelerated kiosks), fall back to a regular context and still-frame mode.
    let gl = open({ failIfMajorPerformanceCaveat: true });
    this.software = !gl;
    if (!gl) gl = open({});
    if (gl && !this.software) {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const name = String((info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || "");
      this.software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    }
    if (!gl) {
      this.failed = true;
      return;
    }
    this.gl = gl;
    this.gl2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
    // Cinema renders its history in RGBA16F, which needs a float/half-float color buffer extension.
    this.cinemaOK = this.gl2 && !this.software && !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    this.plants = null;
    this.program = null;
    this.cloud = null;
    this.shapeTex = this.detailTex = null;
    this.fbo = null;
    this.hist = null;
    this.histW = this.histH = 0;
    this.histIdx = 0;
    this._frameNo = 0;
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.texture = this._noiseTexture(gl);
    this.stars = starTexture(gl);
    this.ground = globalThis.DWBPhysicalGround?.(this);
    this.cloudShadow=globalThis.DWBPhysicalCloudShadow?.(this,SKY_PRECISION+SKY_COMMON,SKY_FRAG,CLOUD_PASS,mountainHeight(0,0)+(this.ground?.0022:.035));
  }

  // Packs two z-shifted copies of deterministic 256x256 noise into R and G so the
  // fragment shader can evaluate 3D value noise in a single bilinear lookup.
  _noiseTexture(gl) {
    const size = 256;
    const rnd = mulberry32(20261215);
    const r = new Uint8Array(size * size);
    for (let i = 0; i < r.length; i++) r[i] = (rnd() * 256) | 0;
    this.landNoise=r;this.dem=mountainHeight;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        const j = ((y - 17) & 255) * size + ((x - 37) & 255);
        data[i * 4] = r[i];
        data[i * 4 + 1] = r[j];
        data[i * 4 + 2] = lunarAtlas[(i % 53248) * 4];
        data[i * 4 + 3] = lunarAtlas[(53248 + i) * 4];
      }
    }
    for(let i=0;i<6400;i++)data[((208+(Math.floor(i/80)%40))*256+i%80+80*Math.floor(i/3200))*4+2]=mountainDEM[i];
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return tex;
  }

  // Cinema falls back to high when the context cannot run it; `quality` holds the tier in use.
  setQuality(name) {
    if (this.failed) return;
    this.requested = name;
    if (name === "cinema" && !this.cinemaOK) name = "high";
    if (this.quality === name) return;
    this.quality = name;
    this._compile(name);
  }

  _compile(name) {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    const q = QUALITY[name] || QUALITY.medium;
    let defines = `#define STEPS ${q.steps}\n#define LSTEPS ${q.light}\n`;
    if (q.cloud) defines += "#define CLOUD_TEX\n#define SHAFT_STEPS 16\n";
    const frag=this.cloudShadow?.extend(SKY_FRAG)||SKY_FRAG;
    const main = this._program(SKY_VERT, defines + (this.ground?.shader(frag)||frag));
    let cloud = null;
    if (main && q.cloud) {
      cloud = this._program(SKY_VERT3, `#version 300 es\n${defines}${CLOUD_HEAD}${SKY_COMMON}${CLOUD_PASS}`);
      if (!cloud || !this._bakeNoise()) {
        console.warn("Cielo: cinema quality is not available here, using high");
        gl.deleteProgram(main.prog);
        if (cloud) gl.deleteProgram(cloud.prog);
        this.cinemaOK = false;
        this.quality = "high";
        this._compile("high");
        return;
      }
    }
    if (!main) {
      this.failed = true;
      return;
    }
    if (this.program) gl.deleteProgram(this.program);
    if (this.cloud) gl.deleteProgram(this.cloud.prog);
    this.program = main.prog;
    this.u = main.u;
    this.cloud = cloud;
    this.cloudShadow?.configure(q);
    this._reset = true;
    if (!cloud) this._dropHistory();
  }

  _program(vsSrc, fsSrc) {
    const gl = this.gl;
    const vs = this._shader(gl.VERTEX_SHADER, vsSrc);
    const fs = vs && this._shader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("Cielo: sky program did not link", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    const u = {};
    const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(prog, i);
      u[info.name] = gl.getUniformLocation(prog, info.name);
    }
    return { prog, u };
  }

  _shader(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("Cielo: sky shader did not compile", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  _bindQuad() {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  // Bakes tileable 3D shape (128^3 RGBA8) and detail (64^3 mipmapped RGBA8) volumes once
  // per WebGL 2 context (~9 MB VRAM total), rendering one z-slice per draw call.
  _bakeNoise() {
    if (this.shapeTex) return true;
    const gl = this.gl;
    const bake = this._program(SKY_VERT3, NOISE_BAKE);
    if (!bake) return false;
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.useProgram(bake.prog);
    this._bindQuad();
    let ok = true;
    const make = (size, kind, mips) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_3D, tex);
      gl.texStorage3D(gl.TEXTURE_3D, mips ? Math.log2(size) + 1 : 1, gl.RGBA8, size, size, size);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, wrap, gl.REPEAT);
      gl.viewport(0, 0, size, size);
      gl.uniform1f(bake.u.uKind, kind);
      gl.uniform1f(bake.u.uSize, size);
      for (let z = 0; z < size && ok; z++) {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, z);
        if (z === 0) ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.uniform1f(bake.u.uZ, (z + 0.5) / size);
        if (ok) {
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          if ((z & 15) === 15) gl.flush();
        }
      }
      if (ok && mips) gl.generateMipmap(gl.TEXTURE_3D);
      return tex;
    };
    const shape = make(128, 0, false);
    const detail = ok ? make(64, 1, true) : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteProgram(bake.prog);
    if (!ok) {
      gl.deleteTexture(shape);
      if (detail) gl.deleteTexture(detail);
      return false;
    }
    this.shapeTex = shape;
    this.detailTex = detail;
    return true;
  }

  // Allocates ping-pong RGBA16F history targets at cloud pass resolution.
  _sizeClouds(w, h) {
    if (this.hist && this.histW === w && this.histH === h) return true;
    const gl = this.gl;
    this._dropHistory();
    const make = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    this.hist = [make(), make()];
    this.fbo = gl.createFramebuffer();
    // Explicitly zero both RGBA16F ping-pong targets to prevent driver-dependent garbage.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    let ok = true;
    for (const tex of this.hist) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) ok = false;
      else gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      this._dropHistory();
      return false;
    }
    this.histW = w;
    this.histH = h;
    this.histIdx = 0;
    this._reset = true;
    return true;
  }

  _dropHistory() {
    const gl = this.gl;
    if (!gl) return;
    if (this.hist) for (const t of this.hist) gl.deleteTexture(t);
    if (this.fbo) gl.deleteFramebuffer(this.fbo);
    this.hist = null;
    this.fbo = null;
    this.histW = this.histH = 0;
  }

  // Nie kolejkuj kolejnej klatki na zajętym GPU. WebGL1 korzysta z czasu klatek.
  pending(){
    if(!this.fence)return false;
    const gl=this.gl;
    if(gl.clientWaitSync(this.fence,0,0)===gl.TIMEOUT_EXPIRED)return true;
    this.clearFence();
    return false;
  }

  clearFence(){
    if(this.fence)this.gl.deleteSync(this.fence);
    this.fence=null;
  }

  resize(cssW, cssH, budget) {
    if (this.failed) return;
    const q = QUALITY[this.quality] || QUALITY.medium;
    const dpr = Math.min(window.devicePixelRatio || 1, q.dpr || 2);
    const pixelLimit=budget?.pixels;
    const scale=budget?.cssScale ? Math.max(budget.cssScale,dpr*q.scale) : dpr*q.scale*(budget?.scale??1);
    const factor=pixelLimit?Math.min(scale,Math.sqrt(pixelLimit/(cssW*cssH))):scale;
    const round=pixelLimit?Math.floor:Math.round;
    const w=Math.max(1,round(cssW*factor));
    const h=Math.max(1,round(cssH*factor));
    this.cssW = cssW;
    this.cssH = cssH;
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  _uniforms(u, s, v, w, h) {
    const gl = this.gl;
    // Cache należy do konkretnego programu, także po odtworzeniu kontekstu.
    const cache=u.values??={};
    const changed=(n,x,y,z)=>{
      const a=cache[n]??=[];
      if(a.length&&Object.is(a[0],x)&&Object.is(a[1],y)&&Object.is(a[2],z))return false;
      a[0]=x;a[1]=y;a[2]=z;return true;
    };
    const f1 = (n, x) => u[n] && !Object.is(cache[n],x) && (cache[n]=x,gl.uniform1f(u[n], x));
    const f2 = (n, x, y) => u[n] && changed(n,x,y) && gl.uniform2f(u[n], x, y);
    const f3 = (n, a) => u[n] && changed(n,a[0],a[1],a[2]) && gl.uniform3f(u[n], a[0], a[1], a[2]);
    f2("uRes", w, h);
    f1("uCssHeight",this.cssH||h);
    f1("uTime", v.time);
    for (const k of SKY_VEC3) f3(`u${k[0].toUpperCase()}${k.slice(1)}`, s[k]);
    for (const k of SKY_FLOAT) f1(`u${k[0].toUpperCase()}${k.slice(1)}`, s[k]);
    f1("uMoonPhase", s.moonPhase);
    f1("uMoonLightAngle", s.moonLightAngle);
    const yaw=s.physical*s.framing[0];
    f2("uTurn",Math.cos(yaw),Math.sin(yaw));
    f2("uWind", v.wind[0], v.wind[1]);
    f1("uSlant", s.slant);
    f1("uFlash", v.flash);
    f1("uFlashAz", v.flashAz);
    f1("uBolt", v.bolt);
    f1("uBoltSeed", v.boltSeed);
    f1("uHfov", v.hfov);
    f1("uHMin", v.hMin);
    f1("uHMax", v.hMax);
    f1("uFront", v.front);
    f2("uPar", v.par[0], v.par[1]);
    f1("uScenery", v.scenery);
    this.cloudShadow?.bind(u);
  }

  // Cinema cloud pass. Static snapshots (v.snap) average eight Halton-jittered passes for
  // clean noise-free output; animation accumulates one reprojected pass per frame and
  // lowers history weight automatically while scrubbing or transitioning weather states.
  _drawClouds(s, v, w, h) {
    const gl = this.gl;
    const q = QUALITY[this.quality];
    let cw = Math.max(1, Math.round((this.cssW || w) * q.cloud));
    let ch = Math.max(1, Math.round((this.cssH || h) * q.cloud));
    // Cap offscreen cloud pixel count so large kiosk displays stay smooth at 30 FPS.
    if (q.maxCloudPx && cw * ch > q.maxCloudPx) {
      const k = Math.sqrt(q.maxCloudPx / (cw * ch));
      cw = Math.max(1, Math.round(cw * k));
      ch = Math.max(1, Math.round(ch * k));
    }
    if (!this._sizeClouds(cw, ch)) {
      console.warn("Cielo: cinema cloud framebuffer is unsupported here, using high");
      this.cinemaOK = false;
      this.quality = "high";
      this._compile("high");
      return false;
    }
    const view = `${s.framing[0]}|${v.hfov}|${v.hMin}|${v.hMax}`;
    if (view !== this._view) {
      this._view = view;
      this._reset = true;
    }
    const fresh = this._reset || v.snap || !this._prevWind;
    const wrap = (d) => (d > 2048 ? d - 4096 : d < -2048 ? d + 4096 : d);
    const dw = fresh ? [0, 0] : [wrap(v.wind[0] - this._prevWind[0]), wrap(v.wind[1] - this._prevWind[1])];
    const pp = fresh ? v.par : this._prevPar;
    // Detect rapid sky transitions (scrubbing or condition swaps) to suppress temporal ghosting.
    let histWeight = CLOUD_HISTORY;
    if (!fresh && this._prevSky) {
      const delta =
        Math.abs(s.cover - this._prevSky.cover) * 8 +
        Math.abs(s.dark - this._prevSky.dark) * 6 +
        Math.abs(Math.asin(clamp(s.sunDir[1], -1, 1)) - this._prevSky.sunAlt) * 23;
      if (delta > 0.02) histWeight = Math.max(0.25, CLOUD_HISTORY * Math.exp(-delta * 1.4));
    }
    const c = this.cloud;
    const u = c.u;
    gl.useProgram(c.prog);
    this._bindQuad();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_3D, this.shapeTex);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, this.detailTex);
    if (u.uNoise) gl.uniform1i(u.uNoise, 0);
    if (u.uShape) gl.uniform1i(u.uShape, 1);
    if (u.uDetail) gl.uniform1i(u.uDetail, 2);
    if (u.uHistory) gl.uniform1i(u.uHistory, 3);
    this._uniforms(u, s, v, cw, ch);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, cw, ch);
    const passes = v.snap ? 8 : 1;
    v.gpu?.begin('clouds');
    for (let i = 0; i < passes; i++) {
      const src = this.hist[this.histIdx];
      const dst = this.hist[1 - this.histIdx];
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dst, 0);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, src);
      this._frameNo = (this._frameNo + 1) % 4096;
      const k = (this._frameNo % 16) + 1;
      // Apply Halton sub-pixel XY jitter only on multi-pass static snapshots; live animation
      // uses ray-depth golden-ratio jitter so screen-space cloud edges never wobble.
      const jx = v.snap ? halton(k, 2) - 0.5 : 0;
      const jy = v.snap ? halton(k, 3) - 0.5 : 0;
      gl.uniform2f(u.uJitter, jx, jy);
      if (u.uFrame) gl.uniform1f(u.uFrame, this._frameNo % 64);
      gl.uniform2f(u.uWindDelta, i ? 0 : dw[0], i ? 0 : dw[1]);
      gl.uniform2f(u.uPrevPar, (i ? v.par : pp)[0], (i ? v.par : pp)[1]);
      gl.uniform1f(u.uBlend, i === 0 && fresh ? 0 : v.snap ? i / (i + 1) : histWeight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.histIdx = 1 - this.histIdx;
    }
    v.gpu?.end();
    this._reset = false;
    this._prevPar = [v.par[0], v.par[1]];
    this._prevWind = [v.wind[0], v.wind[1]];
    // altDeg is not interpolated per frame, so the sun altitude comes from sunDir.
    this._prevSky = { cover: s.cover, dark: s.dark, sunAlt: Math.asin(clamp(s.sunDir[1], -1, 1)) };
  }

  // Uploads smoothed sky state `s` and per-frame view/animation state `v`, then renders.
  draw(s, v) {
    const gl = this.gl;
    if (this.failed || this.lost || !gl || !this.program || gl.isContextLost()) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (this.cloud && this._drawClouds(s, v, w, h) === false) {
      if (this.failed || !this.program) return;
    }
    if(s.physical>.5&&v.scenery>.5&&(!this.plants||this.plants.mountain!==(v.scenery<1.5))){this.plants?.dispose();this.plants=globalThis.DWBPhysicalPlants?.(this,this.cloudShadow?.extend(SKY_PRECISION+SKY_COMMON)||(SKY_PRECISION+SKY_COMMON),SKY_FRAG,v.scenery<1.5);}
    v.gpu?.begin('sky');
    if(s.physical>.5&&v.scenery>.5)this.cloudShadow?.update(s,v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    this._bindQuad();
    const u = this.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    if (u.uNoise) gl.uniform1i(u.uNoise, 0);
    if (u.uStars) {
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.stars);
      gl.uniform1i(u.uStars, 4);
    }
    if (this.cloud && u.uClouds) {
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.hist[this.histIdx]);
      gl.uniform1i(u.uClouds, 3);
    }
    this._uniforms(u, s, v, w, h);
    this.ground?.bind(u,s,v);
    // Pełnoekranowy trójkąt zapisuje każde RGBA; blending/depth/scissor są wyłączone.
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if(s.physical>.5&&v.scenery>.5&&v.plants!==false){
      this.plants?.draw(s,v);
    }
    v.gpu?.end();
    this.clearFence();
    if(v.trackGPU && this.gl2)this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  }

  dispose() {
    this.plants?.dispose();
    this.ground?.dispose();
    this.cloudShadow?.dispose();
    this.autoGpu?.dispose();
    this.canvas.removeEventListener("webglcontextlost", this._onLost);
    this.canvas.removeEventListener("webglcontextrestored", this._onRestored);
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      this.clearFence();
      if (this.program) gl.deleteProgram(this.program);
      if (this.cloud) gl.deleteProgram(this.cloud.prog);
      if (this.texture) gl.deleteTexture(this.texture);
      if (this.stars) gl.deleteTexture(this.stars);
      if (this.shapeTex) gl.deleteTexture(this.shapeTex);
      if (this.detailTex) gl.deleteTexture(this.detailTex);
      this._dropHistory();
      if (this.buffer) gl.deleteBuffer(this.buffer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    this.gl = null;
    this.failed = true;
  }
}

export { SkyRenderer, SkyPacing, buildSkyTarget, QUALITY, landState, skyClock, stormPulse };


