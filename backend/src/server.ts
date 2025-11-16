// backend/src/server.ts
import express from "express";
import cors from "cors";
import path from "path";

// Rutas
import { generateEmailsV2Router, emailsV2Router } from "./routes/generateEmailV2";
import { uploadToGcpRouter } from "./routes/uploadToGCP";
import { historyRouter } from "./routes/history";
import generatedRouter from "./routes/generated";
import { sfmcRouter } from "./routes/sfmc";

const app = express();
app.set("trust proxy", true);

// ===== CORS con lista blanca =====
/**
 * Orígenes permitidos:
 * - Lee FRONTEND_ORIGINS (coma-separado)
 * - Defaults seguros para dev (Vite y Docker front)
 */
const defaultAllowed = [
  "http://localhost:5173", // Vite dev
  "http://localhost:8081", // Front en Docker local
];
const envAllowed = (process.env.FRONTEND_ORIGINS || "")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

const allowedOrigins = [...new Set([...defaultAllowed, ...envAllowed])];

app.use(
  cors({
    origin: (origin, cb) => {
      // Requests sin Origin (curl/healthchecks) se permiten
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`Origin not allowed: ${origin}`));
    },
    credentials: false,
  })
);

// ===== Body parsers (tamaños grandes por base64 de imágenes) =====
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// ===== Static /generated (fallback local en disco) =====
const GENERATED_DIR =
  (process.env.GENERATED_BASE_PATH && path.resolve(process.env.GENERATED_BASE_PATH)) ||
  path.resolve(__dirname, "..", "public", "generated");
console.log("🖼  Local /generated fallback dir:", GENERATED_DIR);

// ====== Rutas API ======
app.use("/api/generate-emails-v2", generateEmailsV2Router); // POST /
app.use("/api/emails-v2", emailsV2Router);                   // PUT /:batchId
app.use("/api/upload-to-gcp", uploadToGcpRouter);            // POST /
app.use("/api/history", historyRouter);                      // GET /?type=emails_v2
app.use("/api/sfmc", sfmcRouter);                            // POST /draft-email

// Rutas /api/generated y /generated (JSON + redirect a GCS)
app.use(generatedRouter);

// Static local (último, como fallback)
app.use(
  "/generated",
  express.static(GENERATED_DIR, {
    fallthrough: true,
    maxAge: "1h",
    etag: true,
  })
);

// ===== Health endpoints =====
app.get("/healthz", (_req, res) => res.status(200).send("ok"));
app.get("/readyz", (_req, res) => res.status(200).send("ready"));

// ===== Error handler (último) =====
app.use(
  (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("🔥 Unhandled error:", err?.stack || err);
    res.status(500).json({ error: err?.message || "Internal Server Error" });
  }
);

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log("🌐 Allowed CORS origins:", allowedOrigins.join(", ") || "(none)");
});
