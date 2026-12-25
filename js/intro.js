(function () {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = document.getElementById("mainNav");
  const heroDesc = document.getElementById("heroDesc");
  const heroActions = document.getElementById("heroActions");
  const quickSkipBtn = document.getElementById("quickSkipBtn");
  const openSurpriseBtn = document.getElementById("openSurpriseBtn");
  const visitorInput = document.getElementById("visitorName");

  document.getElementById("navSenderPill").textContent = NEW_YEAR_CONFIG.navPillText;
  document.getElementById("senderNameText").textContent = NEW_YEAR_CONFIG.senderName;

  // Scramble text engine (0.028s per glyph, unresolved at 45% opacity)
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  function scrambleElement(el, startDelayMs) {
    const target = el.dataset.text || el.textContent;
    if (reducedMotion) {
      el.textContent = target;
      return;
    }

    el.textContent = "";
    const chars = target.split("");
    const startAt = performance.now() + startDelayMs;
    const perGlyphMs = 28;

    function tick(now) {
      if (now < startAt) {
        requestAnimationFrame(tick);
        return;
      }

      const elapsed = now - startAt;
      const resolvedCount = Math.floor(elapsed / perGlyphMs);
      el.innerHTML = "";

      for (let i = 0; i < chars.length; i++) {
        if (i < resolvedCount || chars[i] === " ") {
          el.appendChild(document.createTextNode(chars[i]));
        } else {
          const span = document.createElement("span");
          span.style.opacity = "0.45";
          span.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          el.appendChild(span);
        }
      }

      if (resolvedCount < chars.length) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = target;
      }
    }

    requestAnimationFrame(tick);
  }

  // Exact load intro timeline
  if (reducedMotion) {
    nav.classList.add("is-visible");
    heroDesc.classList.add("visible");
    heroActions.classList.add("wiped-in");
    quickSkipBtn.classList.add("is-visible");
  } else {
    setTimeout(() => nav.classList.add("is-visible"), 67);

    document.querySelectorAll(".scramble").forEach((el) => {
      const extraDelay = Number(el.dataset.delay || 0);
      scrambleElement(el, 130 + extraDelay);
    });

    setTimeout(() => heroActions.classList.add("wiped-in"), 830);
    setTimeout(() => heroDesc.classList.add("visible"), 970);
    setTimeout(() => quickSkipBtn.classList.add("is-visible"), 1170);
  }

  // Personalized reveal flow
  function openForVisitor(customName) {
    const cleanName = (customName || "").trim().replace(/\s+/g, " ") || "Mere Khaas Dost";

    document.getElementById("heroAsk").classList.add("hidden");
    const checking = document.getElementById("heroChecking");
    const checkingLabel = document.getElementById("checkingLabel");
    checking.classList.remove("hidden");

    checkingLabel.textContent = `Searching my heart for ${cleanName}...`;
    if (window.triggerFibrePulse) window.triggerFibrePulse();

    setTimeout(() => {
      checkingLabel.textContent = "Confirmed: Bahut Khaas Ho Tum ✨";
    }, 1150);

    setTimeout(() => {
      checking.classList.add("hidden");
      document.getElementById("heroWelcome").classList.remove("hidden");
      document.getElementById("welcomeVisitorName").textContent = cleanName;

      const lower = cleanName.toLowerCase();
      if (NEW_YEAR_CONFIG.secretVipNotes[lower]) {
        document.getElementById("secretVipText").textContent =
          NEW_YEAR_CONFIG.secretVipNotes[lower];
        document.getElementById("secretVipBox").classList.remove("hidden");
      }

      if (window.triggerFibrePulse) window.triggerFibrePulse();
    }, 2200);
  }

  openSurpriseBtn.addEventListener("click", () => {
    const val = visitorInput.value.trim();
    if (!val) {
      visitorInput.focus();
      visitorInput.style.borderColor = "#e7bd64";
      return;
    }
    openForVisitor(val);
  });

  visitorInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      openSurpriseBtn.click();
    }
  });

  quickSkipBtn.addEventListener("click", () => {
    openForVisitor("Mere Khaas Dost");
  });
})();
