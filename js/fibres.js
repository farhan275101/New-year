(function () {
  const canvas = document.getElementById("fibreCanvas");
  if (!canvas) return;

  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance"
  });

  if (!gl) {
    // Fallback agar device par WebGL2 na ho
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Float render target check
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

  // --- Shared Strand Evaluation GLSL (20-step arc-length fan + wave + droop + curl) ---
  const STRAND_MATH_GLSL = `
    const float PI = 3.14159265;
    const float TAN_HALF_FOV = 0.26794919; // tan(15 deg)

    vec3 evalStrandPoint(
      float u,
      vec4 s1,
      vec4 s2,
      float time,
      float aspect,
      vec2 originScreen,
      float lenScale,
      float spread,
      float revealLen,
      float waveAmp,
      float curlBoost
    ) {
      float HH = 6.0 * TAN_HALF_FOV;
      float HW = HH * aspect;
      float totalLen = lenScale * HW * (0.76 + 0.38 * s2.y);

      // Angle distribution: outer bands + 55% snapped to 7 layers
      float band = s1.x;
      if (s1.w < 0.55) {
        float layer = floor(s1.x * 7.0) / 6.0;
        band = mix(layer, s1.x, 0.22);
      }
      // Push slightly more strands to outer bands
      float signedB = band * 2.0 - 1.0;
      float shaped = sign(signedB) * pow(abs(signedB), 0.78);
      float theta0 = shaped * (spread * 0.5);

      float bendBlend = s2.x;
      float s0 = 0.22 + 0.35 * s2.z;
      float freq = 1.6 + 2.0 * s1.y;
      float phase = s1.z * 6.28318;
      float speed = 0.7 + 0.85 * s2.w;
      float amp = mix(0.06, 0.20, s1.y) * (waveAmp / 0.14);
      float droop = 0.26 + 0.34 * (1.0 - abs(shaped));
      float extraCurl = s1.w * (1.0 - s2.z) * theta0 * (0.55 + curlBoost) * (s2.x - 0.3);

      // Depth spread + 3.5% close-to-lens strands
      float az = (s2.y - 0.5) * 1.4;
      float zClose = (s2.z > 0.965) ? (2.6 + 1.5 * s1.z) : 0.0;

      float maxS = u * revealLen;
      vec2 p = vec2(0.0);
      const int STEPS = 20;
      float ds = (totalLen * maxS) / float(STEPS);

      for (int i = 0; i < STEPS; i++) {
        float frac = (float(i) + 0.5) / float(STEPS);
        float sArc = frac * maxS;
        float trumpet = 1.0 - exp(-sArc / s0);
        float late = 1.0 - exp(-(sArc * sArc) / (s0 * s0));
        float earlyBend = theta0 * mix(trumpet, late, bendBlend);

        float waveFade = smoothstep(0.0, 0.35, sArc);
        float wave = sin(sArc * freq + phase - time * speed * 1.4) * amp * waveFade;

        float theta = earlyBend + wave - droop * sArc * sArc + extraCurl * sArc;
        theta = max(theta, -1.62); // cap straight down

        p.x += cos(theta) * ds;
        p.y += sin(theta) * ds;
      }

      // Mirrored: point left from right-edge origin
      float ox = (originScreen.x - 0.5) * 2.0 * HW;
      float oy = (0.5 - originScreen.y) * 2.0 * HH;
      float wx = ox - p.x;
      float wy = oy + p.y;
      float wz = sin(az) * p.x * 0.42 + zClose;
      return vec3(wx, wy, wz);
    }

    vec4 worldToClip(vec3 wPos, float aspect) {
      float w = max(0.35, 6.0 - wPos.z);
      float x = wPos.x / (TAN_HALF_FOV * aspect);
      float y = wPos.y / TAN_HALF_FOV;
      return vec4(x, y, 0.0, w);
    }
  `;

  // --- 1. STRAND SHADER ---
  const strandVS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec4 aSeed1;
    layout(location = 1) in vec4 aSeed2;
    layout(location = 2) in float aIndex;

    uniform vec2 uRes;
    uniform float uDpr;
    uniform float uTime;
    uniform float uRevealLen;
    uniform float uVisibleFrac;
    uniform float uSettle;
    uniform float uPulse;
    uniform vec2 uOrigin;
    uniform float uLenScale;
    uniform float uSpread;
    uniform float uWidth;

    out float vAcross;
    out float vU;
    out float vBrightness;
    out float vWallDim;

    ${STRAND_MATH_GLSL}

    void main() {
      if (aIndex > uVisibleFrac) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }

      int seg = gl_VertexID / 2;
      float side = (gl_VertexID % 2 == 0) ? -1.0 : 1.0;
      float u = float(seg) / 96.0;
      float aspect = uRes.x / max(uRes.y, 1.0);

      float waveAmp = 0.14 + uPulse * 0.09;
      float eps = 0.012;
      vec3 pC = evalStrandPoint(u, aSeed1, aSeed2, uTime, aspect, uOrigin, uLenScale, uSpread, uRevealLen, waveAmp, 0.0);
      vec3 pP = evalStrandPoint(max(0.0, u - eps), aSeed1, aSeed2, uTime, aspect, uOrigin, uLenScale, uSpread, uRevealLen, waveAmp, 0.0);
      vec3 pN = evalStrandPoint(min(1.0, u + eps), aSeed1, aSeed2, uTime, aspect, uOrigin, uLenScale, uSpread, uRevealLen, waveAmp, 0.0);

      vec4 clipC = worldToClip(pC, aspect);
      vec4 clipP = worldToClip(pP, aspect);
      vec4 clipN = worldToClip(pN, aspect);

      vec2 ndcC = clipC.xy / clipC.w;
      vec2 pxP = (clipP.xy / clipP.w) * uRes * 0.5;
      vec2 pxN = (clipN.xy / clipN.w) * uRes * 0.5;
      vec2 dir = pxN - pxP;
      float dLen = length(dir);
      vec2 nrm = (dLen > 0.0001) ? vec2(-dir.y, dir.x) / dLen : vec2(0.0, 1.0);

      float w = clipC.w;
      float focus = 6.0;
      float dofBlur = abs(w - focus) * 1.45;
      float baseWidth = uWidth * uDpr * (6.0 / w) * (0.55 + 0.9 * aSeed1.z);
      float finalWidth = baseWidth + dofBlur * uDpr;
      float dofAlpha = baseWidth / max(finalWidth, 0.001);

      clipC.xy += nrm * side * (finalWidth * 0.5) * (2.0 / uRes) * clipC.w;
      gl_Position = clipC;

      // Screen x for particle wall settle (x = 0.47 +- 1.75%)
      float sx = ndcC.x * 0.5 + 0.5;
      float wallX = 0.47 + (aSeed2.x - 0.5) * 0.035;
      float leftMask = smoothstep(wallX - 0.015, wallX + 0.015, sx);
      vWallDim = mix(1.0, mix(0.30, 1.0, leftMask), uSettle);

      float tipFade = smoothstep(1.0, 0.94, u);
      vAcross = side;
      vU = u;
      vBrightness = (0.38 + 0.62 * aSeed2.w) * dofAlpha * tipFade * (1.0 + uPulse * 0.35);
    }
  `;

  const strandFS = `#version 300 es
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

      // Linear palette (#a56e36 -> #e7bd64 -> #f7e6c4)
      vec3 cDeep = pow(vec3(0.647, 0.431, 0.212), vec3(2.0));
      vec3 cGold = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      vec3 cHigh = pow(vec3(0.969, 0.902, 0.769), vec3(2.0));

      vec3 col = mix(cGold, cDeep, smoothstep(0.35, 1.0, vU));
      col = mix(col, cHigh, clamp(core * 0.85 + (1.0 - vU) * 0.22, 0.0, 1.0));

      fragColor = vec4(col * intensity, intensity);
    }
  `;

  // --- 2. PARTICLE WALL BEAD SPRITES ---
  const beadVS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec4 aSeed1;
    layout(location = 1) in vec4 aSeed2;
    layout(location = 2) in vec4 aBeadSeed;

    uniform vec2 uRes;
    uniform float uDpr;
    uniform float uTime;
    uniform float uRevealLen;
    uniform float uSettle;
    uniform float uPulse;
    uniform vec2 uOrigin;
    uniform float uLenScale;
    uniform float uSpread;

    out vec2 vUv;
    out float vAlpha;
    out float vBigDisc;

    ${STRAND_MATH_GLSL}

    void main() {
      vec2 quad = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID >> 1) * 2 - 1);
      vUv = quad;

      if (uSettle < 0.01) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }

      float aspect = uRes.x / max(uRes.y, 1.0);
      float wallTarget = 0.47 + (aSeed2.x - 0.5) * 0.035 - 0.008;
      float chosenU = 0.3 + 0.5 * aBeadSeed.y;

      // 62% of beads walk strand in 28 steps to find wall crossing
      if (aBeadSeed.x < 0.62) {
        for (int i = 1; i <= 28; i++) {
          float uu = float(i) / 28.0;
          vec3 pt = evalStrandPoint(uu, aSeed1, aSeed2, uTime, aspect, uOrigin, uLenScale, uSpread, uRevealLen, 0.14 + uPulse * 0.09, 0.0);
          vec4 cl = worldToClip(pt, aspect);
          float sx = (cl.x / cl.w) * 0.5 + 0.5;
          if (sx <= wallTarget) {
            chosenU = uu;
            break;
          }
        }
      }

      vec3 p = evalStrandPoint(chosenU, aSeed1, aSeed2, uTime, aspect, uOrigin, uLenScale, uSpread, uRevealLen, 0.14 + uPulse * 0.09, 0.0);
      p.x += (aBeadSeed.y - 0.5) * 0.03;
      vec4 clip = worldToClip(p, aspect);

      float w = clip.w;
      bool isBig = (aBeadSeed.x < 0.62) && (aBeadSeed.z < 0.07);
      float narrowScale = (uRes.x < 820.0) ? 0.78 : 1.0;
      float dotPx = min(13.0, (3.0 + aBeadSeed.w * aBeadSeed.w * 10.0) * (6.0 / w)) * narrowScale;
      float sizePx = isBig ? min(110.0, dotPx * 7.0) : dotPx;
      sizePx *= uDpr;

      clip.xy += quad * (sizePx * 0.5) * (2.0 / uRes) * clip.w;
      gl_Position = clip;

      float twinkle = (aBeadSeed.x >= 0.62) ? (0.5 + 0.5 * sin(uTime * (2.0 + aBeadSeed.w * 3.0) + aBeadSeed.y * 12.0)) : 1.0;
      float bright = (0.7 + 1.2 * aBeadSeed.w) * twinkle * uSettle;
      vAlpha = isBig ? (0.16 * uSettle) : (bright * (1.0 + uPulse * 0.4));
      vBigDisc = isBig ? 1.0 : 0.0;
    }
  `;

  const beadFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in float vAlpha;
    in float vBigDisc;
    out vec4 fragColor;

    void main() {
      float r = length(vUv);
      if (r > 1.0) discard;
      float falloff = mix(exp(-r * r * 5.2), smoothstep(1.0, 0.0, r) * 0.7, vBigDisc);
      vec3 cHigh = pow(vec3(0.969, 0.902, 0.769), vec3(2.0));
      vec3 cGold = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      vec3 col = mix(cGold, cHigh, smoothstep(0.6, 0.0, r));
      float a = falloff * vAlpha;
      fragColor = vec4(col * a, a);
    }
  `;

  // --- 3. BOKEH SHADER (30 defocused gold discs) ---
  const bokehVS = `#version 300 es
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

      float rSeed = aBokeh.z;
      float sizePx = (10.0 + rSeed * rSeed * 150.0) * uDpr * ((uRes.x < 820.0) ? 0.65 : 1.0);
      vec2 offset = quad * (sizePx * 0.5) * (2.0 / uRes);
      gl_Position = vec4(ndc + offset, 0.0, 1.0);
      vAlpha = 0.42 * uBokehFade * (0.35 + 0.65 * (1.0 - rSeed));
    }
  `;

  const bokehFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in float vAlpha;
    out vec4 fragColor;

    void main() {
      float r = length(vUv);
      if (r > 1.0) discard;
      float disc = smoothstep(1.0, 0.35, r) * (0.75 + 0.25 * smoothstep(0.55, 0.92, r));
      vec3 cGold = pow(vec3(0.906, 0.741, 0.392), vec3(2.0));
      float a = disc * vAlpha * 0.22;
      fragColor = vec4(cGold * a, a);
    }
  `;

  // --- 4. FULLSCREEN QUAD, 9-TAP GAUSSIAN BLUR & COMPOSITE ---
  const quadVS = `#version 300 es
    precision highp float;
    out vec2 vUv;
    void main() {
      vec2 p = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID >> 1) * 2 - 1);
      vUv = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;

  const blurFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uTexelDir;
    out vec4 fragColor;

    void main() {
      // Separable 9-tap Gaussian blur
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

  const compositeFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uSharp;
    uniform sampler2D uBlurQ;
    uniform sampler2D uBlurE;
    out vec4 fragColor;

    void main() {
      vec3 sharp = texture(uSharp, vUv).rgb;
      vec3 bQ = texture(uBlurQ, vUv).rgb;
      vec3 bE = texture(uBlurE, vUv).rgb;
      vec3 c = sharp + bQ * 0.26 + bE * 0.34;

      vec3 mapped = 1.0 - exp(-c * 0.95);
      vec3 stageLinear = pow(vec3(0.0549, 0.0353, 0.0157), vec3(2.0)); // #0e0904
      vec3 finalLinear = stageLinear + mapped;
      fragColor = vec4(sqrt(max(finalLinear, 0.0)), 1.0);
    }
  `;

  const progStrand = createProgram(strandVS, strandFS);
  const progBead = createProgram(beadVS, beadFS);
  const progBokeh = createProgram(bokehVS, bokehFS);
  const progBlur = createProgram(quadVS, blurFS);
  const progComposite = createProgram(quadVS, compositeFS);

  if (!progStrand || !progBead || !progBokeh || !progBlur || !progComposite) return;

  // --- Seed Buffers ---
  const STRAND_COUNT = 300;
  const seed1 = new Float32Array(STRAND_COUNT * 4);
  const seed2 = new Float32Array(STRAND_COUNT * 4);
  const indices = new Float32Array(STRAND_COUNT);
  const beadSeed = new Float32Array(STRAND_COUNT * 4);

  // Deterministic PRNG for clean aesthetic distribution
  let rngState = 133742;
  function rand() {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  }

  for (let i = 0; i < STRAND_COUNT; i++) {
    seed1.set([i / (STRAND_COUNT - 1), rand(), rand(), rand()], i * 4);
    seed2.set([rand(), rand(), rand(), rand()], i * 4);
    indices[i] = i / (STRAND_COUNT - 1);
    beadSeed.set([rand(), rand(), rand(), rand()], i * 4);
  }

  const BOKEH_COUNT = 30;
  const bokehData = new Float32Array(BOKEH_COUNT * 4);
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
  const bufBead = makeBuffer(beadSeed);
  const bufBokeh = makeBuffer(bokehData);

  // VAOs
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

  const vaoBead = gl.createVertexArray();
  gl.bindVertexArray(vaoBead);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufS1);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufS2);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufBead);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(2, 1);

  const vaoBokeh = gl.createVertexArray();
  gl.bindVertexArray(vaoBokeh);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufBokeh);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);

  const vaoQuad = gl.createVertexArray();

  // --- Render Targets ---
  let fboScene, texScene;
  let fboQA, texQA, fboQB, texQB;
  let fboEA, texEA, fboEB, texEB;
  let width = 1, height = 1, dpr = 1;
  let qW = 1, qH = 1, eW = 1, eH = 1;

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

  function destroyTargets() {
    [fboScene, fboQA, fboQB, fboEA, fboEB].forEach((f) => f && gl.deleteFramebuffer(f));
    [texScene, texQA, texQB, texEA, texEB].forEach((t) => t && gl.deleteTexture(t));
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

    destroyTargets();
    ({ fbo: fboScene, tex: texScene } = makeTarget(width, height));
    ({ fbo: fboQA, tex: texQA } = makeTarget(qW, qH));
    ({ fbo: fboQB, tex: texQB } = makeTarget(qW, qH));
    ({ fbo: fboEA, tex: texEA } = makeTarget(eW, eH));
    ({ fbo: fboEB, tex: texEB } = makeTarget(eW, eH));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  window.addEventListener("resize", resize);
  resize();

  // Intro growth curve: [0.2,0]->[0.4,.26]->[0.6,.43]->[1.0,.72]->[1.5,.9]->[2.1,1]
  const introKeys = [
    [0.2, 0.0],
    [0.4, 0.26],
    [0.6, 0.43],
    [1.0, 0.72],
    [1.5, 0.90],
    [2.1, 1.0]
  ];

  function sampleIntroLen(t) {
    if (t <= introKeys[0][0]) return 0.0;
    for (let i = 0; i < introKeys.length - 1; i++) {
      const [t0, v0] = introKeys[i];
      const [t1, v1] = introKeys[i + 1];
      if (t <= t1) {
        const u = (t - t0) / (t1 - t0);
        const s = u * u * (3 - 2 * u);
        return v0 + (v1 - v0) * s;
      }
    }
    return 1.0;
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // External pulse trigger when visitor opens their surprise
  let pulseTarget = 0;
  let pulseVal = 0;
  window.triggerFibrePulse = function () {
    pulseTarget = 1.0;
  };

  const startTime = performance.now();

  function render(now) {
    const t = reducedMotion ? 4.0 : (now - startTime) * 0.001;
    pulseTarget *= 0.965;
    pulseVal += (pulseTarget - pulseVal) * 0.12;

    const isPortrait = window.innerWidth <= 820 || window.innerWidth < window.innerHeight;
    const originX = 1.0;
    const originY = isPortrait ? 0.36 : 0.55;
    const lenScale = isPortrait ? 2.1 * 1.5 : 2.1;
    const spread = isPortrait ? 2.05 * 0.85 : 2.05;

    const revealLen = sampleIntroLen(t);
    const visibleFrac = 0.30 + 0.70 * smoothstep(0.3, 2.0, t);
    const settle = smoothstep(1.9, 3.0, t);
    const bokehFade = smoothstep(0.9, 1.8, t);

    // 1. Render HDR Scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    // Strands
    gl.useProgram(progStrand);
    gl.bindVertexArray(vaoStrand);
    gl.uniform2f(gl.getUniformLocation(progStrand, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uRevealLen"), revealLen);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uVisibleFrac"), visibleFrac);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uSettle"), settle);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uPulse"), pulseVal);
    gl.uniform2f(gl.getUniformLocation(progStrand, "uOrigin"), originX, originY);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uLenScale"), lenScale);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uSpread"), spread);
    gl.uniform1f(gl.getUniformLocation(progStrand, "uWidth"), 2.1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 194, STRAND_COUNT);

    // Particle Wall Beads
    gl.useProgram(progBead);
    gl.bindVertexArray(vaoBead);
    gl.uniform2f(gl.getUniformLocation(progBead, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(progBead, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(progBead, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(progBead, "uRevealLen"), revealLen);
    gl.uniform1f(gl.getUniformLocation(progBead, "uSettle"), settle);
    gl.uniform1f(gl.getUniformLocation(progBead, "uPulse"), pulseVal);
    gl.uniform2f(gl.getUniformLocation(progBead, "uOrigin"), originX, originY);
    gl.uniform1f(gl.getUniformLocation(progBead, "uLenScale"), lenScale);
    gl.uniform1f(gl.getUniformLocation(progBead, "uSpread"), spread);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, STRAND_COUNT);

    // Bokeh
    gl.useProgram(progBokeh);
    gl.bindVertexArray(vaoBokeh);
    gl.uniform2f(gl.getUniformLocation(progBokeh, "uRes"), width, height);
    gl.uniform1f(gl.getUniformLocation(progBokeh, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(progBokeh, "uTime"), t);
    gl.uniform1f(gl.getUniformLocation(progBokeh, "uBokehFade"), bokehFade);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, BOKEH_COUNT);

    gl.disable(gl.BLEND);

    // 2. Bloom Passes (1/4 and 1/8 separable 9-tap blur, 2 passes each)
    gl.useProgram(progBlur);
    gl.bindVertexArray(vaoQuad);
    const uTexLoc = gl.getUniformLocation(progBlur, "uTex");
    const uDirLoc = gl.getUniformLocation(progBlur, "uTexelDir");
    gl.uniform1i(uTexLoc, 0);

    function blurPass(srcTex, dstFbo, w, h, dx, dy) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo);
      gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform2f(uDirLoc, dx / w, dy / h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 1/4 res, 2 passes
    blurPass(texScene, fboQB, qW, qH, 1, 0);
    blurPass(texQB, fboQA, qW, qH, 0, 1);
    blurPass(texQA, fboQB, qW, qH, 1, 0);
    blurPass(texQB, fboQA, qW, qH, 0, 1);

    // 1/8 res, 2 passes
    blurPass(texQA, fboEB, eW, eH, 1, 0);
    blurPass(texEB, fboEA, eW, eH, 0, 1);
    blurPass(texEA, fboEB, eW, eH, 1, 0);
    blurPass(texEB, fboEA, eW, eH, 0, 1);

    // 3. Composite to Screen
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

    if (!reducedMotion) {
      requestAnimationFrame(render);
    }
  }

  requestAnimationFrame(render);
})();
