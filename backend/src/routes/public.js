import { Router } from "express";
import path from "path";
import { fileURLToPath } from "url";

const router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ adapte selon où est ton p.html
// backend/src/routes -> remonte à backend -> remonte au dossier du site
const FRONT_DIR = path.resolve(__dirname, "..", "..", ".."); 
// ex: /var/www/valentine
// ✅ Sert les fichiers statiques front : /assets/...

router.get("/p/:slug", (req, res) => {
  res.sendFile(path.join(FRONT_DIR, "p.html"));
});

export default router;
