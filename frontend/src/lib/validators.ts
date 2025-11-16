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

export type Campaign = typeof CAMPAIGNS[number];
export type Cluster = typeof CLUSTERS[number];

export function isValidCampaign(v: string): v is Campaign {
  return (CAMPAIGNS as readonly string[]).includes(v);
}
export function isValidCluster(v: string): v is Cluster {
  return (CLUSTERS as readonly string[]).includes(v);
}
