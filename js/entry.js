const nameInput = document.getElementById("visitorNameInput");
const askStage = document.getElementById("ask-stage");
const checkStage = document.getElementById("check-stage");
const welcomeStage = document.getElementById("welcome-stage");
const checkText = document.getElementById("checkText");

// Magic Glow + Sparkles jab koi naam type kare
nameInput.addEventListener("input", () => {
  if (nameInput.value.trim().length > 0) {
    nameInput.classList.add("typing-glow");
    spawnMiniSparkle();
  } else {
    nameInput.classList.remove("typing-glow");
  }
});

// Enter key se bhi khul jaye
nameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") startVipCheck();
});

function startVipCheck() {
  const rawName = nameInput.value.trim();
  if (!rawName) {
    alert("Pehle apna pyaara sa naam toh likho ✨");
    nameInput.focus();
    return;
  }

  const cleanName = rawName.replace(/\s+/g, " ");

  // Stage 1 chhupao, Stage 2 (VIP Check Drama) dikhao
  askStage.classList.add("hidden");
  checkStage.classList.remove("hidden");
  checkText.textContent = `Searching my heart for ${cleanName}...`;

  // 1.3 second baad confirm message
  setTimeout(() => {
    checkText.textContent = "✨ Confirmed: Bahut Khaas Ho Tum! ✨";
    checkText.style.color = "#86efac";
  }, 1300);

  // 2.4 second baad Welcome Screen + Fireworks
  setTimeout(() => {
    checkStage.classList.add("hidden");
    welcomeStage.classList.remove("hidden");

    document.getElementById("welcomeName").textContent = cleanName;
    document.getElementById("senderNameDisplay").textContent = PROJECT_CONFIG.senderName;

    // Secret VIP list check karo
    const lowerName = cleanName.toLowerCase();
    if (PROJECT_CONFIG.secretVipNotes[lowerName]) {
      document.getElementById("secretNoteText").textContent =
        PROJECT_CONFIG.secretVipNotes[lowerName];
      document.getElementById("secretNoteBox").classList.remove("hidden");
    }

    // Fireworks burst chalao!
    launchFireworks();
  }, 2400);
}

/* --- Background Stars + Typing Sparkles + Fireworks Canvas --- */
const canvas = document.getElementById("magicCanvas");
const ctx = canvas.getContext("2d");

let stars = [];
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// Timtimate Taare
for (let i = 0; i < 75; i++) {
  stars.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.8 + 0.4,
    alpha: Math.random(),
    delta: Math.random() * 0.02 + 0.005
  });
}

function spawnMiniSparkle() {
  const cx = canvas.width / 2 + (Math.random() - 0.5) * 220;
  const cy = canvas.height / 2 + 40;
  for (let i = 0; i < 4; i++) {
    particles.push({
      x: cx,
      y: cy,
      vx: (Math.random() - 0.5) * 3,
      vy: -Math.random() * 2.5 - 0.5,
      r: Math.random() * 2.5 + 1,
      color: "#fde047",
      alpha: 1,
      decay: 0.025
    });
  }
}

function createFirework(x, y) {
  const colors = ["#fde047", "#f472b6", "#60a5fa", "#4ade80", "#fb923c"];
  const color = colors[Math.floor(Math.random() * colors.length)];
  for (let i = 0; i < 45; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4.5 + 1.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: Math.random() * 2.5 + 1.2,
      color,
      alpha: 1,
      decay: 0.014
    });
  }
}

function launchFireworks() {
  createFirework(canvas.width * 0.3, canvas.height * 0.3);
  setTimeout(() => createFirework(canvas.width * 0.7, canvas.height * 0.25), 350);
  setTimeout(() => createFirework(canvas.width * 0.5, canvas.height * 0.2), 700);
}

function animateCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw Stars
  for (const s of stars) {
    s.alpha += s.delta;
    if (s.alpha >= 1 || s.alpha <= 0.1) s.delta *= -1;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
    ctx.fill();
  }

  // Draw Sparkles & Fireworks
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.03; // halka gravity
    p.alpha -= p.decay;

    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.alpha;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  requestAnimationFrame(animateCanvas);
}
animateCanvas();
