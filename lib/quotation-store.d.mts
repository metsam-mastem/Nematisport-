export interface QuotationActorSession {
  sub: string;
  sid: string;
  roleBindings?: Array<{ role: string; scopeId: string | null }>;
  permissionGrants?: Array<{ permissionKey: string; scopeId: string | null }>;
}
export interface QuotationLineInput {
  description: string;
  quantity: number;
  unit: string;
  unitPriceMinorUnits: number;
  taxMinorUnits?: number;
}
export interface CreateQuotationRevisionInput {
  actorSession: QuotationActorSession;
  inquiryId: string;
  quotationId?: string | null;
  idempotencyKey: string;
  currency: string;
  issueDate: string;
  validUntil: string;
  paymentTerms: string;
  deliveryTerms: string;
  lines: QuotationLineInput[];
  discountMinorUnits?: number;
  taxMinorUnits?: number;
  shippingMinorUnits?: number;
}
export interface QuotationDecisionInput {
  actorSession: QuotationActorSession;
  quotationId: string;
  revisionNumber?: number;
  decision: "accepted" | "rejected";
  channel?: string;
}
export function createQuotationRevision(input: CreateQuotationRevisionInput, options?: { filename?: string }): Record<string, unknown>;
export function getQuotation(input: { actorSession: QuotationActorSession; quotationId: string }, options?: { filename?: string }): Record<string, unknown>;
export function decideQuotation(input: QuotationDecisionInput, options?: { filename?: string; now?: Date }): Record<string, unknown>;
