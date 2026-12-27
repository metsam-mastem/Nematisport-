export type CatalogReviewIssue = {
  severity: "error" | "warning";
  code: string;
  productCode: string | null;
  message: string;
};
export type CatalogReviewProduct = {
  code: string;
  nameFa: string;
  brand: string;
  sizes: string[];
  sourceDate: string | null;
  sourcePost: string | null;
  stockStatus: "in_stock" | "out_of_stock" | "unknown";
  mediaCount: number;
  issueCodes: string[];
  sellable: false;
};
export type CatalogReviewResult = {
  report: {
    schemaVersion: string;
    importStatus: string;
    publishable: boolean;
    productCount: number;
    mediaRecordCount: number;
    counts: { error: number; warning: number };
    issues: CatalogReviewIssue[];
  };
  globalIssues: CatalogReviewIssue[];
  mediaMirrorStatus: string;
  products: CatalogReviewProduct[];
};
export function buildCatalogReview(draft: unknown, manifest: unknown, options?: { staleAfterDays?: number }): CatalogReviewResult;
