// backend/src/routes/uploadToGCP.ts
import "dotenv/config";
import { Router } from "express";
import fs from "fs/promises";
import path from "path";
import {
  uploadJson,
  uploadFileFromDisk,
  withPrefix,
  detectContentTypeByExt,
  ensureReadUrl,
} from "../services/gcpStorage";

export const uploadToGcpRouter = Router();

function consoleUrlFromGs(gsUri: string): string | null {
  try {
    if (!gsUri?.startsWith("gs://")) return null;
    const without = gsUri.slice("gs://".length);
    const slash = without.indexOf("/");
    if (slash <= 0) return null;
    const bucket = without.slice(0, slash);
    const key = without.slice(slash + 1);
    const project = process.env.GCP_PROJECT_ID || "";
    const encodedKey = encodeURIComponent(key);
    const base = "https://console.cloud.google.com/storage/browser/_details";
    const q = project ? `?project=${encodeURIComponent(project)}` : "";
    return `${base}/${bucket}/${encodedKey}${q}`;
  } catch {
    return null;
  }
}

/**
 * POST /api/upload-to-gcp
 * Body: { batchId: string, type?: 'emails'|'emails_v2'|'blog'|'ads'|'social'|'meta' }
 */
uploadToGcpRouter.post("/", async (req, res) => {
  try {
    const { batchId, type = "emails" } = req.body || {};
    if (!batchId) return res.status(400).json({ ok: false, error: "batchId requerido" });

    const validTypes = ["emails", "emails_v2", "blog", "ads", "social", "meta"] as const;
    if (!validTypes.includes(type)) {
      return res
        .status(400)
        .json({ ok: false, error: `type inválido. Usa uno de: ${validTypes.join(", ")}` });
    }

    const batchDir = path.join(__dirname, "..", "public", "generated", type, batchId);
    const exists = await fs.stat(batchDir).catch(() => null);
    if (!exists) {
      return res.status(404).json({ ok: false, error: `No existe el directorio local: ${batchDir}` });
    }

    const batchJsonPath = path.join(batchDir, "batch.json");
    const batchJsonExists = await fs.stat(batchJsonPath).catch(() => null);
    if (!batchJsonExists) {
      return res.status(404).json({ ok: false, error: "batch.json no encontrado en el lote" });
    }

    let json: any;
    try {
      const jsonRaw = await fs.readFile(batchJsonPath, "utf-8");
      json = JSON.parse(jsonRaw);
    } catch {
      return res.status(400).json({ ok: false, error: "batch.json inválido o corrupto" });
    }

    const jsonKeyRel = `${type}/${batchId}/batch.json`;
    const jsonKey = withPrefix(jsonKeyRel);
    const upJson = await uploadJson(jsonKey, json);
    const jsonUrl = upJson.url || (await ensureReadUrl(jsonKey));
    const jsonConsole = consoleUrlFromGs(upJson.gsUri);

    const manifestPath = path.join(batchDir, "_manifest.json");
    const manifestExists = await fs.stat(manifestPath).catch(() => null);
    let uploadedManifest:
      | { key: string; url: string; gsUri: string; consoleUrl: string | null }
      | null = null;

    if (manifestExists) {
      try {
        const raw = await fs.readFile(manifestPath, "utf-8");
        const manifest = JSON.parse(raw);
        const mKeyRel = `${type}/${batchId}/_manifest.json`;
        const mKey = withPrefix(mKeyRel);
        const up = await uploadJson(mKey, manifest);
        const mUrl = up.url || (await ensureReadUrl(mKey));
        uploadedManifest = {
          key: mKey,
          url: mUrl,
          gsUri: up.gsUri,
          consoleUrl: consoleUrlFromGs(up.gsUri),
        };
      } catch (e) {
        console.warn("[upload-to-gcp] _manifest.json no válido o error al subir:", e);
      }
    }

    const allFiles = await fs.readdir(batchDir);
    const filesToUpload = allFiles.filter((f) => {
      if (f === "batch.json" || f === "_manifest.json") return false;
      if (f.startsWith(".")) return false;
      if (f.endsWith(".tmp") || /\.tmp\./i.test(f)) return false;
      return true;
    });

    const uploadPromises = filesToUpload.map(async (filename) => {
      const localPath = path.join(batchDir, filename);
      const stats = await fs.stat(localPath);
      if (!stats.isFile()) return null;

      const keyRel = `${type}/${batchId}/${filename}`;
      const key = withPrefix(keyRel);
      const contentType = detectContentTypeByExt(filename);

      const result = await uploadFileFromDisk(localPath, key, { contentType });
      const url = result.url || (await ensureReadUrl(key));

      return {
        file: filename,
        gsUri: result.gsUri,
        url,
        key,
        contentType,
        size: stats.size,
        consoleUrl: consoleUrlFromGs(result.gsUri),
      };
    });

    const filesUploaded = (await Promise.all(uploadPromises)).filter(Boolean) as Array<{
      file: string;
      gsUri: string;
      url: string;
      key: string;
      contentType?: string;
      size: number;
      consoleUrl: string | null;
    }>;

    const prefix = process.env.GCP_PREFIX || "dev";
    const objectRoot = `${prefix}/${type}/${batchId}/`;

    return res.json({
      ok: true,
      message: `Lote subido correctamente a ${objectRoot}`,
      type,
      batchId,
      prefix,
      objectRoot,
      uploaded: {
        json: { key: jsonKey, url: jsonUrl, gsUri: upJson.gsUri, consoleUrl: jsonConsole },
        manifest: uploadedManifest,
        files: filesUploaded,
      },
      fileCount: {
        total: filesUploaded.length + 1 + (uploadedManifest ? 1 : 0),
        nonJson: filesUploaded.length,
      },
    });
  } catch (e: any) {
    console.error("❌ Error en upload-to-gcp:", e);
    res.status(500).json({
      ok: false,
      error: e?.message || "Error subiendo a GCP",
      stack: process.env.NODE_ENV === "development" ? e.stack : undefined,
    });
  }
});
