import { evaluatePrintJobBrief } from "./print-job-domain.mjs";

const REQUIREMENTS = {
  apparel_custom: ["garment", "fabric", "sizes", "colors", "artwork"],
  print_job: ["category", "width", "height", "substrate", "finish", "artwork"],
  wholesale: ["category", "market", "targetQuantity", "requirements"],
};
const LABELS = {
  garment: "نوع پوشاک", fabric: "پارچه", sizes: "سایزبندی", colors: "رنگ‌بندی",
  artwork: "وضعیت طرح", category: "دسته سفارش", width: "عرض", height: "ارتفاع",
  substrate: "جنس/زیرکار", finish: "پرداخت نهایی", market: "بازار/کاربری",
  targetQuantity: "تیراژ هدف", requirements: "الزامات تجاری",
};

function parseDimension(value) {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const parsed = Number(value.trim().replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : value;
}

function classifyArtworkStatus(value) {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const normalized = value.trim().toLocaleLowerCase("fa-IR");
  if (/not required|no artwork|بدون طرح|نیازی به طرح نیست|لازم نیست/.test(normalized)) return "not_required";
  if (/ready|available|attached|prepared|آماده|ارسال شده|دارم/.test(normalized)) return "available";
  return "pending";
}

function evaluatePrintReadiness(input, fields) {
  const width = parseDimension(fields.width);
  const height = parseDimension(fields.height);
  return evaluatePrintJobBrief({
    process: typeof fields.category === "string" && fields.category.trim() ? "other" : undefined,
    quantity: input.quantity,
    substrate: typeof fields.substrate === "string" && fields.substrate.trim() ? fields.substrate : undefined,
    width: typeof width === "number" ? width : width,
    height: typeof height === "number" ? height : height,
    dimensionUnit: "cm",
    colorProcess: "unknown",
    artworkStatus: classifyArtworkStatus(fields.artwork),
    finishing: typeof fields.finish === "string" && fields.finish.trim() ? [fields.finish.trim()] : [],
  });
}

export function evaluateStudioBrief(input) {
  if (!input || !Object.hasOwn(REQUIREMENTS, input.type)) return { error: "invalid_type" };
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 100000) {
    return { error: "invalid_quantity" };
  }
  const fields = input.fields && typeof input.fields === "object" && !Array.isArray(input.fields)
    ? input.fields : {};
  const required = REQUIREMENTS[input.type];
  const missing = required.filter((key) => typeof fields[key] !== "string" || !fields[key].trim());
  const completeness = Math.round(((required.length - missing.length) / required.length) * 100);
  const printReadiness = input.type === "print_job" ? evaluatePrintReadiness(input, fields) : undefined;
  return { status: missing.length ? "needs_details" : "ready_for_review", missing, completeness, ...(printReadiness ? { printReadiness } : {}) };
}

export function serializeStudioBrief(input) {
  const evaluation = evaluateStudioBrief(input);
  if (evaluation.error) throw new TypeError(evaluation.error);
  const fields = input.fields && typeof input.fields === "object" ? input.fields : {};
  const rows = [
    "NEMATI INTERACTIVE ORDER STUDIO",
    `نوع درخواست: ${input.type}`,
    `تعداد تقریبی: ${input.quantity}`,
    `وضعیت تکمیل اطلاعات: ${evaluation.completeness}%`,
    `وضعیت ارزیابی: ${evaluation.status}`,
    ...(evaluation.printReadiness ? [`وضعیت آماده‌سازی چاپ: ${evaluation.printReadiness.state}`] : []),
    ...Object.entries(fields).filter(([key, value]) => Object.hasOwn(LABELS, key) && typeof value === "string" && value.trim())
      .map(([key, value]) => `${LABELS[key]}: ${value.trim()}`),
    input.consultation?.trim() ? `نیاز مشاوره: ${input.consultation.trim()}` : "",
    evaluation.missing.length ? `اطلاعات نیازمند تکمیل: ${evaluation.missing.map((key) => LABELS[key]).join("، ")}` : "",
    "یادداشت: قیمت، موجودی، ظرفیت و زمان تحویل پس از بررسی مجموعه تأیید می‌شوند.",
  ].filter(Boolean);
  const details = rows.join("\n");
  if (details.length > 5000) throw new RangeError("brief_too_long");
  return details;
}
