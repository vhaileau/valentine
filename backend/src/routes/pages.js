import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { nanoid } from "nanoid";
import { pool } from "../db.js";

const router = Router();

/**
 * Multer: stockage en mémoire pour pouvoir renommer les fichiers
 * après génération du slug.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 15 MB / fichier (ajuste si besoin)
  fileFilter: (req, file, cb) => {
    const allowed = new Set([
      "image/gif",
      "image/png",
      "image/jpeg",
      "image/webp",
    ]);
    if (!allowed.has(file.mimetype)) {
      return cb(
        new Error("Type de fichier non autorisé. Utilise GIF/PNG/JPG/WEBP.")
      );
    }
    cb(null, true);
  },
});

function extFromMime(mime) {
  switch (mime) {
    case "image/gif":
      return "gif";
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    default:
      return "bin";
  }
}

function requireString(value, field, maxLen = 300) {
  if (typeof value !== "string") throw new Error(`Champ "${field}" invalide.`);
  const v = value.trim();
  if (!v) throw new Error(`Champ "${field}" requis.`);
  if (v.length > maxLen)
    throw new Error(`Champ "${field}" trop long (max ${maxLen}).`);
  return v;
}

/**
 * GET /api/pages/ping
 */
router.get("/ping", (req, res) => {
  res.json({ ok: true, route: "/api/pages/ping" });
});

/**
 * POST /api/pages
 * multipart/form-data
 * - questionMedia: file
 * - resultMedia: file
 * - question, yesText, noText, resultTitle, resultSubtitle: text
 */
router.post(
  "/",
  upload.fields([
    { name: "questionMedia", maxCount: 1 },
    { name: "resultMedia", maxCount: 1 },
  ]),
  async (req, res) => {
    let questionFilePath = null;
    let resultFilePath = null;

    try {
      // 1) Valider texte
      const question = requireString(req.body.question, "question", 200);
      const yesText = requireString(req.body.yesText, "yesText", 40);
      const noText = requireString(req.body.noText, "noText", 40);
      const resultTitle = requireString(req.body.resultTitle, "resultTitle", 80);
    const resultSubtitleRaw = req.body.resultSubtitle;

    let resultSubtitle = null;

    if (typeof resultSubtitleRaw === "string" && resultSubtitleRaw.trim()) {
    if (resultSubtitleRaw.trim().length > 200) {
        throw new Error('Champ "resultSubtitle" trop long (max 200).');
    }
    resultSubtitle = resultSubtitleRaw.trim();
    }


      // 2) Valider fichiers
      const qArr = req.files?.questionMedia;
      const rArr = req.files?.resultMedia;

      if (!qArr?.length) throw new Error('Fichier "questionMedia" requis.');
      if (!rArr?.length) throw new Error('Fichier "resultMedia" requis.');

      const questionMedia = qArr[0];
      const resultMedia = rArr[0];

      // 3) Générer slug (unique)
      // on tente plusieurs fois au cas très rare d'un conflit unique en DB
      let slug = null;

      // 4) Préparer uploads dir
      const uploadsDir = path.resolve("uploads");
      await fs.mkdir(uploadsDir, { recursive: true });

      for (let attempt = 0; attempt < 5; attempt++) {
        slug = nanoid(8);

        const qExt = extFromMime(questionMedia.mimetype);
        const rExt = extFromMime(resultMedia.mimetype);

        const qFilename = `${slug}_question.${qExt}`;
        const rFilename = `${slug}_result.${rExt}`;

        questionFilePath = path.join(uploadsDir, qFilename);
        resultFilePath = path.join(uploadsDir, rFilename);

        // si fichiers existent déjà (ultra rare), retenter
        try {
          await fs.access(questionFilePath);
          slug = null;
          continue;
        } catch {}

        try {
          await fs.access(resultFilePath);
          slug = null;
          continue;
        } catch {}

        // On a un slug OK
        // 5) Écrire fichiers
        await fs.writeFile(questionFilePath, questionMedia.buffer);
        await fs.writeFile(resultFilePath, resultMedia.buffer);

        // 6) Insert DB
        const question_media_path = `/uploads/${qFilename}`;
        const result_media_path = `/uploads/${rFilename}`;
        const insertSql = `
        INSERT INTO pages
            (slug, question, yes_text, no_text, result_title, result_subtitle, question_media_path, result_media_path)
        VALUES
            ($1,$2,$3,$4,$5,$6,$7,$8)
        RETURNING slug, created_at
        `;


        try {
          const { rows } = await pool.query(insertSql, [
            slug,
            question,
            yesText,
            noText,
            resultTitle,
            resultSubtitle,
            question_media_path,
            result_media_path,
          ]);

          // 7) Réponse
          const baseUrl = `https://${req.get("host")}`;
          const publicUrl = `${baseUrl}/p/${rows[0].slug}`;

          return res.status(201).json({
            ok: true,
            slug: rows[0].slug,
            createdAt: rows[0].created_at,
            publicUrl,
          });
        } catch (dbErr) {
          // si conflit slug unique, on cleanup et on retente
          const msg = dbErr?.message || "";
          const isUniqueViolation = dbErr?.code === "23505" || msg.includes("unique");

          // cleanup fichiers écrits
          try {
            await fs.unlink(questionFilePath);
          } catch {}
          try {
            await fs.unlink(resultFilePath);
          } catch {}

          questionFilePath = null;
          resultFilePath = null;

          if (isUniqueViolation) {
            slug = null;
            continue;
          }
          throw dbErr;
        }
      }

      throw new Error("Impossible de générer un slug unique. Réessaie.");
    } catch (err) {
      // Cleanup si on a écrit des fichiers mais ça a planté après
      try {
        if (questionFilePath) await fs.unlink(questionFilePath);
      } catch {}
      try {
        if (resultFilePath) await fs.unlink(resultFilePath);
      } catch {}

      return res.status(400).json({
        ok: false,
        error: err?.message || "Erreur inconnue",
      });
    }
  }
);

/**
 * GET /api/pages/:slug
 * Retourne les infos nécessaires au player public
 */
router.get("/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").trim();
    if (!slug) return res.status(400).json({ ok: false, error: "Slug requis" });

    const sql = `
      SELECT
        slug, question, yes_text, no_text,
        result_title, result_subtitle,
        question_media_path, result_media_path,
        created_at
      FROM pages
      WHERE slug = $1
      LIMIT 1
    `;

    const { rows } = await pool.query(sql, [slug]);
    if (!rows.length) {
      return res.status(404).json({ ok: false, error: "Page introuvable" });
    }

    const row = rows[0];

    // URLs absolues (pratique) + champs pour ton player
    const baseUrl = `https://${req.get("host")}`;

    return res.json({
      ok: true,
      page: {
        slug: row.slug,
        createdAt: row.created_at,

        question: row.question,
        yesText: row.yes_text,
        noText: row.no_text,

        resultTitle: row.result_title,
        resultSubtitle: row.result_subtitle,

        // tu peux choisir de renvoyer absolu ou relatif
        questionMediaUrl: `${baseUrl}${row.question_media_path}`,
        mediaUrl: `${baseUrl}${row.result_media_path}`,

        // si tu préfères relatif (au choix) :
        // questionMediaUrl: row.question_media_path,
        // mediaUrl: row.result_media_path,
      },
    });
  } catch (err) {
    console.error("GET /api/pages/:slug error:", err);
    return res.status(500).json({ ok: false, error: "Erreur serveur" });
  }
});

export default router;
