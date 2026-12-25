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
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  function program(vs, fs) {
    const v = compile(gl.VERTEX_SHADER, vs);
    const f = compile(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    const p = gl.createProgram();
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }

  const STRAND_MATH = `
    const float TAN_HALF_FOV = 0.26794919;

    vec3 evalFan(float u, vec4 s1, vec4 s2, float time, float aspect, bool isPortrait, float revealLen, float pulse) {
      float HH = 6.0 * TAN_HALF_FOV;
      float HW = HH * aspect;
      float lenScale = isPortrait ? 2.85 : 2.15;
      float spread = isPortrait ? 1.55 : 2.05;
      vec2 origin = vec2(1.0, isPortrait ? 0.40 : 0.54);
      float totalLen = lenScale * HW * (0.76 + 0.38 * s2.y);

      float band = (s1.w < 0.55) ? mix(floor(s1.x * 7.0) / 6.0, s1.x, 0.22) : s1.x;
      float signedB = band * 2.0 - 1.0;
      float theta0 = sign(signedB) * pow(max(abs(signedB), 0.0001), 0.78) * (spread * 0.5);

      float s0 = 0.22 + 0.35 * s2.z;
      float freq = 1.6 + 2.0 * s1.y;
      float phase = s1.z * 6.28318;
      float speed = 0.7 + 0.85 * s2.w;
      float amp = mix(0.08, 0.24, s1.y) * (1.0 + pulse * 0.45);
      float droop = 0.24 + 0.34 * (1.0 - abs(signedB));
      float extraCurl = s1.w * (1.0 - s2.z) * theta0 * 0.65 * (s2.x - 0.3);

      float maxS = u * revealLen;
      vec2 p = vec2(0.0);
      const int STEPS = 16;
      float ds = (totalLen * maxS) / float(STEPS);
      for (int i = 0; i < STEPS; i++) {
        float sArc = ((float(i) + 0.5) / float(STEPS)) * maxS;
        float early = theta0 * mix(1.0 - exp(-sArc / s0), 1.0 - exp(-(sArc * sArc) / (s0 * s0)), s2.x);
        float wave = sin(sArc * freq + phase - time * speed * 1.4) * amp * smoothstep(0.0, 0.35, sArc);
        float theta = max(early + wave - droop * sArc * sArc + extraCurl * sArc, -1.62);
        p.x += cos(theta) * ds;
        p.y += sin(theta) * ds;
      }

      float ox = (origin.x - 0.5) * 2.0 * HW;
      float oy = (0.5 - origin.y) * 2.0 * HH;
      float az = (s2.y - 0.5) * 1.4;
      float zClose = (s2.z > 0.965) ? (2.3 + 1.4 * s1.z) : 0.0;
      return vec3(ox - p.x, oy + p.y, sin(az) * p.x * 0.42 + zClose);
    }

    vec3 evalIris(float u, float idx, vec4 s1, vec4 s2, float time, float aspect) {
      float ang = idx * 6.28318 + s1.x * 0.04;
      float r = mix(0.24 * (0.86 + 0.24 * s2.x), 0.95 * (0.86 + 0.24 * s2.y), u);
      float wave = sin(u * 5.0 - time * 1.6 + s1.z * 6.28) * 0.02;
      vec3 p = vec3(cos(ang) * (r + wave), sin(ang) * (r + wave) * 0.85 + 0.22, (1.0 - u) * 0.35);
      if (aspect < 1.0) { p.xy *= 0.72; p.y += 0.28; }
      return p;
    }

    vec4 toClip(vec3 wp, float aspect) {
      float w = max(0.35, 6.0 - wp.z);
      return vec4(wp.x / (TAN_HALF_FOV * aspect), wp.y / TAN_HALF_FOV, 0.0, w);
    }
  `;

  const STRAND_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec4 aSeed1;
    layout(location=1) in vec4 aSeed2;
    layout(location=2) in float aIndex;
    uniform vec2 uRes;
    uniform float uDpr, uTime, uTau, uRevealLen, uVisibleFrac, uSettle, uPulse;
    out float vAcross, vU, vBrightness, vWallDim;

    ${STRAND_MATH}

    void main() {
      if (aIndex > uVisibleFrac) { gl_Position = vec4(2.0); return; }
      int seg = gl_VertexID / 2;
      float side = (gl_VertexID % 2 == 0) ? -1.0 : 1.0;
      float u = float(seg) / 64.0;
      float aspect = uRes.x / max(uRes.y, 1.0);
      bool isPortrait = (uRes.x / uDpr <= 820.0) || (aspect < 1.0);

      float wIris = smoothstep(12.0, 20.0, uTau);
      float wFan = 1.0 - wIris;

      vec3 pC = evalFan(u, aSeed1, aSeed2, uTime, aspect, isPortrait, uRevealLen, uPulse) * wFan + evalIris(u, aIndex, aSeed1, aSeed2, uTime, aspect) * wIris;
      vec3 pP = evalFan(max(0.0, u - 0.015), aSeed1, aSeed2, uTime, aspect, isPortrait, uRevealLen, uPulse) * wFan + evalIris(max(0.0, u - 0.015), aIndex, aSeed1, aSeed2, uTime, aspect) * wIris;
      vec3 pN = evalFan(min(1.0, u + 0.015), aSeed1, aSeed2, uTime, aspect, isPortrait, uRevealLen, uPulse) * wFan + evalIris(min(1.0, u + 0.015), aIndex, aSeed1, aSeed2, uTime, aspect) * wIris;

      vec4 clipC = toClip(pC, aspect), clipP = toClip(pP, aspect), clipN = toClip(pN, aspect);
      vec2 dir = (clipN.xy / clipN.w - clipP.xy / clipP.w) * uRes * 0.5;
      vec2 nrm = (length(dir) > 0.0001) ? vec2(-dir.y, dir.x) / length(dir) : vec2(0.0, 1.0);

      float w = clipC.w;
      float baseW = 1.45 * uDpr * (6.0 / w) * (0.55 + 0.9 * aSeed1.z);
      float finalW = baseW + abs(w - 6.0) * 1.35 * uDpr;
      clipC.xy += nrm * side * (finalW * 0.5) * (2.0 / uRes) * clipC.w;
      gl_Position = clipC;

      float sx = (clipC.x / clipC.w) * 0.5 + 0.5;
      float wallX = 0.47 + (aSeed2.x - 0.5) * 0.04;
      vWallDim = mix(1.0, mix(0.24, 1.0, smoothstep(wallX - 0.018, wallX + 0.018, sx)), uSettle * wFan);

      float rootGain = mix(0.28, 1.0, smoothstep(0.0, 0.22, u));
      float tipFade = smoothstep(1.0, 0.94, u);
      vAcross = side; vU = u;
      vBrightness = (0.32 + 0.68 * aSeed2.w) * (baseW / max(finalW, 0.001)) * rootGain * tipFade * (1.0 + uPulse * 0.45);
    }
  `;

  const STRAND_FS = `#version 300 es
    precision highp float;
    in float vAcross, vU, vBrightness, vWallDim;
    out vec4 fragColor;
    void main() {
      float x = vAcross;
      float body = exp(-x * x * 3.4);
      float core = exp(-x * x * 20.0);
      float intensity = (body * 0.36 + core * 1.15) * vBrightness * vWallDim;

      vec3 cDeep = pow(vec3(0.647, 0.431, 0.212), vec3(2.0));
      vec3 cGold = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      vec3 cHigh = pow(vec3(0.980, 0.935, 0.840), vec3(2.0));

      vec3 col = mix(mix(cGold, cDeep, smoothstep(0.35, 1.0, vU)), cHigh, clamp(core * 0.9 + (1.0 - vU) * 0.25, 0.0, 1.0));
      fragColor = vec4(col * intensity, intensity);
    }
  `;

  const BEAD_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec4 aSeed1;
    layout(location=1) in vec4 aSeed2;
    layout(location=2) in vec4 aBead;
    uniform vec2 uRes;
    uniform float uDpr, uTime, uTau, uRevealLen, uSettle, uPulse;
    out vec2 vUv;
    out float vAlpha, vBig;

    ${STRAND_MATH}

    void main() {
      vec2 quad = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID >> 1) * 2 - 1);
      vUv = quad;
      float wallFade = uSettle * (1.0 - smoothstep(8.0, 12.0, uTau));
      if (wallFade < 0.01) { gl_Position = vec4(2.0); return; }

      float aspect = uRes.x / max(uRes.y, 1.0);
      bool isPortrait = (uRes.x / uDpr <= 820.0) || (aspect < 1.0);
      float wallTarget = 0.47 + (aSeed2.x - 0.5) * 0.04 - 0.008;
      float chosenU = 0.35 + 0.45 * aBead.y;

      if (aBead.x < 0.62) {
        for (int i = 1; i <= 24; i++) {
          float uu = float(i) / 24.0;
          vec3 pt = evalFan(uu, aSeed1, aSeed2, uTime, aspect, isPortrait, uRevealLen, uPulse);
          vec4 cl = toClip(pt, aspect);
          if (((cl.x / cl.w) * 0.5 + 0.5) <= wallTarget) { chosenU = uu; break; }
        }
      }

      vec3 p = evalFan(chosenU, aSeed1, aSeed2, uTime, aspect, isPortrait, uRevealLen, uPulse);
      p.x += (aBead.y - 0.5) * 0.025;
      vec4 clip = toClip(p, aspect);

      bool isBig = (aBead.x < 0.62) && (aBead.z < 0.075);
      float narrow = isPortrait ? 0.78 : 1.0;
      float dotPx = min(13.0, (3.0 + aBead.w * aBead.w * 10.0) * (6.0 / clip.w)) * narrow;
      float sz = (isBig ? min(105.0, dotPx * 6.8) : dotPx) * uDpr;

      clip.xy += quad * (sz * 0.5) * (2.0 / uRes) * clip.w;
      gl_Position = clip;

      float tw = (aBead.x >= 0.62) ? (0.45 + 0.55 * sin(uTime * (2.2 + aBead.w * 2.8) + aBead.y * 12.0)) : 1.0;
      vAlpha = isBig ? (0.14 * wallFade) : ((0.7 + 1.15 * aBead.w) * tw * wallFade * (1.0 + uPulse * 0.4));
      vBig = isBig ? 1.0 : 0.0;
    }
  `;

  const BEAD_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in float vAlpha, vBig;
    out vec4 fragColor;
    void main() {
      float r = length(vUv);
      if (r > 1.0) discard;
      float f = mix(exp(-r * r * 5.4), smoothstep(1.0, 0.0, r) * 0.65, vBig);
      vec3 cHigh = pow(vec3(0.98, 0.92, 0.80), vec3(2.0));
      vec3 cGold = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      vec3 col = mix(cGold, cHigh, smoothstep(0.65, 0.0, r));
      fragColor = vec4(col * f * vAlpha, f * vAlpha);
    }
  `;

  const BOKEH_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec4 aBokeh;
    uniform vec2 uRes;
    uniform float uDpr, uTime, uFade;
    out vec2 vUv;
    out float vAlpha;
    void main() {
      vec2 quad = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID >> 1) * 2 - 1);
      vUv = quad;
      if (uFade < 0.01) { gl_Position = vec4(2.0); return; }
      float sx = fract(aBokeh.x - uTime * (0.004 + 0.004 * aBokeh.z));
      float sy = aBokeh.y + sin(uTime * 0.45 + aBokeh.w * 6.28) * 0.025;
      vec2 ndc = vec2(sx * 2.0 - 1.0, 1.0 - sy * 2.0);
      float sz = (12.0 + aBokeh.z * aBokeh.z * 130.0) * uDpr * ((uRes.x / uDpr <= 820.0) ? 0.65 : 1.0);
      gl_Position = vec4(ndc + quad * (sz * 0.5) * (2.0 / uRes), 0.0, 1.0);
      vAlpha = 0.24 * uFade * (0.35 + 0.65 * (1.0 - aBokeh.z));
    }
  `;

  const BOKEH_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in float vAlpha;
    out vec4 fragColor;
    void main() {
      float r = length(vUv);
      if (r > 1.0) discard;
      float disc = smoothstep(1.0, 0.3, r) * (0.7 + 0.3 * smoothstep(0.55, 0.9, r));
      vec3 cGold = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      fragColor = vec4(cGold * disc * vAlpha, disc * vAlpha);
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
      vec3 c = texture(uSharp, vUv).rgb + texture(uBlurQ, vUv).rgb * 0.28 + texture(uBlurE, vUv).rgb * 0.36;
      vec3 mapped = 1.0 - exp(-c * 0.95);

      float glowDist = length(vUv - vec2(0.75, 0.55));
      vec3 velvet = mix(vec3(0.145, 0.062, 0.155), vec3(0.065, 0.025, 0.075), smoothstep(0.0, 1.1, glowDist));
      vec3 darkOut = sqrt(max(pow(max(velvet, vec3(0.001)), vec3(2.0)) + mapped, 0.0));

      vec3 bgLight = vec3(0.973, 0.953, 0.937);
      float inkMask = clamp(dot(mapped, vec3(0.35, 0.45, 0.2)) * 1.1, 0.0, 0.72);
      vec3 lightStrand = mix(vec3(0.24, 0.08, 0.22), vec3(0.72, 0.48, 0.18), 0.55);
      vec3 lightOut = mix(bgLight, lightStrand, inkMask);

      fragColor = vec4(mix(lightOut, darkOut, uDark), 1.0);
    }
  `;

  const pStrand = program(STRAND_VS, STRAND_FS);
  const pBead = program(BEAD_VS, BEAD_FS);
  const pBokeh = program(BOKEH_VS, BOKEH_FS);
  const pBlur = program(QUAD_VS, BLUR_FS);
  const pComp = program(QUAD_VS, COMPOSITE_FS);
  if (!pStrand || !pBead || !pBokeh || !pBlur || !pComp) return;

  const COUNT = 260, BOKEH_COUNT = 28;
  const s1 = new Float32Array(COUNT * 4), s2 = new Float32Array(COUNT * 4), idx = new Float32Array(COUNT), bead = new Float32Array(COUNT * 4);
  const bokeh = new Float32Array(BOKEH_COUNT * 4);
  let rng = 202788;
  const rand = () => ((rng = (rng * 1664525 + 1013904223) >>> 0) / 4294967296);

  for (let i = 0; i < COUNT; i++) {
    s1.set([i / (COUNT - 1), rand(), rand(), rand()], i * 4);
    s2.set([rand(), rand(), rand(), rand()], i * 4);
    idx[i] = i / (COUNT - 1);
    bead.set([rand(), rand(), rand(), rand()], i * 4);
  }
  for (let i = 0; i < BOKEH_COUNT; i++) {
    bokeh.set([rand(), 0.12 + rand() * 0.72, rand(), rand()], i * 4);
  }

  const mkBuf = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const bS1 = mkBuf(s1), bS2 = mkBuf(s2), bIdx = mkBuf(idx), bBead = mkBuf(bead), bBokeh = mkBuf(bokeh);

  const vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS);
  [bS1, bS2, bIdx].forEach((b, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i === 2 ? 1 : 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(i, 1); });

  const vaoB = gl.createVertexArray(); gl.bindVertexArray(vaoB);
  [bS1, bS2, bBead].forEach((b, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(i, 1); });

  const vaoK = gl.createVertexArray(); gl.bindVertexArray(vaoK);
  gl.bindBuffer(gl.ARRAY_BUFFER, bBokeh); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);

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
    return { fbo, tex, ok: gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE };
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
    if (!s.ok) { useFloat = false; gl.deleteFramebuffer(s.fbo); gl.deleteTexture(s.tex); s = mkTarget(width, height, true); }
    fboS = s.fbo; texS = s.tex;
    ({ fbo: fboQA, tex: texQA } = mkTarget(qW, qH, !useFloat));
    ({ fbo: fboQB, tex: texQB } = mkTarget(qW, qH, !useFloat));
    ({ fbo: fboEA, tex: texEA } = mkTarget(eW, eH, !useFloat));
    ({ fbo: fboEB, tex: texEB } = mkTarget(eW, eH, !useFloat));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  window.addEventListener("resize", resize);
  resize();

  let targetTau = 3.2, currentTau = 3.2, pulse = 0, darkTarget = 1.0, darkVal = 1.0;
  window.setFibreStageTau = (tau) => { targetTau = tau; };
  window.triggerFibrePulse = () => { pulse = 1.0; };
  window.setFibreDark = (isDark) => { darkTarget = isDark ? 1.0 : 0.0; };

  const smoothstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const start = performance.now();
  let last = start;

  function render(now) {
    if (canvas.classList.contains("hidden")) { requestAnimationFrame(render); return; }
    const dt = Math.min(50, now - last); last = now;
    const t = reducedMotion ? 4.0 : (now - start) * 0.001;
    currentTau = targetTau + (currentTau - targetTau) * Math.exp(-dt / 420);
    darkVal += (darkTarget - darkVal) * 0.08;
    pulse *= 0.95;

    const revealLen = smoothstep(0.15, 2.0, t);
    const visibleFrac = 0.30 + 0.70 * smoothstep(0.2, 1.9, t);
    const settle = smoothstep(1.8, 2.9, t);
    const bokehFade = smoothstep(0.9, 1.8, t) * (1.0 - smoothstep(10.0, 15.0, currentTau));

    gl.bindFramebuffer(gl.FRAMEBUFFER, fboS);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.useProgram(pStrand); gl.bindVertexArray(vaoS);
    gl.uniform2f(gl.getUniformLocation(pStrand, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uTau"), currentTau);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uRevealLen"), revealLen);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uVisibleFrac"), visibleFrac);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uSettle"), settle);
    gl.uniform1f(gl.getUniformLocation(pStrand, "uPulse"), pulse);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 130, COUNT);

    gl.useProgram(pBead); gl.bindVertexArray(vaoB);
    gl.uniform2f(gl.getUniformLocation(pBead, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(pBead, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(pBead, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(pBead, "uTau"), currentTau);
    gl.uniform1f(gl.getUniformLocation(pBead, "uRevealLen"), revealLen);
    gl.uniform1f(gl.getUniformLocation(pBead, "uSettle"), settle);
    gl.uniform1f(gl.getUniformLocation(pBead, "uPulse"), pulse);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, COUNT);

    gl.useProgram(pBokeh); gl.bindVertexArray(vaoK);
    gl.uniform2f(gl.getUniformLocation(pBokeh, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(pBokeh, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(pBokeh, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(pBokeh, "uFade"), bokehFade);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, BOKEH_COUNT);
    gl.disable(gl.BLEND);

    gl.useProgram(pBlur); gl.bindVertexArray(vaoQ);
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
    gl.useProgram(pComp); gl.bindVertexArray(vaoQ);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texS); gl.uniform1i(gl.getUniformLocation(pComp, "uSharp"), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texQA); gl.uniform1i(gl.getUniformLocation(pComp, "uBlurQ"), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texEA); gl.uniform1i(gl.getUniformLocation(pComp, "uBlurE"), 2);
    gl.uniform1f(gl.getUniformLocation(pComp, "uDark"), darkVal);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!reducedMotion) requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();
