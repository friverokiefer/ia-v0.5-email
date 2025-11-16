// frontend/src/components/Email2Workspace.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { EmailTrio, EmailV2Image } from "@/lib/apiEmailV2";
import { buildUniqueAssetName } from "@/lib/apiEmailV2";
import type { SfmcDraftEmailPayload } from "@/lib/api";
import { EmailPreview } from "./EmailPreview";

export type PreviewData = {
  subject: string;
  preheader: string;
  title: string;
  subtitle: string | null;
  content: string;
  heroUrl: string;
};

// === Config GCS para asegurar URLs absolutas ===
const VITE_GCS_BUCKET = (import.meta as any).env?.VITE_GCS_BUCKET || "";
const VITE_GCS_PREFIX = (import.meta as any).env?.VITE_GCS_PREFIX || "dev";

// Logo corporativo fijo (BICE)
const BICE_LOGO_URL =
  "https://image.info.bice.cl/lib/fe2b11717d6404787c1371/m/1/ed5676a1-10c5-4c03-b63b-4104eff6bdbd.png";

/** helpers url */
function isAbsoluteUrl(u?: string) {
  return !!u && /^https?:\/\//i.test(u);
}
function pathJoinAndEncode(...parts: (string | undefined | null)[]) {
  const segs: string[] = [];
  for (const p of parts) {
    if (!p) continue;
    const trimmed = String(p).replace(/^\/+|\/+$/g, "");
    if (!trimmed) continue;
    for (const s of trimmed.split("/")) {
      if (!s) continue;
      segs.push(encodeURIComponent(s));
    }
  }
  return segs.join("/");
}
function gcsDirectObjectUrl(batchId: string, fileName: string) {
  if (!VITE_GCS_BUCKET) return null;
  const path = pathJoinAndEncode(VITE_GCS_PREFIX, "emails_v2", batchId, fileName);
  return `https://storage.googleapis.com/${VITE_GCS_BUCKET}/${path}`;
}
function absoluteHeroUrl(batchId: string, img: EmailV2Image): string {
  const current = img?.heroUrl || "";
  if (isAbsoluteUrl(current)) return current;
  const candidate = img?.fileName || current || (img as any)?.url || "";
  if (!candidate) return current;
  const url = gcsDirectObjectUrl(batchId, candidate);
  return url || current;
}

/** normalizadores */
function normalizeTrio(t: EmailTrio): EmailTrio {
  const body = t?.body || ({} as any);
  return {
    ...t,
    subject: t?.subject ?? "",
    preheader: t?.preheader ?? "",
    body: {
      title: body?.title ?? "",
      subtitle: body?.subtitle ?? "",
      content: body?.content ?? "",
    },
  };
}
function detectImageExtension(
  img: EmailV2Image,
  fallback: "png" | "jpg" | "jpeg" | "gif" = "png"
): "png" | "jpg" | "jpeg" | "gif" {
  const src = (img.fileName || img.heroUrl || "").toLowerCase();
  if (/\.(png)(\?|#|$)/.test(src)) return "png";
  if (/\.(jpe?g)(\?|#|$)/.test(src)) return src.includes(".jpeg") ? "jpeg" : "jpg";
  if (/\.(gif)(\?|#|$)/.test(src)) return "gif";
  return fallback;
}

/** html utils */
function escapeHtml(s: string) {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
function bodyToHtml(raw: string) {
  const text = (raw || "").trim();
  if (!text) return "";
  const lines = text.split(/\r?\n/);
  const bulletLines = lines.every((l) => l.trim().startsWith("- "));
  if (bulletLines) {
    const items = lines
      .map((l) => `<li>${escapeHtml(l.replace(/^- +/, ""))}</li>`)
      .join("");
    return `<ul style="margin:0; padding-left:20px;">${items}</ul>`;
  }
  return escapeHtml(text).replace(/\n/g, "<br/>");
}

/** ====================== PLANTILLA SFMC (UTF-8 + layout corporativo) ====================== */
function buildSfmcHtmlTemplate(preview: PreviewData): string {
  const safeTitle = escapeHtml((preview.title || "").trim());
  const safeSubtitle = escapeHtml((preview.subtitle || "").trim());
  const safeBody = bodyToHtml(preview.content || "");

  const html = `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN" "http://www.w3.org/TR/html4/loose.dtd">
<html>
  <head>
    <!-- email-studio:template=bice_v1 -->
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
    <style type="text/css">
      ReadMsgBody{ width: 100%;}
      .ExternalClass {width: 100%;}
      .ExternalClass, .ExternalClass p, .ExternalClass span, .ExternalClass font, .ExternalClass td, .ExternalClass div {line-height: 100%;}
      body {-webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; margin:0 !important;}
      p { margin: 1em 0;}
      table td { border-collapse: collapse;}
      img { outline:0; }
      a img { border:none; }
      @-ms-viewport{ width: device-width;}
    </style>
    <style type="text/css">
      @media only screen and (max-width: 480px) {
        .container { width: 100% !important; }
        .content-padding{ padding: 4px !important; }
        .mobile-hidden { display: none !important; }
        .logo { display:block !important; padding:0 !important; }
        img { max-width:100% !important; height:auto !important; max-height:auto !important;}
        .header img{ max-width:100% !important; height:auto !important; max-height:auto !important; }
        .photo img { width:100% !important; max-width:100% !important; height:auto !important;}
        .responsive-td { width:100% !important; display:block !important; padding:0 !important; }
        body { padding:0 !important; font-size:16px !important; line-height:150% !important; }
        h1 { font-size:22px !important; line-height:normal !important; }
        h2 { font-size:20px !important; line-height:normal !important; }
        h3 { font-size:18px !important; line-height:normal !important; }
      }
      @media only screen and (max-width: 640px) {
        .container { width:100% !important; }
        .mobile-hidden { display:none !important; }
        .logo { display:block !important; padding:0 !important; }
        .photo img { width:100% !important; height:auto !important;}
      }
    </style>
    <!--[if mso]>
      <style type="text/css">
        body, table, td { font-family: Arial, Helvetica, sans-serif ; font-size:16px; color:#000000; line-height:1; }
      </style>
    <![endif]-->
  </head>
  <body bgcolor="#ffffff" text="#000000" style="background-color:#ffffff;color:#000000;padding:0;-webkit-text-size-adjust:none;font-size:16px;font-family:Arial,Helvetica,sans-serif;">
    <div style="font-size:0; line-height:0;">
      <custom name="opencounter" type="tracking"></custom>
    </div>

    <table width="100%" border="0" cellpadding="0" cellspacing="0" align="center">
      <tr><td align="center" valign="top"><custom type="header"/></td></tr>

      <tr>
        <td align="center">
          <table cellspacing="0" cellpadding="0" border="0" width="600" class="container" align="center">
            <tr><td>
              <table class="tb_properties border_style" style="background-color:#FFFFFF;" cellspacing="0" cellpadding="0" bgcolor="#ffffff" width="100%">
                <tr><td align="center" valign="top">
                  <table align="left" border="0" cellpadding="0" cellspacing="0" width="100%">
                    <tr>
                      <td class="content_padding" style="">
                        <table border="0" cellpadding="0" cellspacing="0" width="100%">
                          <tr>
                            <td align="center" class="header" valign="top">
                              <table align="left" border="0" cellpadding="0" cellspacing="0" width="100%">
                                <tbody>
                                  <tr>
                                    <td align="left" valign="top">
                                      <table cellspacing="0" cellpadding="0" style="width:100%">
                                        <tbody>
                                          <tr>
                                            <td class="responsive-td" valign="top" style="width:100%;">
                                              <!-- Marco principal con borde -->
                                              <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="border:1px solid #E4E4E4;background-color:#FFFFFF;min-width:100%;" class="slot-styling">
                                                <tr>
                                                  <td style="padding:0px;" class="slot-styling camarker-inner">
                                                    <!-- Logo -->
                                                    <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="background-color:transparent;min-width:100%;" class="stylingblock-content-wrapper">
                                                      <tr>
                                                        <td style="padding:20px 45px;" class="stylingblock-content-wrapper camarker-inner">
                                                          <table width="100%" cellspacing="0" cellpadding="0" role="presentation">
                                                            <tr>
                                                              <td align="right">
                                                                <img src="${BICE_LOGO_URL}" alt="Banco BICE" height="40" width="201" style="display:block;height:40px;width:201px;text-align:right;padding:0px;">
                                                              </td>
                                                            </tr>
                                                          </table>
                                                        </td>
                                                      </tr>
                                                    </table>

                                                    <!-- Título y bajada -->
                                                    <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="background-color:transparent;min-width:100%;" class="stylingblock-content-wrapper">
                                                      <tr>
                                                        <td style="padding:0 45px 12px 45px;" class="stylingblock-content-wrapper camarker-inner">
                                                          ${safeTitle ? `<h1 style="margin:0 0 8px 0;font-size:22px;line-height:1.2;color:#000000;">${safeTitle}</h1>` : ``}
                                                          ${safeSubtitle ? `<div style="font-size:16px;line-height:1.4;color:#6b7280;">${safeSubtitle}</div>` : ``}
                                                        </td>
                                                      </tr>
                                                    </table>

                                                    <!-- Hero -->
                                                    <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="min-width:100%;" class="stylingblock-content-wrapper">
                                                      <tr>
                                                        <td class="stylingblock-content-wrapper camarker-inner">
                                                          <table width="100%" cellspacing="0" cellpadding="0" role="presentation">
                                                            <tr>
                                                              <td align="center">
                                                                <img src="{{IMAGE_URL}}" alt="" width="714" style="display:block;padding:0px;text-align:center;border:0px solid transparent;height:auto;width:100%;">
                                                              </td>
                                                            </tr>
                                                          </table>
                                                        </td>
                                                      </tr>
                                                    </table>

                                                    <!-- Cuerpo -->
                                                    <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="background-color:transparent;min-width:100%;" class="stylingblock-content-wrapper">
                                                      <tr>
                                                        <td style="padding:20px 45px;" class="stylingblock-content-wrapper camarker-inner">
                                                          <div style="line-height:115%;font-size:14px;color:#777777;text-align:justify;">
                                                            ${safeBody}
                                                          </div>
                                                        </td>
                                                      </tr>
                                                    </table>

                                                    <!-- Footer simple -->
                                                    <table cellpadding="0" cellspacing="0" width="100%" role="presentation" class="stylingblock-content-wrapper" style="min-width:100%;">
                                                      <tr>
                                                        <td class="stylingblock-content-margin-cell" style="padding:0px 0px 10px;">
                                                          <table cellpadding="0" cellspacing="0" width="100%" role="presentation" style="background-color:transparent;min-width:100%;" class="stylingblock-content-wrapper">
                                                            <tr>
                                                              <td style="padding:10px 45px 40px;" class="stylingblock-content-wrapper camarker-inner">
                                                                <hr style="border:none;border-top:1px solid #E4E4E4;margin:0 0 12px 0;">
                                                                <div style="line-height:100%;color:#a6a6a6;font-size:13px;font-family:Arial,Helvetica,sans-serif;text-align:justify;">
                                                                  Sujeto a evaluación. Condiciones referenciales.
                                                                </div>
                                                              </td>
                                                            </tr>
                                                          </table>
                                                        </td>
                                                      </tr>
                                                    </table>

                                                  </td>
                                                </tr>
                                              </table>
                                            </td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </td>
                                  </tr>
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </td>
      </tr>

      <tr><td valign="top"><custom type="footer" /></td></tr>
    </table>
  </body>
</html>`;
  return html;
}

/** === COMPONENTE ======================================================= */
export function Email2Workspace({
  batchId,
  trios,
  images,
  showInternalPreview = true,
  onPreviewChange,
  onEditedChange,
  sfmcCategoryId,
  sfmcEmailName,
  onSendToSFMC,
}: {
  batchId: string;
  trios: EmailTrio[];
  images: EmailV2Image[];
  showInternalPreview?: boolean;
  onPreviewChange?: (data: PreviewData | null) => void;
  onEditedChange?: (trios: EmailTrio[]) => void;
  sfmcCategoryId?: number;
  sfmcEmailName?: string;
  onSendToSFMC?: (payload: SfmcDraftEmailPayload) => Promise<{ ok: boolean; [k: string]: any }>;
}) {
  const [edited, setEdited] = useState<EmailTrio[]>(() =>
    (trios || []).map((t) => normalizeTrio(t))
  );
  const [selectedTrio, setSelectedTrio] = useState<number | null>(edited.length ? 0 : null);
  const [selectedImage, setSelectedImage] = useState<number | null>(images.length ? 0 : null);

  const prevBatchRef = useRef<string | null>(null);

  // reset al cambiar batch
  useEffect(() => {
    if (prevBatchRef.current !== batchId) {
      prevBatchRef.current = batchId;
      const norm = (trios || []).map((t) => normalizeTrio(t));
      setEdited(norm);
      setSelectedTrio(norm.length ? 0 : null);
      setSelectedImage(images.length ? 0 : null);
      return;
    }
  }, [batchId]); // eslint-disable-line

  // sync trios
  useEffect(() => {
    if (prevBatchRef.current !== batchId) return;
    const norm = (trios || []).map((t) => normalizeTrio(t));
    setEdited(norm);
    setSelectedTrio((prev) => {
      if (norm.length === 0) return null;
      if (prev == null) return 0;
      return prev >= norm.length ? norm.length - 1 : prev;
    });
  }, [trios, batchId]);

  // sync imágenes
  useEffect(() => {
    if (prevBatchRef.current !== batchId) return;
    setSelectedImage((prev) => {
      const len = images.length;
      if (len === 0) return null;
      if (prev == null) return 0;
      return prev >= len ? len - 1 : prev;
    });
  }, [images, batchId]);

  useEffect(() => {
    onEditedChange?.(edited);
  }, [edited, onEditedChange]);

  function updateTrio(idx: number, patch: Partial<EmailTrio>) {
    setEdited((prev) => {
      if (!prev[idx]) return prev;
      const next = [...prev];
      next[idx] = normalizeTrio({ ...next[idx], ...patch });
      return next;
    });
  }
  function updateTrioBody(idx: number, patch: Partial<EmailTrio["body"]>) {
    setEdited((prev) => {
      if (!prev[idx]) return prev;
      const next = [...prev];
      next[idx] = normalizeTrio({ ...next[idx], body: { ...next[idx].body, ...patch } });
      return next;
    });
  }
  function autoResize(e: React.FormEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }

  // preview calculada
  const preview = useMemo<PreviewData | null>(() => {
    if (selectedTrio == null || selectedImage == null) return null;
    const t = edited[selectedTrio];
    const img = images[selectedImage];
    if (!t || !img) return null;
    return {
      subject: t.subject,
      preheader: t.preheader,
      title: (t.body?.title ?? "").trim(),
      subtitle: t.body?.subtitle ?? null,
      content: t.body?.content ?? "",
      heroUrl: absoluteHeroUrl(batchId, img),
    };
  }, [edited, images, selectedTrio, selectedImage, batchId]);

  useEffect(() => {
    onPreviewChange?.(preview);
  }, [preview, onPreviewChange]);

  /** Diagnóstico rápido */
  function validatePreview(pv: PreviewData | null) {
    const problems: string[] = [];
    if (!pv) problems.push("Preview vacío.");
    if (pv && !pv.subject) problems.push("Falta subject.");
    if (pv && !pv.preheader) problems.push("Falta preheader.");
    if (pv && !pv.heroUrl) problems.push("Falta heroUrl.");
    if (pv && pv.heroUrl && !isAbsoluteUrl(pv.heroUrl)) problems.push("heroUrl no absoluto.");
    if (!Number.isFinite(Number(sfmcCategoryId))) problems.push("sfmcCategoryId inválido.");
    if (problems.length) console.warn("[Email2Workspace] Diagnóstico:", problems);
    return problems;
  }

  /** Construye payload para /api/sfmc/draft-email */
  function buildSfmcPayload(): SfmcDraftEmailPayload | null {
    const issues = validatePreview(preview);
    if (issues.length) return null;
    const pv = preview!;
    const categoryId = Number(sfmcCategoryId);
    const emailName = (sfmcEmailName || `email_${batchId}_${Date.now()}`).slice(0, 128);
    const htmlTemplate = buildSfmcHtmlTemplate(pv);

    const img = images[selectedImage!];
    const { name: uniqueName, ext } = buildUniqueAssetName(img?.fileName || "hero.png", batchId);
    const gcsUrl =
      img?.fileName ? gcsDirectObjectUrl(batchId, img.fileName) ?? undefined : undefined;
    const extension = detectImageExtension(img, ext);

    return {
      categoryId,
      image: {
        name: uniqueName,
        extension,
        gcsUrl: gcsUrl || pv.heroUrl, // fallback a URL absoluta
      },
      email: {
        name: emailName,
        subject: pv.subject,
        preheader: pv.preheader,
        htmlTemplate,
      },
      batch: { id: batchId },
      dryRun: false,
    };
  }

  // Disparo opcional desde el componente (si lo conectas en el padre)
  async function handleSendToSFMC() {
    if (!onSendToSFMC) return;
    const payload = buildSfmcPayload();
    if (!payload) return;
    try {
      window.dispatchEvent(new CustomEvent("sfmc:draft-started"));
      const resp = await onSendToSFMC(payload);
      if (resp?.ok) {
        window.dispatchEvent(new CustomEvent("sfmc:draft-sent", { detail: resp }));
        setSelectedTrio(null);
        setSelectedImage(null);
        window.alert("Borrador creado en SFMC ✅");
      } else {
        window.dispatchEvent(new CustomEvent("sfmc:draft-error", { detail: resp }));
        window.alert(`No se pudo crear el borrador ❌\n${resp?.error || "Error desconocido"}`);
      }
    } catch (e: any) {
      console.error("Error al enviar a SFMC:", e);
      window.dispatchEvent(new CustomEvent("sfmc:draft-error", { detail: e }));
      window.alert(`No se pudo crear el borrador ❌\n${e?.message || e}`);
    }
  }

  const textarea =
    "w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500 resize-y leading-5";
  const cardStyle: React.CSSProperties = { flex: "0 0 clamp(320px, 33.333%, 420px)" };

  return (
    <div className="space-y-8">
      {/* TRÍOS */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-800">Sets de Contenido</h3>
          <p className="text-xs text-neutral-500">Edita y selecciona 1 set + 1 imagen.</p>
        </div>

        {edited.length === 0 ? (
          <div className="rounded-2xl border bg-white p-6 text-neutral-500">
            Genera contenido en la izquierda (Email 2.0).
          </div>
        ) : (
          <div className="edge-fade-x flex gap-4 pb-2 overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth overscroll-contain">
            {edited.map((t, idx) => {
              const active = selectedTrio === idx;
              return (
                <div
                  key={t.id ?? idx}
                  className={
                    "snap-start rounded-2xl border bg-white p-4 shadow-sm space-y-3 " +
                    (active ? "ring-2 ring-sky-500" : "")
                  }
                  style={cardStyle}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="trioSel"
                      checked={active}
                      onChange={() => setSelectedTrio(idx)}
                    />
                    <span className="text-xs font-medium text-neutral-600">Set #{idx + 1}</span>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium">Subject</label>
                    <textarea
                      className={textarea}
                      rows={1}
                      onInput={autoResize}
                      style={{ minHeight: 64, maxHeight: 200 }}
                      value={t.subject}
                      onChange={(e) => updateTrio(idx, { subject: e.target.value })}
                      placeholder="Asunto del correo"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium">Pre-header</label>
                    <textarea
                      className={textarea}
                      rows={1}
                      onInput={autoResize}
                      style={{ minHeight: 64, maxHeight: 200 }}
                      value={t.preheader}
                      onChange={(e) => updateTrio(idx, { preheader: e.target.value })}
                      placeholder="Texto de vista previa"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium">Título (opcional)</label>
                    <textarea
                      className={textarea}
                      rows={1}
                      onInput={autoResize}
                      style={{ minHeight: 64, maxHeight: 200 }}
                      value={t.body.title}
                      onChange={(e) => updateTrioBody(idx, { title: e.target.value })}
                      placeholder="Título del cuerpo"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium">Bajada (opcional)</label>
                    <textarea
                      className={textarea}
                      rows={1}
                      onInput={autoResize}
                      style={{ minHeight: 64, maxHeight: 200 }}
                      value={t.body.subtitle || ""}
                      onChange={(e) => updateTrioBody(idx, { subtitle: e.target.value })}
                      placeholder="Subtítulo del cuerpo"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium">Contenido</label>
                    <textarea
                      className={textarea}
                      rows={5}
                      onInput={autoResize}
                      style={{ minHeight: 390, maxHeight: 520 }}
                      value={t.body.content}
                      onChange={(e) => updateTrioBody(idx, { content: e.target.value })}
                      placeholder="Contenido del cuerpo (texto libre)"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* IMÁGENES */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-800">Imágenes</h3>
          <p className="text-xs text-neutral-500">Elige 1 imagen.</p>
        </div>

        {images.length === 0 ? (
          <div className="rounded-2xl border bg-white p-6 text-neutral-500">
            No hay imágenes generadas todavía.
          </div>
        ) : (
          <div className="edge-fade-x flex gap-4 pb-2 overflow-x-auto snap-x snap-mandatory scroll-smooth overscroll-contain">
            {images.map((img, idx) => {
              const active = selectedImage === idx;
              const hero = absoluteHeroUrl(batchId, img);
              return (
                <button
                  key={img.fileName ?? idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={
                    "snap-start group rounded-2xl border bg-white p-2 shadow-sm text-left transition " +
                    (active ? "ring-2 ring-sky-500" : "hover:shadow-md")
                  }
                  style={{ ...cardStyle }}
                  title={`Seleccionar imagen #${idx + 1}`}
                >
                  <div
                    className="w-full overflow-hidden rounded-xl bg-neutral-100 flex items-center justify-center"
                    style={{ aspectRatio: "16 / 9" }}
                  >
                    <img
                      src={hero}
                      alt={`Imagen ${idx + 1}`}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <div className="mt-2 text-xs text-neutral-600">
                    {img.fileName}
                    {img.meta?.size ? <span> • {img.meta.size}</span> : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* PREVIEW interno */}
      {showInternalPreview && (
        <section id="preview-email-v2">
          <h3 className="mb-3 text-base font-semibold text-gray-800">Vista previa</h3>

          {!preview ? (
            <div className="rounded-2xl border bg-white p-6 text-neutral-500">
              Selecciona un set de contenido y una imagen para ver la vista previa.
            </div>
          ) : (
            <EmailPreview
              subject={preview.subject}
              preheader={preview.preheader}
              title={preview.title || undefined}
              subtitle={preview.subtitle ?? undefined}
              body={preview.content}
              heroUrl={preview.heroUrl}
            />
          )}
        </section>
      )}

      {/* Botón opcional (si lo ocupas) */}
      {/* <button className="rounded-xl bg-sky-600 px-3 py-2 text-white" onClick={handleSendToSFMC}>
        Enviar a SFMC
      </button> */}
    </div>
  );
}
