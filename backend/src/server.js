import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pagesRoutes from "./routes/pages.js";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
app.set("trust proxy", 1);

app.use(cors());
app.use(express.json());

// --- Chemins ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ dossier front (p.html + assets)
const FRONT_DIR = path.resolve(__dirname, "..", ".."); 
// si backend = /var/www/valentine/backend/src
// FRONT_DIR -> /var/www/valentine

// ✅ servir les assets du front
app.use("/assets", express.static(path.join(FRONT_DIR, "assets")));

// ✅ servir le favicon si tu veux (optionnel)
app.get("/favicon.ico", (req, res) => res.status(204).end());

// ✅ uploads
app.use("/uploads", express.static(path.resolve(__dirname, "..", "uploads")));

// ✅ API
app.use("/api/pages", pagesRoutes);

// ✅ route publique -> template unique p.html
app.get("/p/:slug", (req, res) => {
  res.sendFile(path.join(FRONT_DIR, "p.html"));
});

// Health check
app.get("/", (req, res) => {
  res.send("PoseLaQuestion backend OK 🚀");
});

const PORT = Number(process.env.PORT || 4000);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Backend running on https://0.0.0.0:${PORT}`);
});
