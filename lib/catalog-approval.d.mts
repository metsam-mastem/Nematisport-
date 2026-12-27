export type CatalogApprovalStage = "commercial" | "inventory" | "media_rights" | "catalog";
export type CatalogApprovalStatus = "pending" | "approved" | "rejected";
export interface CatalogApprovalDecision {
  stage: CatalogApprovalStage;
  status: CatalogApprovalStatus;
  actorId?: string;
  decidedAt?: string;
}
export interface CatalogMediaEvidence {
  path: string;
  sha256: string;
  rightsStatus: "owned" | "licensed" | "unknown";
  rightsEvidenceRef?: string;
}
export interface CatalogVariantCandidate {
  sku: string;
  size: string;
  color: string;
  price: { amountMinor: number; currency: string };
  inventory: { quantity: number; verifiedAt: string };
  media: CatalogMediaEvidence[];
}
export interface CatalogCandidate {
  source: { type: string; url: string; capturedAt: string; sourceRecordId: string };
  product: { nameFa: string; brand: string; category: string; variants: CatalogVariantCandidate[] };
  approvals: CatalogApprovalDecision[];
}
export interface CatalogApprovalIssue {
  code: string;
  path: string;
  message: string;
}
export interface CatalogApprovalEvaluation {
  schemaVersion: "1.0.0";
  status: "blocked" | "pending_approval" | "approved";
  publishable: boolean;
  requiredApprovals: CatalogApprovalStage[];
  missingApprovals: CatalogApprovalStage[];
  issues: CatalogApprovalIssue[];
}
export function evaluateCatalogApproval(
  candidate: CatalogCandidate | unknown,
  options?: { now?: number | string; inventoryMaxAgeHours?: number }
): CatalogApprovalEvaluation;
