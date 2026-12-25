(function () {
  const canvas = document.getElementById("fibreCanvas");
  if (!canvas) return;

  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance"
  });
  if (!gl) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const floatExt = gl.getExtension("EXT_color_buffer_float");
  const useFloat = Boolean(floatExt);
  const internalFmt = useFloat ? gl.RGBA16F : gl.RGBA8;
  const texType = useFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(vsSrc, fsSrc) {
    const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(prog));
      return null;
    }
    return prog;
  }

  const STRAND_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec4 aSeed1;
    layout(location = 1) in vec4 aSeed2;
    layout(location = 2) in float aIndex;

    uniform vec2 uRes;
    uniform float uDpr;
    uniform float uTime;
    uniform float uTau;         // 3.2 (Hero) -> 7.6 (Beam) -> 14.2 (Hourglass) -> 17.2 (Tube) -> 20.0 (Iris)
    uniform float uRevealLen;
    uniform float uVisibleFrac;
    uniform float uSettle;
    uniform float uPulse;

    out float vAcross;
    out float vU;
    out float vBrightness;
    out float vWallDim;

    const float PI = 3.14159265;
    const float TAN_HALF_FOV = 0.26794919;

    // 1. Hero Fan & Brush (16-step arc length)
    vec3 evalFan(float u, float aspect, bool isPortrait, float waveBoost) {
      float HH = 6.0 * TAN_HALF_FOV;
      float HW = HH * aspect;
      float lenScale = isPortrait ? 3.15 : 2.10;
      float spread = isPortrait ? 1.74 : 2.05;
      vec2 origin = vec2(1.0, isPortrait ? 0.36 : 0.55);

      float totalLen = lenScale * HW * (0.76 + 0.38 * aSeed2.y);
      float band = aSeed1.x;
      if (aSeed1.w < 0.55) {
        band = mix(floor(aSeed1.x * 7.0) / 6.0, aSeed1.x, 0.22);
      }
      float signedB = band * 2.0 - 1.0;
      float shaped = sign(signedB) * pow(abs(signedB), 0.78);
      float theta0 = shaped * (spread * 0.5);

      float bendBlend = aSeed2.x;
      float s0 = 0.22 + 0.35 * aSeed2.z;
      float freq = 1.6 + 2.0 * aSeed1.y;
      float phase = aSeed1.z * 6.28318;
      float speed = 0.7 + 0.85 * aSeed2.w;
      float amp = mix(0.06, 0.20, aSeed1.y) * (1.0 + waveBoost);
      float droop = 0.26 + 0.34 * (1.0 - abs(shaped));
      float extraCurl = aSeed1.w * (1.0 - aSeed2.z) * theta0 * 0.55 * (aSeed2.x - 0.3);

      float az = (aSeed2.y - 0.5) * 1.4;
      float zClose = (aSeed2.z > 0.965) ? (2.4 + 1.4 * aSeed1.z) : 0.0;

      float maxS = u * uRevealLen;
      vec2 p = vec2(0.0);
      const int STEPS = 16;
      float ds = (totalLen * maxS) / float(STEPS);

      for (int i = 0; i < STEPS; i++) {
        float sArc = ((float(i) + 0.5) / float(STEPS)) * maxS;
        float trumpet = 1.0 - exp(-sArc / s0);
        float late = 1.0 - exp(-(sArc * sArc) / (s0 * s0));
        float earlyBend = theta0 * mix(trumpet, late, bendBlend);
        float wave = sin(sArc * freq + phase - uTime * speed * 1.4) * amp * smoothstep(0.0, 0.35, sArc);
        float theta = max(earlyBend + wave - droop * sArc * sArc + extraCurl * sArc, -1.62);
        p.x += cos(theta) * ds;
        p.y += sin(theta) * ds;
      }

      float ox = (origin.x - 0.5) * 2.0 * HW;
      float oy = (0.5 - origin.y) * 2.0 * HH;
      return vec3(ox - p.x, oy + p.y, sin(az) * p.x * 0.42 + zClose);
    }

    // 2. Ruled Twisted Hourglass (72 woven layers)
    vec3 evalHourglass(float u, float aspect) {
      float layer = floor(aIndex * 72.0) / 72.0;
      float phi = layer * 6.28318;
      float twist = 2.45 + 0.15 * sin(uTime * 0.6);
      float r = 1.12;
      vec3 pA = vec3(cos(phi) * r, 1.08, sin(phi) * r);
      vec3 pB = vec3(cos(phi + twist) * r, -1.08, sin(phi + twist) * r);
      vec3 pos = mix(pA, pB, u);
      pos.x += sin(u * 3.14159) * cos(phi + uTime) * 0.04;
      if (aspect < 1.0) pos.xy *= 0.68;
      return pos;
    }

    // 3. Satin Braided Tube Sweep
    vec3 evalTube(float u, float aspect) {
      float t = u * 2.0 - 1.0;
      vec3 spine = vec3(
        t * 2.6,
        sin(t * 2.4 + 0.4) * 0.72 + cos(t * 1.3) * 0.25,
        1.2 + sin(t * 2.2) * 1.4
      );
      float ph = aSeed1.z * 6.28318;
      float br = 0.048 * (0.4 + 0.6 * aSeed2.x);
      spine.x += cos(ph + u * 10.0 - uTime * 2.0) * br;
      spine.y += sin(ph + u * 10.0 - uTime * 2.0) * br;
      if (aspect < 1.0) spine.xy *= 0.72;
      return spine;
    }

    // 4. Radial Golden Iris (behind top edge of 3D Dashboard)
    vec3 evalIris(float u, float aspect) {
      float ang = aIndex * 6.28318 + aSeed1.x * 0.04;
      float rIn = 0.24 * (0.86 + 0.24 * aSeed2.x);
      float rOut = 0.92 * (0.86 + 0.24 * aSeed2.y);
      float r = mix(rIn, rOut, u);
      float wave = sin(u * 5.0 - uTime * 1.6 + aSeed1.z * 6.28) * 0.02;
      vec3 p = vec3(cos(ang) * (r + wave), sin(ang) * (r + wave) * 0.85 + 0.22, (1.0 - u) * 0.35);
      if (aspect < 1.0) {
        p.xy *= 0.70;
        p.y += 0.28;
      }
      return p;
    }

    vec3 evalScenePos(float u, float aspect, bool isPortrait) {
      float wHour = smoothstep(9.0, 14.2, uTau) * (1.0 - smoothstep(15.5, 17.0, uTau));
      float wTube = smoothstep(15.5, 17.2, uTau) * (1.0 - smoothstep(18.0, 19.6, uTau));
      float wIris = smoothstep(18.2, 19.8, uTau);
      float wFan = max(0.0, 1.0 - wHour - wTube - wIris);

      float waveBoost = smoothstep(4.0, 8.0, uTau) * 0.6 + uPulse * 0.6;
      vec3 p = vec3(0.0);
      if (wFan > 0.001) p += evalFan(u, aspect, isPortrait, waveBoost) * wFan;
      if (wHour > 0.001) p += evalHourglass(u, aspect) * wHour;
      if (wTube > 0.001) p += evalTube(u, aspect) * wTube;
      if (wIris > 0.001) p += evalIris(u, aspect) * wIris;
      return p;
    }

    vec4 worldToClip(vec3 wPos, float aspect, float dollyZ) {
      float w = max(0.35, (6.0 - dollyZ) - wPos.z);
      float x = wPos.x / (TAN_HALF_FOV * aspect);
      float y = wPos.y / TAN_HALF_FOV;
      return vec4(x, y, 0.0, w);
    }

    void main() {
      if (aIndex > uVisibleFrac) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }

      int seg = gl_VertexID / 2;
      float side = (gl_VertexID % 2 == 0) ? -1.0 : 1.0;
      float u = float(seg) / 64.0;
      float aspect = uRes.x / max(uRes.y, 1.0);
      bool isPortrait = (uRes.x / uDpr <= 820.0) || (aspect < 1.0);

      float dollyZ = smoothstep(3.2, 7.6, uTau) * 1.3 * (1.0 - smoothstep(10.0, 14.0, uTau));
      float eps = 0.015;

      vec3 pC = evalScenePos(u, aspect, isPortrait);
      vec3 pP = evalScenePos(max(0.0, u - eps), aspect, isPortrait);
      vec3 pN = evalScenePos(min(1.0, u + eps), aspect, isPortrait);

      vec4 clipC = worldToClip(pC, aspect, dollyZ);
      vec4 clipP = worldToClip(pP, aspect, dollyZ);
      vec4 clipN = worldToClip(pN, aspect, dollyZ);

      vec2 pxP = (clipP.xy / clipP.w) * uRes * 0.5;
      vec2 pxN = (clipN.xy / clipN.w) * uRes * 0.5;
      vec2 dir = pxN - pxP;
      float dLen = length(dir);
      vec2 nrm = (dLen > 0.0001) ? vec2(-dir.y, dir.x) / dLen : vec2(0.0, 1.0);

      float w = clipC.w;
      float focus = 6.0 - dollyZ * 0.9;
      float dofBlur = abs(w - focus) * 1.25;
      float baseWidth = 2.1 * uDpr * (6.0 / w) * (0.55 + 0.9 * aSeed1.z);
      float finalWidth = baseWidth + dofBlur * uDpr;
      float dofAlpha = baseWidth / max(finalWidth, 0.001);

      clipC.xy += nrm * side * (finalWidth * 0.5) * (2.0 / uRes) * clipC.w;
      gl_Position = clipC;

      float sx = (clipC.x / clipC.w) * 0.5 + 0.5;
      float wallX = 0.47 + (aSeed2.x - 0.5) * 0.035;
      float leftMask = smoothstep(wallX - 0.015, wallX + 0.015, sx);
      float wallActive = uSettle * (1.0 - smoothstep(8.0, 12.0, uTau));
      vWallDim = mix(1.0, mix(0.30, 1.0, leftMask), wallActive);

      // Tube satin shading
      float wTube = smoothstep(15.5, 17.2, uTau) * (1.0 - smoothstep(18.0, 19.6, uTau));
      float rim = pow(abs(cos(aSeed1.z * 6.28318)), 2.0);
      float satin = mix(1.0, mix(0.12, 1.5, rim), wTube);

      float tipFade = smoothstep(1.0, 0.94, u);
      vAcross = side;
      vU = u;
      vBrightness = (0.40 + 0.60 * aSeed2.w) * dofAlpha * tipFade * satin * (1.0 + uPulse * 0.4);
    }
  `;

  const STRAND_FS = `#version 300 es
    precision highp float;
    in float vAcross;
    in float vU;
    in float vBrightness;
    in float vWallDim;
    out vec4 fragColor;

    void main() {
      float x = vAcross;
      float body = exp(-x * x * 2.4);
      float core = exp(-x * x * 14.0);
      float intensity = (body * 0.55 + core * 0.95) * vBrightness * vWallDim;

      vec3 cDeep = pow(vec3(0.647, 0.431, 0.212), vec3(2.0));
      vec3 cGold = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      vec3 cHigh = pow(vec3(0.969, 0.902, 0.769), vec3(2.0));

      vec3 col = mix(cGold, cDeep, smoothstep(0.35, 1.0, vU));
      col = mix(col, cHigh, clamp(core * 0.85 + (1.0 - vU) * 0.22, 0.0, 1.0));
      fragColor = vec4(col * intensity, intensity);
    }
  `;

  const BOKEH_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec4 aBokeh;
    uniform vec2 uRes;
    uniform float uDpr;
    uniform float uTime;
    uniform float uBokehFade;
    out vec2 vUv;
    out float vAlpha;

    void main() {
      vec2 quad = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID >> 1) * 2 - 1);
      vUv = quad;
      if (uBokehFade < 0.01) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      float sx = fract(aBokeh.x - uTime * (0.004 + 0.005 * aBokeh.z));
      float sy = aBokeh.y + sin(uTime * 0.45 + aBokeh.w * 6.28) * 0.025;
      vec2 ndc = vec2(sx * 2.0 - 1.0, 1.0 - sy * 2.0);
      float sizePx = (10.0 + aBokeh.z * aBokeh.z * 150.0) * uDpr * ((uRes.x / uDpr <= 820.0) ? 0.65 : 1.0);
      gl_Position = vec4(ndc + quad * (sizePx * 0.5) * (2.0 / uRes), 0.0, 1.0);
      vAlpha = 0.42 * uBokehFade * (0.35 + 0.65 * (1.0 - aBokeh.z));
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
      float disc = smoothstep(1.0, 0.35, r);
      vec3 cGold = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      float a = disc * vAlpha * 0.22;
      fragColor = vec4(cGold * a, a);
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
      float w[5] = float[](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
      vec3 sum = texture(uTex, vUv).rgb * w[0];
      for (int i = 1; i < 5; i++) {
        vec2 off = uTexelDir * float(i) * 1.4;
        sum += texture(uTex, vUv + off).rgb * w[i];
        sum += texture(uTex, vUv - off).rgb * w[i];
      }
      fragColor = vec4(sum, 1.0);
    }
  `;

  const COMPOSITE_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uSharp;
    uniform sampler2D uBlurQ;
    uniform sampler2D uBlurE;
    out vec4 fragColor;
    void main() {
      vec3 c = texture(uSharp, vUv).rgb
             + texture(uBlurQ, vUv).rgb * 0.26
             + texture(uBlurE, vUv).rgb * 0.34;
      vec3 mapped = 1.0 - exp(-c * 0.95);
      vec3 stageLinear = pow(vec3(0.0549, 0.0353, 0.0157), vec3(2.0));
      fragColor = vec4(sqrt(max(stageLinear + mapped, 0.0)), 1.0);
    }
  `;

  const progStrand = createProgram(STRAND_VS, STRAND_FS);
  const progBokeh = createProgram(BOKEH_VS, BOKEH_FS);
  const progBlur = createProgram(QUAD_VS, BLUR_FS);
  const progComposite = createProgram(QUAD_VS, COMPOSITE_FS);
  if (!progStrand || !progBokeh || !progBlur || !progComposite) return;

  const STRAND_COUNT = 360;
  const BOKEH_COUNT = 30;
  const seed1 = new Float32Array(STRAND_COUNT * 4);
  const seed2 = new Float32Array(STRAND_COUNT * 4);
  const indices = new Float32Array(STRAND_COUNT);
  const bokehData = new Float32Array(BOKEH_COUNT * 4);

  let rng = 202701;
  function rand() {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  }

  for (let i = 0; i < STRAND_COUNT; i++) {
    seed1.set([i / (STRAND_COUNT - 1), rand(), rand(), rand()], i * 4);
    seed2.set([rand(), rand(), rand(), rand()], i * 4);
    indices[i] = i / (STRAND_COUNT - 1);
  }
  for (let i = 0; i < BOKEH_COUNT; i++) {
    bokehData.set([rand(), 0.15 + rand() * 0.7, rand(), rand()], i * 4);
  }

  function makeBuffer(data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  const bufS1 = makeBuffer(seed1);
  const bufS2 = makeBuffer(seed2);
  const bufIdx = makeBuffer(indices);
  const bufBokeh = makeBuffer(bokehData);

  const vaoStrand = gl.createVertexArray();
  gl.bindVertexArray(vaoStrand);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufS1);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufS2);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufIdx);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(2, 1);

  const vaoBokeh = gl.createVertexArray();
  gl.bindVertexArray(vaoBokeh);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufBokeh);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);

  const vaoQuad = gl.createVertexArray();

  let fboScene, texScene, fboQA, texQA, fboQB, texQB, fboEA, texEA, fboEB, texEB;
  let width = 1, height = 1, dpr = 1, qW = 1, qH = 1, eW = 1, eH = 1;

  function makeTarget(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, gl.RGBA, texType, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    width = Math.max(1, Math.floor(window.innerWidth * dpr));
    height = Math.max(1, Math.floor(window.innerHeight * dpr));
    canvas.width = width;
    canvas.height = height;
    qW = Math.max(1, Math.floor(width / 4));
    qH = Math.max(1, Math.floor(height / 4));
    eW = Math.max(1, Math.floor(width / 8));
    eH = Math.max(1, Math.floor(height / 8));

    [fboScene, fboQA, fboQB, fboEA, fboEB].forEach((f) => f && gl.deleteFramebuffer(f));
    [texScene, texQA, texQB, texEA, texEB].forEach((t) => t && gl.deleteTexture(t));

    ({ fbo: fboScene, tex: texScene } = makeTarget(width, height));
    ({ fbo: fboQA, tex: texQA } = makeTarget(qW, qH));
    ({ fbo: fboQB, tex: texQB } = makeTarget(qW, qH));
    ({ fbo: fboEA, tex: texEA } = makeTarget(eW, eH));
    ({ fbo: fboEB, tex: texEB } = makeTarget(eW, eH));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  window.addEventListener("resize", resize);
  resize();

  const introKeys = [[0.2, 0], [0.4, 0.26], [0.6, 0.43], [1.0, 0.72], [1.5, 0.90], [2.1, 1.0]];
  function sampleIntro(t) {
    if (t <= 0.2) return 0;
    for (let i = 0; i < introKeys.length - 1; i++) {
      const [t0, v0] = introKeys[i];
      const [t1, v1] = introKeys[i + 1];
      if (t <= t1) {
        const u = (t - t0) / (t1 - t0);
        return v0 + (v1 - v0) * (u * u * (3 - 2 * u));
      }
    }
    return 1;
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  let targetTau = 3.2;
  let currentTau = 3.2;
  let pulseTarget = 0;
  let pulseVal = 0;

  window.setFibreStageTau = function (tau) {
    targetTau = tau;
  };
  window.triggerFibrePulse = function () {
    pulseTarget = 1.0;
  };

  const startTime = performance.now();
  let lastNow = startTime;

  function render(now) {
    const dt = Math.min(50, now - lastNow);
    lastNow = now;
    const t = reducedMotion ? 4.0 : (now - startTime) * 0.001;

    // Exponential Lenis-like glide for story time tau
    currentTau = targetTau + (currentTau - targetTau) * Math.exp(-dt / 420);
    pulseTarget *= 0.96;
    pulseVal += (pulseTarget - pulseVal) * 0.12;

    const revealLen = sampleIntro(t);
    const visibleFrac = 0.30 + 0.70 * smoothstep(0.3, 2.0, t);
    const settle = smoothstep(1.9, 3.0, t);
    const bokehFade = smoothstep(0.9, 1.8, t) * (1.0 - smoothstep(3.5, 6.0, currentTau));

    gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    gl.useProgram(progStrand);
    gl.bindVertexArray(vaoStrand);
    gl.uniform2f(gl.getUniformLocation(progStrand, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uTau"), currentTau);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uRevealLen"), revealLen);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uVisibleFrac"), visibleFrac);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uSettle"), settle);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uPulse"), pulseVal);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 130, STRAND_COUNT);

    gl.useProgram(progBokeh);
    gl.bindVertexArray(vaoBokeh);
    gl.uniform2f(gl.getUniformLocation(progBokeh, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(progBokeh, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(progBokeh, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(progBokeh, "uBokehFade"), bokehFade);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, BOKEH_COUNT);
    gl.disable(gl.BLEND);

    gl.useProgram(progBlur);
    gl.bindVertexArray(vaoQuad);
    gl.uniform1i(gl.getUniformLocation(progBlur, "uTex"), 0);
    const uDirLoc = gl.getUniformLocation(progBlur, "uTexelDir");

    function blurPass(src, dst, w, h, dx, dy) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst);
      gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src);
      gl.uniform2f(uDirLoc, dx / w, dy / h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    blurPass(texScene, fboQB, qW, qH, 1, 0);
    blurPass(texQB, fboQA, qW, qH, 0, 1);
    blurPass(texQA, fboQB, qW, qH, 1, 0);
    blurPass(texQB, fboQA, qW, qH, 0, 1);

    blurPass(texQA, fboEB, eW, eH, 1, 0);
    blurPass(texEB, fboEA, eW, eH, 0, 1);
    blurPass(texEA, fboEB, eW, eH, 1, 0);
    blurPass(texEB, fboEA, eW, eH, 0, 1);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(progComposite);
    gl.bindVertexArray(vaoQuad);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texScene);
    gl.uniform1i(gl.getUniformLocation(progComposite, "uSharp"), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texQA);
    gl.uniform1i(gl.getUniformLocation(progComposite, "uBlurQ"), 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, texEA);
    gl.uniform1i(gl.getUniformLocation(progComposite, "uBlurE"), 2);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!reducedMotion) requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
