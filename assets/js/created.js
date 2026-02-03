function getParam(name) {
  const url = new URL(window.location.href);
  return url.searchParams.get(name);
}

const linkInput = document.getElementById("linkInput");
const copyBtn = document.getElementById("copyBtn");
const openBtn = document.getElementById("openBtn");
const copyStatus = document.getElementById("copyStatus");

const url = getParam("url");
const slug = getParam("slug");

if (!url) {
  // fallback
  if (copyStatus) copyStatus.textContent = "Lien introuvable. Reviens à la création.";
  if (linkInput) linkInput.value = "";
  if (openBtn) openBtn.href = "create.html";
} else {
  if (linkInput) linkInput.value = url;
  if (openBtn) openBtn.href = url;
}

async function copyToClipboard(text) {
  // méthode moderne
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // fallback
  linkInput.select();
  document.execCommand("copy");
}

if (copyBtn) {
  copyBtn.addEventListener("click", async () => {
    try {
      if (!url) throw new Error("Aucun lien à copier.");
      await copyToClipboard(url);
      copyStatus.textContent = "✅ Lien copié !";
    } catch (e) {
      copyStatus.textContent = "❌ Impossible de copier automatiquement. Sélectionne le lien et copie-le.";
    }
  });
}
