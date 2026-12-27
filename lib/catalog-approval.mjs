const REQUIRED_APPROVAL_STAGES = Object.freeze([
  "commercial",
  "inventory",
  "media_rights",
  "catalog"
]);
const DEFAULT_INVENTORY_MAX_AGE_HOURS = 24;
const SHA256 = /^[a-f0-9]{64}$/i;
const ISO_CURRENCY = /^[A-Z]{3}$/;
const SKU = /^[A-Z0-9][A-Z0-9._-]{2,63}$/;

function issue(issues, code, path, message) {
  issues.push({ code, path, message });
}

function parseTimestamp(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    return null;
  }
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Evaluate a normalized catalogue candidate without mutating it.
 * A candidate is publishable only after commercial, inventory, media-rights,
 * and catalogue approvals are independently evidenced.
 */
export function evaluateCatalogApproval(candidate, options = {}) {
  const issues = [];
  const nowValue = options.now ?? Date.now();
  const now = typeof nowValue === "number" ? nowValue : parseTimestamp(nowValue);
  const maxAgeHours = Number.isFinite(options.inventoryMaxAgeHours)
    ? Math.max(1, Math.min(options.inventoryMaxAgeHours, 24 * 30))
    : DEFAULT_INVENTORY_MAX_AGE_HOURS;

  if (!Number.isFinite(now)) {
    issue(issues, "evaluation_timestamp_invalid", "options.now", "Evaluation time must be a valid timestamp.");
  }

  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    issue(issues, "candidate_invalid", "candidate", "A catalogue candidate object is required.");
    return {
      schemaVersion: "1.0.0",
      status: "blocked",
      publishable: false,
      requiredApprovals: [...REQUIRED_APPROVAL_STAGES],
      missingApprovals: [...REQUIRED_APPROVAL_STAGES],
      issues
    };
  }

  const source = candidate.source;
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    issue(issues, "source_missing", "source", "Source provenance is required.");
  } else {
    if (!nonEmpty(source.type)) issue(issues, "source_type_missing", "source.type", "Source type is required.");
    if (typeof source.url !== "string" || !/^https:\/\//i.test(source.url)) {
      issue(issues, "source_url_invalid", "source.url", "A traceable HTTPS source URL is required.");
    }
    if (parseTimestamp(source.capturedAt) === null) {
      issue(issues, "source_capture_timestamp_invalid", "source.capturedAt", "Source capture timestamp must be ISO 8601.");
    }
    if (!nonEmpty(source.sourceRecordId)) {
      issue(issues, "source_record_id_missing", "source.sourceRecordId", "A stable source record identifier is required.");
    }
  }

  const product = candidate.product;
  if (!product || typeof product !== "object" || Array.isArray(product)) {
    issue(issues, "product_missing", "product", "Normalized product identity is required.");
  } else {
    for (const [field, code] of [
      ["nameFa", "product_name_fa_missing"],
      ["brand", "product_brand_missing"],
      ["category", "product_category_missing"]
    ]) {
      if (!nonEmpty(product[field])) issue(issues, code, `product.${field}`, `Product ${field} is required.`);
    }

    if (!Array.isArray(product.variants) || product.variants.length === 0) {
      issue(issues, "variants_missing", "product.variants", "At least one sellable variant is required.");
    } else {
      const seenSkus = new Set();
      product.variants.forEach((variant, index) => {
        const base = `product.variants[${index}]`;
        if (!variant || typeof variant !== "object" || Array.isArray(variant)) {
          issue(issues, "variant_invalid", base, "Variant must be an object.");
          return;
        }

        const sku = typeof variant.sku === "string" ? variant.sku.trim().toUpperCase() : "";
        if (!SKU.test(sku)) issue(issues, "variant_sku_invalid", `${base}.sku`, "SKU must be 3–64 uppercase letters, digits, dot, underscore or hyphen.");
        if (sku && seenSkus.has(sku)) issue(issues, "variant_sku_duplicate", `${base}.sku`, "SKU must be unique within the candidate.");
        if (sku) seenSkus.add(sku);
        if (!nonEmpty(variant.size)) issue(issues, "variant_size_missing", `${base}.size`, "Variant size is required.");
        if (!nonEmpty(variant.color)) issue(issues, "variant_color_missing", `${base}.color`, "Variant color is required.");

        const price = variant.price;
        if (!price || !Number.isSafeInteger(price.amountMinor) || price.amountMinor <= 0 ||
            typeof price.currency !== "string" || !ISO_CURRENCY.test(price.currency)) {
          issue(issues, "price_invalid", `${base}.price`, "Price requires a positive safe integer amount and an explicit ISO 4217 currency code.");
        }

        const inventory = variant.inventory;
        if (!inventory || typeof inventory !== "object" || !Number.isSafeInteger(inventory.quantity) || inventory.quantity < 0 ||
            parseTimestamp(inventory.verifiedAt) === null) {
          issue(issues, "inventory_verification_missing", `${base}.inventory`, "Inventory requires a non-negative quantity and independent verification timestamp.");
        } else if (Number.isFinite(now)) {
          const verifiedAt = parseTimestamp(inventory.verifiedAt);
          if (verifiedAt > now) {
            issue(issues, "inventory_verification_future", `${base}.inventory.verifiedAt`, "Inventory verification cannot be future-dated.");
          } else if (now - verifiedAt > maxAgeHours * 60 * 60 * 1000) {
            issue(issues, "inventory_verification_stale", `${base}.inventory.verifiedAt`, `Inventory verification is older than ${maxAgeHours} hours.`);
          }
        }

        if (!Array.isArray(variant.media) || variant.media.length === 0) {
          issue(issues, "variant_media_missing", `${base}.media`, "At least one product media asset is required.");
        } else {
          variant.media.forEach((media, mediaIndex) => {
            const mediaPath = `${base}.media[${mediaIndex}]`;
            if (!media || typeof media !== "object" || typeof media.path !== "string" ||
                !media.path.startsWith("/media/") || media.path.includes("..")) {
              issue(issues, "media_path_invalid", `${mediaPath}.path`, "Media path must remain inside /media/ and cannot contain traversal segments.");
            }
            if (!SHA256.test(media?.sha256 ?? "")) {
              issue(issues, "media_digest_invalid", `${mediaPath}.sha256`, "Media asset requires a SHA-256 digest.");
            }
            if (!["owned", "licensed"].includes(media?.rightsStatus) || !nonEmpty(media?.rightsEvidenceRef)) {
              issue(issues, "media_rights_unverified", mediaPath, "Media ownership or licence status and its evidence reference are required.");
            }
          });
        }
      });
    }
  }

  const approvals = Array.isArray(candidate.approvals) ? candidate.approvals : [];
  const approvalsByStage = new Map();
  for (const approval of approvals) {
    if (!approval || typeof approval !== "object" || !REQUIRED_APPROVAL_STAGES.includes(approval.stage)) {
      issue(issues, "approval_stage_invalid", "approvals", "Approval contains an unknown or missing stage.");
      continue;
    }
    if (approvalsByStage.has(approval.stage)) {
      issue(issues, "approval_duplicate", `approvals.${approval.stage}`, "Only one current decision per approval stage is allowed.");
      continue;
    }
    approvalsByStage.set(approval.stage, approval);
  }

  const missingApprovals = [];
  let rejected = false;
  for (const stage of REQUIRED_APPROVAL_STAGES) {
    const approval = approvalsByStage.get(stage);
    if (!approval || approval.status === "pending") {
      missingApprovals.push(stage);
      continue;
    }
    if (approval.status === "rejected") {
      rejected = true;
      issue(issues, "approval_rejected", `approvals.${stage}`, `The ${stage} approval was rejected.`);
      continue;
    }
    if (approval.status !== "approved") {
      issue(issues, "approval_status_invalid", `approvals.${stage}.status`, "Approval status must be pending, approved or rejected.");
      continue;
    }
    if (!nonEmpty(approval.actorId) || parseTimestamp(approval.decidedAt) === null ||
        (Number.isFinite(now) && parseTimestamp(approval.decidedAt) > now)) {
      issue(issues, "approval_timestamp_invalid", `approvals.${stage}`, "Approved decisions require an actor and a valid non-future decision timestamp.");
    }
  }

  const status = rejected || issues.length > 0
    ? "blocked"
    : missingApprovals.length > 0
      ? "pending_approval"
      : "approved";

  return {
    schemaVersion: "1.0.0",
    status,
    publishable: status === "approved",
    requiredApprovals: [...REQUIRED_APPROVAL_STAGES],
    missingApprovals,
    issues
  };
}
