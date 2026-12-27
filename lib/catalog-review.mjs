import { auditCatalogImport } from "./catalog-import-audit.mjs";

const VALID_STOCK_STATES = new Set(["in_stock", "out_of_stock", "unknown"]);

/**
 * Builds a safe, read-only view of source-derived catalogue data.
 * Commercial values and production promises are intentionally excluded.
 */
export function buildCatalogReview(draft, manifest, options = {}) {
  const report = auditCatalogImport(draft, manifest, options);
  const products = Array.isArray(draft?.products) ? draft.products : [];
  const mediaItems = Array.isArray(manifest?.items) ? manifest.items : [];
  const issuesByProduct = new Map();
  const mediaByProduct = new Map();

  for (const issue of report.issues) {
    if (!issue.productCode) continue;
    const current = issuesByProduct.get(issue.productCode) ?? [];
    current.push(issue.code);
    issuesByProduct.set(issue.productCode, current);
  }

  for (const media of mediaItems) {
    const code = String(media?.code ?? "").trim();
    if (!code) continue;
    const current = mediaByProduct.get(code) ?? 0;
    mediaByProduct.set(code, current + (Array.isArray(media?.localAssets) ? media.localAssets.length : 0));
  }

  return {
    report,
    globalIssues: report.issues.filter((issue) => !issue.productCode),
    mediaMirrorStatus: String(manifest?.source?.binaryMirrorStatus ?? "missing"),
    products: products.map((product) => {
      const code = String(product?.code ?? "").trim();
      const stock = VALID_STOCK_STATES.has(product?.stockStatus) ? product.stockStatus : "unknown";
      return {
        code,
        nameFa: String(product?.nameFa ?? ""),
        brand: String(product?.brand ?? ""),
        sizes: Array.isArray(product?.sizes) ? product.sizes.map((size) => String(size)) : [],
        sourceDate: typeof product?.sourceDate === "string" ? product.sourceDate : null,
        sourcePost: typeof product?.sourcePost === "string" && /^https:\/\//.test(product.sourcePost) ? product.sourcePost : null,
        stockStatus: stock,
        mediaCount: mediaByProduct.get(code) ?? 0,
        issueCodes: issuesByProduct.get(code) ?? [],
        sellable: false,
      };
    }),
  };
}
