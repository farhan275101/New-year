(function () {
  const nav = document.getElementById("mainNav");
  setTimeout(() => nav.classList.add("is-visible"), 80);

  document.getElementById("navSenderPill").textContent = NEW_YEAR_CONFIG.navPillText;
  document.getElementById("senderNameText").textContent = NEW_YEAR_CONFIG.senderName;

  const state = {
    name: "Mere Khaas Dost",
    mood: "mixed",
    moodLabel: "Mila-Jula Saal",
    fortune: "2027 mein sukoon aur barkat tumhara intezaar kar rahi hai.",
    gameScore: 0
  };

  // ONLY SHERS IN URDU SCRIPT, REST IN CLEAN HINGLISH
  const MOOD_DATA = {
    heartbreak: {
      title: "Dil Toota / Dard-e-Dil",
      eyebrow: "HOPE & HEALING · 2026",
      sher1: "جو گزاری نہ جا سکی ہم سے\nہم نے وہ زندگی گزاری ہے",
      poet1: "— JAUN ELIA",
      sher2: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet2: "— FAIZ AHMAD FAIZ",
      msg: "Jaanta hoon guzre saal ne dil par gehre zakhm chhode hain. Par yaad rakhna, raat kitni bhi lambi ho, subah hoti hi hai. 2027 tumhare dil ko sukoon aur naya marham dega.",
      releaseLabel: "2026 ka koi dard ya adhoori baat yahan likho aur hawaon mein chhod do:",
      isJoy: false
    },
    debt: {
      title: "Mushkil Waqt, Karz & Bojh",
      eyebrow: "STRENGTH & NEW PATH · 2026",
      sher1: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet1: "— FAIZ AHMAD FAIZ",
      sher2: "تو شاہیں ہے، پرواز ہے کام تیرا\nترے سامنے آسماں اور بھی ہیں",
      poet2: "— ALLAMA IQBAL",
      msg: "Karz, zimmedariyon aur halaat ki sakhti ne tumhe bahut thakaya hoga, par tumhari himmat abhi zinda hai. Dua hai 2027 tumhara bojh halka kare aur aasani ke naye darwaze khole.",
      releaseLabel: "Apni koi fikr ya bojh yahan likho aur golden sparks mein riha kar do:",
      isJoy: false
    },
    mixed: {
      title: "Dhoop & Chhaon (Mixed Year)",
      eyebrow: "PATIENCE & HOPE · 2026",
      sher1: "خوش رہے تُو کہ زندگی اپنی\nعمر بھر کی امیدواری ہے",
      poet1: "— JAUN ELIA",
      sher2: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet2: "— FAIZ AHMAD FAIZ",
      msg: "Kabhi hasi, kabhi aansu — par tumne haar nahi maani, yahi sabse badi jeet hai. Naya saal 2027 tumhare liye sukoon aur khushiyon ka paigham la raha hai.",
      releaseLabel: "Guzre saal ki koi bojhal yaad yahan chhod do:",
      isJoy: false
    },
    love: {
      title: "Naye Rishte & Sukoon",
      eyebrow: "LOVE & GRATITUDE · 2026",
      sher1: "دیکھیے پاتے ہیں عشاق بتوں سے کیا فیض\nاک برہمن نے کہا ہے کہ یہ سال اچھا ہے",
      poet1: "— MIRZA GHALIB",
      sher2: "ستاروں سے آگے جہاں اور بھی ہیں\nابھی عشق کے امتحاں اور بھی ہیں",
      poet2: "— ALLAMA IQBAL",
      msg: "Dil se khushi hui yeh jaankar ki 2026 tumhe pyaare rishte aur sukoon dekar gaya. Dua hai 2027 mein yeh apnapan aur mohabbat aur bhi gehri ho jaye!",
      releaseLabel: "2026 ki apni sabse pyaari yaad yahan lock karo:",
      isJoy: true
    },
    blessing: {
      title: "Khushi, Barkat & Asani",
      eyebrow: "CELEBRATION & FLIGHT · 2026",
      sher1: "دیکھیے پاتے ہیں عشاق بتوں سے کیا فیض\nاک برہمن نے کہا ہے کہ یہ سال اچھا ہے",
      poet1: "— MIRZA GHALIB",
      sher2: "تو شاہیں ہے، پرواز ہے کام تیرا\nترے سامنے آسماں اور بھی ہیں",
      poet2: "— ALLAMA IQBAL",
      msg: "Bahut badhiya! 2026 tumhare liye barkat aur khushiyon ka saal raha. Dua hai 2027 tumhari kamyabi ko dugna aur dil ko hamesha khush rakhe!",
      releaseLabel: "Shukriya ya 2026 ki ek khushi yahan likho:",
      isJoy: true
    }
  };

  const FORTUNES = [
    "2027 mein tumhare ruke hue saare kaam aasani se poore honge ✨",
    "Ek aisa khoobsurat safar milega jo dil ko sukoon dega ✈️",
    "Rizq, sehat aur izzat mein bepanah barkat aane wali hai 🌟",
    "Kisi apne se woh khushkhabri milegi jiska kab se intezaar tha 💌",
    "Mushkilon ke baadal chhatenge aur naya ujala shuru hoga 🌅"
  ];

  const fibreCanvas = document.getElementById("fibreCanvas");
  const ringCanvas = document.getElementById("ringCanvas");
  const ringHud = document.getElementById("ringHud");
  const frontViewBtn = document.getElementById("frontViewBtn");

  function setStepNav(step) {
    document.querySelectorAll(".nav-links span").forEach((el) => {
      el.classList.toggle("is-active", Number(el.dataset.step) === step);
    });
  }

  // --- STAGE 1: VIP NAME ENTRY ---
  const visitorInput = document.getElementById("visitorName");

  function openForVisitor(rawName) {
    const clean = (rawName || "").trim().replace(/\s+/g, " ") || "Mere Khaas Dost";
    state.name = clean;

    document.getElementById("heroAsk").classList.add("hidden");
    const checking = document.getElementById("heroChecking");
    const label = document.getElementById("checkingLabel");
    checking.classList.remove("hidden");
    label.textContent = `Searching my heart for ${clean}...`;
    if (window.triggerFibrePulse) window.triggerFibrePulse();

    setTimeout(() => {
      label.textContent = "Confirmed: Bahut Khaas Ho Tum ✨";
    }, 1100);

    setTimeout(() => {
      checking.classList.add("hidden");
      document.getElementById("heroWelcome").classList.remove("hidden");
      document.getElementById("welcomeVisitorName").textContent = clean;

      const lower = clean.toLowerCase();
      if (NEW_YEAR_CONFIG.secretVipNotes[lower]) {
        document.getElementById("secretVipText").textContent =
          NEW_YEAR_CONFIG.secretVipNotes[lower];
        document.getElementById("secretVipBox").classList.remove("hidden");
      }
      if (window.triggerFibrePulse) window.triggerFibrePulse();
    }, 2100);
  }

  document.getElementById("openSurpriseBtn").addEventListener("click", () => {
    if (!visitorInput.value.trim()) {
      visitorInput.focus();
      return;
    }
    openForVisitor(visitorInput.value);
  });
  visitorInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("openSurpriseBtn").click();
  });
  document.getElementById("quickSkipBtn").addEventListener("click", () => {
    openForVisitor("Mere Khaas Dost");
  });

  // --- STAGE 1 -> STAGE 2: SHOW 3D MOOD RING ---
  document.getElementById("toStage2Btn").addEventListener("click", () => {
    document.getElementById("stage1").classList.add("hidden");
    fibreCanvas.classList.add("hidden");
    ringCanvas.classList.remove("hidden");
    ringHud.classList.remove("hidden");
    frontViewBtn.classList.remove("hidden");
    setStepNav(2);
    if (window.ringApi) window.ringApi.resetMetrics();
    ringCanvas.focus();
  });

  frontViewBtn.addEventListener("click", () => {
    if (window.ringApi) window.ringApi.resetFrontView();
  });

  // --- STAGE 2 -> STAGE 3: WHEN A CARD ON THE 3D RING IS TAPPED ---
  window.onRingCardOpened = function (print) {
    const mood = print.moodId;
    const data = MOOD_DATA[mood];
    state.mood = mood;
    state.moodLabel = data.title;

    ringHud.classList.add("hidden");
    frontViewBtn.classList.add("hidden");
    setStepNav(3);

    document.getElementById("stage3Eyebrow").textContent = data.eyebrow;
    document.getElementById("stage3Title").textContent = data.title;
    document.getElementById("shayariCouplet1").textContent = data.sher1;
    document.getElementById("shayariPoet1").textContent = data.poet1;
    document.getElementById("shayariCouplet2").textContent = data.sher2;
    document.getElementById("shayariPoet2").textContent = data.poet2;
    document.getElementById("hopeOrJoyMsg").textContent = data.msg;
    document.getElementById("releaseLabel").textContent = data.releaseLabel;
    document.getElementById("releaseConfirm").classList.add("hidden");
    document.getElementById("burdenInput").value = "";

    const videoEl = document.getElementById("reelVideo");
    const fallbackEl = document.getElementById("reelFallback");
    document.getElementById("reelFallbackText").textContent = `${data.title} · Tumhare liye khaas paigham`;
    videoEl.classList.add("hidden");
    fallbackEl.classList.remove("hidden");

    const src = NEW_YEAR_CONFIG.reels[mood];
    if (src) {
      videoEl.src = src;
      videoEl.onloadeddata = () => {
        fallbackEl.classList.add("hidden");
        videoEl.classList.remove("hidden");
        videoEl.play().catch(() => {});
      };
      videoEl.onerror = () => {
        videoEl.classList.add("hidden");
        fallbackEl.classList.remove("hidden");
      };
    }

    setTimeout(() => {
      document.getElementById("stage3").classList.remove("hidden");
    }, 650);
  };

  window.onRingCardClosed = function () {
    document.getElementById("reelVideo").pause();
    document.getElementById("stage3").classList.add("hidden");
    ringHud.classList.remove("hidden");
    frontViewBtn.classList.remove("hidden");
    setStepNav(2);
  };

  document.getElementById("backToRingBtn").addEventListener("click", () => {
    if (window.ringApi) window.ringApi.closeCard();
  });

  // Release Burden / Save Memory
  document.getElementById("releaseBurdenBtn").addEventListener("click", () => {
    const val = document.getElementById("burdenInput").value.trim();
    if (!val) return;
    document.getElementById("burdenInput").value = "";
    const confirm = document.getElementById("releaseConfirm");
    confirm.textContent = MOOD_DATA[state.mood].isJoy
      ? "✨ Tumhari yeh pyaari yaad golden light mein save ho gayi!"
      : "🕊️ Tumhara bojh hawaon mein chhoot gaya... ab halka mehsoos karo!";
    confirm.classList.remove("hidden");
  });

  // --- STAGE 3 -> STAGE 4: GOLDEN IRIS + 3D DASHBOARD ---
  document.getElementById("toStage4Btn").addEventListener("click", () => {
    document.getElementById("reelVideo").pause();
    document.getElementById("stage3").classList.add("hidden");
    ringCanvas.classList.add("hidden");
    ringHud.classList.add("hidden");
    frontViewBtn.classList.add("hidden");

    fibreCanvas.classList.remove("hidden");
    if (window.setFibreStageTau) window.setFibreStageTau(20.0);
    if (window.triggerFibrePulse) window.triggerFibrePulse();

    document.getElementById("dashVisitorName").textContent = state.name;
    document.getElementById("dashMoodBadge").textContent = state.moodLabel;
    document.getElementById("sumName").textContent = state.name;
    document.getElementById("sumSher").textContent = MOOD_DATA[state.mood].sher1;
    document.getElementById("sumSender").textContent = `— Dil se, ${NEW_YEAR_CONFIG.senderName}`;

    document.getElementById("stage4").classList.remove("hidden");
    setStepNav(4);

    const card = document.getElementById("dashboardCard");
    card.classList.remove("is-risen");
    requestAnimationFrame(() => {
      setTimeout(() => card.classList.add("is-risen"), 120);
    });
  });

  // Dashboard Tabs
  document.querySelectorAll(".dash-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".dash-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".dash-pane").forEach((p) => p.classList.add("hidden"));
      document.getElementById(`pane-${target}`).classList.remove("hidden");
    });
  });

  // Fortune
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

  // Mini Game
  let gameInterval = null, spawnInterval = null;
  document.getElementById("startGameBtn").addEventListener("click", () => {
    const arena = document.getElementById("gameArena");
    const overlay = document.getElementById("gameOverlay");
    overlay.classList.add("hidden");

    let timeLeft = 20, score = 0;
    document.getElementById("gameTimer").textContent = timeLeft;
    document.getElementById("gameScore").textContent = score;
    clearInterval(gameInterval);
    clearInterval(spawnInterval);

    spawnInterval = setInterval(() => {
      const item = document.createElement("span");
      item.className = "falling-item";
      const isGood = Math.random() > 0.28;
      item.textContent = isGood ? (Math.random() > 0.5 ? "🪔" : "✨") : "🌑";
      item.style.left = `${8 + Math.random() * 82}%`;
      item.style.top = "-34px";
      arena.appendChild(item);

      let y = -34;
      const speed = 2.4 + Math.random() * 2.2;
      const fall = setInterval(() => {
        y += speed;
        item.style.top = `${y}px`;
        if (y > arena.clientHeight + 20) {
          clearInterval(fall);
          item.remove();
        }
      }, 25);

      item.addEventListener("click", () => {
        clearInterval(fall);
        item.remove();
        score = Math.max(0, score + (isGood ? 10 : -5));
        document.getElementById("gameScore").textContent = score;
        if (isGood && window.triggerFibrePulse) window.triggerFibrePulse();
      });
    }, 520);

    gameInterval = setInterval(() => {
      timeLeft -= 1;
      document.getElementById("gameTimer").textContent = timeLeft;
      if (timeLeft <= 0) {
        clearInterval(gameInterval);
        clearInterval(spawnInterval);
        state.gameScore = score;
        arena.querySelectorAll(".falling-item").forEach((el) => el.remove());
        document.getElementById("gameResultText").textContent =
          `Kamaal! Tumhara Score ${score} raha — 2027 roshni se bhara rahe ✨`;
        overlay.classList.remove("hidden");
      }
    }, 1000);
  });

  // Sky Lantern
  document.getElementById("sendLanternBtn").addEventListener("click", () => {
    const input = document.getElementById("wishInput");
    const wish = input.value.trim();
    if (!wish) return;
    input.value = "";
    const l = document.createElement("div");
    l.className = "sky-lantern";
    l.textContent = `🏮 ${wish}`;
    l.style.left = `${10 + Math.random() * 65}%`;
    document.getElementById("lanternSky").appendChild(l);
    if (window.triggerFibrePulse) window.triggerFibrePulse();
    setTimeout(() => l.remove(), 6200);
  });

  // Download PNG Card
  document.getElementById("downloadCardBtn").addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    const ctx = c.getContext("2d");

    const grad = ctx.createRadialGradient(540, 260, 40, 540, 675, 950);
    grad.addColorStop(0, "#2b1c0b");
    grad.addColorStop(1, "#0e0904");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = "#e7bd64";
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 984, 1254);

    ctx.textAlign = "center";
    ctx.fillStyle = "#e7bd64";
    ctx.font = "600 28px Geist, sans-serif";
    ctx.fillText("NEW YEAR 2027 · SPECIAL GIFT", 540, 175);

    ctx.fillStyle = "#f7e6c4";
    ctx.font = "700 58px Geist, sans-serif";
    ctx.fillText(state.name, 540, 310);

    ctx.fillStyle = "#f5f4f7";
    ctx.font = "400 38px 'Noto Nastaliq Urdu', serif";
    MOOD_DATA[state.mood].sher1.split("\n").forEach((line, idx) => {
      ctx.fillText(line, 540, 520 + idx * 95);
    });

    ctx.fillStyle = "#e7bd64";
    ctx.font = "500 26px Geist, sans-serif";
    ctx.fillText(state.fortune, 540, 880);

    ctx.fillStyle = "#f7e6c4";
    ctx.font = "600 28px Geist, sans-serif";
    ctx.fillText(`— ${NEW_YEAR_CONFIG.senderName}`, 540, 1150);

    const a = document.createElement("a");
    a.download = `NewYear-2027-${state.name}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  });

  // WhatsApp Reply
  document.getElementById("whatsappReplyBtn").addEventListener("click", () => {
    const msg = `Happy New Year 2027! Tera gift kamaal tha ❤️\nName: ${state.name}\n2026 Mood: ${state.moodLabel}\nGame Score: ${state.gameScore}\nFortune: ${state.fortune}`;
    const num = (NEW_YEAR_CONFIG.whatsappNumber || "").replace(/\D/g, "");
    const url = num
      ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  });
})();
