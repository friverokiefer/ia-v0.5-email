// backend/src/routes/export.ts
import { Router } from "express";
import path from "path";
import fs from "fs/promises";
import fss from "fs";

export const exportRouter = Router();

/** Estructura unificada para exportar (derivada de emails_v2) */
type EmailItem = {
  campaign?: string;
  cluster?: string;
  version?: number;
  subject?: string;
  preheader?: string;
  body?: string;
  cta?: string;
  heroUrl?: string; // absoluta o relativa
};

function generatedDirForEmailsV2() {
  // /backend/src/public/generated/emails_v2
  return path.join(__dirname, "..", "public", "generated", "emails_v2");
}

async function readJsonSafe<T = any>(p: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(p, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function listDirSafe(p: string) {
  try {
    return await fs.readdir(p, { withFileTypes: true });
  } catch {
    return [];
  }
}

/**
 * Carga ítems de un lote emails_v2 desde /public/generated/emails_v2/<batchId>:
 * - Estructura esperada en batch.json:
 *   {
 *     batchId, campaign, cluster, trios: [{subject,preheader,body,cta,...}], images: [{heroUrl,...}]
 *   }
 * - Si no hay batch.json, intenta _batch.json, luego sueltos *.json, y por último desde imágenes.
 */
async function loadEmailV2BatchItems(batchId: string): Promise<EmailItem[]> {
  const baseDir = generatedDirForEmailsV2();
  const dir = path.join(baseDir, batchId);

  // 1) batch.json / _batch.json
  const batchJsonPath = path.join(dir, "batch.json");
  const underscoreBatchPath = path.join(dir, "_batch.json");
  const batchJson =
    (await readJsonSafe<any>(batchJsonPath)) ||
    (await readJsonSafe<any>(underscoreBatchPath));

  if (batchJson && (Array.isArray(batchJson.trios) || Array.isArray(batchJson.images))) {
    const trios: any[] = Array.isArray(batchJson.trios) ? batchJson.trios : [];
    const images: any[] = Array.isArray(batchJson.images) ? batchJson.images : [];
    const maxLen = Math.max(trios.length, images.length);

    const out: EmailItem[] = [];
    for (let i = 0; i < maxLen; i++) {
      const t = trios[i] || {};
      const img = images[i] || {};
      out.push({
        campaign: batchJson.campaign ?? "",
        cluster: batchJson.cluster ?? "",
        version: i + 1,
        subject: t?.subject ?? "",
        preheader: t?.preheader ?? "",
        body: t?.body?.content ?? t?.body ?? "",
        cta: t?.cta ?? "",
        heroUrl: img?.heroUrl ?? "",
      });
    }
    return out;
  }

  // 2) sueltos *.json (por si hay items individuales guardados)
  const dirents = await listDirSafe(dir);
  const jsonFiles = dirents
    .filter((d) => d.isFile() && d.name.endsWith(".json") && !d.name.startsWith("_"))
    .map((d) => d.name)
    .sort();

  const fromLooseJson: EmailItem[] = [];
  for (const jf of jsonFiles) {
    const obj = await readJsonSafe<any>(path.join(dir, jf));
    if (obj && typeof obj === "object") {
      // Intentamos mapear si tienen forma {subject, preheader, body, cta, heroUrl}
      fromLooseJson.push({
        campaign: obj.campaign ?? "",
        cluster: obj.cluster ?? "",
        version: obj.version ?? undefined,
        subject: obj.subject ?? obj?.body?.title ?? "",
        preheader: obj.preheader ?? obj?.body?.subtitle ?? "",
        body: obj.body?.content ?? obj.body ?? "",
        cta: obj.cta ?? "",
        heroUrl: obj.heroUrl ?? "",
      });
    }
  }
  if (fromLooseJson.length > 0) return fromLooseJson;

  // 3) fallback desde imágenes del directorio
  const imageFiles = dirents
    .filter((d) => d.isFile() && /\.(png|jpe?g|webp|gif)$/i.test(d.name))
    .map((d) => d.name)
    .sort();

  if (imageFiles.length > 0) {
    return imageFiles.map((f, i) => ({
      version: i + 1,
      subject: "",
      preheader: "",
      body: "",
      cta: "",
      heroUrl: `/generated/emails_v2/${batchId}/${f}`,
    }));
  }

  return [];
}

/** CSV escaping: fuerza comillas y duplica comillas internas */
function safeCsv(v: unknown) {
  if (v == null) return `""`;
  const s = String(v).replace(/"/g, '""');
  return `"${s}"`;
}

/** Construye URL absoluta con baseUrl si heroUrl es relativa */
function absolutize(baseUrl: string, heroUrl?: string) {
  if (!heroUrl) return "";
  if (/^https?:\/\//i.test(heroUrl)) return heroUrl;
  const left = baseUrl.replace(/\/$/, "");
  const right = heroUrl.startsWith("/") ? heroUrl : `/${heroUrl}`;
  return `${left}${right}`;
}

/**
 * GET /api/export/csv?batchId=...
 * CSV: campaign,cluster,version,subject,preheader,body,cta,heroUrl
 */
exportRouter.get("/export/csv", async (req, res) => {
  try {
    const batchId = String(req.query.batchId || "");
    if (!batchId) return res.status(400).send("batchId requerido");

    const items = await loadEmailV2BatchItems(batchId);
    if (!items || items.length === 0) {
      return res.status(404).send("Batch no encontrado o vacío");
    }

    const header = [
      "campaign",
      "cluster",
      "version",
      "subject",
      "preheader",
      "body",
      "cta",
      "heroUrl",
    ];
    const rows = items.map((it) => [
      safeCsv(it.campaign ?? ""),
      safeCsv(it.cluster ?? ""),
      safeCsv(it.version ?? ""),
      safeCsv(it.subject ?? ""),
      safeCsv(it.preheader ?? ""),
      safeCsv(it.body ?? ""),
      safeCsv(it.cta ?? ""),
      safeCsv(it.heroUrl ?? ""),
    ]);

    const csv = ["\uFEFF" + header.join(","), ...rows.map((r) => r.join(","))].join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${batchId}.csv"`);
    res.send(csv);
  } catch (e: any) {
    console.error("[export:csv] error:", e);
    res.status(500).send(e?.message || "Error exportando CSV");
  }
});

/**
 * GET /api/export/html?batchId=...&version=...&baseUrl=http://localhost:3001
 * Exporta una versión a HTML simple (útil para vista previa/descarga).
 * Si no se pasa version, toma la 1 o la primera disponible.
 */
exportRouter.get("/export/html", async (req, res) => {
  try {
    const batchId = String(req.query.batchId || "");
    const version = Number(req.query.version || 1);
    const baseUrl = String(req.query.baseUrl || "http://localhost:3001");
    if (!batchId) return res.status(400).send("batchId requerido");

    const items = await loadEmailV2BatchItems(batchId);
    if (!items || items.length === 0) {
      return res.status(404).send("Batch no encontrado o vacío");
    }

    let item =
      items.find((it) => Number(it.version) === version) ||
      items[0];

    const heroAbs = absolutize(baseUrl, item.heroUrl);

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(item.subject ?? "")}</title>
<meta name="description" content="${escapeHtml(item.preheader ?? "")}" />
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;margin:0;padding:0;background:#f6f7f9;color:#111}
  .container{max-width:720px;margin:0 auto;background:#fff}
  .hero img{display:block;width:100%;height:auto}
  .content{padding:24px}
  h1{font-size:22px;margin:0 0 8px}
  p{line-height:1.6;white-space:pre-wrap}
  .cta{margin-top:16px}
  .cta a{display:inline-block;padding:10px 16px;background:#111;color:#fff;text-decoration:none;border-radius:8px}
</style>
</head>
<body>
  <div class="container">
    <div class="hero">${heroAbs ? `<img src="${escapeAttr(heroAbs)}" alt="Hero" />` : ""}</div>
    <div class="content">
      <h1>${escapeHtml(item.subject ?? "")}</h1>
      ${item.preheader ? `<p><em>${escapeHtml(item.preheader)}</em></p>` : ""}
      <p>${escapeHtml(item.body ?? "")}</p>
      ${
        item.cta
          ? `<div class="cta"><a href="#" target="_blank" rel="noreferrer">${escapeHtml(
              item.cta
            )}</a></div>`
          : ""
      }
    </div>
  </div>
</body>
</html>`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${batchId}_v${version}.html"`);
    res.send(html);
  } catch (e: any) {
    console.error("[export:html] error:", e);
    res.status(500).send(e?.message || "Error exportando HTML");
  }
});

function escapeHtml(s: string) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
function escapeAttr(s: string) {
  return escapeHtml(s).replace(/"/g, "&quot;");
}
