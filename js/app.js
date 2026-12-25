(function () {
  const nav = document.getElementById("mainNav");
  if (nav) setTimeout(() => nav.classList.add("is-visible"), 70);

  const senderEl = document.getElementById("senderNameText");
  if (senderEl) senderEl.textContent = NEW_YEAR_CONFIG.senderName;

  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  document.querySelectorAll(".scramble").forEach((el) => {
    const target = el.dataset.text || el.textContent;
    const startAt = performance.now() + 130 + Number(el.dataset.delay || 0);
    function tick(now) {
      if (now < startAt) { requestAnimationFrame(tick); return; }
      const resolved = Math.floor((now - startAt) / 28);
      el.innerHTML = "";
      target.split("").forEach((ch, i) => {
        if (i < resolved || ch === " ") el.appendChild(document.createTextNode(ch));
        else {
          const s = document.createElement("span");
          s.style.opacity = "0.4";
          s.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          el.appendChild(s);
        }
      });
      if (resolved < target.length) requestAnimationFrame(tick);
      else el.textContent = target;
    }
    requestAnimationFrame(tick);
  });

  // Liquid Drop Theme Flood (Nocturne <-> Ivory)
  const themeBtn = document.getElementById("themeToggleBtn");
  const liquidDrop = document.getElementById("liquidDrop");
  let isDark = true;
  let themeBusy = false;

  if (themeBtn && liquidDrop) {
    themeBtn.addEventListener("click", () => {
      if (themeBusy) return;
      themeBusy = true;
      const rect = themeBtn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      isDark = !isDark;
      themeBtn.textContent = isDark ? "IVORY" : "NOCTURNE";
      liquidDrop.style.background = isDark ? "#130816" : "#f8f3ef";
      liquidDrop.style.transition = "none";
      liquidDrop.style.clipPath = `circle(0px at ${cx}px ${cy}px)`;
      liquidDrop.offsetHeight;
      liquidDrop.style.transition = "clip-path 0.95s cubic-bezier(0.65, 0.04, 0.4, 1)";
      liquidDrop.style.clipPath = `circle(160vmax at ${cx}px ${cy}px)`;

      setTimeout(() => {
        document.documentElement.setAttribute("data-theme", isDark ? "nocturne" : "ivory");
        if (window.setFibreDark) window.setFibreDark(isDark);
        if (window.setRingDark) window.setRingDark(isDark);
        liquidDrop.style.transition = "none";
        liquidDrop.style.clipPath = `circle(0px at ${cx}px ${cy}px)`;
        themeBusy = false;
      }, 850);
    });
  }

  const state = {
    name: "Mere Khaas Dost",
    mood: "heartbreak",
    moodLabel: "DEAR ZINDAGI",
    fortune: "2027 mein sukoon aur barkat tumhara intezaar kar rahi hai.",
    gameScore: 0
  };

  const MOOD_DATA = {
    heartbreak: {
      num: "NO 01 / 05",
      title: "DEAR ZINDAGI",
      sher1: "جو گزاری نہ جا سکی ہم سے\nہم نے وہ زندگی گزاری ہے",
      poet1: "JAUN ELIA",
      sher2: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet2: "FAIZ AHMAD FAIZ",
      msg: "Dear Zindagi, 2026 aasan nahi tha. Kuch log chhoot gaye, kuch khwab adhoore rahe, par tune har mod par humein thoda aur mazboot banaya. Shukriya har us pal ke liye jisne jeena sikhaya.",
      releaseLabel: "2026 ki Zindagi ke naam apni ek line likho:",
      isJoy: false
    },
    debt: {
      num: "NO 02 / 05",
      title: "WEIGHT",
      sher1: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet1: "FAIZ AHMAD FAIZ",
      sher2: "تو شاہیں ہے، پرواز ہے کام تیرا\nترے سامنے آسماں اور بھی ہیں",
      poet2: "ALLAMA IQBAL",
      msg: "Karz, zimmedariyon aur halaat ki sakhti ne tumhe bahut thakaya hoga, par tumhari himmat abhi zinda hai. Dua hai 2027 tumhara bojh halka kare aur aasani ke naye darwaze khole.",
      releaseLabel: "Apni koi fikr ya bojh yahan chhod do:",
      isJoy: false
    },
    mixed: {
      num: "NO 03 / 05",
      title: "EQUINOX",
      sher1: "خوش رہے تُو کہ زندگی اپنی\nعمر بھر کی امیدواری ہے",
      poet1: "JAUN ELIA",
      sher2: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet2: "FAIZ AHMAD FAIZ",
      msg: "Kabhi hasi, kabhi aansu — par tumne haar nahi maani, yahi sabse badi jeet hai. Naya saal 2027 tumhare liye sukoon aur khushiyon ka paigham la raha hai.",
      releaseLabel: "Guzre saal ki koi bojhal yaad yahan chhod do:",
      isJoy: false
    },
    love: {
      num: "NO 04 / 05",
      title: "DEVOTION",
      sher1: "دیکھیے پاتے ہیں عشاق بتوں سے کیا فیض\nاک برہمن نے کہا ہے کہ یہ سال اچھا ہے",
      poet1: "MIRZA GHALIB",
      sher2: "ستاروں سے آگے جہاں اور بھی ہیں\nابھی عشق کے امتحاں اور بھی ہیں",
      poet2: "ALLAMA IQBAL",
      msg: "Dil se khushi hui yeh jaankar ki 2026 tumhe pyaare rishte aur sukoon dekar gaya. Dua hai 2027 mein yeh apnapan aur mohabbat aur bhi gehri ho jaye.",
      releaseLabel: "2026 ki apni sabse pyaari yaad yahan darj karo:",
      isJoy: true
    },
    blessing: {
      num: "NO 05 / 05",
      title: "GRACE",
      sher1: "دیکھیے پاتے ہیں عشاق بتوں سے کیا فیض\nاک برہمن نے کہا ہے کہ یہ سال اچھا ہے",
      poet1: "MIRZA GHALIB",
      sher2: "تو شاہیں ہے، پرواز ہے کام تیرا\nترے سامنے آسماں اور بھی ہیں",
      poet2: "ALLAMA IQBAL",
      msg: "Bahut badhiya! 2026 tumhare liye barkat aur khushiyon ka saal raha. Dua hai 2027 tumhari kamyabi ko dugna aur dil ko hamesha mutmaeen rakhe.",
      releaseLabel: "Shukriya ya 2026 ki ek khushi yahan likho:",
      isJoy: true
    }
  };

  const FORTUNES = [
    "2027 mein tumhare ruke hue saare kaam aasani se poore honge.",
    "Ek aisa khoobsurat safar milega jo dil ko sukoon dega.",
    "Rizq, sehat aur izzat mein bepanah barkat aane wali hai.",
    "Kisi apne se woh khushkhabri milegi jiska kab se intezaar tha.",
    "Mushkilon ke baadal chhatenge aur naya ujala shuru hoga."
  ];

  const fibreCanvas = document.getElementById("fibreCanvas");
  const ringCanvas = document.getElementById("ringCanvas");
  const ringHud = document.getElementById("ringHud");

  function setStepNav(step) {
    document.querySelectorAll(".nav-steps span").forEach((el) => {
      el.classList.toggle("is-active", Number(el.dataset.step) === step);
    });
  }

  const visitorInput = document.getElementById("visitorName");
  function openForVisitor(rawName) {
    const clean = (rawName || "").trim().replace(/\s+/g, " ") || "Mere Khaas Dost";
    state.name = clean;
    document.getElementById("heroAsk").classList.add("hidden");
    const checking = document.getElementById("heroChecking");
    checking.classList.remove("hidden");
    document.getElementById("checkingLabel").textContent = `Preparing edition for ${clean}`;
    if (window.triggerFibrePulse) window.triggerFibrePulse();

    setTimeout(() => {
      checking.classList.add("hidden");
      document.getElementById("heroWelcome").classList.remove("hidden");
      document.getElementById("welcomeVisitorName").textContent = clean;
      const lower = clean.toLowerCase();
      if (NEW_YEAR_CONFIG.secretVipNotes[lower]) {
        document.getElementById("secretVipText").textContent = NEW_YEAR_CONFIG.secretVipNotes[lower];
        document.getElementById("secretVipBox").classList.remove("hidden");
      }
      if (window.triggerFibrePulse) window.triggerFibrePulse();
    }, 1450);
  }

  document.getElementById("openSurpriseBtn").addEventListener("click", () => {
    if (!visitorInput.value.trim()) { visitorInput.focus(); return; }
    openForVisitor(visitorInput.value);
  });
  visitorInput.addEventListener("keydown", (e) => { if (e.key === "Enter") document.getElementById("openSurpriseBtn").click(); });
  document.getElementById("quickSkipBtn").addEventListener("click", () => openForVisitor("Mere Khaas Dost"));

  function enterRing() {
    document.getElementById("stage1").classList.add("hidden");
    document.getElementById("stage4").classList.add("hidden");
    fibreCanvas.classList.add("hidden");
    ringCanvas.classList.remove("hidden");
    ringHud.classList.remove("hidden");
    setStepNav(2);
    if (window.ringApi) window.ringApi.resetMetrics();
    ringCanvas.focus();
  }
  document.getElementById("toStage2Btn").addEventListener("click", enterRing);
  document.getElementById("backFromDashBtn").addEventListener("click", enterRing);

  const openFrontBtn = document.getElementById("openFrontPlateBtn");
  if (openFrontBtn) {
    openFrontBtn.addEventListener("click", () => {
      if (window.ringApi) window.ringApi.openFrontCard();
    });
  }

  let filmAnimId = null;
  function startAmbientFilm() {
    const c = document.getElementById("ambientFilmCanvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    const orbs = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: 16 + (i % 5) * 14, vx: (Math.random() - 0.5) * 0.0015, vy: -0.001 - Math.random() * 0.0015
    }));
    function draw() {
      c.width = c.clientWidth || 400; c.height = c.clientHeight || 200;
      const g = ctx.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, "#1c0b1e"); g.addColorStop(1, "#0f0710");
      ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
      orbs.forEach((o) => {
        o.x = (o.x + o.vx + 1) % 1;
        o.y = (o.y + o.vy + 1) % 1;
        const rg = ctx.createRadialGradient(o.x * c.width, o.y * c.height, 0, o.x * c.width, o.y * c.height, o.r);
        rg.addColorStop(0, "rgba(247, 230, 196, 0.32)");
        rg.addColorStop(1, "rgba(231, 189, 100, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(o.x * c.width, o.y * c.height, o.r, 0, Math.PI * 2); ctx.fill();
      });
      filmAnimId = requestAnimationFrame(draw);
    }
    cancelAnimationFrame(filmAnimId);
    draw();
  }

  window.onRingCardOpened = function (print) {
    const mood = print.moodId;
    const data = MOOD_DATA[mood];
    state.mood = mood;
    state.moodLabel = print.title;

    ringHud.classList.add("hidden");
    setStepNav(3);

    document.getElementById("stage3Index").textContent = data.num;
    document.getElementById("stage3Title").textContent = data.title;
    document.getElementById("filmLabel").textContent = `PLATE ${print.num} · ${print.title}`;
    document.getElementById("shayariCouplet1").textContent = data.sher1;
    document.getElementById("shayariPoet1").textContent = data.poet1;
    document.getElementById("shayariCouplet2").textContent = data.sher2;
    document.getElementById("shayariPoet2").textContent = data.poet2;
    document.getElementById("hopeOrJoyMsg").textContent = data.msg;
    document.getElementById("releaseLabel").textContent = data.releaseLabel;
    document.getElementById("releaseConfirm").classList.add("hidden");
    document.getElementById("burdenInput").value = "";

    const stage3 = document.getElementById("stage3");
    const videoEl = document.getElementById("reelVideo");
    const filmCanvas = document.getElementById("ambientFilmCanvas");
    const soundBtn = document.getElementById("soundToggleBtn");
    const src = (NEW_YEAR_CONFIG.reels && NEW_YEAR_CONFIG.reels[mood]) || "";

    videoEl.pause();
    videoEl.removeAttribute("src");
    videoEl.load();
    soundBtn.classList.add("hidden");

    setTimeout(() => {
      stage3.classList.remove("hidden");
      if (src) {
        cancelAnimationFrame(filmAnimId);
        filmCanvas.classList.add("hidden");
        videoEl.classList.remove("hidden");
        soundBtn.classList.remove("hidden");
        videoEl.src = src;
        videoEl.muted = false;
        soundBtn.textContent = "MUTE";

        videoEl.onerror = () => {
          videoEl.classList.add("hidden");
          soundBtn.classList.add("hidden");
          filmCanvas.classList.remove("hidden");
          startAmbientFilm();
        };

        videoEl.play().catch(() => {
          videoEl.muted = true;
          soundBtn.textContent = "TAP FOR SOUND";
          videoEl.play().catch(() => {});
        });

        soundBtn.onclick = () => {
          videoEl.muted = !videoEl.muted;
          soundBtn.textContent = videoEl.muted ? "TAP FOR SOUND" : "MUTE";
        };
      } else {
        videoEl.classList.add("hidden");
        filmCanvas.classList.remove("hidden");
        startAmbientFilm();
      }
    }, 350);
  };

  window.onRingCardClosed = function () {
    cancelAnimationFrame(filmAnimId);
    const videoEl = document.getElementById("reelVideo");
    videoEl.pause();
    document.getElementById("stage3").classList.add("hidden");
    ringHud.classList.remove("hidden");
    setStepNav(2);
  };

  const backTop = document.getElementById("backToRingTopBtn");
  if (backTop) backTop.addEventListener("click", () => { if (window.ringApi) window.ringApi.closeCard(); });

  const backBottom = document.getElementById("backToRingBtn");
  if (backBottom) backBottom.addEventListener("click", () => { if (window.ringApi) window.ringApi.closeCard(); });

  document.getElementById("releaseBurdenBtn").addEventListener("click", () => {
    const val = document.getElementById("burdenInput").value.trim();
    if (!val) return;
    document.getElementById("burdenInput").value = "";
    const confirm = document.getElementById("releaseConfirm");
    confirm.textContent = MOOD_DATA[state.mood].isJoy
      ? "Preserved in this year's archive."
      : "Sealed in 2026. Leave that weight behind.";
    confirm.classList.remove("hidden");
  });

  document.getElementById("toStage4Btn").addEventListener("click", () => {
    cancelAnimationFrame(filmAnimId);
    document.getElementById("reelVideo").pause();
    document.getElementById("stage3").classList.add("hidden");
    ringCanvas.classList.add("hidden");
    ringHud.classList.add("hidden");

    fibreCanvas.classList.remove("hidden");
    if (window.setFibreStageTau) window.setFibreStageTau(20.0);
    if (window.triggerFibrePulse) window.triggerFibrePulse();

    document.getElementById("dashVisitorName").textContent = state.name;
    document.getElementById("dashMoodBadge").textContent = state.moodLabel;
    document.getElementById("sumName").textContent = state.name;
    document.getElementById("sumSher").textContent = MOOD_DATA[state.mood].sher1;
    document.getElementById("sumSender").textContent = NEW_YEAR_CONFIG.senderName;

    document.getElementById("stage4").classList.remove("hidden");
    setStepNav(4);

    const card = document.getElementById("dashboardCard");
    card.classList.remove("is-risen");
    requestAnimationFrame(() => setTimeout(() => card.classList.add("is-risen"), 120));
  });

  document.querySelectorAll(".aside-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".aside-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".atelier-pane").forEach((p) => p.classList.add("hidden"));
      document.getElementById(`pane-${tab.dataset.tab}`).classList.remove("hidden");
    });
  });

  document.getElementById("drawFortuneBtn").addEventListener("click", () => {
    const pick = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
    state.fortune = pick;
    const box = document.getElementById("fortuneResult");
    box.innerHTML = "";
    const p = document.createElement("p");
    p.textContent = pick;
    box.appendChild(p);
    if (window.triggerFibrePulse) window.triggerFibrePulse();
  });

  let gameLoop = null, gameTimerInt = null;
  document.getElementById("startGameBtn").addEventListener("click", () => {
    const c = document.getElementById("lightGameCanvas");
    const ctx = c.getContext("2d");
    const overlay = document.getElementById("gameOverlay");
    overlay.classList.add("hidden");
    c.width = c.clientWidth || 600;
    c.height = c.clientHeight || 250;

    let timeLeft = 20, score = 0;
    document.getElementById("gameTimer").textContent = timeLeft;
    document.getElementById("gameScore").textContent = score;
    const motes = [];
    let spawnClock = 0;

    function tapAt(clientX, clientY) {
      const rect = c.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * c.width;
      const y = ((clientY - rect.top) / rect.height) * c.height;
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        if (Math.hypot(x - m.x, y - m.y) <= m.r + 18) {
          score = Math.max(0, score + (m.gold ? 10 : -5));
          document.getElementById("gameScore").textContent = score;
          motes.splice(i, 1);
          if (m.gold && window.triggerFibrePulse) window.triggerFibrePulse();
          break;
        }
      }
    }
    c.onpointerdown = (e) => tapAt(e.clientX, e.clientY);

    function step() {
      ctx.fillStyle = "#170a18";
      ctx.fillRect(0, 0, c.width, c.height);
      spawnClock++;
      if (spawnClock % 24 === 0) {
        motes.push({
          x: 28 + Math.random() * (c.width - 56),
          y: -16,
          r: 12 + Math.random() * 6,
          vy: 1.6 + Math.random() * 1.5,
          gold: Math.random() > 0.28
        });
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        m.y += m.vy;
        if (m.y > c.height + 24) { motes.splice(i, 1); continue; }
        if (m.gold) {
          const rg = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, m.r * 1.8);
          rg.addColorStop(0, "#f7e6c4");
          rg.addColorStop(0.5, "rgba(231, 189, 100, 0.55)");
          rg.addColorStop(1, "rgba(231, 189, 100, 0)");
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 1.8, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = "rgba(167, 138, 166, 0.55)";
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.stroke();
        }
      }
      gameLoop = requestAnimationFrame(step);
    }
    cancelAnimationFrame(gameLoop);
    clearInterval(gameTimerInt);
    step();

    gameTimerInt = setInterval(() => {
      timeLeft--;
      document.getElementById("gameTimer").textContent = timeLeft;
      if (timeLeft <= 0) {
        clearInterval(gameTimerInt);
        cancelAnimationFrame(gameLoop);
        state.gameScore = score;
        document.getElementById("gameResultText").textContent = `Study complete · ${score} points gathered for 2027.`;
        overlay.classList.remove("hidden");
      }
    }, 1000);
  });

  document.getElementById("sendLanternBtn").addEventListener("click", () => {
    const input = document.getElementById("wishInput");
    const wish = input.value.trim();
    if (!wish) return;
    input.value = "";
    const el = document.createElement("div");
    el.className = "vow-thread";
    el.textContent = wish;
    el.style.left = `${8 + Math.random() * 62}%`;
    document.getElementById("lanternSky").appendChild(el);
    if (window.triggerFibrePulse) window.triggerFibrePulse();
    setTimeout(() => el.remove(), 6600);
  });

  document.getElementById("downloadCardBtn").addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    const ctx = c.getContext("2d");

    ctx.fillStyle = isDark ? "#130816" : "#f8f3ef";
    ctx.fillRect(0, 0, 1080, 1350);

    const ink = isDark ? "#f7f1f6" : "#361035";
    const gold = isDark ? "#e7bd64" : "#b68036";

    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 64, 952, 1222);

    ctx.textAlign = "center";
    ctx.fillStyle = gold;
    ctx.font = "600 22px Geist, sans-serif";
    ctx.fillText("EDITION MMXXVII · ARCHIVE PRINT", 540, 170);

    ctx.fillStyle = ink;
    ctx.font = "400 58px Geist, sans-serif";
    ctx.fillText(state.name, 540, 300);

    ctx.font = "400 38px 'Noto Nastaliq Urdu', serif";
    MOOD_DATA[state.mood].sher1.split("\n").forEach((line, idx) => {
      ctx.fillText(line, 540, 520 + idx * 98);
    });

    ctx.fillStyle = gold;
    ctx.font = "500 24px Geist, sans-serif";
    ctx.fillText(state.fortune, 540, 890);

    ctx.fillStyle = ink;
    ctx.font = "600 24px Geist, sans-serif";
    ctx.fillText(`— ${NEW_YEAR_CONFIG.senderName}`, 540, 1170);

    const a = document.createElement("a");
    a.download = `MMXXVII-${state.name}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  });

  document.getElementById("whatsappReplyBtn").addEventListener("click", () => {
    const msg = `Happy New Year 2027. Opened my edition (${state.name}) — ${state.moodLabel}. ${state.fortune}`;
    const num = (NEW_YEAR_CONFIG.whatsappNumber || "").replace(/\D/g, "");
    window.open(num ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  });
})();
