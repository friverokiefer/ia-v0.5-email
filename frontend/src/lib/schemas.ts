// frontend/src/lib/schemas.ts

export type Field =
  | {
      id: string;
      label: string;
      type: "text" | "url";
      required?: boolean;
      maxLength?: number;
      placeholder?: string;
    }
  | { id: string; label: string; type: "textarea"; required?: boolean; maxLength?: number; placeholder?: string }
  | { id: string; label: string; type: "select" | "radio"; required?: boolean; options: string[] }
  | { id: string; label: string; type: "multiselect"; required?: boolean; options: string[] }
  | { id: string; label: string; type: "number"; required?: boolean; min?: number; max?: number };

export type Schema = {
  id: "google_ads" | "meta_ads" | "social_posts" | "blog_article";
  title: string;
  fields: Field[];
  image_formats?: any[];
  output_contract?: Record<string, any>;
};

/* ----------------------- GOOGLE ADS ----------------------- */

export const GOOGLE_ADS: Schema = {
  id: "google_ads",
  title: "Google Ads",
  fields: [
    {
      id: "producto_servicio",
      label: "Producto/servicio",
      type: "text",
      required: true,
      placeholder: "Crédito de consumo",
    },
    {
      id: "objetivo",
      label: "Objetivo",
      type: "select",
      required: true,
      options: ["Tráfico", "Leads", "Llamadas", "Conversiones"],
    },
    {
      id: "audiencia",
      label: "Audiencia/Cluster",
      type: "select",
      required: true,
      options: ["Jóvenes (primer auto)", "Independientes", "PYME", "Empleado dependiente", "Jubilados"],
    },
    { id: "propuesta_valor", label: "Propuesta de valor (1–2 frases)", type: "textarea", required: true, maxLength: 180 },
    { id: "cta", label: "CTA", type: "select", required: true, options: ["Simular", "Solicitar", "Cotizar", "Abrir cuenta", "Llamar"] },
    { id: "landing_url", label: "URL destino", type: "url", required: true },
    { id: "formato", label: "Formato", type: "radio", required: true, options: ["RSA", "Display"] },

    // Solo RSA
    { id: "keywords_tema", label: "Palabras clave (solo RSA)", type: "textarea", required: false, maxLength: 200 },
    { id: "path1", label: "Path 1 (opcional, RSA)", type: "text", maxLength: 15 },
    { id: "path2", label: "Path 2 (opcional, RSA)", type: "text", maxLength: 15 },

    // Solo Display
    {
      id: "display_aspect_ratios",
      label: "Relaciones de aspecto (Display)",
      type: "multiselect",
      options: ["1.91:1 (1200x628)", "1:1 (1080x1080)"],
    },
  ],
  image_formats: [
    { when: { formato: "Display" }, ratios: ["1.91:1", "1:1"], sizes: { "1.91:1": "1200x628", "1:1": "1080x1080" } },
  ],
  output_contract: {
    RSA: ["headlines[] (<=30)", "descriptions[] (<=90)", "paths_sugeridos", "ad_variants[]"],
    Display: ["headline (<=40)", "primary_text (<=90)", "image_prompts[{ratio,size,prompt}]"],
  },
};

/* ------------------------- META ADS ------------------------ */

export const META_ADS: Schema = {
  id: "meta_ads",
  title: "Meta Ads",
  fields: [
    { id: "objetivo", label: "Objetivo", type: "select", required: true, options: ["Tráfico", "Leads", "Mensajes", "Conversiones"] },
    { id: "plataformas", label: "Plataformas", type: "multiselect", required: true, options: ["Facebook", "Instagram"] },
    { id: "formatos", label: "Formatos", type: "multiselect", required: true, options: ["Feed 1:1", "Story/Reel 9:16"] },
    {
      id: "audiencia",
      label: "Audiencia/Cluster",
      type: "select",
      required: true,
      options: ["Jóvenes (primer auto)", "Independientes", "PYME", "Empleado dependiente", "Jubilados"],
    },
    { id: "propuesta_valor", label: "Propuesta de valor (1–2 frases)", type: "textarea", required: true, maxLength: 180 },
    { id: "oferta", label: "Oferta/Promo (opcional)", type: "text", maxLength: 80 },
    { id: "cta", label: "CTA", type: "select", required: true, options: ["Solicitar", "Simular", "Enviar mensaje", "Más info", "Llamar"] },
    { id: "landing_url", label: "URL destino", type: "url", required: true },
  ],
  image_formats: [
    { when: { formatos: "Feed 1:1" }, ratios: ["1:1"], sizes: { "1:1": "1080x1080" } },
    { when: { formatos: "Story/Reel 9:16" }, ratios: ["9:16"], sizes: { "9:16": "1080x1920" } },
  ],
  output_contract: {
    Feed_1_1: ["primary_text (<=150)", "headline (<=40)", "image_prompt{ratio:'1:1',size:'1080x1080'}"],
    Story_9_16: ["hook (<=60)", "overlay_text (<=12 palabras)", "storyboard_3_pasos", "poster_prompt{ratio:'9:16',size:'1080x1920'}"],
  },
};

/* ----------------------- SOCIAL POSTS ---------------------- */

export const SOCIAL_POSTS: Schema = {
  id: "social_posts",
  title: "Publicaciones RRSS",
  fields: [
    {
      id: "plataformas",
      label: "Plataformas",
      type: "multiselect",
      required: true,
      options: ["LinkedIn", "Instagram", "Facebook"],
    },
    {
      id: "objetivo",
      label: "Objetivo",
      type: "select",
      required: true,
      options: ["Alcance", "Engagement", "Leads", "Tráfico"],
    },
    {
      id: "formatos",
      label: "Formato",
      type: "multiselect",
      required: true,
      // Renombrado: sin “video”; es imagen vertical
      options: ["Post 1:1", "Carrusel 1:1", "Post 9:16"],
    },
    { id: "tema", label: "Tema/idea del post", type: "text", required: true, maxLength: 120, placeholder: "Ej: Beneficios de abrir cuenta sin costo" },
    {
      id: "cta",
      label: "CTA",
      type: "select",
      required: true,
      options: ["Conoce más", "Solicitar", "Descargar", "Inscribirme", "Hablar con asesor"],
    },
    { id: "url", label: "URL (si aplica)", type: "url", required: false, placeholder: "https://…" },
  ],
  image_formats: [
    { when: { formatos: "Post 1:1" }, ratios: ["1:1"], sizes: { "1:1": "1080x1080" } },
    { when: { formatos: "Carrusel 1:1" }, ratios: ["1:1"], sizes: { "1:1": "1080x1080" }, count_hint: 5 },
    { when: { formatos: "Post 9:16" }, ratios: ["9:16"], sizes: { "9:16": "1080x1920" } },
  ],
  output_contract: {
    Post_1_1: ["caption_por_plataforma", "image_prompt{ratio:'1:1',size:'1080x1080'}"],
    Carrusel_1_1: ["titulos_slides[5]", "caption_por_plataforma", "image_prompts[5]{ratio:'1:1',size:'1080x1080'}"],
    Post_9_16: ["caption_por_plataforma", "image_prompt{ratio:'9:16',size:'1080x1920'}"],
  },
};

/* -------------------------- BLOG -------------------------- */

export const BLOG: Schema = {
  id: "blog_article",
  title: "Artículo de Blog",
  fields: [
    { id: "keyword", label: "Tema/keyword principal", type: "text", required: true },
    {
      id: "intencion",
      label: "Intención de búsqueda",
      type: "select",
      required: true,
      options: ["Informacional", "Transaccional", "Comparativa", "Navegacional"],
    },
    { id: "audiencia", label: "Público objetivo", type: "select", required: true, options: ["Prospectos fríos", "Interesados", "Clientes"] },
    { id: "angulo", label: "Ángulo", type: "select", required: true, options: ["Guía", "Checklist", "Caso de uso", "Comparativa", "Mitos/FAQ"] },
    { id: "longitud", label: "Extensión objetivo", type: "select", required: true, options: ["800–1000", "1200–1500", "1800–2200"] },
    { id: "cta", label: "CTA final", type: "select", required: true, options: ["Simular crédito", "Hablar con un asesor", "Descargar guía", "Suscribirse"] },
  ],
  image_formats: [{ ratios: ["1.91:1"], sizes: { "1.91:1": "1200x630" } }],
  output_contract: {
    texto: ["h1 (<=60)", "intro (80–120)", "outline H2/H3", "cuerpo_md", "conclusion", "cta_bloque"],
    seo: ["title_tag (<=60)", "meta_description (<=155)", "slug"],
    imagenes: ["hero_prompt{ratio:'1.91:1',size:'1200x630'}", "apoyos_prompts (opcional)"],
  },
};

/* ==================== Validador SFMC payload ==================== */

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
  htmlTemplate: string;
};

export type SfmcDraftEmailPayload = {
  categoryId: number;
  image: SfmcImageInput;
  email: SfmcEmailInput;
  batch?: { id: string; meta?: Record<string, unknown> };
  dryRun?: boolean;
};

export function validateSfmcDraftEmailPayload(p: any): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const isNonEmpty = (s: any) => typeof s === "string" && s.trim().length > 0;

  if (typeof p?.categoryId !== "number" || !Number.isFinite(p.categoryId)) {
    errors.push("categoryId debe ser number");
  }

  const img = p?.image;
  if (!img || typeof img !== "object") {
    errors.push("image es requerido");
  } else {
    if (!isNonEmpty(img.name)) errors.push("image.name es requerido");
    if (!["png", "jpg", "jpeg", "gif"].includes(String(img.extension).toLowerCase())) {
      errors.push("image.extension inválido (png|jpg|jpeg|gif)");
    }
    if (!isNonEmpty(img.base64) && !isNonEmpty(img.gcsUrl)) {
      errors.push("image.base64 o image.gcsUrl es requerido");
    }
  }

  const em = p?.email;
  if (!em || typeof em !== "object") {
    errors.push("email es requerido");
  } else {
    if (!isNonEmpty(em.name)) errors.push("email.name es requerido");
    if (!isNonEmpty(em.subject)) errors.push("email.subject es requerido");
    if (!isNonEmpty(em.htmlTemplate)) errors.push("email.htmlTemplate es requerido");
  }

  return { ok: errors.length === 0, errors };
}
