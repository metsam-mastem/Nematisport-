const PROCESSES = new Set(["dtf", "transfer", "sublimation", "screen", "offset", "digital", "textile", "large_format", "other"]);
const DIMENSION_UNITS = new Set(["mm", "cm", "m"]);
const COLOR_PROCESSES = new Set(["full_color", "spot_color", "mono", "unknown"]);
const ARTWORK_STATES = new Set(["missing", "pending", "available", "not_required"]);
const REQUIRED_FIELDS = Object.freeze([
  "process", "quantity", "substrate", "width", "height", "dimensionUnit", "colorProcess", "artworkStatus"
]);

function boundedText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function evaluatePrintJobBrief(input) {
  const value = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const issues = [];
  const missingFields = REQUIRED_FIELDS.filter((field) => value[field] === undefined || value[field] === null);

  if (value.process != null && !PROCESSES.has(value.process)) issues.push({ field: "process", code: "invalid_process" });
  if (value.quantity != null && (!Number.isSafeInteger(value.quantity) || value.quantity < 1 || value.quantity > 10_000_000)) {
    issues.push({ field: "quantity", code: "invalid_quantity" });
  }
  if (value.substrate != null && (typeof value.substrate !== "string" || !boundedText(value.substrate, 120) || value.substrate.trim().length > 120)) {
    issues.push({ field: "substrate", code: "invalid_substrate" });
  }
  if (value.width != null && (typeof value.width !== "number" || !Number.isFinite(value.width) || value.width <= 0 || value.width > 100_000)) {
    issues.push({ field: "width", code: "invalid_width" });
  }
  if (value.height != null && (typeof value.height !== "number" || !Number.isFinite(value.height) || value.height <= 0 || value.height > 100_000)) {
    issues.push({ field: "height", code: "invalid_height" });
  }
  if (value.dimensionUnit != null && !DIMENSION_UNITS.has(value.dimensionUnit)) {
    issues.push({ field: "dimensionUnit", code: "invalid_dimension_unit" });
  }
  if (value.colorProcess != null && !COLOR_PROCESSES.has(value.colorProcess)) {
    issues.push({ field: "colorProcess", code: "invalid_color_process" });
  }
  if (value.artworkStatus != null && !ARTWORK_STATES.has(value.artworkStatus)) {
    issues.push({ field: "artworkStatus", code: "invalid_artwork_status" });
  }
  if (value.finishing != null && (!Array.isArray(value.finishing) || value.finishing.some((item) => typeof item !== "string" || item.trim().length > 40))) {
    issues.push({ field: "finishing", code: "invalid_finishing" });
  }

  const finishing = Array.isArray(value.finishing)
    ? [...new Set(value.finishing.filter((item) => typeof item === "string").map((item) => item.trim()).filter(Boolean))]
    : [];
  const brief = {
    process: PROCESSES.has(value.process) ? value.process : null,
    quantity: Number.isSafeInteger(value.quantity) && value.quantity > 0 ? value.quantity : null,
    substrate: boundedText(value.substrate, 120),
    width: typeof value.width === "number" && Number.isFinite(value.width) && value.width > 0 ? value.width : null,
    height: typeof value.height === "number" && Number.isFinite(value.height) && value.height > 0 ? value.height : null,
    dimensionUnit: DIMENSION_UNITS.has(value.dimensionUnit) ? value.dimensionUnit : null,
    colorProcess: COLOR_PROCESSES.has(value.colorProcess) ? value.colorProcess : null,
    artworkStatus: ARTWORK_STATES.has(value.artworkStatus) ? value.artworkStatus : null,
    finishing,
    notes: boundedText(value.notes, 1000)
  };

  let state = "ready_for_preflight";
  if (issues.length) state = "invalid";
  else if (missingFields.length) state = "incomplete";
  else if (brief.artworkStatus === "missing" || brief.artworkStatus === "pending") state = "artwork_pending";

  return Object.freeze({
    state,
    readyForPreflight: state === "ready_for_preflight",
    productionApproved: false,
    missingFields,
    issues,
    brief: Object.freeze(brief)
  });
}
