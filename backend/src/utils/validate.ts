// backend/src/utils/validate.ts
import { CAMPAIGNS, CLUSTERS } from "./constants";

/** Valida campaña exacta del catálogo */
export function isValidCampaign(v: any): v is (typeof CAMPAIGNS)[number] {
  return typeof v === "string" && (CAMPAIGNS as readonly string[]).includes(v);
}

/** Valida cluster exacto del catálogo */
export function isValidCluster(v: any): v is (typeof CLUSTERS)[number] {
  return typeof v === "string" && (CLUSTERS as readonly string[]).includes(v);
}
