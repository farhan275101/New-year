(function () {
  const canvas = document.getElementById("ringCanvas");
  if (!canvas) return;

  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) return;

  // 5 Core Moods repeated twice around the ring = 10 hanging 3D prints
  const MOOD_DEFS = [
    { id: "heartbreak", icon: "💔", title: "DIL TOOTA", sub: "Dard-e-Dil & Tanhaai", c1: "#3a162c", c2: "#160a14" },
    { id: "debt",       icon: "🌧️", title: "MUSHKIL WAQT", sub: "Karz, Tension & Bojh", c1: "#23253d", c2: "#0d0e1a" },
    { id: "mixed",      icon: "⚖️", title: "MILA-JULA SAAL", sub: "Kabhi Dhoop, Kabhi Chhaon", c1: "#332619", c2: "#120d08" },
    { id: "love",       icon: "❤️", title: "NAYE RISHTE", sub: "Pyaar, Apnapan & Sukoon", c1: "#421c27", c2: "#180a0e" },
    { id: "blessing",   icon: "✨", title: "KHUSHI & ASANI", sub: "Barkat, Jeet & Shukar", c1: "#3d2f12", c2: "#140f05" }
  ];

  const PRINTS = [];
  for (let i = 0; i < 10; i++) {
    const m = MOOD_DEFS[i % 5];
    PRINTS.push({
      index: i,
      moodId: m.id,
      icon: m.icon,
      title: m.title,
      sub: m.sub,
      c1: m.c1,
      c2: m.c2,
      baseW: [230, 260, 236, 250, 265][i % 5],
      baseH: [355, 390, 345, 375, 385][i % 5],
      gap: 48,
      sway: 0, swayV: 0,
      flare: 0, flareV: 0,
      roll: 0,
      texture: null
    });
  }

  // Generate high-res 512x768 card texture via 2D canvas
  function createCardTexture(p) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 768;
    const ctx = c.getContext("2d");

    const g = ctx.createLinearGradient(0, 0, 0, 768);
    g.addColorStop(0, p.c1);
    g.addColorStop(1, p.c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 768);

    // Warm radial glow behind icon
    const rg = ctx.createRadialGradient(256, 260, 10, 256, 260, 240);
    rg.addColorStop(0, "rgba(231, 189, 100, 0.35)");
    rg.addColorStop(1, "rgba(231, 189, 100, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 512, 768);

    // Gold inner frame
    ctx.strokeStyle = "rgba(231, 189, 100, 0.55)";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 464, 720);

    // Top badge
    ctx.fillStyle = "rgba(247, 230, 196, 0.72)";
    ctx.font = "600 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`0${(p.index % 5) + 1} · 2026`, 256, 95);

    // Emoji icon
    ctx.font = "128px sans-serif";
    ctx.fillText(p.icon, 256, 305);

    // Title
    ctx.fillStyle = "#f7e6c4";
    ctx.font = "700 40px sans-serif";
    ctx.fillText(p.title, 256, 465);

    // Subtitle
    ctx.fillStyle = "rgba(245, 244, 247, 0.76)";
    ctx.font = "500 26px sans-serif";
    ctx.fillText(p.sub, 256, 525);

    // Bottom tap prompt
    ctx.fillStyle = "#e7bd64";
    ctx.font = "600 20px sans-serif";
    ctx.fillText("TAP TO OPEN", 256, 680);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  PRINTS.forEach((p) => { p.texture = createCardTexture(p); });

  // Shaders
  function compile(t, s) {
    const sh = gl.createShader(t);
    gl.shaderSource(sh, s);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  }
  function prog(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }

  const PRINT_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 aUv;
    uniform mat4 uViewProj;
    uniform float uCenterOffset, uWidth, uHeight, uCurvature, uRadius;
    uniform float uSway, uFlare, uHemLift;
    out vec2 vUv;
    out vec3 vNormal, vWorldPos;

    void main() {
      vUv = aUv;
      float loose = pow(aUv.y, 1.7);
      float xRail = uCenterOffset + (aUv.x - 0.5) * uWidth + uSway * loose;

      vec3 railPos, nrm;
      if (uCurvature > 0.000001) {
        float a = uCurvature * xRail;
        railPos = vec3(sin(a) / uCurvature, 0.0, uRadius - 2.0 * sin(a * 0.5) * sin(a * 0.5) / uCurvature);
        nrm = vec3(sin(a), 0.0, cos(a));
      } else {
        railPos = vec3(xRail, 0.0, uRadius);
        nrm = vec3(0.0, 0.0, 1.0);
      }

      vec3 wp = railPos + nrm * (uFlare * loose);
      wp.y = -uHeight * aUv.y + uHemLift * (aUv.y * aUv.y);
      vNormal = nrm;
      vWorldPos = wp;
      gl_Position = uViewProj * vec4(wp, 1.0);
    }
  `;

  const PRINT_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in vec3 vNormal, vWorldPos;
    uniform sampler2D uTex;
    uniform vec3 uEyePos;
    uniform float uRoll;
    out vec4 fragColor;

    void main() {
      if (vUv.y > 1.0 - uRoll) discard;
      vec3 toEye = normalize(uEyePos - vWorldPos);
      bool isFront = dot(vNormal, toEye) >= 0.0;
      vec2 uv = isFront ? vUv : vec2(1.0 - vUv.x, vUv.y);
      vec3 col = texture(uTex, uv).rgb;
      vec3 lightDir = normalize(vec3(-0.45, 0.35, 0.82));
      float shade = 0.90 + 0.12 * dot(isFront ? vNormal : -vNormal, lightDir);
      col *= shade;
      if (!isFront) {
        col = mix(col, vec3(0.0549, 0.0353, 0.0157), 0.55);
      }
      fragColor = vec4(col, 1.0);
    }
  `;

  const DOT_VS = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 aLocal;
    uniform mat4 uViewProj;
    uniform float uX, uCurvature, uRadius, uSize, uYOffset, uZPush;
    void main() {
      vec3 p, n;
      if (uCurvature > 0.000001) {
        float a = uCurvature * uX;
        p = vec3(sin(a) / uCurvature, uYOffset, uRadius - 2.0 * sin(a * 0.5) * sin(a * 0.5) / uCurvature);
        n = vec3(sin(a), 0.0, cos(a));
      } else {
        p = vec3(uX, uYOffset, uRadius);
        n = vec3(0.0, 0.0, 1.0);
      }
      vec3 t = vec3(n.z, 0.0, -n.x);
      vec3 wp = p + t * (aLocal.x * uSize) + vec3(0.0, aLocal.y * uSize, 0.0) + n * uZPush;
      gl_Position = uViewProj * vec4(wp, 1.0);
    }
  `;

  const DOT_FS = `#version 300 es
    precision highp float;
    uniform vec3 uColor;
    out vec4 fragColor;
    void main() { fragColor = vec4(uColor, 1.0); }
  `;

  const pPrint = prog(PRINT_VS, PRINT_FS);
  const pDot = prog(DOT_VS, DOT_FS);
  if (!pPrint || !pDot) return;

  // 12x14 Print Mesh
  const COLS = 12, ROWS = 14;
  const uvs = [], idxs = [];
  for (let r = 0; r <= ROWS; r++) {
    for (let c = 0; c <= COLS; c++) {
      uvs.push(c / COLS, r / ROWS);
    }
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = r * (COLS + 1) + c;
      const b = a + 1;
      const d = a + (COLS + 1);
      const e = d + 1;
      idxs.push(a, d, b, b, d, e);
    }
  }

  const vaoPrint = gl.createVertexArray();
  gl.bindVertexArray(vaoPrint);
  const bUv = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bUv);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const bIdx = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idxs), gl.STATIC_DRAW);

  // 10-sided polygon for rail dots & square for marker
  const dotVerts = [0, 0];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    dotVerts.push(Math.cos(a) * 0.5, Math.sin(a) * 0.5);
  }
  const vaoDot = gl.createVertexArray();
  gl.bindVertexArray(vaoDot);
  const bDot = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bDot);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dotVerts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const sqVerts = new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
  const vaoSq = gl.createVertexArray();
  gl.bindVertexArray(vaoSq);
  const bSq = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bSq);
  gl.bufferData(gl.ARRAY_BUFFER, sqVerts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Matrix helpers
  function mulMat4(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }

  function perspective(fovRad, aspect, near, far, shiftNdc) {
    const f = 1.0 / Math.tan(fovRad * 0.5);
    const nf = 1.0 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, shiftNdc, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }

  function lookAt(eye, target) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;
    let xx = zz, xy = 0, xz = -zx; // up=(0,1,0) cross z
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xz /= len;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1
    ]);
  }

  function projectPoint(vp, p) {
    const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
    const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
    const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    return [(x / w * 0.5 + 0.5) * W, (0.5 - y / w * 0.5) * H, w];
  }

  // Layout & Ring Metrics
  let W = window.innerWidth, H = window.innerHeight, S = 1, H0 = 504, U = 1, R = 700, CIRC = 4400;
  function updateMetrics() {
    W = window.innerWidth; H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(W * dpr));
    canvas.height = Math.max(1, Math.floor(H * dpr));

    if (W / H <= 1.05) {
      S = Math.min(0.46 * H / 504, W / 430);
    } else {
      S = Math.min(W / 1180, Math.min(0.56 * H, Math.max(560, 0.315 * W)) / 504);
    }
    H0 = 504 * S;
    U = Math.max(S, 0.68);

    let total = 0;
    PRINTS.forEach((p) => {
      p.w = p.baseW * S;
      p.h = p.baseH * S;
      p.gapPx = p.gap * S;
      p.railPos = total + p.w * 0.5;
      total += p.w + p.gapPx;
    });
    CIRC = Math.max(total, 2 * Math.PI * 420 * S);
    R = CIRC / (2 * Math.PI);
  }
  window.addEventListener("resize", updateMetrics);
  updateMetrics();

  function posToPixels(pos) {
    const n = PRINTS.length;
    const wrapped = ((pos % n) + n) % n;
    const i0 = Math.floor(wrapped);
    const i1 = (i0 + 1) % n;
    const frac = wrapped - i0;
    let d = PRINTS[i1].railPos - PRINTS[i0].railPos;
    if (d < 0) d += CIRC;
    return PRINTS[i0].railPos + d * frac;
  }

  // Simulation State
  let ringTarget = 0, ringGoal = 0, ringPos = 0, ringVel = 0;
  let pitchTarget = 0, pitchGoal = 0, pitch = 0, pitchVel = 0;
  let openP = 0, openTarget = 0, openedIndex = -1;
  let isDragging = false, dragMoved = false, startX = 0, startY = 0, startPos = 0, startPitch = 0, lastX = 0, dragVel = 0;
  let wheelIdleTimer = null;
  let prevPx = posToPixels(0), prevVelPx = 0;
  let lastViewProj = null, lastCurvature = 0;

  function wrapDelta(from, to) {
    const n = PRINTS.length;
    let d = (to - from) % n;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  }

  // Input Handlers
  canvas.addEventListener("pointerdown", (e) => {
    if (canvas.classList.contains("hidden")) return;
    isDragging = true;
    dragMoved = false;
    startX = lastX = e.clientX;
    startY = e.clientY;
    startPos = ringTarget;
    startPitch = pitchTarget;
    dragVel = 0;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 6) {
      dragMoved = true;
      canvas.classList.add("is-dragging");
    }
    if (!dragMoved || openedIndex >= 0) return;

    const stepPx = (PRINTS[0].w + PRINTS[0].gapPx) || 260;
    const newTarget = startPos - dx / stepPx;
    dragVel = (newTarget - ringTarget) * 30;
    ringTarget = ringGoal = newTarget;
    pitchTarget = Math.max(-0.9, Math.min(1.42, startPitch + dy * 0.0049));
    lastX = e.clientX;
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!isDragging) return;
    isDragging = false;
    canvas.classList.remove("is-dragging");
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);

    if (!dragMoved) {
      handleCanvasTap(e.clientX, e.clientY);
      return;
    }
    if (openedIndex < 0) {
      if (Math.abs(dragVel) > 0.4) {
        ringTarget = Math.round(ringTarget + dragVel * 0.12);
      } else {
        ringTarget = Math.round(ringTarget);
      }
    }
  });

  canvas.addEventListener("wheel", (e) => {
    if (canvas.classList.contains("hidden") || e.ctrlKey || openedIndex >= 0) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const stepPx = (PRINTS[0].w + PRINTS[0].gapPx) || 260;
    ringTarget += (d * 0.65) / stepPx;
    clearTimeout(wheelIdleTimer);
    wheelIdleTimer = setTimeout(() => { ringTarget = Math.round(ringTarget); }, 160);
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (canvas.classList.contains("hidden")) return;
    if (openedIndex >= 0) {
      if (e.key === "Escape") closeCard();
      return;
    }
    if (e.key === "ArrowRight") ringTarget = Math.round(ringTarget) + 1;
    if (e.key === "ArrowLeft") ringTarget = Math.round(ringTarget) - 1;
    if (e.key === "ArrowUp") pitchTarget = Math.min(1.42, pitchTarget + 0.21);
    if (e.key === "ArrowDown") pitchTarget = Math.max(-0.9, pitchTarget - 0.21);
    if (e.key === "Enter" || e.key === " ") {
      const frontIdx = ((Math.round(ringPos) % PRINTS.length) + PRINTS.length) % PRINTS.length;
      openCard(frontIdx);
    }
  });

  function handleCanvasTap(cx, cy) {
    if (openedIndex >= 0 || !lastViewProj) return;
    let best = -1, bestDepth = 1e9;
    const curPx = posToPixels(ringPos);

    PRINTS.forEach((p, idx) => {
      let off = p.railPos - curPx;
      while (off > CIRC / 2) off -= CIRC;
      while (off < -CIRC / 2) off += CIRC;
      const angle = off * lastCurvature;
      if (Math.cos(angle) < 0.25) return;

      const c0 = [Math.sin(angle) / lastCurvature, 0, R - 2 * Math.sin(angle / 2) ** 2 / lastCurvature];
      const t = [Math.cos(angle), 0, -Math.sin(angle)];
      const tl = projectPoint(lastViewProj, [c0[0] - t[0] * p.w * 0.5, 0, c0[2] - t[2] * p.w * 0.5]);
      const br = projectPoint(lastViewProj, [c0[0] + t[0] * p.w * 0.5, -p.h, c0[2] + t[2] * p.w * 0.5]);
      const minX = Math.min(tl[0], br[0]), maxX = Math.max(tl[0], br[0]);
      const minY = Math.min(tl[1], br[1]), maxY = Math.max(tl[1], br[1]);

      if (cx >= minX - 10 && cx <= maxX + 10 && cy >= minY - 10 && cy <= maxY + 10) {
        if (tl[2] < bestDepth) {
          bestDepth = tl[2];
          best = idx;
        }
      }
    });

    if (best >= 0) openCard(best);
  }

  function openCard(idx) {
    openedIndex = idx;
    ringTarget = ringPos + wrapDelta(ringPos, idx);
    pitchTarget = 0;
    openTarget = 1;
    if (window.onRingCardOpened) window.onRingCardOpened(PRINTS[idx]);
  }

  function closeCard() {
    openedIndex = -1;
    openTarget = 0;
    pitchTarget = 0;
    if (window.onRingCardClosed) window.onRingCardClosed();
  }

  window.ringApi = {
    resetFrontView: () => { pitchTarget = 0; },
    closeCard: closeCard,
    resetMetrics: updateMetrics
  };

  let lastTime = performance.now();
  const countEl = document.getElementById("ringCount");
  const titleEl = document.getElementById("ringTitle");

  function frame(now) {
    requestAnimationFrame(frame);
    if (canvas.classList.contains("hidden")) {
      lastTime = now;
      return;
    }

    const rawDt = Math.min(1 / 30, Math.max(1 / 240, (now - lastTime) * 0.001));
    lastTime = now;
    const steps = 2;
    const dt = rawDt / steps;

    for (let s = 0; s < steps; s++) {
      // Turn springs
      const rate = isDragging ? 35 : 5;
      ringGoal += (ringTarget - ringGoal) * (1 - Math.exp(-rate * dt));
      const kSpring = isDragging ? 140 : 30;
      const wRing = Math.sqrt(kSpring);
      ringVel += (kSpring * (ringGoal - ringPos) - 2 * wRing * ringVel) * dt;
      ringPos += ringVel * dt;

      // Pitch spring
      pitchGoal += (pitchTarget - pitchGoal) * (1 - Math.exp(-5 * dt));
      const wP = 5.0;
      pitchVel += (wP * wP * (pitchGoal - pitch) - 2 * wP * pitchVel) * dt;
      pitch += pitchVel * dt;

      // Open progress smooth approach
      openP += (openTarget - openP) * (1 - Math.exp(-(openTarget > 0.5 ? 2.4 : 2.1) * dt));

      // Paper physics
      const curPx = posToPixels(ringPos);
      let dPx = curPx - prevPx;
      if (dPx > CIRC / 2) dPx -= CIRC;
      if (dPx < -CIRC / 2) dPx += CIRC;
      const velPx = dPx / dt;
      const acc = Math.max(-30000, Math.min(30000, (velPx - prevVelPx) / dt));
      prevPx = curPx;
      prevVelPx = velPx;
      const spin = velPx / R;

      PRINTS.forEach((p, idx) => {
        const w = 2 * Math.PI * Math.sqrt(H0 / p.h);
        p.swayV += (0.85 * acc - w * w * p.sway - 2 * 0.34 * w * p.swayV) * dt;
        p.sway = Math.max(-0.6 * p.h, Math.min(0.6 * p.h, p.sway + p.swayV * dt));

        p.flareV += (spin * spin * R - w * w * p.flare - 2 * 0.7 * w * p.flareV) * dt;
        p.flare = Math.max(0, Math.min(0.8 * p.h, p.flare + p.flareV * dt));

        if (openedIndex >= 0 && idx !== openedIndex) {
          p.roll += (1 - p.roll) * (1 - Math.exp(-3.8 * dt));
        } else {
          p.roll += (0 - p.roll) * (1 - Math.exp(-4.2 * dt));
        }
      });
    }

    // Update HUD caption
    const frontIdx = ((Math.round(ringPos) % PRINTS.length) + PRINTS.length) % PRINTS.length;
    if (countEl) countEl.textContent = `0${(frontIdx % 5) + 1} / 05`;
    if (titleEl) titleEl.textContent = PRINTS[frontIdx].title;

    // Camera setup
    const flat = openP * openP;
    const curvature = (1 - flat) / R;
    lastCurvature = curvature;

    const effPitch = pitch * (1 - openP);
    const steep = 1 - Math.cos(effPitch);
    const fov = (30 * Math.PI) / 180;
    const D = (H / 2) / Math.tan(fov / 2);

    const openPrint = openedIndex >= 0 ? PRINTS[openedIndex] : PRINTS[frontIdx];
    const isNarrow = W <= 820 || W / H <= 1.05;
    const targetZoom = isNarrow
      ? Math.min((0.30 * H) / openPrint.h, (0.76 * W) / openPrint.w)
      : Math.max(1, Math.min((0.68 * H) / openPrint.h, (0.40 * W) / openPrint.w));
    const zoom = 1 + (targetZoom - 1) * openP;

    const baseLift = -H0 * (0.546 - 0.322 * steep);
    const openTop = isNarrow ? 70 : (H / 2 - zoom * (openPrint.h * 0.5 + 8 * U));
    const openLift = (openTop - H / 2) / zoom;
    const lift = baseLift + (openLift - baseLift) * openP;

    const openPan = isNarrow ? 0 : (W / 2 - 0.25 * W) / zoom;
    const pan = openPan * openP;

    let baseDist = Math.max(R + D, (2 * R * Math.abs(Math.sin(effPitch)) + H0 * Math.cos(effPitch)) / (0.92 * 2 * Math.tan(fov / 2)));
    if (W < H) {
      baseDist = Math.max(baseDist, (2 * R * Math.abs(Math.sin(effPitch))) / (0.92 * 2 * Math.tan(fov / 2) * (W / H)));
    }
    const openDist = R + D / zoom;
    const dist = baseDist + (openDist - baseDist) * openP;

    const eye = [pan, lift + Math.sin(effPitch) * dist, Math.cos(effPitch) * dist];
    const target = [pan, lift, 0];
    const shiftPx = 0.0714 * H0 * (1 - steep) * (1 - openP);
    const shiftNdc = (2 * shiftPx) / H;

    const vp = mulMat4(perspective(fov, W / H, 20, 16000, shiftNdc), lookAt(eye, target));
    lastViewProj = vp;

    // Render
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.0549, 0.0353, 0.0157, 1.0); // #0e0904
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    const curPx = posToPixels(ringPos);

    // Draw Prints
    gl.useProgram(pPrint);
    gl.bindVertexArray(vaoPrint);
    gl.uniformMatrix4fv(gl.getUniformLocation(pPrint, "uViewProj"), false, vp);
    gl.uniform1f(gl.getUniformLocation(pPrint, "uCurvature"), curvature);
    gl.uniform1f(gl.getUniformLocation(pPrint, "uRadius"), R);
    gl.uniform3fv(gl.getUniformLocation(pPrint, "uEyePos"), eye);
    gl.uniform1i(gl.getUniformLocation(pPrint, "uTex"), 0);

    PRINTS.forEach((p) => {
      if (p.roll >= 0.992) return;
      let off = p.railPos - curPx;
      while (off > CIRC / 2) off -= CIRC;
      while (off < -CIRC / 2) off += CIRC;

      const dSway = 0.2 * p.h * Math.tanh(p.sway / (0.2 * p.h));
      const dFlare = 0.34 * p.h * Math.tanh(p.flare / (0.34 * p.h));
      const hem = ((dSway * dSway + dFlare * dFlare) / (2 * p.h)) * 0.7;

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, p.texture);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uCenterOffset"), off);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uWidth"), p.w);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uHeight"), p.h);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uSway"), dSway);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uFlare"), dFlare);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uHemLift"), hem);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uRoll"), p.roll);
      gl.drawElements(gl.TRIANGLES, idxs.length, gl.UNSIGNED_SHORT, 0);
    });

    // Draw Dotted Rail
    gl.useProgram(pDot);
    gl.bindVertexArray(vaoDot);
    gl.uniformMatrix4fv(gl.getUniformLocation(pDot, "uViewProj"), false, vp);
    gl.uniform1f(gl.getUniformLocation(pDot, "uCurvature"), curvature);
    gl.uniform1f(gl.getUniformLocation(pDot, "uRadius"), R);
    gl.uniform1f(gl.getUniformLocation(pDot, "uSize"), 6.6 * U);
    gl.uniform1f(gl.getUniformLocation(pDot, "uYOffset"), 12.5 * U);
    gl.uniform1f(gl.getUniformLocation(pDot, "uZPush"), 0.0);
    gl.uniform3f(gl.getUniformLocation(pDot, "uColor"), 0.65, 0.48, 0.25);

    const totalDots = Math.round(CIRC / (18 * U));
    for (let i = 0; i < totalDots; i++) {
      let x = (i / totalDots) * CIRC - curPx;
      while (x > CIRC / 2) x -= CIRC;
      while (x < -CIRC / 2) x += CIRC;
      gl.uniform1f(gl.getUniformLocation(pDot, "uX"), x);
      gl.drawArrays(gl.TRIANGLE_FAN, 0, 12);
    }

    // Center Front Square Marker
    if (openP < 0.8) {
      gl.bindVertexArray(vaoSq);
      gl.uniform1f(gl.getUniformLocation(pDot, "uX"), 0.0);
      gl.uniform1f(gl.getUniformLocation(pDot, "uSize"), 16 * U);
      gl.uniform1f(gl.getUniformLocation(pDot, "uZPush"), 1.5);
      gl.uniform3f(gl.getUniformLocation(pDot, "uColor"), 0.97, 0.90, 0.77);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.uniform1f(gl.getUniformLocation(pDot, "uSize"), 9 * U);
      gl.uniform1f(gl.getUniformLocation(pDot, "uZPush"), 2.5);
      gl.uniform3f(gl.getUniformLocation(pDot, "uColor"), 0.0549, 0.0353, 0.0157);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  requestAnimationFrame(frame);
})();
