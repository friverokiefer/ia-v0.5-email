// frontend/src/lib/apiEmailV2.ts

// Base de API:
const RAW_BASE = (import.meta as any).env?.VITE_API_BASE as string | undefined;
export const API_BASE =
  (RAW_BASE && RAW_BASE.replace(/\/+$/, "")) ||
  ((import.meta as any).env?.DEV ? "" : "http://localhost:8080");

/** ========= Tipos Email 2.0 ========= **/
export type EmailV2Feedback = {
  subject?: string;
  preheader?: string;
  bodyContent?: string;
  /** Compat antigua */
  body?: string;
};

export type GenerateV2Payload = {
  campaign: string;
  cluster: string;
  trios: number;   // 1..5
  images?: number; // 1..5
  feedback?: EmailV2Feedback;
};

export type EmailTrio = {
  id: number; // 1..N
  subject: string;
  preheader: string;
  body: {
    title: string;
    subtitle?: string | null;
    content: string;
  };
  cta?: string;
};

export type EmailV2Image = {
  fileName: string;
  heroUrl: string; // absoluta (GCS) o relativa con proxy
  meta?: {
    model?: string;
    size?: string;
    quality?: "standard" | "hd" | "low" | "medium" | "high" | "auto" | string;
    width?: number;
    height?: number;
    sizeNormalized?: string;
  };

  // === NUEVO: metadatos para históricos SFMC ===
  sfmc?: {
    assetId?: number;
    publishedURL?: string;
    assetNameFinal?: string;
    savedAt?: string; // ISO
  };
};

export type GenerateV2Response = {
  batchId: string;
  createdAt?: string;
  trios: EmailTrio[];
  images: EmailV2Image[];
  bucketRoot?: string;
  jsonUrl?: string;
  manifestUrl?: string;
};

export type SaveV2Response = {
  ok: boolean;
  batchId: string;
  trioCount: number;
  imageCount: number;
  updatedAt: string;
};

/** ================== Helpers ================== */
function withTimeout(ms: number) {
  const c = new AbortController();
  const id = setTimeout(() => c.abort(), ms);
  return { signal: c.signal, clear: () => clearTimeout(id) };
}

async function apiJson<T>(path: string, init?: RequestInit, opts: { timeoutMs?: number } = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const { timeoutMs = 45000 } = opts;

  const t = withTimeout(timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
      signal: t.signal,
      ...init,
    });

    if (!res.ok) {
      try {
        const data = await res.json();
        const msg = data?.error || `${res.status} ${res.statusText}`;
        if (data?.details) console.error("API error details:", data.details);
        throw new Error(msg);
      } catch {
        const text = await res.text().catch(() => "");
        const msg = text || `${res.status} ${res.statusText}`;
        throw new Error(msg);
      }
    }

    return (await res.json()) as T;
  } finally {
    t.clear();
  }
}

/** Normaliza base/extension y arma un nombre único corto */
export function slugBaseName(name: string): { base: string; ext: string } {
  const n = name.trim().replace(/\s+/g, "_");
  const dot = n.lastIndexOf(".");
  if (dot > -1) {
    return {
      base: n.slice(0, dot).replace(/[^A-Za-z0-9._-]/g, ""),
      ext: n.slice(dot + 1).toLowerCase(),
    };
  }
  return { base: n.replace(/[^A-Za-z0-9._-]/g, ""), ext: "png" };
}

export function buildUniqueAssetName(
  hintFileName: string,
  batchId: string,
  now: number = Date.now()
): { name: string; ext: "png" | "jpg" | "jpeg" | "gif" } {
  const { base, ext } = slugBaseName(hintFileName || "hero.png");
  const safeExt = (ext === "jpeg" || ext === "jpg" || ext === "png" || ext === "gif" ? ext : "png") as
    "png" | "jpg" | "jpeg" | "gif";
  const ts = String(now).slice(-8);
  const b = batchId.replace(/[^A-Za-z0-9_-]/g, "");
  const candidate = `${base}_${b}_${ts}.${safeExt}`;
  const trimmed = candidate.length > 128 ? candidate.slice(0, 123) + "." + safeExt : candidate;
  return { name: trimmed, ext: safeExt };
}

/** ================== Endpoints ================== */
export async function generateEmailsV2(payload: GenerateV2Payload): Promise<GenerateV2Response> {
  const safeTrios = Math.max(1, Math.min(5, Number(payload.trios) || 1));
  const safeImages =
    payload.images == null ? undefined : Math.max(1, Math.min(5, Number(payload.images)));

  let feedback = payload.feedback ? { ...payload.feedback } : undefined;
  if (feedback && (feedback as any).body && !feedback.bodyContent) {
    feedback.bodyContent = (feedback as any).body;
    delete (feedback as any).body;
  }

  const body = { ...payload, trios: safeTrios, images: safeImages, feedback };
  return apiJson<GenerateV2Response>("/api/generate-emails-v2", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateEmailsV2(batchId: string, trios: EmailTrio[]): Promise<SaveV2Response> {
  return apiJson<SaveV2Response>(`/api/emails-v2/${encodeURIComponent(batchId)}`, {
    method: "PUT",
    body: JSON.stringify({ trios }),
  });
}

export async function renderEmailHtml(args: {
  batchId?: string;
  selectedTrio?: number;
  selectedImage?: number;
  save?: boolean;
  fileName?: string;
  data: {
    subject: string;
    preheader?: string;
    body: string;
    cta?: string;
    heroUrl?: string;
    brandColor?: string;
    unsubscribeUrl?: string;
    companyAddress?: string;
    companyName?: string;
    heroAlt?: string;
    baseUrl?: string;
  };
}): Promise<{ ok: boolean; html?: string; url?: string; key?: string; error?: string }> {
  return apiJson(`/api/generate-emails-v2/render-email-html`, {
    method: "POST",
    body: JSON.stringify(args),
  });
}

/** ================== SFMC Draft Email ================== */

export type SfmcImageInput = {
  name: string;
  extension: "png" | "jpg" | "jpeg" | "gif";
  base64?: string;
  gcsUrl?: string;
};

export type SfmcEmailInput = {
  name: string;
  subject: string;
  preheader?: string;
  htmlTemplate: string; // usar {{IMAGE_URL}} donde va el src
};

export type SfmcBatchMeta = { id: string; meta?: Record<string, unknown> };

export type SfmcDraftEmailPayload = {
  categoryId: number;
  image: SfmcImageInput;
  email: SfmcEmailInput;
  batch?: SfmcBatchMeta;
  dryRun?: boolean;
};

export type SfmcDraftEmailResponse = {
  ok: boolean;
  result?: {
    step?: {
      uploadImage?: { id: number; publishedURL: string; assetNameFinal?: string };
      createEmailDraft?: { id: number; customerKey?: string };
      persisted?: boolean;
      persistError?: string;
    };
  };
  error?: string;
};

export async function postSfmcDraftEmail(
  payload: SfmcDraftEmailPayload,
  opts?: { timeoutMs?: number }
): Promise<SfmcDraftEmailResponse> {
  return apiJson<SfmcDraftEmailResponse>("/api/sfmc/draft-email", {
    method: "POST",
    body: JSON.stringify(payload),
  }, opts);
}
