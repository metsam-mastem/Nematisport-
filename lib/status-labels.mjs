/**
 * Shared status labels for customer and operational surfaces.
 * Keep this mapping presentation-only; it must not define workflow transitions.
 */
export const STATUS_LABELS_FA = Object.freeze({
  pending: "در انتظار",
  pending_payment: "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  cancelled: "لغو شده",
  in_review: "در حال بررسی",
  quoted: "پیشنهاد قیمت ارسال شد",
  accepted: "پذیرفته‌شده",
  rejected: "ردشده",
  completed: "تکمیل‌شده",
  queued: "در صف تولید",
  in_production: "در حال تولید",
  quality_check: "کنترل کیفیت",
  ready: "آماده ارسال",
  dispatched: "ارسال‌شده",
  active: "فعال",
  suspended: "تعلیق‌شده",
  disabled: "غیرفعال",
  draft: "پیش‌نویس",
});

export function labelStatus(code, locale = "fa") {
  if (typeof code !== "string" || !code) return locale === "en" ? "unknown" : "نامشخص";
  if (locale === "en") return code;
  return STATUS_LABELS_FA[code] ?? code;
}
