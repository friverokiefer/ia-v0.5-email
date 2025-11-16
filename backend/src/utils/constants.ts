// backend/src/utils/constants.ts

/** =========================
 *  Catálogos principales
 *  ========================= */
export const CAMPAIGNS = [
  "Crédito de consumo",
  "Crédito hipotecario",
  "Tarjeta de crédito",
  "Seguros de auto",
  "Seguros de vida",
  "Cuenta corriente PyME",
  "Fondos mutuos / Inversión",
  "Consolidación de deudas",
] as const;

export const CLUSTERS = [
  "Preaprobados (alto score)",
  "Jóvenes (primer auto / primera tarjeta)",
  "Padres con hijos",
  "Emprendedores PyME",
  "Clientes con deuda alta",
  "Usuarios con sueldo pagado en el banco",
  "Tech-savvy (100% digital)",
  "Región Metropolitana",
  "Regiones",
  "Visitantes de simulador / carrito abandonado",
  "Ex clientes (winback)",
  "Renta alta (segmento premium)",
] as const;

/** =========================
 *  Beneficios / CTAs por campaña
 *  (útiles para prompts, baseline y UX)
 *  ========================= */
export const BENEFITS: Record<(typeof CAMPAIGNS)[number], string[]> = {
  "Crédito de consumo": [
    "tasa competitiva",
    "respuesta rápida",
    "cuotas flexibles",
    "proceso 100% online",
    "sin comisiones ocultas",
  ],
  "Consolidación de deudas": [
    "una sola cuota",
    "mejor tasa",
    "orden financiero",
    "plazo ajustable",
  ],
  "Crédito hipotecario": [
    "tasas competitivas",
    "preaprobación ágil",
    "plazos convenientes",
    "asesoría experta",
  ],
  "Tarjeta de crédito": [
    "acumulación de puntos",
    "cuotas sin interés",
    "beneficios en comercios",
    "seguro de compras",
  ],
  "Seguros de auto": [
    "asistencia 24/7",
    "cobertura en ruta",
    "reparación en red",
    "deducibles convenientes",
  ],
  "Seguros de vida": [
    "protección familiar",
    "prima flexible",
    "beneficiarios claros",
    "contratación simple",
  ],
  "Cuenta corriente PyME": [
    "comisiones competitivas",
    "manager PyME",
    "pagos ágiles",
    "integración contable",
  ],
  "Fondos mutuos / Inversión": [
    "portafolios diversificados",
    "aportes automáticos",
    "asesoría experta",
    "rescate flexible",
  ],
};

export const CTAS: Record<(typeof CAMPAIGNS)[number], string[]> = {
  "Crédito de consumo": ["Solicitar ahora", "Simular crédito", "Hablar con un asesor"],
  "Consolidación de deudas": ["Evaluar consolidación", "Simular nueva cuota", "Hablar con un asesor"],
  "Crédito hipotecario": ["Simular dividendo", "Pedir asesoría", "Postular"],
  "Tarjeta de crédito": ["Solicitar tarjeta", "Conocer beneficios", "Pedir evaluación"],
  "Seguros de auto": ["Cotizar seguro", "Conocer coberturas", "Hablar con ejecutivo"],
  "Seguros de vida": ["Cotizar plan", "Calcular prima", "Asesoría online"],
  "Cuenta corriente PyME": ["Abrir cuenta PyME", "Agendar llamada", "Conocer requisitos"],
  "Fondos mutuos / Inversión": ["Invertir hoy", "Conocer portafolios", "Hablar con asesor"],
};

/** =========================
 *  Subjects por campaña (parciales)
 *  ========================= */
export const SUBJECTS: Partial<Record<(typeof CAMPAIGNS)[number], string[]>> = {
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

/** =========================
 *  Tono por cluster (1ª línea)
 *  ========================= */
export const CLUSTER_TONE: Record<(typeof CLUSTERS)[number], string> = {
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

/** =========================
 *  Generador de subjects genéricos
 *  ========================= */
export function genericSubjectsFor(campaign: (typeof CAMPAIGNS)[number]) {
  return [
    `${campaign}: solución a tu medida`,
    `${campaign} con proceso 100% online`,
    `${campaign}: asesoría experta y transparente`,
    `${campaign} rápido y claro`,
    `${campaign}: condiciones competitivas`,
  ];
}
