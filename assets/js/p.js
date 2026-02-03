/* =========================
   DOM
========================= */
const stateQuestion = document.getElementById("stateQuestion");
const stateResult = document.getElementById("stateResult");

const qText = document.getElementById("qText");
const qMediaWrap = document.getElementById("qMediaWrap");

const yesBtn = document.getElementById("yesBtn");
const noBtn = document.getElementById("noBtn");
const replayBtn = document.getElementById("replayBtn");

const card = document.getElementById("card");
const playground = document.getElementById("buttonsWrap");

const mediaWrap = document.getElementById("mediaWrap");
const rTitle = document.getElementById("rTitle");
const rSubtitle = document.getElementById("rSubtitle");

/* =========================
   Load page from API
========================= */
boot();

async function boot() {
  try {
    const slug = getSlugFromUrl();
    if (!slug) throw new Error("Lien invalide.");

    const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`);
    const data = await res.json();

    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || "Page introuvable.");
    }

    const page = data.page;

    // Fill
    qText.textContent = page.question || "On passe la Saint-Valentin ensemble ?";
    yesBtn.textContent = page.yesText || "Oui ❤️";
    noBtn.textContent = page.noText || "Non 😅";

    rTitle.textContent = page.resultTitle || "YESSS 💘";
    rSubtitle.textContent = page.resultSubtitle || "";

    renderQuestionMedia(page.questionMediaUrl);
    renderMedia(page.mediaUrl);

    bindInteractions();
  } catch (e) {
    alert("❌ " + (e?.message || "Erreur"));
  }
}

function getSlugFromUrl() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  return parts[parts.length - 1] || null;
}

/* =========================
   Media
========================= */
function renderMedia(url) {
  if (!mediaWrap) return;

  if (!url) {
    mediaWrap.innerHTML = `<span style="color:#666;font-weight:700;">(Aucune image)</span>`;
    return;
  }
  mediaWrap.innerHTML = `<img src="${url}" alt="Image résultat">`;
}

function renderQuestionMedia(url) {
  if (!qMediaWrap) return;

  if (!url) {
    qMediaWrap.classList.remove("is-on");
    qMediaWrap.innerHTML = "";
    return;
  }

  qMediaWrap.classList.add("is-on");
  qMediaWrap.innerHTML = `<img src="${url}" alt="Image question">`;
}

/* =========================
   MoveAway (zone buttons)
========================= */
function moveAway(btn, min = 50) {
  if (!playground) return;

  const parentRect = playground.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();

  const maxX = (parentRect.width - btnRect.width) / 2;
  const maxY = (parentRect.height - btnRect.height) / 2;

  const safeMaxX = Math.max(maxX, 0);
  const safeMaxY = Math.max(maxY, 0);

  const safeMinX = Math.min(min, safeMaxX);
  const safeMinY = Math.min(min, safeMaxY);

  if (safeMaxX === 0 && safeMaxY === 0) return;

  const signX = Math.random() > 0.5 ? 1 : -1;
  const signY = Math.random() > 0.5 ? 1 : -1;

  const x = signX * (safeMinX + Math.random() * Math.max(safeMaxX - safeMinX, 0));
  const y = signY * (safeMinY + Math.random() * Math.max(safeMaxY - safeMinY, 0));

  btn.style.setProperty("--tx", `${x}px`);
  btn.style.setProperty("--ty", `${y}px`);
}

function resetNo() {
  if (!noBtn) return;
  noBtn.style.setProperty("--tx", "0px");
  noBtn.style.setProperty("--ty", "0px");
}

/* =========================
   Proximity trigger + states
========================= */
function bindInteractions() {
  const PROXIMITY_RADIUS = 95;
  let lastMove = 0;
  const COOLDOWN = 140;

  if (noBtn && card) {
    card.addEventListener("mousemove", (e) => {
      if (!stateQuestion.classList.contains("is-active")) return;

      const now = Date.now();
      if (now - lastMove < COOLDOWN) return;

      const r = noBtn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;

      const dx = e.clientX - cx;
      const dy = e.clientY - cy;

      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < PROXIMITY_RADIUS) {
        lastMove = now;
        moveAway(noBtn, 50);
      }
    });

    noBtn.addEventListener("click", () => moveAway(noBtn, 14));
    noBtn.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        moveAway(noBtn, 14);
      },
      { passive: false }
    );
  }

  if (yesBtn && stateQuestion && stateResult) {
    yesBtn.addEventListener("click", () => {
      stateQuestion.classList.remove("is-active");
      burstFireworks(10000);
      setTimeout(() => stateResult.classList.add("is-active"), 260);
    });
  }

  if (replayBtn && stateQuestion && stateResult) {
    replayBtn.addEventListener("click", () => {
      stateResult.classList.remove("is-active");
      setTimeout(() => {
        stateQuestion.classList.add("is-active");
        resetNo();
      }, 260);
    });
  }
}

/* =========================
   Fireworks (identique preview)
========================= */
const canvas = document.getElementById("fireworks");
const ctx = canvas ? canvas.getContext("2d") : null;

let particles = [];
let rafId = null;

function resizeCanvasToParent() {
  if (!canvas) return;
  const parent = canvas.parentElement;
  const rect = parent.getBoundingClientRect();

  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  canvas.style.width = rect.width + "px";
  canvas.style.height = rect.height + "px";

  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function spawnBurst(x, y, count = 100) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 10 + Math.random() * 1.5;

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 60 + Math.random() * 25,
      size: 5 + Math.random() * 2,
      color: randomColor(),
    });
  }
}

function randomColor() {
  const colors = ["#ff4d6d", "#ff8fa3", "#ffd6e0", "#ffe66d", "#ffb703"];
  return colors[Math.floor(Math.random() * colors.length)];
}

function tick() {
  if (!ctx || !canvas) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles = particles.filter((p) => p.life > 0);

  for (const p of particles) {
    p.life -= 1;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.vy += 0.06;

    p.x += p.vx;
    p.y += p.vy;

    const alpha = Math.max(p.life / 80, 0);

    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;

  if (particles.length > 0) rafId = requestAnimationFrame(tick);
  else stopFireworks();
}

function startFireworks() {
  if (!canvas) return;
  resizeCanvasToParent();
  canvas.classList.add("is-on");

  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tick);
}

function stopFireworks() {
  if (!canvas) return;
  canvas.classList.remove("is-on");
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
  particles = [];
}

function burstFireworks(durationMs = 10000) {
  if (!canvas) return;

  startFireworks();

  const parent = canvas.parentElement.getBoundingClientRect();

  const positions = [
    [0.15, 0.30],
    [0.35, 0.20],
    [0.55, 0.28],
    [0.75, 0.22],
    [0.20, 0.50],
    [0.50, 0.48],
    [0.80, 0.50],
    [0.30, 0.72],
    [0.60, 0.70],
    [0.85, 0.68],
  ];

  const start = performance.now();
  const waveEveryMs = 320;
  const perWaveBursts = 5;
  const particlesPerBurst = 90;

  const intervalId = setInterval(() => {
    const elapsed = performance.now() - start;

    if (elapsed >= durationMs) {
      clearInterval(intervalId);
      setTimeout(stopFireworks, 1200);
      return;
    }

    for (let i = 0; i < perWaveBursts; i++) {
      const idx = Math.floor(Math.random() * positions.length);
      const [xr, yr] = positions[idx];

      const jitterX = Math.random() * 0.06 - 0.03;
      const jitterY = Math.random() * 0.06 - 0.03;

      const x = parent.width * (xr + jitterX);
      const y = parent.height * (yr + jitterY);

      spawnBurst(x, y, particlesPerBurst);
    }
  }, waveEveryMs);

  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * positions.length);
    const [xr, yr] = positions[idx];
    spawnBurst(parent.width * xr, parent.height * yr, 120);
  }
}
