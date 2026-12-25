(function () {
  const nav = document.getElementById("mainNav");
  setTimeout(() => nav.classList.add("is-visible"), 80);

  document.getElementById("navSenderPill").textContent = NEW_YEAR_CONFIG.navPillText;
  document.getElementById("senderNameText").textContent = NEW_YEAR_CONFIG.senderName;

  const state = {
    name: "دوست",
    mood: "mixed",
    moodLabel: "نیا آغاز",
    fortune: "۲۰۲۷ میں سکون اور برکت آپ کا مقدر بنے گی۔",
    gameScore: 0
  };

  // Verified Urdu Poetry Database
  const MOOD_DATA = {
    heartbreak: {
      badge: "دردِ دل اور اُمید",
      eyebrow: "وقت کا مرہم · جون ایلیا اور فیض",
      sher1: "جو گزاری نہ جا سکی ہم سے\nہم نے وہ زندگی گزاری ہے",
      poet1: "— جون ایلیا",
      sher2: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet2: "— فیض احمد فیض",
      msg: "جانتے ہیں گزرے برس نے دل پر گہرے زخم چھوڑے ہیں۔ مگر یاد رکھیے، شام جتنی بھی لمبی ہو، صبح کو آنا ہی پڑتا ہے۔ ۲۰۲۷ آپ کے دل کو قرار اور زخموں کو مرہم دے گا۔",
      releaseLabel: "اپنا کوئی دکھ یا ادھوری یاد یہاں لکھیے اور ہواؤں کے سپرد کر دیجیے:",
      isJoy: false
    },
    debt: {
      badge: "حوصلہ اور نئی راہ",
      eyebrow: "مشکل کے بعد آسانی · فیض اور اقبال",
      sher1: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet1: "— فیض احمد فیض",
      sher2: "تو شاہیں ہے، پرواز ہے کام تیرا\nترے سامنے آسماں اور بھی ہیں",
      poet2: "— علامہ اقبال",
      msg: "قرض، ذمہ داریوں اور حالات کی تنگی نے آپ کو بہت تھکایا ہوگا، مگر آپ کی ہمت ابھی باقی ہے۔ دعا ہے کہ ۲۰۲۷ آپ کے بوجھ ہلکے کرے اور رزق و آسانی کے نئے دروازے کھولے۔",
      releaseLabel: "اپنی کوئی فکر یا بوجھ یہاں لکھیے اور سنہری روشنی میں رِہا کر دیجیے:",
      isJoy: false
    },
    mixed: {
      badge: "صبر اور نیا سفر",
      eyebrow: "دھوپ اور چھاؤں · جون اور فیض",
      sher1: "خوش رہے تُو کہ زندگی اپنی\nعمر بھر کی امیدواری ہے",
      poet1: "— جون ایلیا",
      sher2: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet2: "— فیض احمد فیض",
      msg: "کبھی آنسو، کبھی مسکراہٹ — آپ نے ہمت نہیں ہاری، یہی سب سے بڑی جیت ہے۔ نیا سال ۲۰۲۷ آپ کے لیے توازن، سکون اور خوشیوں کا پیغام لے کر آ رہا ہے۔",
      releaseLabel: "گزرے سال کی کوئی بوجھل بات یہاں چھوڑ دیجیے:",
      isJoy: false
    },
    love: {
      badge: "محبت اور سکونِ قلب",
      eyebrow: "جشنِ اپنائیت · غالب اور اقبال",
      sher1: "دیکھیے پاتے ہیں عشاق بتوں سے کیا فیض\nاک برہمن نے کہا ہے کہ یہ سال اچھا ہے",
      poet1: "— مرزا غالب",
      sher2: "ستاروں سے آگے جہاں اور بھی ہیں\nابھی عشق کے امتحاں اور بھی ہیں",
      poet2: "— علامہ اقبال",
      msg: "دل سے خوشی ہوئی کہ ۲۰۲۶ نے آپ کو خوبصورت رشتے اور سکونِ قلب عطا کیا۔ دعا ہے کہ ۲۰۲۷ میں یہ اپنائیت اور محبت مزید گہری اور روشن ہو جائے۔",
      releaseLabel: "۲۰۲۶ کی کوئی خوبصورت یاد یہاں محفوظ کیجیے:",
      isJoy: true
    },
    blessing: {
      badge: "شکر، برکت اور پرواز",
      eyebrow: "نئی منزلیں · غالب اور اقبال",
      sher1: "دیکھیے پاتے ہیں عشاق بتوں سے کیا فیض\nاک برہمن نے کہا ہے کہ یہ سال اچھا ہے",
      poet1: "— مرزا غالب",
      sher2: "تو شاہیں ہے، پرواز ہے کام تیرا\nترے سامنے آسماں اور بھی ہیں",
      poet2: "— علامہ اقبال",
      msg: "ماشاءاللہ! ۲۰۲۶ آپ کے لیے برکت اور آسانی کا سال رہا۔ دعا ہے کہ نیا سال آپ کی کامیابیوں کو دوگنا اور دل کو ہمیشہ مطمئن رکھے۔",
      releaseLabel: "شکر گزاری کا کوئی ایک جملہ یہاں لکھیے:",
      isJoy: true
    }
  };

  const FORTUNES = [
    "۲۰۲۷ میں آپ کے رکے ہوئے تمام کام آسانی سے پورے ہوں گے ✨",
    "ایک ایسا خوبصورت سفر منتظر ہے جو دل کو سکون دے گا ✈️",
    "رزق، صحت اور عزت میں بے پناہ برکت کے آثار ہیں 🌟",
    "کسی اپنے کی طرف سے وہ خوشخبری ملے گی جس کا انتظار تھا 💌",
    "پریشانیوں کے بادل چھٹیں گے اور نئی صبح طلوع ہوگی 🌅"
  ];

  // Stage Switcher + WebGL2 Story Time Tau Sync
  function goToStage(num, tau) {
    [1, 2, 3, 4].forEach((n) => {
      document.getElementById(`stage${n}`).classList.toggle("hidden", n !== num);
    });
    document.querySelectorAll(".nav-links span").forEach((el) => {
      el.classList.toggle("is-active", Number(el.dataset.step) === num);
    });
    if (window.setFibreStageTau) window.setFibreStageTau(tau);
    if (window.triggerFibrePulse) window.triggerFibrePulse();
  }

  // --- STAGE 1: VIP NAME ENTRY ---
  const visitorInput = document.getElementById("visitorName");
  function openForVisitor(rawName) {
    const clean = (rawName || "").trim().replace(/\s+/g, " ") || "میرے خاص دوست";
    state.name = clean;

    document.getElementById("heroAsk").classList.add("hidden");
    const checking = document.getElementById("heroChecking");
    const label = document.getElementById("checkingLabel");
    checking.classList.remove("hidden");
    label.textContent = `${clean} کا نام دل کے دریچوں میں تلاش کیا جا رہا ہے...`;
    if (window.triggerFibrePulse) window.triggerFibrePulse();

    setTimeout(() => {
      label.textContent = "تصدیق ہو گئی — آپ بے حد خاص ہیں ✨";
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
    openForVisitor("میرے خاص دوست");
  });

  document.getElementById("toStage2Btn").addEventListener("click", () => {
    document.getElementById("moodVisitorName").textContent = state.name;
    goToStage(2, 7.6);
  });

  // --- STAGE 2 -> STAGE 3: MOOD SELECTION & REEL ---
  document.querySelectorAll(".mood-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mood = btn.dataset.mood;
      const data = MOOD_DATA[mood];
      state.mood = mood;
      state.moodLabel = data.badge;

      document.getElementById("stage3Eyebrow").textContent = data.eyebrow;
      document.getElementById("shayariCouplet1").textContent = data.sher1;
      document.getElementById("shayariPoet1").textContent = data.poet1;
      document.getElementById("shayariCouplet2").textContent = data.sher2;
      document.getElementById("shayariPoet2").textContent = data.poet2;
      document.getElementById("hopeOrJoyMsg").textContent = data.msg;
      document.getElementById("releaseLabel").textContent = data.releaseLabel;
      document.getElementById("releaseConfirm").classList.add("hidden");
      document.getElementById("burdenInput").value = "";

      // Load Reel Video with clean fallback
      const videoEl = document.getElementById("reelVideo");
      const fallbackEl = document.getElementById("reelFallback");
      document.getElementById("reelFallbackSher").textContent = data.sher1;

      const src = NEW_YEAR_CONFIG.reels[mood];
      videoEl.classList.add("hidden");
      fallbackEl.classList.remove("hidden");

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

      goToStage(3, 14.2); // Hourglass morph!
    });
  });

  // Release Burden / Save Memory
  document.getElementById("releaseBurdenBtn").addEventListener("click", () => {
    const val = document.getElementById("burdenInput").value.trim();
    if (!val) return;
    document.getElementById("burdenInput").value = "";
    const confirm = document.getElementById("releaseConfirm");
    const isJoy = MOOD_DATA[state.mood].isJoy;
    confirm.textContent = isJoy
      ? "✨ آپ کی خوبصورت یاد سنہری روشنی میں محفوظ ہو گئی!"
      : "🕊️ آپ کا بوجھ سنہری ذرات بن کر ہواؤں کے سپرد ہو گیا۔ دل ہلکا رکھیے!";
    confirm.classList.remove("hidden");
    if (window.triggerFibrePulse) window.triggerFibrePulse();
  });

  // --- STAGE 3 -> STAGE 4: TUBE SWEEP + GOLDEN IRIS + 3D DASHBOARD ---
  document.getElementById("toStage4Btn").addEventListener("click", () => {
    const videoEl = document.getElementById("reelVideo");
    videoEl.pause();

    document.getElementById("dashVisitorName").textContent = state.name;
    document.getElementById("dashMoodBadge").textContent = state.moodLabel;
    document.getElementById("sumName").textContent = state.name;
    document.getElementById("sumSher").textContent = MOOD_DATA[state.mood].sher1;
    document.getElementById("sumSender").textContent = `— منجانب: ${NEW_YEAR_CONFIG.senderName}`;

    // Brief tube sweep (17.2) then Iris (20.0)
    goToStage(4, 17.2);
    const card = document.getElementById("dashboardCard");
    card.classList.remove("is-risen");

    setTimeout(() => {
      if (window.setFibreStageTau) window.setFibreStageTau(20.0);
      card.classList.add("is-risen");
    }, 550);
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

  // Tab 1: Fortune
  document.getElementById("drawFortuneBtn").addEventListener("click", () => {
    const pick = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
    state.fortune = pick;
    document.getElementById("fortuneResult").innerHTML = "";
    const p = document.createElement("p");
    p.textContent = pick;
    document.getElementById("fortuneResult").appendChild(p);
    if (window.triggerFibrePulse) window.triggerFibrePulse();
  });

  // Tab 2: Charagh-e-Ummid Mini Game
  let gameInterval = null;
  let spawnInterval = null;
  document.getElementById("startGameBtn").addEventListener("click", () => {
    const arena = document.getElementById("gameArena");
    const overlay = document.getElementById("gameOverlay");
    overlay.classList.add("hidden");

    let timeLeft = 20;
    let score = 0;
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
      item.style.top = "-36px";
      arena.appendChild(item);

      let y = -36;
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
        score += isGood ? 10 : -5;
        if (score < 0) score = 0;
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
          `شاندار! آپ کا اسکور ${score} رہا — ۲۰۲۷ روشن چراغوں سے بھرا رہے ✨`;
        overlay.classList.remove("hidden");
      }
    }, 1000);
  });

  // Tab 3: Sky Lantern Wish
  document.getElementById("sendLanternBtn").addEventListener("click", () => {
    const input = document.getElementById("wishInput");
    const wish = input.value.trim();
    if (!wish) return;
    input.value = "";

    const lantern = document.createElement("div");
    lantern.className = "sky-lantern";
    lantern.textContent = `🏮 ${wish}`;
    lantern.style.left = `${10 + Math.random() * 65}%`;
    document.getElementById("lanternSky").appendChild(lantern);
    if (window.triggerFibrePulse) window.triggerFibrePulse();
    setTimeout(() => lantern.remove(), 6200);
  });

  // Tab 4: Download Native PNG Urdu Card
  document.getElementById("downloadCardBtn").addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1350;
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
    ctx.font = "600 32px 'Noto Nastaliq Urdu', serif";
    ctx.fillText("نئے سال ۲۰۲۷ کا خاص تحفہ ✨", 540, 180);

    ctx.fillStyle = "#f7e6c4";
    ctx.font = "700 62px 'Noto Nastaliq Urdu', serif";
    ctx.fillText(state.name, 540, 320);

    ctx.fillStyle = "#f5f4f7";
    ctx.font = "400 38px 'Noto Nastaliq Urdu', serif";
    const lines = MOOD_DATA[state.mood].sher1.split("\n");
    lines.forEach((line, idx) => {
      ctx.fillText(line, 540, 520 + idx * 95);
    });

    ctx.fillStyle = "#e7bd64";
    ctx.font = "400 30px 'Noto Nastaliq Urdu', serif";
    ctx.fillText(state.fortune, 540, 860);

    ctx.fillStyle = "#f7e6c4";
    ctx.font = "600 32px 'Noto Nastaliq Urdu', serif";
    ctx.fillText(`— ${NEW_YEAR_CONFIG.senderName}`, 540, 1140);

    const link = document.createElement("a");
    link.download = `NewYear-2027-${state.name}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
  });

  // Tab 4: Direct WhatsApp Reply
  document.getElementById("whatsappReplyBtn").addEventListener("click", () => {
    const msg = `السلام علیکم! آپ کا ۲۰۲۷ کا اُردو تحفہ دل کو چھو گیا ❤️\nنام: ${state.name}\nاسکور: ${state.gameScore}\nفالنامہ: ${state.fortune}`;
    const num = (NEW_YEAR_CONFIG.whatsappNumber || "").replace(/\D/g, "");
    const url = num
      ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  });
})();
