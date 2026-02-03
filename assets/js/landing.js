function moveAway(btn, min = 50) {
  const parent = btn.offsetParent || btn.parentElement;

  if (!parent) return;

  const parentRect = parent.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();

  // espace dispo de chaque côté
  const maxX = (parentRect.width - btnRect.width) / 2;
  const maxY = (parentRect.height - btnRect.height) / 2;

  // sécurité si trop petit
  if (maxX <= 0 || maxY <= 0) return;

  const signX = Math.random() > 0.5 ? 1 : -1;
  const signY = Math.random() > 0.5 ? 1 : -1;

  const x = signX * (min + Math.random() * (maxX - min));
  const y = signY * (min + Math.random() * (maxY - min));

  btn.style.transform = `translate(${x}px, ${y}px)`;
}


const demoNo = document.querySelector(".demo-no");
const demoCard = document.querySelector(".demo-card");

const PROXIMITY_RADIUS = 90; // px autour du bouton
const COOLDOWN = 140;
let lastMove = 0;

if (demoNo && demoCard) {
  demoCard.addEventListener("mousemove", (e) => {
    const btnRect = demoNo.getBoundingClientRect();
    const now = Date.now();
    if (now - lastMove < COOLDOWN) return;
    const mouseX = e.clientX;
    const mouseY = e.clientY;

    const centerX = btnRect.left + btnRect.width / 2;
    const centerY = btnRect.top + btnRect.height / 2;

    const dx = mouseX - centerX;
    const dy = mouseY - centerY;

    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < PROXIMITY_RADIUS) {
      lastMove = now;

      moveAway(demoNo);
    }
  });

  // fallback mobile
  demoNo.addEventListener("click", () => moveAway(demoNo));
  demoNo.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      moveAway(demoNo);
    },
    { passive: false }
  );
}

const yesBtn = document.querySelector(".demo-yes");
const backBtn = document.querySelector(".success-back");
const stateQuestion = document.querySelector(".demo-question");
const stateSuccess = document.querySelector(".demo-success");

function showState(next) {
  // retire l’état actif
  [stateQuestion, stateSuccess].forEach(s => s?.classList.remove("is-active"));

  // petite attente pour laisser l’animation “out” se sentir
  setTimeout(() => {
    next?.classList.add("is-active");
  }, 120);
}

if (yesBtn && stateQuestion && stateSuccess) {
  yesBtn.addEventListener("click", () => {
    // 1) on enlève l'état actif (fade out)
    stateQuestion.classList.remove("is-active");
    burstFireworks(10000);
    // 2) on affiche success (fade in)
    setTimeout(() => {
      stateSuccess.classList.add("is-active");
    }, 260);
  });
}

if (backBtn && stateQuestion && stateSuccess) {
  backBtn.addEventListener("click", () => {
    stateSuccess.classList.remove("is-active");
    setTimeout(() => {
      stateQuestion.classList.add("is-active");

      // optionnel : reset la position du bouton "Non"
      const noBtn = document.querySelector(".demo-no");
      if (noBtn) noBtn.style.transform = "translate(0,0)";
    }, 260);
  });
}
const canvas = document.getElementById("fireworks");
const ctx = canvas ? canvas.getContext("2d") : null;

let particles = [];
let rafId = null;

function resizeCanvasToParent() {
  if (!canvas) return;
  const parent = canvas.parentElement;
  const rect = parent.getBoundingClientRect();

  // résolution correcte (retina)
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
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 60 + Math.random() * 25,
      size: 5 + Math.random() * 2,
      // couleurs “kawaii” dans le thème
      color: randomColor()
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

  // update + draw
  particles = particles.filter(p => p.life > 0);

  for (const p of particles) {
    p.life -= 1;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.vy += 0.06; // gravité légère

    p.x += p.vx;
    p.y += p.vy;

    // fade out
    const alpha = Math.max(p.life / 80, 0);

    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;

  if (particles.length > 0) {
    rafId = requestAnimationFrame(tick);
  } else {
    stopFireworks();
  }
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

  // positions “cohérentes” (ratio dans la card)
  const positions = [
    [0.15, 0.30], [0.35, 0.20], [0.55, 0.28], [0.75, 0.22],
    [0.20, 0.50], [0.50, 0.48], [0.80, 0.50],
    [0.30, 0.72], [0.60, 0.70], [0.85, 0.68],
  ];

  const start = performance.now();
  const waveEveryMs = 450;       // fréquence des vagues (plus petit = plus intense)
  const perWaveBursts = 3;       // combien d’explosions par vague
  const particlesPerBurst = 70;  // puissance de chaque explosion

  const intervalId = setInterval(() => {
    const elapsed = performance.now() - start;

    // stop après duration
    if (elapsed >= durationMs) {
      clearInterval(intervalId);
      // laisse finir les particules puis coupe
      setTimeout(stopFireworks, 1200);
      return;
    }

    // à chaque vague : déclenche plusieurs bursts à des endroits différents
    for (let i = 0; i < perWaveBursts; i++) {
      const idx = Math.floor(Math.random() * positions.length);
      const [xr, yr] = positions[idx];

      // légère variation pour éviter les explosions identiques
      const jitterX = (Math.random() * 0.06) - 0.03;
      const jitterY = (Math.random() * 0.06) - 0.03;

      const x = parent.width * (xr + jitterX);
      const y = parent.height * (yr + jitterY);

      spawnBurst(x, y, particlesPerBurst);
    }
  }, waveEveryMs);

  // optionnel : petite première rafale immédiate
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * positions.length);
    const [xr, yr] = positions[idx];
    spawnBurst(parent.width * xr, parent.height * yr, 80);
  }
}

