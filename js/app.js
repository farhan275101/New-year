(function () {
  const byId = (id) => document.getElementById(id);
  const setText = (id, val) => { const el = byId(id); if (el) el.textContent = val; };
  const show = (id) => { const el = byId(id); if (el) el.classList.remove("hidden"); };
  const hide = (id) => { const el = byId(id); if (el) el.classList.add("hidden"); };

  const nav = byId("mainNav");
  if (nav) setTimeout(() => nav.classList.add("is-visible"), 70);

  const cfg = window.NEW_YEAR_CONFIG || {
    senderName: "Aapka Apna",
    whatsappNumber: "",
    secretVipNotes: {},
    reels: { heartbreak: "videos/plate1.mp4" }
  };

  setText("senderNameText", cfg.senderName || "Aapka Apna");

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
  const themeBtn = byId("themeToggleBtn");
  const liquidDrop = byId("liquidDrop");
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

  const fibreCanvas = byId("fibreCanvas");
  const ringCanvas = byId("ringCanvas");

  function setStepNav(step) {
    document.querySelectorAll(".nav-steps span").forEach((el) => {
      el.classList.toggle("is-active", Number(el.dataset.step) === step);
    });
  }

  const visitorInput = byId("visitorName");
  function openForVisitor(rawName) {
    const clean = (rawName || "").trim().replace(/\s+/g, " ") || "Mere Khaas Dost";
    state.name = clean;
    hide("heroAsk");
    show("heroChecking");
    setText("checkingLabel", `Preparing edition for ${clean}`);
    if (window.triggerFibrePulse) window.triggerFibrePulse();

    setTimeout(() => {
      hide("heroChecking");
      show("heroWelcome");
      setText("welcomeVisitorName", clean);
      const lower = clean.toLowerCase();
      if (cfg.secretVipNotes && cfg.secretVipNotes[lower]) {
        setText("secretVipText", cfg.secretVipNotes[lower]);
        show("secretVipBox");
      }
      if (window.triggerFibrePulse) window.triggerFibrePulse();
    }, 1250);
  }

  const openSurpriseBtn = byId("openSurpriseBtn");
  if (openSurpriseBtn) {
    openSurpriseBtn.addEventListener("click", () => {
      if (!visitorInput || !visitorInput.value.trim()) {
        if (visitorInput) visitorInput.focus();
        return;
      }
      openForVisitor(visitorInput.value);
    });
  }
  if (visitorInput) {
    visitorInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && openSurpriseBtn) openSurpriseBtn.click();
    });
  }
  const quickSkipBtn = byId("quickSkipBtn");
  if (quickSkipBtn) {
    quickSkipBtn.addEventListener("click", () => openForVisitor("Mere Khaas Dost"));
  }

  function enterRing() {
    hide("stage1");
    hide("stage4");
    if (fibreCanvas) fibreCanvas.classList.add("hidden");
    if (ringCanvas) ringCanvas.classList.remove("hidden");
    show("ringHud");
    setStepNav(2);
    if (window.ringApi) window.ringApi.resetMetrics();
    if (ringCanvas) ringCanvas.focus();
  }

  const toStage2Btn = byId("toStage2Btn");
  if (toStage2Btn) toStage2Btn.addEventListener("click", enterRing);

  const backFromDashBtn = byId("backFromDashBtn");
  if (backFromDashBtn) backFromDashBtn.addEventListener("click", enterRing);

  const openFrontBtn = byId("openFrontPlateBtn");
  if (openFrontBtn) {
    openFrontBtn.addEventListener("click", () => {
      if (window.ringApi) window.ringApi.openFrontCard();
    });
  }

  let filmAnimId = null;
  function startAmbientFilm() {
    const c = byId("ambientFilmCanvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    const orbs = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: 16 + (i % 5) * 14, vx: (Math.random() - 0.5) * 0.0015, vy: -0.001 - Math.random() * 0.0015
    }));
    function draw() {
      c.width = c.clientWidth || 400;
      c.height = c.clientHeight || 200;
      const g = ctx.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, "#1c0b1e");
      g.addColorStop(1, "#0f0710");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);
      orbs.forEach((o) => {
        o.x = (o.x + o.vx + 1) % 1;
        o.y = (o.y + o.vy + 1) % 1;
        const rg = ctx.createRadialGradient(o.x * c.width, o.y * c.height, 0, o.x * c.width, o.y * c.height, o.r);
        rg.addColorStop(0, "rgba(247, 230, 196, 0.32)");
        rg.addColorStop(1, "rgba(231, 189, 100, 0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(o.x * c.width, o.y * c.height, o.r, 0, Math.PI * 2);
        ctx.fill();
      });
      filmAnimId = requestAnimationFrame(draw);
    }
    cancelAnimationFrame(filmAnimId);
    draw();
  }

  // Called directly on tap/click of card or button
  window.onRingCardOpened = function (print) {
    const mood = (print && print.moodId) || "heartbreak";
    const data = MOOD_DATA[mood] || MOOD_DATA.heartbreak;
    state.mood = mood;
    state.moodLabel = (print && print.title) || data.title;

    hide("ringHud");
    setStepNav(3);

    setText("stage3Index", data.num);
    setText("stage3Title", data.title);
    setText("filmLabel", `PLATE ${(print && print.num) || "01"} · ${state.moodLabel}`);
    setText("shayariCouplet1", data.sher1);
    setText("shayariPoet1", data.poet1);
    setText("shayariCouplet2", data.sher2);
    setText("shayariPoet2", data.poet2);
    setText("hopeOrJoyMsg", data.msg);
    setText("releaseLabel", data.releaseLabel);
    hide("releaseConfirm");
    const bInput = byId("burdenInput");
    if (bInput) bInput.value = "";

    // Show stage3 immediately inside tap gesture
    show("stage3");

    const videoEl = byId("reelVideo");
    const filmCanvas = byId("ambientFilmCanvas");
    const soundBtn = byId("soundToggleBtn");
    const src = (cfg.reels && cfg.reels[mood]) || "";

    if (videoEl) {
      videoEl.pause();
      if (src) {
        cancelAnimationFrame(filmAnimId);
        if (filmCanvas) filmCanvas.classList.add("hidden");
        videoEl.classList.remove("hidden");
        if (soundBtn) {
          soundBtn.classList.remove("hidden");
          soundBtn.textContent = "MUTE";
        }

        videoEl.src = src;
        videoEl.muted = false;
        videoEl.onerror = () => {
          videoEl.classList.add("hidden");
          if (soundBtn) soundBtn.classList.add("hidden");
          if (filmCanvas) filmCanvas.classList.remove("hidden");
          startAmbientFilm();
        };

        const p = videoEl.play();
        if (p && p.catch) {
          p.catch(() => {
            videoEl.muted = true;
            if (soundBtn) soundBtn.textContent = "TAP FOR SOUND";
            videoEl.play().catch(() => {});
          });
        }

        if (soundBtn) {
          soundBtn.onclick = () => {
            videoEl.muted = !videoEl.muted;
            soundBtn.textContent = videoEl.muted ? "TAP FOR SOUND" : "MUTE";
          };
        }
      } else {
        videoEl.classList.add("hidden");
        if (soundBtn) soundBtn.classList.add("hidden");
        if (filmCanvas) filmCanvas.classList.remove("hidden");
        startAmbientFilm();
      }
    }
  };

  window.onRingCardClosed = function () {
    cancelAnimationFrame(filmAnimId);
    const videoEl = byId("reelVideo");
    if (videoEl) videoEl.pause();
    hide("stage3");
    show("ringHud");
    setStepNav(2);
  };

  const backTop = byId("backToRingTopBtn");
  if (backTop) backTop.addEventListener("click", () => { if (window.ringApi) window.ringApi.closeCard(); });

  const backBottom = byId("backToRingBtn");
  if (backBottom) backBottom.addEventListener("click", () => { if (window.ringApi) window.ringApi.closeCard(); });

  const releaseBtn = byId("releaseBurdenBtn");
  if (releaseBtn) {
    releaseBtn.addEventListener("click", () => {
      const bInput = byId("burdenInput");
      if (!bInput || !bInput.value.trim()) return;
      bInput.value = "";
      setText("releaseConfirm", MOOD_DATA[state.mood].isJoy
        ? "Preserved in this year's archive."
        : "Sealed in 2026. Leave that weight behind.");
      show("releaseConfirm");
    });
  }

  const toStage4Btn = byId("toStage4Btn");
  if (toStage4Btn) {
    toStage4Btn.addEventListener("click", () => {
      cancelAnimationFrame(filmAnimId);
      const videoEl = byId("reelVideo");
      if (videoEl) videoEl.pause();
      hide("stage3");
      if (ringCanvas) ringCanvas.classList.add("hidden");
      hide("ringHud");

      if (fibreCanvas) fibreCanvas.classList.remove("hidden");
      if (window.setFibreStageTau) window.setFibreStageTau(20.0);
      if (window.triggerFibrePulse) window.triggerFibrePulse();

      setText("dashVisitorName", state.name);
      setText("dashMoodBadge", state.moodLabel);
      setText("sumName", state.name);
      setText("sumSher", MOOD_DATA[state.mood].sher1);
      setText("sumSender", cfg.senderName || "Aapka Apna");

      show("stage4");
      setStepNav(4);

      const card = byId("dashboardCard");
      if (card) {
        card.classList.remove("is-risen");
        requestAnimationFrame(() => setTimeout(() => card.classList.add("is-risen"), 120));
      }
    });
  }

  document.querySelectorAll(".aside-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".aside-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".atelier-pane").forEach((p) => p.classList.add("hidden"));
      show(`pane-${tab.dataset.tab}`);
    });
  });

  const drawFortuneBtn = byId("drawFortuneBtn");
  if (drawFortuneBtn) {
    drawFortuneBtn.addEventListener("click", () => {
      const pick = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
      state.fortune = pick;
      const box = byId("fortuneResult");
      if (box) {
        box.innerHTML = "";
        const p = document.createElement("p");
        p.textContent = pick;
        box.appendChild(p);
      }
      if (window.triggerFibrePulse) window.triggerFibrePulse();
    });
  }

  let gameLoop = null, gameTimerInt = null;
  const startGameBtn = byId("startGameBtn");
  if (startGameBtn) {
    startGameBtn.addEventListener("click", () => {
      const c = byId("lightGameCanvas");
      if (!c) return;
      const ctx = c.getContext("2d");
      hide("gameOverlay");
      c.width = c.clientWidth || 600;
      c.height = c.clientHeight || 250;

      let timeLeft = 20, score = 0;
      setText("gameTimer", timeLeft);
      setText("gameScore", score);
      const motes = [];
      let spawnClock = 0;

      c.onpointerdown = (e) => {
        const rect = c.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * c.width;
        const y = ((e.clientY - rect.top) / rect.height) * c.height;
        for (let i = motes.length - 1; i >= 0; i--) {
          const m = motes[i];
          if (Math.hypot(x - m.x, y - m.y) <= m.r + 18) {
            score = Math.max(0, score + (m.gold ? 10 : -5));
            setText("gameScore", score);
            motes.splice(i, 1);
            if (m.gold && window.triggerFibrePulse) window.triggerFibrePulse();
            break;
          }
        }
      };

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
        setText("gameTimer", timeLeft);
        if (timeLeft <= 0) {
          clearInterval(gameTimerInt);
          cancelAnimationFrame(gameLoop);
          state.gameScore = score;
          setText("gameResultText", `Study complete · ${score} points gathered for 2027.`);
          show("gameOverlay");
        }
      }, 1000);
    });
  }

  const sendLanternBtn = byId("sendLanternBtn");
  if (sendLanternBtn) {
    sendLanternBtn.addEventListener("click", () => {
      const input = byId("wishInput");
      if (!input || !input.value.trim()) return;
      const wish = input.value.trim();
      input.value = "";
      const el = document.createElement("div");
      el.className = "vow-thread";
      el.textContent = wish;
      el.style.left = `${8 + Math.random() * 62}%`;
      const sky = byId("lanternSky");
      if (sky) sky.appendChild(el);
      if (window.triggerFibrePulse) window.triggerFibrePulse();
      setTimeout(() => el.remove(), 6600);
    });
  }

  const downloadCardBtn = byId("downloadCardBtn");
  if (downloadCardBtn) {
    downloadCardBtn.addEventListener("click", () => {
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
      ctx.fillText(`— ${cfg.senderName || "Aapka Apna"}`, 540, 1170);

      const a = document.createElement("a");
      a.download = `MMXXVII-${state.name}.png`;
      a.href = c.toDataURL("image/png");
      a.click();
    });
  }

  const whatsappReplyBtn = byId("whatsappReplyBtn");
  if (whatsappReplyBtn) {
    whatsappReplyBtn.addEventListener("click", () => {
      const msg = `Happy New Year 2027. Opened my edition (${state.name}) — ${state.moodLabel}. ${state.fortune}`;
      const num = (cfg.whatsappNumber || "").replace(/\D/g, "");
      window.open(num ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
    });
  }
})();
