/* =========================
   1) Draft loader
========================= */
const DRAFT_KEY = "plq_draft";
const draft = readDraft();
if (!draft) window.location.href = "create.html";

/* =========================
   2) DOM
========================= */
const stateQuestion = document.getElementById("stateQuestion");
const stateSuccess = document.getElementById("stateResult");

const qText = document.getElementById("qText");
const qMediaWrap = document.getElementById("qMediaWrap");

const yesBtn = document.getElementById("yesBtn");
const backBtn = document.getElementById("replayBtn");

const demoNo = document.getElementById("noBtn");
const demoCard = document.getElementById("card");
const playground = document.getElementById("buttonsWrap");

const mediaWrap = document.getElementById("mediaWrap");
const rTitle = document.getElementById("rTitle");
const rSubtitle = document.getElementById("rSubtitle");
const publishBtn = document.getElementById("publishBtn");

/* =========================
   3) Fill content
========================= */
qText.textContent = draft.question || "On passe la Saint-Valentin ensemble ?";
yesBtn.textContent = draft.yesText || "Oui ❤️";
demoNo.textContent = draft.noText || "Non 😅";

rTitle.textContent = draft.resultTitle || "YESSS 🥹💘";
rSubtitle.textContent = draft.resultSubtitle || "";

// ✅ Blob URLs
renderMedia(draft.mediaUrl);
renderQuestionMedia(draft.questionMediaUrl);

/* =========================
   4) MoveAway (avec vraie zone)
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
  demoNo.style.setProperty("--tx", "0px");
  demoNo.style.setProperty("--ty", "0px");
}

/* =========================
   5) Proximity trigger
========================= */
const PROXIMITY_RADIUS = 95;
let lastMove = 0;
const COOLDOWN = 140;

if (demoNo && demoCard) {
  demoCard.addEventListener("mousemove", (e) => {
    if (!stateQuestion.classList.contains("is-active")) return;

    const now = Date.now();
    if (now - lastMove < COOLDOWN) return;

    const r = demoNo.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const dx = e.clientX - cx;
    const dy = e.clientY - cy;

    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < PROXIMITY_RADIUS) {
      lastMove = now;
      moveAway(demoNo, 50);
    }
  });

  // fallback click/touch
  demoNo.addEventListener("click", () => moveAway(demoNo, 14));
  demoNo.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      moveAway(demoNo, 14);
    },
    { passive: false }
  );
}

/* =========================
   6) State transition + fireworks
========================= */
if (yesBtn && stateQuestion && stateSuccess) {
  yesBtn.addEventListener("click", () => {
    stateQuestion.classList.remove("is-active");
    burstFireworks(10000);
    setTimeout(() => stateSuccess.classList.add("is-active"), 260);
  });
}

if (backBtn && stateQuestion && stateSuccess) {
  backBtn.addEventListener("click", () => {
    stateSuccess.classList.remove("is-active");
    setTimeout(() => {
      stateQuestion.classList.add("is-active");
      resetNo();
    }, 260);
  });
}

/* =========================
   7) Fireworks canvas engine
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

/* =========================
   helpers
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

function readDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
/* =========================
   Publish (POST to backend) via IndexedDB
========================= */
const IDB_NAME = "plq_files";
const IDB_STORE = "files";
const IDB_KEYS = {
  questionMedia: "questionMedia",
  resultMedia: "resultMedia",
};

function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const store = tx.objectStore(IDB_STORE);
    const r = store.get(key);

    r.onsuccess = () => resolve(r.result || null);
    r.onerror = () => reject(r.error);

    tx.oncomplete = () => db.close();
  });
}

async function readFilesFromIDB() {
  const questionMedia = await idbGet(IDB_KEYS.questionMedia);
  const resultMedia = await idbGet(IDB_KEYS.resultMedia);
  return { questionMedia, resultMedia };
}
if (publishBtn) {
  publishBtn.addEventListener("click", async () => {
    const uploadBox = document.getElementById("uploadBox");
    const uploadFill = document.getElementById("uploadFill");
    const uploadPercent = document.getElementById("uploadPercent");

    publishBtn.disabled = true;
    publishBtn.textContent = "Validation…";

    try {
      console.log("====== [publish] START ======");
      console.log("[publish] draft:", draft);

      if (!draft?.resultSubtitle) {
        console.warn(
          "[publish] resultSubtitle manquant → on envoie vide (ok si DB accepte)"
        );
      }

      const files = await readFilesFromIDB();

      console.log("[publish] files from IDB:", {
        questionMedia: files.questionMedia
          ? {
              name: files.questionMedia.name,
              size: files.questionMedia.size,
              type: files.questionMedia.type,
            }
          : null,
        resultMedia: files.resultMedia
          ? {
              name: files.resultMedia.name,
              size: files.resultMedia.size,
              type: files.resultMedia.type,
            }
          : null,
      });

      if (!files.questionMedia)
        console.error("[publish] ❌ Missing: questionMedia (IndexedDB)");
      if (!files.resultMedia)
        console.error("[publish] ❌ Missing: resultMedia (IndexedDB)");

      if (!files.questionMedia || !files.resultMedia) {
        throw new Error(
          "Fichiers manquants (IndexedDB). Retourne sur create et relance le preview."
        );
      }

      const formData = new FormData();
      formData.append("question", draft.question || "");
      formData.append("yesText", draft.yesText || "");
      formData.append("noText", draft.noText || "");
      formData.append("resultTitle", draft.resultTitle || "");
      formData.append("resultSubtitle", draft.resultSubtitle || "");
      formData.append("questionMedia", files.questionMedia);
      formData.append("resultMedia", files.resultMedia);

      // UI progress
      if (uploadBox) uploadBox.hidden = false;
      if (uploadFill) uploadFill.style.width = "0%";
      if (uploadPercent) uploadPercent.textContent = "0%";

      const API_URL = "/api/pages";
      console.log("[publish] sending POST ->", API_URL);

      const data = await uploadWithProgress(API_URL, formData, (p) => {
        if (uploadFill) uploadFill.style.width = `${p}%`;
        if (uploadPercent) uploadPercent.textContent = `${p}%`;
      });

      console.log("[publish] response:", data);

      if (!data?.ok) throw new Error(data?.error || "Erreur publication backend");

      // redirection vers page de succès
      const url = data.publicUrl;
      window.location.href = `created.html?url=${encodeURIComponent(url)}&slug=${encodeURIComponent(data.slug)}`;
      console.log("====== [publish] END OK ======");
    } catch (err) {
      console.error("❌ [publish] FAILED:", err);
      alert("❌ " + (err?.message || "Erreur inconnue"));
    } finally {
      publishBtn.disabled = false;
      publishBtn.textContent = "Valider & créer le lien";
      if (uploadBox) uploadBox.hidden = true;
    }
  });
}

function uploadWithProgress(url, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);

    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      const percent = Math.round((e.loaded / e.total) * 100);
      onProgress(percent, e.loaded, e.total);
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // ignore
      }

      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data?.error || `Erreur upload (HTTP ${xhr.status})`));
    };

    xhr.onerror = () => reject(new Error("Erreur réseau pendant l’upload"));
    xhr.send(formData);
  });
}
