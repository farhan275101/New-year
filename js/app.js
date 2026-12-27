(function () {
  const byId = (id) => document.getElementById(id);
  const setText = (id, val) => { const el = byId(id); if (el) el.textContent = val; };
  const show = (id) => { const el = byId(id); if (el) el.classList.remove("hidden"); };
  const hide = (id) => { const el = byId(id); if (el) el.classList.add("hidden"); };

  const nav = byId("mainNav");
  if (nav) setTimeout(() => nav.classList.add("is-visible"), 70);

  const cfg = window.NEW_YEAR_CONFIG || {
    senderName: "Aapka Apna",
    secretVipNotes: {},
    reels: {
      heartbreak: "videos/plate1.mp4",
      debt: "videos/plate2.mp4"
    }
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

  const state = {
    name: "Mere Khaas Dost",
    mood: "heartbreak"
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
      title: "ARE YOU BROKEN ?",
      sher1: "کون اس گھر کی دیکھ بھال کرے\nروز اک چیز ٹوٹ جاتی ہے",
      poet1: "JAUN ELIA",
      sher2: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet2: "FAIZ AHMAD FAIZ",
      msg: "Agar 2026 ne tumhara dil ya bharosa toda hai, toh khud ko kamzor mat samajhna. Toot kar bhi saans lena aur muskurane ki koshish karna hi asli himmat hai. Yeh waqt bhi guzar jayega.",
      releaseLabel: "Jo dard kisi ko keh na sake, woh yahan likh kar halka kar do:",
      isJoy: false
    },
    mixed: {
      num: "NO 03 / 05",
      title: "EQUINOX",
      sher1: "خوش رہے تُو کہ زندگی اپنی\nعمر بھر کی امیدواری ہے",
      poet1: "JAUN ELIA",
      sher2: "دل ناامید تو نہیں ناکام ہی تو ہے\nلمبی ہے غم کی شام مگر شام ہی تو ہے",
      poet2: "FAIZ AHMAD FAIZ",
      msg: "Kabhi hasi, kabhi aansu — par tumne haar nahi maani, yahi is saal ki sabse badi jeet rahi.",
      releaseLabel: "Guzre saal ki koi ek yaad yahan darj karo:",
      isJoy: false
    },
    love: {
      num: "NO 04 / 05",
      title: "DEVOTION",
      sher1: "دیکھیے پاتے ہیں عشاق بتوں سے کیا فیض\nاک برہمن نے کہا ہے کہ یہ سال اچھا ہے",
      poet1: "MIRZA GHALIB",
      sher2: "ستاروں سے آگے جہاں اور بھی ہیں\nابھی عشق کے امتحاں اور بھی ہیں",
      poet2: "ALLAMA IQBAL",
      msg: "Dil se khushi hui yeh jaankar ki 2026 tumhe pyaare rishte aur sukoon dekar gaya. Yeh yaadein hamesha dil ke kareeb rahengi.",
      releaseLabel: "2026 ki apni sabse pyaari yaad yahan likho:",
      isJoy: true
    },
    blessing: {
      num: "NO 05 / 05",
      title: "GRACE",
      sher1: "دیکھیے پاتے ہیں عشاق بتوں سے کیا فیض\nاک برہمن نے کہا ہے کہ یہ سال اچھا ہے",
      poet1: "MIRZA GHALIB",
      sher2: "تو شاہیں ہے، پرواز ہے کام تیرا\nترے سامنے آسماں اور بھی ہیں",
      poet2: "ALLAMA IQBAL",
      msg: "Bahut khoob! 2026 tumhare liye barkat aur khushiyon ka saal raha. In khoobsurat lamhon ka shukriya hamesha rahega.",
      releaseLabel: "Shukriya ya 2026 ki ek khushi yahan likho:",
      isJoy: true
    }
  };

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
    }, 1150);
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
    if (ringCanvas) ringCanvas.classList.remove("hidden");
    show("ringHud");
    setStepNav(2);
    if (window.ringApi) window.ringApi.resetMetrics();
    if (ringCanvas) ringCanvas.focus();
  }

  const toStage2Btn = byId("toStage2Btn");
  if (toStage2Btn) toStage2Btn.addEventListener("click", enterRing);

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
    const orbs = Array.from({ length: 16 }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: 16 + (i % 5) * 14, vx: (Math.random() - 0.5) * 0.0014, vy: -0.001 - Math.random() * 0.0014
    }));
    function draw() {
      c.width = c.clientWidth || 400;
      c.height = c.clientHeight || 200;
      const g = ctx.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, "#fff4f6");
      g.addColorStop(1, "#fae3e9");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);
      orbs.forEach((o) => {
        o.x = (o.x + o.vx + 1) % 1;
        o.y = (o.y + o.vy + 1) % 1;
        const rg = ctx.createRadialGradient(o.x * c.width, o.y * c.height, 0, o.x * c.width, o.y * c.height, o.r);
        rg.addColorStop(0, "rgba(217, 124, 143, 0.35)");
        rg.addColorStop(1, "rgba(217, 124, 143, 0)");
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

  window.onRingCardOpened = function (print) {
    // FIXED: reads print.id from ring.js properly!
    const mood = (print && (print.moodId || print.id)) || "heartbreak";
    const data = MOOD_DATA[mood] || MOOD_DATA.heartbreak;
    state.mood = mood;

    hide("ringHud");
    setStepNav(3);

    setText("stage3Index", data.num);
    setText("stage3Title", data.title);
    setText("filmLabel", `PLATE ${(print && print.num) || "01"} · ${data.title}`);
    setText("shayariCouplet1", data.sher1);
    setText("shayariPoet1", data.poet1);
    setText("shayariCouplet2", data.sher2);
    setText("shayariPoet2", data.poet2);
    setText("hopeOrJoyMsg", data.msg);
    setText("releaseLabel", data.releaseLabel);
    hide("releaseConfirm");
    const bInput = byId("burdenInput");
    if (bInput) bInput.value = "";

    show("stage3");
    const sheet = document.querySelector(".project-sheet");
    if (sheet) sheet.scrollTop = 0;

    const videoEl = byId("reelVideo");
    const filmCanvas = byId("ambientFilmCanvas");
    const soundBtn = byId("soundToggleBtn");
    const latestCfg = window.NEW_YEAR_CONFIG || cfg;
    const src = (latestCfg.reels && latestCfg.reels[mood]) || "";

    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.load();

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
    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.load();
    }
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
        ? "Aapki yeh pyaari yaad 2026 mein mehfooz ho gayi."
        : "2026 mein darj ho gaya — ab dil halka rakho.");
      show("releaseConfirm");
      if (window.triggerFibrePulse) window.triggerFibrePulse();
    });
  }
})();
