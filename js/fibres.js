(function () {
  const canvas = document.getElementById("fibreCanvas");
  if (!canvas) return;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const floatExt = gl.getExtension("EXT_color_buffer_float");
  let useFloat = Boolean(floatExt);

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }

  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }

  const STRAND_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec4 aSeed1;
    layout(location=1) in vec4 aSeed2;
    layout(location=2) in float aIndex;
    uniform vec2 uRes;
    uniform float uDpr, uTime, uTau, uRevealLen, uVisibleFrac, uSettle, uPulse;
    out float vAcross, vU, vBrightness, vWallDim;

    const float TAN_HALF_FOV = 0.26794919;

    vec3 evalFan(float u, float aspect, bool isPortrait) {
      float HH = 6.0 * TAN_HALF_FOV;
      float HW = HH * aspect;
      float lenScale = isPortrait ? 3.15 : 2.15;
      float spread = isPortrait ? 1.74 : 2.05;
      vec2 origin = vec2(1.0, isPortrait ? 0.36 : 0.55);
      float totalLen = lenScale * HW * (0.76 + 0.38 * aSeed2.y);

      float band = (aSeed1.w < 0.55) ? mix(floor(aSeed1.x * 7.0) / 6.0, aSeed1.x, 0.22) : aSeed1.x;
      float signedB = band * 2.0 - 1.0;
      float theta0 = sign(signedB) * pow(abs(signedB), 0.78) * (spread * 0.5);

      float s0 = 0.22 + 0.35 * aSeed2.z;
      float freq = 1.6 + 2.0 * aSeed1.y;
      float phase = aSeed1.z * 6.28318;
      float speed = 0.7 + 0.85 * aSeed2.w;
      float amp = mix(0.06, 0.20, aSeed1.y) * (1.0 + uPulse * 0.5);
      float droop = 0.26 + 0.34 * (1.0 - abs(signedB));
      float extraCurl = aSeed1.w * (1.0 - aSeed2.z) * theta0 * 0.55 * (aSeed2.x - 0.3);

      float maxS = u * uRevealLen;
      vec2 p = vec2(0.0);
      const int STEPS = 16;
      float ds = (totalLen * maxS) / float(STEPS);
      for (int i = 0; i < STEPS; i++) {
        float sArc = ((float(i) + 0.5) / float(STEPS)) * maxS;
        float early = theta0 * mix(1.0 - exp(-sArc / s0), 1.0 - exp(-(sArc * sArc) / (s0 * s0)), aSeed2.x);
        float wave = sin(sArc * freq + phase - uTime * speed * 1.4) * amp * smoothstep(0.0, 0.35, sArc);
        float theta = max(early + wave - droop * sArc * sArc + extraCurl * sArc, -1.62);
        p.x += cos(theta) * ds;
        p.y += sin(theta) * ds;
      }

      float ox = (origin.x - 0.5) * 2.0 * HW;
      float oy = (0.5 - origin.y) * 2.0 * HH;
      float az = (aSeed2.y - 0.5) * 1.4;
      float zClose = (aSeed2.z > 0.965) ? (2.4 + 1.4 * aSeed1.z) : 0.0;
      return vec3(ox - p.x, oy + p.y, sin(az) * p.x * 0.42 + zClose);
    }

    vec3 evalIris(float u, float aspect) {
      float ang = aIndex * 6.28318 + aSeed1.x * 0.04;
      float r = mix(0.24 * (0.86 + 0.24 * aSeed2.x), 0.95 * (0.86 + 0.24 * aSeed2.y), u);
      float wave = sin(u * 5.0 - uTime * 1.6 + aSeed1.z * 6.28) * 0.02;
      vec3 p = vec3(cos(ang) * (r + wave), sin(ang) * (r + wave) * 0.85 + 0.22, (1.0 - u) * 0.35);
      if (aspect < 1.0) { p.xy *= 0.72; p.y += 0.28; }
      return p;
    }

    vec4 toClip(vec3 wp, float aspect) {
      float w = max(0.35, 6.0 - wp.z);
      return vec4(wp.x / (TAN_HALF_FOV * aspect), wp.y / TAN_HALF_FOV, 0.0, w);
    }

    void main() {
      if (aIndex > uVisibleFrac) { gl_Position = vec4(2.0); return; }
      int seg = gl_VertexID / 2;
      float side = (gl_VertexID % 2 == 0) ? -1.0 : 1.0;
      float u = float(seg) / 64.0;
      float aspect = uRes.x / max(uRes.y, 1.0);
      bool isPortrait = (uRes.x / uDpr <= 820.0) || (aspect < 1.0);

      float wIris = smoothstep(12.0, 20.0, uTau);
      float wFan = 1.0 - wIris;
      vec3 pC = evalFan(u, aspect, isPortrait) * wFan + evalIris(u, aspect) * wIris;
      vec3 pP = evalFan(max(0.0, u - 0.015), aspect, isPortrait) * wFan + evalIris(max(0.0, u - 0.015), aspect) * wIris;
      vec3 pN = evalFan(min(1.0, u + 0.015), aspect, isPortrait) * wFan + evalIris(min(1.0, u + 0.015), aspect) * wIris;

      vec4 clipC = toClip(pC, aspect), clipP = toClip(pP, aspect), clipN = toClip(pN, aspect);
      vec2 dir = (clipN.xy / clipN.w - clipP.xy / clipP.w) * uRes * 0.5;
      vec2 nrm = (length(dir) > 0.0001) ? vec2(-dir.y, dir.x) / length(dir) : vec2(0.0, 1.0);

      float w = clipC.w;
      float baseW = 2.2 * uDpr * (6.0 / w) * (0.55 + 0.9 * aSeed1.z);
      float finalW = baseW + abs(w - 6.0) * 1.25 * uDpr;
      clipC.xy += nrm * side * (finalW * 0.5) * (2.0 / uRes) * clipC.w;
      gl_Position = clipC;

      float sx = (clipC.x / clipC.w) * 0.5 + 0.5;
      float wallX = 0.47 + (aSeed2.x - 0.5) * 0.035;
      vWallDim = mix(1.0, mix(0.28, 1.0, smoothstep(wallX - 0.015, wallX + 0.015, sx)), uSettle * wFan);
      vAcross = side; vU = u;
      vBrightness = (0.42 + 0.58 * aSeed2.w) * (baseW / max(finalW, 0.001)) * smoothstep(1.0, 0.94, u) * (1.0 + uPulse * 0.45);
    }
  `;

  const STRAND_FS = `#version 300 es
    precision highp float;
    in float vAcross, vU, vBrightness, vWallDim;
    uniform float uDark;
    out vec4 fragColor;
    void main() {
      float body = exp(-vAcross * vAcross * 2.4);
      float core = exp(-vAcross * vAcross * 14.0);
      float intensity = (body * 0.55 + core * 0.95) * vBrightness * vWallDim;

      // Nocturne gold vs Silk-Ivory burnished bronze/plum
      vec3 cDeepD = pow(vec3(0.647, 0.431, 0.212), vec3(2.0));
      vec3 cGoldD = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      vec3 cHighD = pow(vec3(0.969, 0.902, 0.769), vec3(2.0));

      vec3 cDeepL = vec3(0.32, 0.14, 0.24);
      vec3 cGoldL = vec3(0.72, 0.46, 0.16);
      vec3 cHighL = vec3(0.88, 0.65, 0.30);

      vec3 colD = mix(mix(cGoldD, cDeepD, smoothstep(0.35, 1.0, vU)), cHighD, clamp(core * 0.85, 0.0, 1.0));
      vec3 colL = mix(mix(cGoldL, cDeepL, smoothstep(0.35, 1.0, vU)), cHighL, clamp(core * 0.65, 0.0, 1.0));
      vec3 col = mix(colL, colD, uDark);
      fragColor = vec4(col * intensity, intensity);
    }
  `;

  const QUAD_VS = `#version 300 es
    precision highp float;
    out vec2 vUv;
    void main() {
      vec2 p = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID >> 1) * 2 - 1);
      vUv = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;

  const BLUR_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uTexelDir;
    out vec4 fragColor;
    void main() {
      float w0 = 0.227027, w1 = 0.1945946, w2 = 0.1216216, w3 = 0.054054, w4 = 0.016216;
      vec3 sum = texture(uTex, vUv).rgb * w0;
      sum += (texture(uTex, vUv + uTexelDir * 1.4).rgb + texture(uTex, vUv - uTexelDir * 1.4).rgb) * w1;
      sum += (texture(uTex, vUv + uTexelDir * 2.8).rgb + texture(uTex, vUv - uTexelDir * 2.8).rgb) * w2;
      sum += (texture(uTex, vUv + uTexelDir * 4.2).rgb + texture(uTex, vUv - uTexelDir * 4.2).rgb) * w3;
      sum += (texture(uTex, vUv + uTexelDir * 5.6).rgb + texture(uTex, vUv - uTexelDir * 5.6).rgb) * w4;
      fragColor = vec4(sum, 1.0);
    }
  `;

  const COMPOSITE_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uSharp, uBlurQ, uBlurE;
    uniform float uDark;
    out vec4 fragColor;
    void main() {
      vec3 c = texture(uSharp, vUv).rgb + texture(uBlurQ, vUv).rgb * 0.26 + texture(uBlurE, vUv).rgb * 0.34;
      vec3 mapped = 1.0 - exp(-c * 0.95);

      // Nocturne plum-velvet (#18091a) vs Silk Ivory (#f8f3ef)
      vec3 bgDark = vec3(0.094, 0.035, 0.102);
      vec3 bgLight = vec3(0.973, 0.953, 0.937);

      vec3 darkOut = sqrt(max(pow(bgDark, vec3(2.0)) + mapped, 0.0));
      // On light ivory, softly carve/burnish golden-plum silk strands
      float inkMask = clamp(dot(mapped, vec3(0.35, 0.45, 0.2)) * 1.65, 0.0, 0.88);
      vec3 lightStrand = mix(vec3(0.21, 0.06, 0.21), vec3(0.78, 0.54, 0.22), clamp(c.r * 0.65, 0.0, 1.0));
      vec3 lightOut = mix(bgLight, lightStrand, inkMask);

      fragColor = vec4(mix(lightOut, darkOut, uDark), 1.0);
    }
  `;

  const pStrand = program(STRAND_VS, STRAND_FS);
  const pBlur = program(QUAD_VS, BLUR_FS);
  const pComp = program(QUAD_VS, COMPOSITE_FS);
  if (!pStrand || !pBlur || !pComp) return;

  const COUNT = 300;
  const s1 = new Float32Array(COUNT * 4), s2 = new Float32Array(COUNT * 4), idx = new Float32Array(COUNT);
  let rng = 202755;
  const rand = () => ((rng = (rng * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < COUNT; i++) {
    s1.set([i / (COUNT - 1), rand(), rand(), rand()], i * 4);
    s2.set([rand(), rand(), rand(), rand()], i * 4);
    idx[i] = i / (COUNT - 1);
  }

  const mkBuf = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  [mkBuf(s1), mkBuf(s2), mkBuf(idx)].forEach((b, i) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i === 2 ? 1 : 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(i, 1);
  });
  const vaoQ = gl.createVertexArray();

  let fboS, texS, fboQA, texQA, fboQB, texQB, fboEA, texEA, fboEB, texEB;
  let width = 1, height = 1, dpr = 1, qW = 1, qH = 1, eW = 1, eH = 1;

  function mkTarget(w, h, forceByte) {
    const fmt = (useFloat && !forceByte) ? gl.RGBA16F : gl.RGBA8;
    const tp = (useFloat && !forceByte) ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, tp, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    return { fbo, tex, ok };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    width = Math.max(1, Math.floor(window.innerWidth * dpr));
    height = Math.max(1, Math.floor(window.innerHeight * dpr));
    canvas.width = width; canvas.height = height;
    qW = Math.max(1, Math.floor(width / 4)); qH = Math.max(1, Math.floor(height / 4));
    eW = Math.max(1, Math.floor(width / 8)); eH = Math.max(1, Math.floor(height / 8));

    [fboS, fboQA, fboQB, fboEA, fboEB].forEach((f) => f && gl.deleteFramebuffer(f));
    [texS, texQA, texQB, texEA, texEB].forEach((t) => t && gl.deleteTexture(t));

    let s = mkTarget(width, height, false);
    if (!s.ok) {
      useFloat = false;
      gl.deleteFramebuffer(s.fbo); gl.deleteTexture(s.tex);
      s = mkTarget(width, height, true);
    }
    fboS = s.fbo; texS = s.tex;
    ({ fbo: fboQA, tex: texQA } = mkTarget(qW, qH, !useFloat));
    ({ fbo: fboQB, tex: texQB } = mkTarget(qW, qH, !useFloat));
    ({ fbo: fboEA, tex: texEA } = mkTarget(eW, eH, !useFloat));
    ({ fbo: fboEB, tex: texEB } = mkTarget(eW, eH, !useFloat));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  window.addEventListener("resize", resize);
  resize();

  let targetTau = 3.2, currentTau = 3.2, pulse = 0, darkTarget = 0, darkVal = 0;
  window.setFibreStageTau = (tau) => { targetTau = tau; };
  window.triggerFibrePulse = () => { pulse = 1.0; };
  window.setFibreDark = (isDark) => { darkTarget = isDark ? 1.0 : 0.0; };

  const smoothstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const start = performance.now();
  let last = start;

  function render(now) {
    if (canvas.classList.contains("hidden")) {
      requestAnimationFrame(render);
      return;
    }
    const dt = Math.min(50, now - last); last = now;
    const t = reducedMotion ? 4.0 : (now - start) * 0.001;
    currentTau = targetTau + (currentTau - targetTau) * Math.exp(-dt / 420);
    darkVal += (darkTarget - darkVal) * 0.08;
    pulse *= 0.95;

    gl.bindFramebuffer(gl.FRAMEBUFFER, fboS);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.useProgram(pStrand);
    gl.bindVertexArray(vao);
    gl.uniform2f(gl.getUniformLocation(pStrand, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uTau"), currentTau);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uRevealLen"), smoothstep(0.15, 1.9, t));
    gl.uniform1f(gl.getUniformLocation(pStrand, "uVisibleFrac"), 0.35 + 0.65 * smoothstep(0.2, 1.8, t));
    gl.uniform1f(gl.getUniformLocation(pStrand, "uSettle"), smoothstep(1.8, 2.9, t));
    gl.uniform1f(gl.getUniformLocation(pStrand, "uPulse"), pulse);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uDark"), darkVal);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 130, COUNT);
    gl.disable(gl.BLEND);

    gl.useProgram(pBlur);
    gl.bindVertexArray(vaoQ);
    gl.uniform1i(gl.getUniformLocation(pBlur, "uTex"), 0);
    const dirLoc = gl.getUniformLocation(pBlur, "uTexelDir");
    const blur = (s, d, w, h, dx, dy) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, d); gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s);
      gl.uniform2f(dirLoc, dx / w, dy / h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    blur(texS, fboQB, qW, qH, 1, 0); blur(texQB, fboQA, qW, qH, 0, 1);
    blur(texQA, fboQB, qW, qH, 1, 0); blur(texQB, fboQA, qW, qH, 0, 1);
    blur(texQA, fboEB, eW, eH, 1, 0); blur(texEB, fboEA, eW, eH, 0, 1);
    blur(texEA, fboEB, eW, eH, 1, 0); blur(texEB, fboEA, eW, eH, 0, 1);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(pComp);
    gl.bindVertexArray(vaoQ);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texS); gl.uniform1i(gl.getUniformLocation(pComp, "uSharp"), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texQA); gl.uniform1i(gl.getUniformLocation(pComp, "uBlurQ"), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texEA); gl.uniform1i(gl.getUniformLocation(pComp, "uBlurE"), 2);
    gl.uniform1f(gl.getUniformLocation(pComp, "uDark"), darkVal);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!reducedMotion) requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();
