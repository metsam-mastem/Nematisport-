"use client";

import { FormEvent, useState } from "react";

type InquiryType = "apparel_custom" | "print_job" | "wholesale";

const messages = {
  fa: {
    title: "ثبت درخواست",
    name: "نام و نام خانوادگی",
    phone: "شماره تماس",
    email: "ایمیل (اختیاری)",
    type: "نوع درخواست",
    apparel: "تولید پوشاک اختصاصی",
    print: "سفارش خدمات چاپ",
    wholesale: "خرید عمده",
    quantity: "تعداد تقریبی",
    details: "مشخصات سفارش، جنس، ابعاد، طرح یا توضیحات فنی",
    submit: "ارسال درخواست",
    sending: "در حال ارسال...",
    success: "درخواست ثبت شد. کد پیگیری:",
    error: "ثبت درخواست انجام نشد. کمی بعد دوباره تلاش کنید.",
    required: "این فیلد الزامی است.",
  },
  en: {
    title: "Submit an enquiry",
    name: "Full name",
    phone: "Phone number",
    email: "Email (optional)",
    type: "Request type",
    apparel: "Custom apparel manufacturing",
    print: "Printing services",
    wholesale: "Wholesale order",
    quantity: "Estimated quantity",
    details: "Order specifications, material, dimensions, artwork or technical notes",
    submit: "Submit enquiry",
    sending: "Submitting...",
    success: "Your enquiry was received. Reference:",
    error: "The enquiry could not be submitted. Please try again.",
    required: "This field is required.",
  },
} as const;

export default function OrderInquiryForm({ locale = "fa", initialType = "apparel_custom" }: {
  locale?: "fa" | "en";
  initialType?: InquiryType;
}) {
  const t = messages[locale];
  const [type, setType] = useState<InquiryType>(initialType);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [inquiryId, setInquiryId] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = Object.fromEntries(data.entries());
    payload.type = type;
    setStatus("sending");

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("submission_failed");
      const result: unknown = await response.json();
      if (!result || typeof result !== "object" || !("inquiryId" in result) || typeof result.inquiryId !== "string" || !result.inquiryId.trim()) {
        throw new Error("missing_inquiry_reference");
      }
      setInquiryId(result.inquiryId);
      form.reset();
      setType(initialType);
      setStatus("success");
    } catch {
      setInquiryId(null);
      setStatus("error");
    }
  }

  return (
    <form className="inquiry-form" onSubmit={submit} dir={locale === "fa" ? "rtl" : "ltr"}>
      <h3>{t.title}</h3>
      <div className="inquiry-grid">
        <label>{t.name}<input name="name" autoComplete="name" minLength={2} maxLength={120} required /></label>
        <label>{t.phone}<input name="phone" type="tel" autoComplete="tel" minLength={8} maxLength={24} required /></label>
        <label>{t.email}<input name="email" type="email" autoComplete="email" maxLength={254} /></label>
        <label>{t.type}
          <select value={type} onChange={(event) => setType(event.target.value as InquiryType)}>
            <option value="apparel_custom">{t.apparel}</option>
            <option value="print_job">{t.print}</option>
            <option value="wholesale">{t.wholesale}</option>
          </select>
        </label>
        <label>{t.quantity}<input name="quantity" type="number" min="1" max="100000" step="1" defaultValue="1" required /></label>
        <label className="inquiry-details">{t.details}<textarea name="details" minLength={10} maxLength={5000} rows={4} required /></label>
        <label className="inquiry-trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="inquiry-submit">
        <button className="button button-lime" type="submit" disabled={status === "sending"}>{status === "sending" ? t.sending : t.submit}</button>
        <p role="status" aria-live="polite">{status === "success" ? <>{t.success} <strong dir="ltr">{inquiryId}</strong></> : status === "error" ? t.error : ""}</p>
      </div>
    </form>
  );
}
