// WebGL2 post processor: multi-pass phosphor bloom, radial chromatic fringe, grain, vignette, scanline.
const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main(){
  vUv = aPos * 0.5 + 0.5;
  // upside-down NDC so sampled source canvas rows are upright
  gl_Position = vec4(aPos.x, -aPos.y, 0.0, 1.0);
}`;

const BRIGHT = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uThreshold;
in vec2 vUv;
out vec4 o;
void main(){
  vec2 px = 0.5 / uRes;
  // FBO orientation is vertically opposite to the uploaded DOM canvas texture;
  // flip while downsampling so bloom aligns with the source in composite.
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec3 c = vec3(0.0);
  c += texture(uTex, uv + vec2(-px.x, -px.y)).rgb;
  c += texture(uTex, uv + vec2( px.x, -px.y)).rgb;
  c += texture(uTex, uv + vec2(-px.x,  px.y)).rgb;
  c += texture(uTex, uv + vec2( px.x,  px.y)).rgb;
  c *= 0.25;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float w = smoothstep(uThreshold, uThreshold + 0.38, l);
  // lift saturated colored lines a touch more than white type
  vec3 mx = max(c - vec3(uThreshold * 0.7), 0.0);
  o = vec4(mx * w * 1.65, 1.0);
}`;

const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uDir;
in vec2 vUv;
out vec4 o;
void main(){
  vec3 c = texture(uTex, vUv).rgb * 0.2270270270;
  c += texture(uTex, vUv + uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture(uTex, vUv - uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture(uTex, vUv + uDir * 3.2307692308).rgb * 0.0702702703;
  c += texture(uTex, vUv - uDir * 3.2307692308).rgb * 0.0702702703;
  o = vec4(c, 1.0);
}`;

const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform sampler2D uBloom;
uniform vec2 uRes;
uniform float uSeed;
uniform float uBloomStrength;
uniform float uGrain;
uniform float uCA;
uniform float uVig;
uniform float uScan;
uniform float uExposure;
in vec2 vUv;
out vec4 outColor;

float hash21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main(){
  vec2 uv = vUv;
  vec2 c = uv - 0.5;
  float r2 = dot(c, c);
  // radial chromatic fringe, strongest at edges
  vec2 dir = c * (0.00016 * uCA + 0.00072 * uCA * r2);
  vec3 col;
  col.r = texture(uTex, uv + dir).r;
  col.g = texture(uTex, uv).g;
  col.b = texture(uTex, uv - dir).b;

  // smooth phosphor bloom
  vec3 bl = texture(uBloom, uv).rgb;
  col += bl * uBloomStrength;

  col *= uExposure;

  // gentle grade: keep green-black shadows, neutral whites
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, col * vec3(0.975, 1.012, 0.992), 0.35);
  // slight highlight rolloff to avoid hard clipping
  col = col / (1.0 + max(col - 0.92, 0.0) * 0.35);

  // fine deterministic film grain
  float g = hash21(gl_FragCoord.xy + vec2(uSeed * 53.17, uSeed * 97.31)) - 0.5;
  col += g * uGrain * (0.35 + 0.65 * (1.0 - smoothstep(0.0, 0.7, l)));

  // quiet scanline texture (2px period)
  col *= 1.0 - uScan * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159265));

  // vignette
  float vig = smoothstep(0.36, 0.92, length(c * vec2(1.02, 0.93)) * 1.34);
  col *= mix(1.0, 0.70, vig * uVig);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
  return s;
}

function link(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
  return p;
}

function makeTarget(gl, w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fbo, w, h };
}

export class Post {
  constructor(srcCanvas, outCanvas) {
    this.src = srcCanvas;
    this.canvas = outCanvas;
    this.gl = outCanvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!this.gl) throw new Error('WebGL2 unavailable');
    const gl = this.gl;
    this.pBright = link(gl, VERT, BRIGHT);
    this.pBlur = link(gl, VERT, BLUR);
    this.pComp = link(gl, VERT, COMPOSITE);
    // fullscreen triangle
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // source texture
    this.srcTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // bloom targets at quarter resolution
    this.bw = 480; this.bh = 270;
    this.tA = makeTarget(gl, this.bw, this.bh);
    this.tB = makeTarget(gl, this.bw, this.bh);
    this._loc();
  }
  _loc() {
    const gl = this.gl, g = (p, n) => gl.getUniformLocation(p, n);
    this.lBright = { uTex: g(this.pBright, 'uTex'), uRes: g(this.pBright, 'uRes'), uThreshold: g(this.pBright, 'uThreshold') };
    this.lBlur = { uTex: g(this.pBlur, 'uTex'), uDir: g(this.pBlur, 'uDir') };
    this.lComp = {};
    for (const n of ['uTex', 'uBloom', 'uRes', 'uSeed', 'uBloomStrength', 'uGrain', 'uCA', 'uVig', 'uScan', 'uExposure']) this.lComp[n] = g(this.pComp, n);
  }
  _draw(prog, target = null) {
    const gl = this.gl;
    gl.useProgram(prog);
    gl.bindVertexArray(this.vao);
    if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo); gl.viewport(0, 0, target.w, target.h); }
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  render(p = {}) {
    const gl = this.gl;
    const { bloom = 0.60, grain = 0.030, ca = 1.0, vig = 1.0, scan = 0.010, exposure = 1.0, threshold = 0.26, seed = 0, blur = 2, bloomScale = 1.0 } = p;

    // upload source
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.src);

    // bright pass → tA
    gl.useProgram(this.pBright);
    gl.uniform1i(this.lBright.uTex, 0);
    gl.uniform2f(this.lBright.uRes, this.bw, this.bh);
    gl.uniform1f(this.lBright.uThreshold, threshold);
    this._draw(this.pBright, this.tA);

    // separable gaussian passes tA ↔ tB
    gl.useProgram(this.pBlur);
    gl.uniform1i(this.lBlur.uTex, 1);
    gl.activeTexture(gl.TEXTURE1);
    let read = this.tA, write = this.tB;
    for (let i = 0; i < blur; i++) {
      gl.bindTexture(gl.TEXTURE_2D, read.tex);
      gl.uniform2f(this.lBlur.uDir, 1.0 / this.bw, 0.0);
      this._draw(this.pBlur, write);
      read = write; write = read === this.tA ? this.tB : this.tA;
      gl.bindTexture(gl.TEXTURE_2D, read.tex);
      gl.uniform2f(this.lBlur.uDir, 0.0, 1.0 / this.bh);
      this._draw(this.pBlur, write);
      read = write; write = read === this.tA ? this.tB : this.tA;
    }
    const bloomTex = read.tex;

    // composite to screen
    gl.useProgram(this.pComp);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloomTex);
    gl.uniform1i(this.lComp.uTex, 0);
    gl.uniform1i(this.lComp.uBloom, 1);
    gl.uniform2f(this.lComp.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.lComp.uSeed, seed % 997);
    gl.uniform1f(this.lComp.uBloomStrength, bloom);
    gl.uniform1f(this.lComp.uGrain, grain);
    gl.uniform1f(this.lComp.uCA, ca);
    gl.uniform1f(this.lComp.uVig, vig);
    gl.uniform1f(this.lComp.uScan, scan);
    gl.uniform1f(this.lComp.uExposure, exposure);
    this._draw(this.pComp, null);
    gl.flush();
  }
}
