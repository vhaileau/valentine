const DRAFT_KEY = "plq_draft";
const form = document.getElementById("createForm");

const questionMediaInput = document.getElementById("questionMedia");

const mediaInput = document.getElementById("media");

const resetBtn = document.getElementById("resetDraft");

// On garde les blob URLs en mémoire + on les remet depuis draft si possible
let questionBlobUrl = null;
let resultBlobUrl = null;

loadDraft();

/* =========================
   Question media (blob URL)
========================= */
if (questionMediaInput) {
  questionMediaInput.addEventListener("change", () => {
    const file = questionMediaInput.files && questionMediaInput.files[0];

    if (!file) {
      if (questionBlobUrl) URL.revokeObjectURL(questionBlobUrl);
      questionBlobUrl = null;
      safeSaveDraft({ questionMediaUrl: null, questionMediaName: null });
      return;
    }

    // remplace l’ancien blob
    if (questionBlobUrl) URL.revokeObjectURL(questionBlobUrl);
    questionBlobUrl = URL.createObjectURL(file);


    safeSaveDraft({
      questionMediaUrl: questionBlobUrl,
      questionMediaName: file.name
    });
  });
}

/* =========================
   Result media (blob URL)
========================= */
mediaInput.addEventListener("change", () => {
  const file = mediaInput.files && mediaInput.files[0];

  if (!file) {
    if (resultBlobUrl) URL.revokeObjectURL(resultBlobUrl);
    resultBlobUrl = null;
    safeSaveDraft({ mediaUrl: null, mediaName: null });
    return;
  }

  if (resultBlobUrl) URL.revokeObjectURL(resultBlobUrl);
  resultBlobUrl = URL.createObjectURL(file);


  safeSaveDraft({
    mediaUrl: resultBlobUrl,
    mediaName: file.name
  });
});

/* =========================
   Submit -> preview
========================= */
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const current = readDraft() || {};

  const next = {
    ...current,

    question: getValue("question"),
    yesText: getValue("yesText"),
    noText: getValue("noText"),

    resultTitle: getValue("resultTitle"),
    resultSubtitle: getValue("resultSubtitle"),

    // les URLs blob
    questionMediaUrl: questionBlobUrl || current.questionMediaUrl || null,
    mediaUrl: resultBlobUrl || current.mediaUrl || null
  };

  // essaye de sauver et rediriger
  if (safeWriteStorage(next)) {
    await cacheFilesForPreview();

    window.location.href = "preview.html";
  }
});

/* =========================
   Reset
========================= */
resetBtn.addEventListener("click", () => {
  localStorage.removeItem(DRAFT_KEY);
  form.reset();

  if (questionBlobUrl) URL.revokeObjectURL(questionBlobUrl);
  if (resultBlobUrl) URL.revokeObjectURL(resultBlobUrl);
  questionBlobUrl = null;
  resultBlobUrl = null;

});

/* =========================
   Helpers
========================= */
function getValue(id) {
  const el = document.getElementById(id);
  return (el?.value || "").trim();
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

function safeSaveDraft(partial) {
  const current = readDraft() || {};
  const next = { ...current, ...partial };
  safeWriteStorage(next);
}

function safeWriteStorage(obj) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(obj));
    return true;
  } catch (err) {
    // QuotaExceeded ou autre
    console.error(err);
    alert(
      "Ton image/GIF est trop lourd pour le stockage du navigateur.\n\n" +
      "👉 Astuce: utilise une image/GIF plus léger (ou on passera par un upload serveur)."
    );
    return false;
  }
}

function loadDraft() {
  const draft = readDraft();
  if (!draft) return;

  setValue("question", draft.question);
  setValue("yesText", draft.yesText);
  setValue("noText", draft.noText);
  setValue("resultTitle", draft.resultTitle);
  setValue("resultSubtitle", draft.resultSubtitle);

  // question media preview
  if (draft.questionMediaUrl ) {
    questionBlobUrl = draft.questionMediaUrl;
  }

  // result media preview
  if (draft.mediaUrl) {
    resultBlobUrl = draft.mediaUrl;
  }
}

function setValue(id, value) {
  const el = document.getElementById(id);
  if (el && typeof value === "string") el.value = value;
}
/* =========================
   IndexedDB (temp file cache)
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

async function idbPut(key, value) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(value, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

async function cacheFilesForPreview() {
  const qFile = questionMediaInput?.files?.[0] || null;
  const rFile = mediaInput?.files?.[0] || null;

  console.log("[create] cacheFilesForPreview:", {
    questionMedia: qFile ? { name: qFile.name, size: qFile.size, type: qFile.type } : null,
    resultMedia: rFile ? { name: rFile.name, size: rFile.size, type: rFile.type } : null,
  });

  if (qFile) await idbPut(IDB_KEYS.questionMedia, qFile);
  if (rFile) await idbPut(IDB_KEYS.resultMedia, rFile);
}
