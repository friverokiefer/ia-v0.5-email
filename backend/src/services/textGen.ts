// backend/src/services/textGen.ts
/**
 * Fallback determinístico (sin LLM) para emails.
 * Útil si hay rate-limits, fallos de red o activas FALLBACK_TEXT_ONLY=1.
 */
export type Feedback = { subject?: string; preheader?: string; body?: string };

const CTAS: Record<string, string[]> = {
  "Crédito de consumo": ["Solicitar ahora", "Simular crédito", "Hablar con un asesor"],
  "Consolidación de deudas": ["Evaluar consolidación", "Simular nueva cuota", "Hablar con un asesor"],
  "Crédito hipotecario": ["Simular dividendo", "Pedir asesoría", "Postular"],
  "Tarjeta de crédito": ["Solicitar tarjeta", "Conocer beneficios", "Pedir evaluación"],
  "Seguros de auto": ["Cotizar seguro", "Conocer coberturas", "Hablar con ejecutivo"],
  "Seguros de vida": ["Cotizar plan", "Calcular prima", "Asesoría online"],
  "Cuenta corriente PyME": ["Abrir cuenta PyME", "Agendar llamada", "Conocer requisitos"],
  "Fondos mutuos / Inversión": ["Invertir hoy", "Conocer portafolios", "Hablar con asesor"],
};

const SUBJECTS: Record<string, string[]> = {
  "Crédito de consumo": [
    "Tu auto nuevo con crédito simple",
    "Postula en minutos y obtén respuesta rápida",
    "Cuotas flexibles para lo que necesitas",
    "Financia hoy con tasa competitiva",
    "Ordena tus planes con un crédito claro",
  ],
  "Consolidación de deudas": [
    "Une tus deudas en una sola cuota",
    "Menos estrés: una cuota, mejor tasa",
    "Consolida y respira: orden financiero",
    "Simplifica tu mes: consolida hoy",
    "Mejora condiciones, una sola cuota",
  ],
};

const CLUSTER_TONE: Record<string, string> = {
  "Preaprobados (alto score)": "Destaca rapidez y trato preferente.",
  "Jóvenes (primer auto / primera tarjeta)": "Dale el primer paso con confianza.",
  "Padres con hijos": "Seguridad y tranquilidad para la familia primero.",
  "Emprendedores PyME": "Impulsa tu negocio con soluciones ágiles.",
  "Clientes con deuda alta": "Enfoque en alivio, orden y mejores condiciones.",
  "Usuarios con sueldo pagado en el banco": "Aprovecha tu vínculo para mejores condiciones.",
  "Tech-savvy (100% digital)": "Proceso 100% online, sin trámites innecesarios.",
  "Región Metropolitana": "Cobertura amplia y atención cercana.",
  "Regiones": "Soluciones con foco en tu realidad local.",
  "Visitantes de simulador / carrito abandonado": "Retoma donde quedaste y finaliza en minutos.",
  "Ex clientes (winback)": "Vuelve a contar con nosotros, condiciones especiales.",
  "Renta alta (segmento premium)": "Experiencia premium y asesoría a tu medida.",
};

function clampChars(str: string, min: number, max: number) {
  const s = str.trim().replace(/\s+/g, " ");
  if (s.length > max) return s.slice(0, max - 1).trimEnd() + "…";
  if (s.length < min) return s; // no forzamos padding
  return s;
}
function capitalize(s: string) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
function genericSubjectsFor(campaign: string) {
  return [
    `${campaign}: solución a tu medida`,
    `${campaign} con proceso 100% online`,
    `${campaign}: asesoría experta y transparente`,
    `${campaign} rápido y claro`,
    `${campaign}: condiciones competitivas`,
  ];
}

export function generateText({
  campaign,
  cluster,
  versionIndex,
  feedback,
}: {
  campaign: string;
  cluster: string;
  versionIndex: number;
  feedback?: Feedback;
}) {
  const subjectPool = SUBJECTS[campaign] ?? genericSubjectsFor(campaign);
  let subject = subjectPool[versionIndex % subjectPool.length];

  // preheader + bullets simples
  const ctas = CTAS[campaign] ?? ["Conocer más"];
  const cta = ctas[versionIndex % ctas.length];

  const tone = CLUSTER_TONE[cluster] ?? "Te acompañamos con una propuesta clara.";
  const bullets = [
    "tasa competitiva",
    "respuesta rápida",
    "proceso 100% online",
  ];
  let preheader = `${capitalize(bullets[0])}, ${bullets[1]}. Proceso simple y claro.`;
  let body =
    `${tone}\nTe ofrecemos condiciones competitivas y un proceso transparente.\n` +
    bullets.map((b) => `- ${b}`).join("\n") +
    `\nSujeto a evaluación. Condiciones referenciales.`;

  // feedback opcional
  if (feedback?.subject) subject = subject.replace(/[.!]+$/g, "");
  if (feedback?.preheader) preheader += " • Sin comisiones ocultas.";
  if (feedback?.body) body += `\n¿Dudas? Te acompañamos en cada paso.`;

  // Longitudes “email-safe”
  subject = clampChars(subject, 38, 60);
  preheader = clampChars(preheader, 60, 110);

  return { subject, preheader, body, cta };
}
