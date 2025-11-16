// frontend/src/lib/api.ts

/**
 * Base de API:
 * - En dev (Vite): base "" (usa proxy /api).
 * - En prod (Cloud Run): define VITE_API_BASE=https://<tu-servicio>.run.app
 * - Si no hay proxy ni VITE_API_BASE: fallback http://localhost:8080
 */
export const API_BASE: string =
  ((import.meta as any).env?.VITE_API_BASE as string | undefined)?.replace(/\/+$/, "") ||
  ((import.meta as any).env?.DEV ? "" : "http://localhost:8080");

/** Timeout helper */
function withTimeout(ms: number) {
  const c = new AbortController();
  const id = setTimeout(() => c.abort(), ms);
  return { signal: c.signal, clear: () => clearTimeout(id) };
}

/** Lee respuesta como JSON si corresponde; si no, como texto.
 *  Devuelve `unknown` y el caller castea según su tipo esperado.
 */
async function parseSmart(res: Response): Promise<unknown> {
  if (res.status === 204) return undefined;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return await res.json();
  const text = await res.text();
  // si no es JSON, devolvemos un objeto estándar con `error`
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
}

/** fetch JSON robusto + timeout + bubbling de error detallado */
export async function fetchJson<T>(
  path: string,
  init?: RequestInit,
  opts: { timeoutMs?: number } = {}
): Promise<T> {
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
      const payload = (await parseSmart(res)) as { message?: string; error?: string; detail?: any };
      const msg =
        payload?.message ||
        payload?.error ||
        `${res.status} ${res.statusText}` ||
        "Error desconocido";
      console.error("API error payload:", payload);
      throw new Error(msg);
    }

    return (await parseSmart(res)) as T;
  } finally {
    t.clear();
  }
}

/** POST JSON tipado */
export async function postJson<T>(
  path: string,
  body: unknown,
  opts?: { timeoutMs?: number }
): Promise<T> {
  return fetchJson<T>(path, { method: "POST", body: JSON.stringify(body) }, opts);
}

/** Devuelve una URL absoluta para imágenes. */
export function absoluteImageUrl(url?: string): string {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = window.location.origin.replace(/\/+$/, "");
  const path = url.startsWith("/") ? url : `/${url}`;
  return `${base}${path}`;
}

/** Sube un lote completo a GCP llamando al backend. */
export async function uploadToGCP(
  batchId: string,
  type: "emails" | "emails_v2" | "blog" | "ads" | "social" | "meta" = "emails_v2"
): Promise<any> {
  return postJson(`/api/upload-to-gcp`, { batchId, type });
}

/* ======================
 *  SFMC: Tipos y envío
 * ====================== */

export type SfmcDraftEmailPayload = {
  categoryId: number;
  image: {
    name: string;
    extension: "png" | "jpg" | "jpeg" | "gif";
    base64?: string;   // opcional si no usas gcsUrl
    gcsUrl?: string;   // recomendado: URL directa storage.googleapis.com/<bucket>/...
  };
  email: {
    name: string;
    subject: string;
    preheader?: string;
    htmlTemplate: string; // usa {{IMAGE_URL}} para que el backend la reemplace por publishedURL
  };
  batch?: { id: string; meta?: Record<string, any> };
  dryRun?: boolean;
};

export type SfmcDraftEmailResponse = {
  ok: boolean;
  batchId?: string;
  image?: { id: number; publishedURL: string };
  email?: { id: number; customerKey?: string };
  error?: string;
  details?: any;
};

/** Enviar a Salesforce Marketing Cloud (crea asset imagen + email draft) */
export async function sendToSFMC(payload: SfmcDraftEmailPayload): Promise<SfmcDraftEmailResponse> {
  return postJson(`/api/sfmc/draft-email`, payload);
}
