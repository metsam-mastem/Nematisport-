const DAY_MS = 24 * 60 * 60 * 1000;

function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

function issue(list, severity, code, productCode, message) {
  list.push({ severity, code, productCode: productCode ?? null, message });
}

/**
 * Audit an untrusted product import against its media manifest.
 * This function never mutates source records or promotes products.
 */
export function auditCatalogImport(draft, manifest, { staleAfterDays = 180 } = {}) {
  const issues = [];
  const products = Array.isArray(draft?.products) ? draft.products : [];
  const mediaItems = Array.isArray(manifest?.items) ? manifest.items : [];
  const sourceDate = draft?.source?.extractedAt;
  const extractionTime = isDate(sourceDate) ? Date.parse(sourceDate) : null;
  const productCodes = new Set();
  const mediaCodes = new Set();

  if (!products.length) issue(issues, "error", "products_missing", null, "Import draft has no product records.");
  if (!isDate(sourceDate)) issue(issues, "error", "extraction_date_invalid", null, "A valid extraction date is required.");
  if (draft?.importStatus !== "approved") issue(issues, "warning", "import_not_approved", null, "Import is not approved; records must remain unpublished.");
  if (draft?.currencyStatus !== "confirmed") issue(issues, "warning", "currency_unconfirmed", null, "Currency and price units are not confirmed.");
  if (manifest?.source?.binaryMirrorStatus !== "verified") issue(issues, "warning", "media_mirror_unverified", null, "Local media mirror is not marked verified.");

  for (const product of products) {
    const code = String(product?.code ?? "").trim();
    if (!code) {
      issue(issues, "error", "product_code_missing", null, "Product has no stable source code.");
      continue;
    }
    if (productCodes.has(code)) issue(issues, "error", "duplicate_product_code", code, "Product code is duplicated in the import draft.");
    productCodes.add(code);

    if (!String(product?.nameFa ?? "").trim() || !String(product?.brand ?? "").trim()) {
      issue(issues, "error", "product_identity_incomplete", code, "Product name and brand are required.");
    }
    if (!Array.isArray(product?.sizes) || product.sizes.length === 0) {
      issue(issues, "warning", "sizes_missing", code, "No source size range is recorded.");
    }
    if (!product?.sourcePost || !/^https:\/\//.test(product.sourcePost)) {
      issue(issues, "error", "source_post_missing", code, "A source post URL is required for traceability.");
    }
    if (!isDate(product?.sourceDate)) {
      issue(issues, "error", "source_date_invalid", code, "Source post date is missing or invalid.");
    } else if (extractionTime !== null && extractionTime - Date.parse(product.sourceDate) > staleAfterDays * DAY_MS) {
      issue(issues, "warning", "source_data_stale", code, `Source post is older than ${staleAfterDays} days; reconfirm commercial facts.`);
    }
    if (!["in_stock", "out_of_stock", "unknown"].includes(product?.stockStatus)) {
      issue(issues, "warning", "stock_status_unrecognized", code, "Stock status is absent or not recognized.");
    } else if (product.stockStatus !== "in_stock") {
      issue(issues, "warning", "stock_not_verified_available", code, "Source does not establish current sellable stock.");
    }
    if (product?.publishedPrice && draft?.currencyStatus !== "confirmed") {
      issue(issues, "warning", "price_unit_unconfirmed", code, "A historical price exists but its currency/unit is unconfirmed.");
    }
    if (product?.publishedPrice && Object.keys(product.publishedPrice).some((key) => /XL2|2XL_?3XL|_/.test(key))) {
      issue(issues, "warning", "price_size_mapping_ambiguous", code, "Price-group labels need explicit mapping to individual sizes.");
    }
  }

  for (const media of mediaItems) {
    const code = String(media?.code ?? "").trim();
    if (!code) {
      issue(issues, "error", "media_product_code_missing", null, "Media manifest item has no product code.");
      continue;
    }
    if (mediaCodes.has(code)) issue(issues, "error", "duplicate_media_product_code", code, "Media manifest has duplicate product codes.");
    mediaCodes.add(code);
    if (!productCodes.has(code)) issue(issues, "warning", "orphan_media_record", code, "Media record has no matching import-draft product.");
    const assets = Array.isArray(media?.localAssets) ? media.localAssets : [];
    if (!assets.length) issue(issues, "warning", "local_media_missing", code, "No local media asset is recorded.");
    for (const asset of assets) {
      if (typeof asset?.path !== "string" || !asset.path.startsWith("/media/")) {
        issue(issues, "error", "media_path_invalid", code, "Local media path must be rooted under /media/.");
      }
      if (!/^[a-f0-9]{64}$/i.test(asset?.sha256 ?? "")) {
        issue(issues, "error", "media_hash_invalid", code, "Local media asset requires a SHA-256 digest.");
      }
    }
  }

  for (const code of productCodes) {
    if (!mediaCodes.has(code)) issue(issues, "warning", "product_media_missing", code, "Product has no matching media manifest record.");
  }

  const counts = issues.reduce((acc, item) => {
    acc[item.severity] += 1;
    return acc;
  }, { error: 0, warning: 0 });
  return {
    schemaVersion: "1.0.0",
    importStatus: draft?.importStatus ?? "missing",
    publishable: counts.error === 0 && counts.warning === 0 && draft?.importStatus === "approved" && draft?.currencyStatus === "confirmed",
    productCount: products.length,
    mediaRecordCount: mediaItems.length,
    counts,
    issues
  };
}
