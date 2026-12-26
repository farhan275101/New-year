(function () {
  const canvas = document.getElementById("fibreCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PETAL_COLORS = ["#ffdbe3", "#f2a8b8", "#ffeef3", "#f8e3c4"];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  const petals = Array.from({ length: 28 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    w: 7 + Math.random() * 8,
    h: 4.5 + Math.random() * 4.5,
    vy: 0.45 + Math.random() * 0.75,
    vx: -0.25 + Math.random() * 0.5,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.028,
    sway: Math.random() * Math.PI * 2,
    color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
    alpha: 0.55 + Math.random() * 0.35
  }));

  const bursts = [];

  window.triggerFibrePulse = function () {
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.48;
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.2;
      bursts.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.6,
        r: 2 + Math.random() * 3.5,
        alpha: 0.9,
        color: i % 2 === 0 ? "#d97c8f" : "#c79a63"
      });
    }
  };
  window.setFibreStageTau = function () {};
  window.setFibreDark = function () {};

  function render() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    ctx.clearRect(0, 0, W, H);

    // Floating blush & pearl petals
    for (const p of petals) {
      if (!reducedMotion) {
        p.sway += 0.022;
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.sway) * 0.42;
        p.rot += p.vr;

        if (p.y > H + 24) {
          p.y = -24;
          p.x = Math.random() * W;
        }
        if (p.x > W + 24) p.x = -24;
        if (p.x < -24) p.x = W + 24;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.55 + 0.45 * Math.cos(p.sway));
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.w, p.h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft burst particles on action
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.03;
      b.alpha -= 0.016;
      if (b.alpha <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.fillStyle = b.color;
      ctx.globalAlpha = b.alpha;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (!reducedMotion) requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
