import { evaluatePrintJobBrief } from "./print-job-domain.mjs";

const REQUIREMENTS = {
  apparel_custom: ["garment", "fabric", "sizes", "colors", "artwork"],
  print_job: ["category", "process", "width", "height", "dimensionUnit", "substrate", "colorProcess", "artworkStatus", "finish"],
  wholesale: ["category", "market", "targetQuantity", "requirements"],
};
const LABELS = {
  garment: "نوع پوشاک", fabric: "پارچه", sizes: "سایزبندی", colors: "رنگ‌بندی",
  artwork: "توضیحات فایل طرح", artworkStatus: "وضعیت فایل طرح", category: "کاربرد چاپ", process: "روش چاپ",
  width: "عرض", height: "ارتفاع", dimensionUnit: "واحد ابعاد", colorProcess: "فرایند رنگ",
  substrate: "جنس/زیرکار", finish: "پرداخت نهایی", market: "بازار/کاربری",
  targetQuantity: "تیراژ هدف", requirements: "الزامات تجاری",
};

function parseDimension(value) {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const parsed = Number(value.trim().replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : value;
}

function evaluatePrintReadiness(input, fields) {
  const width = parseDimension(fields.width);
  const height = parseDimension(fields.height);
  return evaluatePrintJobBrief({
    process: fields.process,
    quantity: input.quantity,
    substrate: fields.substrate,
    width,
    height,
    dimensionUnit: fields.dimensionUnit,
    colorProcess: fields.colorProcess,
    artworkStatus: fields.artworkStatus,
    finishing: typeof fields.finish === "string" && fields.finish.trim() ? [fields.finish.trim()] : [],
  });
}

export function evaluateStudioBrief(input) {
  if (!input || !Object.hasOwn(REQUIREMENTS, input.type)) return { error: "invalid_type", status: "invalid", missing: [], completeness: 0, printReadiness: undefined };
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 100000) {
    return { error: "invalid_quantity", status: "invalid", missing: [], completeness: 0, printReadiness: undefined };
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
