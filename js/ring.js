(function () {
  const canvas = document.getElementById("ringCanvas");
  if (!canvas) return;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) return;

  const anisoExt = gl.getExtension("EXT_texture_filter_anisotropic") ||
                   gl.getExtension("MOZ_EXT_texture_filter_anisotropic") ||
                   gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
  const maxAniso = anisoExt ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;

  const MOOD_DEFS = [
    { id: "heartbreak", num: "01", title: "DEAR ZINDAGI", sub: "2026 · Ek Khamosh Khat", c1: "#8f4a32", c2: "#1c0e18", border: true, style: "sunset", img: "images/plate1.jpg" },
    { id: "debt",       num: "02", title: "WEIGHT",       sub: "Karz, Struggle & Patience", c1: "#23253a", c2: "#0e101c", border: false, style: "lines", img: "" },
    { id: "mixed",      num: "03", title: "EQUINOX",      sub: "Dhoop & Chhaon", c1: "#332519", c2: "#17100a", border: false, style: "split", img: "" },
    { id: "love",       num: "04", title: "DEVOTION",     sub: "Naye Rishte & Sukoon", c1: "#4a192c", c2: "#1c0911", border: true, style: "eclipse", img: "" },
    { id: "blessing",   num: "05", title: "GRACE",        sub: "Barkat, Asani & Shukar", c1: "#3f2e12", c2: "#181105", border: false, style: "horizon", img: "" }
  ];

  const PRINTS = [];
  for (let i = 0; i < 10; i++) {
    const m = MOOD_DEFS[i % 5];
    PRINTS.push({
      index: i, ...m,
      baseW: [248, 250, 236, 246, 256][i % 5],
      baseH: [368, 376, 350, 368, 378][i % 5],
      gap: 64,
      sway: 0, swayV: 0, flare: 0, flareV: 0, roll: 0,
      scale: 1, focus: 1,
      texture: null
    });
  }

  function uploadTexture(tex, sourceCanvas) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (anisoExt && maxAniso > 1) {
      gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    }
  }

  function paintPrintCanvas(p, loadedImg) {
    // Ultra-HD 1024 x 1536 canvas
    const W = 1024, H = 1536;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    if (p.border) {
      ctx.fillStyle = "#f5f2f6";
      ctx.fillRect(0, 0, W, H);
    }
    const pad = p.border ? 58 : 0;
    const pw = W - pad * 2;
    const ph = p.border ? H - pad * 2.5 : H;

    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, pw, ph);
    ctx.clip();

    if (loadedImg) {
      // Cover-crop Ultra-HD photo cleanly without stretching
      const scale = Math.max(pw / loadedImg.width, ph / loadedImg.height);
      const dw = loadedImg.width * scale;
      const dh = loadedImg.height * scale;
      const dx = pad + (pw - dw) * 0.5;
      const dy = pad + (ph - dh) * 0.5;
      ctx.drawImage(loadedImg, dx, dy, dw, dh);

      // Subtle warm editorial bottom vignette so DEAR ZINDAGI stays ultra crisp
      const vig = ctx.createLinearGradient(0, pad + ph * 0.48, 0, pad + ph);
      vig.addColorStop(0, "rgba(18, 8, 16, 0)");
      vig.addColorStop(1, "rgba(18, 8, 16, 0.82)");
      ctx.fillStyle = vig;
      ctx.fillRect(pad, pad, pw, ph);
    } else {
      const g = ctx.createLinearGradient(0, pad, 0, pad + ph);
      g.addColorStop(0, p.c1);
      g.addColorStop(1, p.c2);
      ctx.fillStyle = g;
      ctx.fillRect(pad, pad, pw, ph);

      ctx.strokeStyle = "rgba(247, 230, 196, 0.35)";
      if (p.style === "sunset") {
        // Warm golden sunset lake fallback before images/plate1.jpg loads
        const sky = ctx.createLinearGradient(0, pad, 0, pad + ph * 0.68);
        sky.addColorStop(0, "#7c4b52");
        sky.addColorStop(0.55, "#e08e45");
        sky.addColorStop(1, "#ffdf8e");
        ctx.fillStyle = sky;
        ctx.fillRect(pad, pad, pw, ph * 0.68);

        const sun = ctx.createRadialGradient(pad + pw * 0.35, pad + ph * 0.56, 15, pad + pw * 0.35, pad + ph * 0.56, 360);
        sun.addColorStop(0, "#fffbe8");
        sun.addColorStop(0.35, "rgba(255, 214, 120, 0.7)");
        sun.addColorStop(1, "rgba(255, 160, 70, 0)");
        ctx.fillStyle = sun;
        ctx.fillRect(pad, pad, pw, ph);

        const water = ctx.createLinearGradient(0, pad + ph * 0.65, 0, pad + ph);
        water.addColorStop(0, "#e6b87d");
        water.addColorStop(0.4, "#4b3035");
        water.addColorStop(1, "#160a14");
        ctx.fillStyle = water;
        ctx.fillRect(pad, pad + ph * 0.65, pw, ph * 0.35);
      } else if (p.style === "lines") {
        for (let i = 0; i < 18; i++) {
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(pad, pad + 340 + i * 48); ctx.lineTo(pad + pw, pad + 400 + i * 48); ctx.stroke();
        }
      } else if (p.style === "split") {
        ctx.fillStyle = "rgba(247, 230, 196, 0.14)";
        ctx.fillRect(pad, pad, pw * 0.5, ph);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(W * 0.5, H * 0.45, 190, 0, Math.PI * 2); ctx.stroke();
      } else if (p.style === "eclipse") {
        const rg = ctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.42, 360);
        rg.addColorStop(0, "rgba(247, 230, 196, 0.58)");
        rg.addColorStop(1, "rgba(231, 189, 100, 0)");
        ctx.fillStyle = rg; ctx.fillRect(pad, pad, pw, ph);
        ctx.fillStyle = p.c2; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.42, 148, 0, Math.PI * 2); ctx.fill();
      } else {
        const rg = ctx.createRadialGradient(W * 0.5, H * 0.6, 20, W * 0.5, H * 0.6, 520);
        rg.addColorStop(0, "rgba(247, 230, 196, 0.72)");
        rg.addColorStop(1, "rgba(231, 189, 100, 0)");
        ctx.fillStyle = rg; ctx.fillRect(pad, pad, pw, ph);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pad, H * 0.6); ctx.lineTo(pad + pw, H * 0.6); ctx.stroke();
      }
    }

    // Ultra-HD Editorial Typography
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255, 245, 228, 0.9)";
    ctx.font = "600 34px Geist, sans-serif";
    ctx.fillText(`PLATE ${p.num}`, W * 0.5, pad + 115);

    ctx.fillStyle = "#fff8eb";
    ctx.font = "700 66px Geist, sans-serif";
    ctx.fillText(p.title, W * 0.5, pad + ph - 165);

    ctx.fillStyle = "rgba(247, 230, 196, 0.85)";
    ctx.font = "500 32px Geist, sans-serif";
    ctx.fillText(p.sub.toUpperCase(), W * 0.5, pad + ph - 98);
    ctx.restore();

    return c;
  }

  function initPrintTexture(p) {
    const tex = gl.createTexture();
    uploadTexture(tex, paintPrintCanvas(p, null));

    if (p.img) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => uploadTexture(tex, paintPrintCanvas(p, img));
      img.src = p.img;
    }
    return tex;
  }

  PRINTS.forEach((p) => { p.texture = initPrintTexture(p); });

  function compile(t, s) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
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
    uniform float uCenterOffset, uWidth, uHeight, uCurvature, uRadius, uSway, uFlare, uHemLift;
    out vec2 vUv;
    out vec3 vNormal, vWorldPos;
    void main() {
      vUv = aUv;
      float loose = pow(aUv.y, 1.7);
      float xRail = uCenterOffset + (aUv.x - 0.5) * uWidth + uSway * loose;
      vec3 rp, n;
      if (uCurvature > 0.000001) {
        float a = uCurvature * xRail;
        rp = vec3(sin(a) / uCurvature, 0.0, uRadius - 2.0 * sin(a * 0.5) * sin(a * 0.5) / uCurvature);
        n = vec3(sin(a), 0.0, cos(a));
      } else {
        rp = vec3(xRail, 0.0, uRadius);
        n = vec3(0.0, 0.0, 1.0);
      }
      vec3 wp = rp + n * (uFlare * loose);
      wp.y = -uHeight * aUv.y + uHemLift * (aUv.y * aUv.y);
      vNormal = n; vWorldPos = wp;
      gl_Position = uViewProj * vec4(wp, 1.0);
    }
  `;

  const PRINT_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in vec3 vNormal, vWorldPos;
    uniform sampler2D uTex;
    uniform vec3 uEyePos, uPageCol;
    uniform float uRoll, uDark, uFocus;
    out vec4 fragColor;
    void main() {
      if (vUv.y > 1.0 - uRoll) discard;
      bool isFront = dot(vNormal, normalize(uEyePos - vWorldPos)) >= 0.0;
      vec2 uv = isFront ? vUv : vec2(1.0 - vUv.x, vUv.y);
      vec3 col = texture(uTex, uv).rgb;
      col *= (0.90 + 0.12 * dot(isFront ? vNormal : -vNormal, normalize(vec3(-0.45, 0.35, 0.82)))) * uFocus;
      if (!isFront) {
        float mixAmt = mix(0.68, 0.34, uDark);
        col = mix(col, uPageCol, mixAmt);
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
        p = vec3(uX, uYOffset, uRadius); n = vec3(0.0, 0.0, 1.0);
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

  const COLS = 12, ROWS = 14, uvs = [], idxs = [];
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) uvs.push(c / COLS, r / ROWS);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const a = r * (COLS + 1) + c, b = a + 1, d = a + (COLS + 1), e = d + 1;
    idxs.push(a, d, b, b, d, e);
  }

  const vaoPrint = gl.createVertexArray();
  gl.bindVertexArray(vaoPrint);
  const bUv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bUv); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const bIdx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idxs), gl.STATIC_DRAW);

  const dotVerts = [0, 0];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2; dotVerts.push(Math.cos(a) * 0.5, Math.sin(a) * 0.5); }
  const vaoDot = gl.createVertexArray(); gl.bindVertexArray(vaoDot);
  const bDot = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bDot); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dotVerts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const vaoSq = gl.createVertexArray(); gl.bindVertexArray(vaoSq);
  const bSq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bSq);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function mulMat4(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function perspective(fov, asp, n, f, shiftNdc) {
    const t = 1 / Math.tan(fov * 0.5), nf = 1 / (n - f);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, shiftNdc, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]);
  }
  function lookAt(eye, tgt) {
    let zx = eye[0] - tgt[0], zy = eye[1] - tgt[1], zz = eye[2] - tgt[2];
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    return new Float32Array([
      xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0,
      -(xx * eye[0] + xz * eye[2]), -(yx * eye[0] + yy * eye[1] + yz * eye[2]), -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1
    ]);
  }
  function project(vp, p) {
    const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
    const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
    const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    return [(x / w * 0.5 + 0.5) * W, (0.5 - y / w * 0.5) * H, w];
  }

  let W = window.innerWidth, H = window.innerHeight, S = 1, H0 = 504, U = 1, R = 700, CIRC = 4400;
  function updateMetrics() {
    W = window.innerWidth; H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(W * dpr));
    canvas.height = Math.max(1, Math.floor(H * dpr));
    // Larger scale so cards appear bold & grand on both phone and desktop
    S = (W / H <= 1.05)
      ? Math.min(0.60 * H / 504, W / 320)
      : Math.min(W / 1080, Math.min(0.62 * H, Math.max(580, 0.34 * W)) / 504);
    H0 = 504 * S; U = Math.max(S, 0.72);
    let total = 0;
    PRINTS.forEach((p) => { p.w = p.baseW * S; p.h = p.baseH * S; p.gapPx = p.gap * S; p.railPos = total + p.w * 0.5; total += p.w + p.gapPx; });
    CIRC = Math.max(total, 2 * Math.PI * 440 * S);
    R = CIRC / (2 * Math.PI);
  }
  window.addEventListener("resize", updateMetrics);
  updateMetrics();

  function posToPixels(pos) {
    const n = PRINTS.length, wr = ((pos % n) + n) % n, i0 = Math.floor(wr), i1 = (i0 + 1) % n;
    let d = PRINTS[i1].railPos - PRINTS[i0].railPos; if (d < 0) d += CIRC;
    return PRINTS[i0].railPos + d * (wr - i0);
  }

  // Ring fixed level (no pitch tilt); starts on Plate 01 (DEAR ZINDAGI)
  let ringTarget = 0, ringGoal = 0, ringPos = 0, ringVel = 0;
  let openP = 0, openTarget = 0, openedIndex = -1;
  let isDragging = false, dragMoved = false, startX = 0, startY = 0, startPos = 0, dragVel = 0;
  let wheelIdle = null, prevPx = posToPixels(0), prevVelPx = 0, lastVp = null, lastCurv = 0;
  let darkVal = 1, darkTarget = 1;

  window.setRingDark = (isDark) => { darkTarget = isDark ? 1 : 0; };

  function wrapDelta(from, to) {
    const n = PRINTS.length; let d = (to - from) % n;
    if (d > n / 2) d -= n; if (d < -n / 2) d += n;
    return d;
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (canvas.classList.contains("hidden")) return;
    isDragging = true; dragMoved = false; startX = e.clientX; startY = e.clientY;
    startPos = ringTarget; dragVel = 0;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    // Generous 18px tap tolerance so mobile taps always open reliably
    if (Math.hypot(dx, dy) > 18) { dragMoved = true; canvas.classList.add("is-dragging"); }
    if (!dragMoved || openedIndex >= 0) return;
    const stepPx = (PRINTS[0].w + PRINTS[0].gapPx) || 260;
    const nt = startPos - dx / stepPx;
    dragVel = (nt - ringTarget) * 30;
    ringTarget = ringGoal = nt;
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!isDragging) return;
    isDragging = false; canvas.classList.remove("is-dragging");
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (!dragMoved) { handleTap(e.clientX, e.clientY); return; }
    if (openedIndex < 0) ringTarget = Math.abs(dragVel) > 0.4 ? Math.round(ringTarget + dragVel * 0.12) : Math.round(ringTarget);
  });

  canvas.addEventListener("wheel", (e) => {
    if (canvas.classList.contains("hidden") || e.ctrlKey || openedIndex >= 0) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    ringTarget += (d * 0.65) / ((PRINTS[0].w + PRINTS[0].gapPx) || 260);
    clearTimeout(wheelIdle);
    wheelIdle = setTimeout(() => { ringTarget = Math.round(ringTarget); }, 160);
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (canvas.classList.contains("hidden")) return;
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    if (openedIndex >= 0) {
      if (e.key === "Escape") closeCard();
      return;
    }
    if (e.key === "ArrowRight") ringTarget = Math.round(ringTarget) + 1;
    if (e.key === "ArrowLeft") ringTarget = Math.round(ringTarget) - 1;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openFrontCard();
    }
  });

  function openFrontCard() {
    const frontIdx = ((Math.round(ringPos) % PRINTS.length) + PRINTS.length) % PRINTS.length;
    openCard(frontIdx);
  }

  function handleTap(cx, cy) {
    if (openedIndex >= 0 || !lastVp) return;
    let best = -1, bestD = 1e9;
    const curPx = posToPixels(ringPos);
    PRINTS.forEach((p, idx) => {
      let off = p.railPos - curPx; while (off > CIRC / 2) off -= CIRC; while (off < -CIRC / 2) off += CIRC;
      const a = off * lastCurv; if (Math.cos(a) < 0.2) return;
      const sw = p.w * p.scale, sh = p.h * p.scale;
      const c0 = [Math.sin(a) / lastCurv, 0, R - 2 * Math.sin(a / 2) ** 2 / lastCurv];
      const t = [Math.cos(a), 0, -Math.sin(a)];
      const tl = project(lastVp, [c0[0] - t[0] * sw * 0.5, 0, c0[2] - t[2] * sw * 0.5]);
      const br = project(lastVp, [c0[0] + t[0] * sw * 0.5, -sh, c0[2] + t[2] * sw * 0.5]);
      if (cx >= Math.min(tl[0], br[0]) - 20 && cx <= Math.max(tl[0], br[0]) + 20 &&
          cy >= Math.min(tl[1], br[1]) - 20 && cy <= Math.max(tl[1], br[1]) + 20 && tl[2] < bestD) {
        bestD = tl[2]; best = idx;
      }
    });
    if (best >= 0) openCard(best);
  }

  function openCard(idx) {
    openedIndex = idx;
    ringTarget = ringPos + wrapDelta(ringPos, idx);
    openTarget = 1;
    if (window.onRingCardOpened) window.onRingCardOpened(PRINTS[idx]);
  }
  function closeCard() {
    openedIndex = -1; openTarget = 0;
    if (window.onRingCardClosed) window.onRingCardClosed();
  }

  window.ringApi = { openFrontCard, closeCard, resetMetrics: updateMetrics };

  let lastTime = performance.now();
  const countEl = document.getElementById("ringCount");
  const titleEl = document.getElementById("ringTitle");
  const openBtnText = document.getElementById("openBtnText");

  function frame(now) {
    requestAnimationFrame(frame);
    if (canvas.classList.contains("hidden")) { lastTime = now; return; }

    darkVal += (darkTarget - darkVal) * 0.1;
    const rawDt = Math.min(1 / 30, Math.max(1 / 240, (now - lastTime) * 0.001));
    lastTime = now;
    const dt = rawDt / 2;

    for (let s = 0; s < 2; s++) {
      ringGoal += (ringTarget - ringGoal) * (1 - Math.exp(-(isDragging ? 35 : 5) * dt));
      const k = isDragging ? 140 : 30, wR = Math.sqrt(k);
      ringVel += (k * (ringGoal - ringPos) - 2 * wR * ringVel) * dt;
      ringPos += ringVel * dt;

      openP += (openTarget - openP) * (1 - Math.exp(-(openTarget > 0.5 ? 2.4 : 2.1) * dt));

      const curPx = posToPixels(ringPos);
      let dPx = curPx - prevPx; if (dPx > CIRC / 2) dPx -= CIRC; if (dPx < -CIRC / 2) dPx += CIRC;
      const velPx = dPx / dt, acc = Math.max(-30000, Math.min(30000, (velPx - prevVelPx) / dt));
      prevPx = curPx; prevVelPx = velPx;
      const spin = velPx / R;

      PRINTS.forEach((p, idx) => {
        const w = 2 * Math.PI * Math.sqrt(H0 / p.h);
        p.swayV += (0.85 * acc - w * w * p.sway - 0.68 * w * p.swayV) * dt;
        p.sway = Math.max(-0.6 * p.h, Math.min(0.6 * p.h, p.sway + p.swayV * dt));
        p.flareV += (spin * spin * R - w * w * p.flare - 1.4 * w * p.flareV) * dt;
        p.flare = Math.max(0, Math.min(0.8 * p.h, p.flare + p.flareV * dt));
        p.roll += ((openedIndex >= 0 && idx !== openedIndex ? 1 : 0) - p.roll) * (1 - Math.exp(-4 * dt));
      });
    }

    const frontIdx = ((Math.round(ringPos) % PRINTS.length) + PRINTS.length) % PRINTS.length;
    if (countEl) countEl.textContent = `0${(frontIdx % 5) + 1} / 05`;
    if (titleEl) titleEl.textContent = PRINTS[frontIdx].title;
    if (openBtnText) openBtnText.textContent = `OPEN ${PRINTS[frontIdx].title}`;

    // Fixed level camera in one steady place
    const flat = openP * openP, curvature = (1 - flat) / R; lastCurv = curvature;
    const fov = Math.PI / 6;
    const D = (H / 2) / Math.tan(fov / 2), op = openedIndex >= 0 ? PRINTS[openedIndex] : PRINTS[frontIdx];
    const isNarrow = W <= 820 || W / H <= 1.05;
    const tZoom = isNarrow ? Math.min((0.26 * H) / op.h, (0.72 * W) / op.w) : Math.max(1, Math.min((0.68 * H) / op.h, (0.38 * W) / op.w));
    const zoom = 1 + (tZoom - 1) * openP;
    const baseLift = -H0 * 0.56;
    const openTop = isNarrow ? 68 : (H / 2 - zoom * (op.h * 0.5 + 8 * U));
    const lift = baseLift + (((openTop - H / 2) / zoom) - baseLift) * openP;
    const pan = (isNarrow ? 0 : (W / 2 - 0.25 * W) / zoom) * openP;
    const dist = (R + D) + ((R + D / zoom) - (R + D)) * openP;

    const eye = [pan, lift, dist];
    const vp = mulMat4(perspective(fov, W / H, 20, 16000, (2 * 0.055 * H0 * (1 - openP)) / H), lookAt(eye, [pan, lift, 0]));
    lastVp = vp;

    const bgR = 0.973 + (0.075 - 0.973) * darkVal;
    const bgG = 0.953 + (0.031 - 0.953) * darkVal;
    const bgB = 0.937 + (0.086 - 0.937) * darkVal;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(bgR, bgG, bgB, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);

    const curPx = posToPixels(ringPos);
    gl.useProgram(pPrint); gl.bindVertexArray(vaoPrint);
    gl.uniformMatrix4fv(gl.getUniformLocation(pPrint, "uViewProj"), false, vp);
    gl.uniform1f(gl.getUniformLocation(pPrint, "uCurvature"), curvature);
    gl.uniform1f(gl.getUniformLocation(pPrint, "uRadius"), R);
    gl.uniform3fv(gl.getUniformLocation(pPrint, "uEyePos"), eye);
    gl.uniform3f(gl.getUniformLocation(pPrint, "uPageCol"), bgR, bgG, bgB);
    gl.uniform1f(gl.getUniformLocation(pPrint, "uDark"), darkVal);
    gl.uniform1i(gl.getUniformLocation(pPrint, "uTex"), 0);

    PRINTS.forEach((p) => {
      if (p.roll >= 0.992) return;
      let off = p.railPos - curPx; while (off > CIRC / 2) off -= CIRC; while (off < -CIRC / 2) off += CIRC;

      // Front card grows large (1.24x), side/back cards stay smaller (0.68x)
      const angle = off * curvature;
      const frontness = Math.pow(Math.max(0, Math.cos(angle)), 5.0);
      const ringScale = 0.68 + 0.56 * frontness;
      p.scale = ringScale + (1.0 - ringScale) * openP;
      p.focus = (0.72 + 0.28 * frontness) + (1.0 - (0.72 + 0.28 * frontness)) * openP;

      const sw = p.w * p.scale, sh = p.h * p.scale;
      const dSway = 0.2 * sh * Math.tanh(p.sway / (0.2 * sh));
      const dFlare = 0.34 * sh * Math.tanh(p.flare / (0.34 * sh));

      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.texture);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uCenterOffset"), off);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uWidth"), sw);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uHeight"), sh);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uSway"), dSway);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uFlare"), dFlare);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uHemLift"), ((dSway * dSway + dFlare * dFlare) / (2 * sh)) * 0.7);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uRoll"), p.roll);
      gl.uniform1f(gl.getUniformLocation(pPrint, "uFocus"), p.focus);
      gl.drawElements(gl.TRIANGLES, idxs.length, gl.UNSIGNED_SHORT, 0);
    });

    gl.useProgram(pDot); gl.bindVertexArray(vaoDot);
    gl.uniformMatrix4fv(gl.getUniformLocation(pDot, "uViewProj"), false, vp);
    gl.uniform1f(gl.getUniformLocation(pDot, "uCurvature"), curvature);
    gl.uniform1f(gl.getUniformLocation(pDot, "uRadius"), R);
    gl.uniform1f(gl.getUniformLocation(pDot, "uSize"), 6.6 * U);
    gl.uniform1f(gl.getUniformLocation(pDot, "uYOffset"), 12.5 * U);
    gl.uniform1f(gl.getUniformLocation(pDot, "uZPush"), 0.0);
    gl.uniform3f(gl.getUniformLocation(pDot, "uColor"), 0.78 - 0.34 * darkVal, 0.70 - 0.42 * darkVal, 0.76 - 0.32 * darkVal);

    const totalDots = Math.round(CIRC / (18 * U));
    for (let i = 0; i < totalDots; i++) {
      let x = (i / totalDots) * CIRC - curPx; while (x > CIRC / 2) x -= CIRC; while (x < -CIRC / 2) x += CIRC;
      gl.uniform1f(gl.getUniformLocation(pDot, "uX"), x);
      gl.drawArrays(gl.TRIANGLE_FAN, 0, 12);
    }

    if (openP < 0.8) {
      gl.bindVertexArray(vaoSq);
      gl.uniform1f(gl.getUniformLocation(pDot, "uX"), 0.0);
      gl.uniform1f(gl.getUniformLocation(pDot, "uSize"), 16 * U);
      gl.uniform1f(gl.getUniformLocation(pDot, "uZPush"), 1.5);
      gl.uniform3f(gl.getUniformLocation(pDot, "uColor"), 0.21 + 0.76 * darkVal, 0.06 + 0.88 * darkVal, 0.21 + 0.75 * darkVal);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.uniform1f(gl.getUniformLocation(pDot, "uSize"), 9 * U);
      gl.uniform1f(gl.getUniformLocation(pDot, "uZPush"), 2.5);
      gl.uniform3f(gl.getUniformLocation(pDot, "uColor"), bgR, bgG, bgB);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  requestAnimationFrame(frame);
})();
