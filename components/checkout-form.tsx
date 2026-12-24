"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { useCart } from "./cart-provider";

type Locale = "fa" | "en";
type CheckoutRequest = { id: string; request_number: string; total_toman: number; status: string };
type Step = "form" | "sending" | "complete" | "error";

function money(value: number, english: boolean) {
  return new Intl.NumberFormat(english ? "en-US" : "fa-IR").format(value);
}

export default function CheckoutForm({ locale = "fa" }: { locale?: Locale }) {
  const english = locale === "en";
  const { items, subtotalToman, itemCount, clear } = useCart();
  const [step, setStep] = useState<Step>("form");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckoutRequest | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const idempotencyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const canSubmit = useMemo(() =>
    items.length > 0 && customerName.trim().length >= 2 &&
    phone.trim().length >= 8 && step === "form",
  [items, customerName, phone, step]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setStep("sending");
    try {
      const payload = {
        customerName: customerName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        // Only identifiers and quantities are sent. The server reads price, name and stock from SQLite.
        items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
      };
      const fingerprint = JSON.stringify(payload);
      const idempotencyKey = idempotencyRef.current?.fingerprint === fingerprint
        ? idempotencyRef.current.key
        : crypto.randomUUID();
      idempotencyRef.current = { fingerprint, key: idempotencyKey };
      const response = await fetch("/api/checkout/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, idempotencyKey }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.request?.id) {
        const messages: Record<string, string> = english ? {
          invalid_checkout_input: "Please review the information and try again.",
          insufficient_stock: "There is not enough stock for one or more variants.",
          variant_unavailable: "One of the selected variants is no longer available.",
          rate_limit_exceeded: "Too many requests. Please wait and try again.",
          invalid_origin: "The request origin was rejected.",
        } : {
          invalid_checkout_input: "اطلاعات واردشده را بررسی کنید.",
          insufficient_stock: "موجودی یک یا چند گزینه کافی نیست.",
          variant_unavailable: "یکی از گزینه‌های انتخاب‌شده دیگر فعال نیست.",
          rate_limit_exceeded: "تعداد درخواست‌ها بیش از حد مجاز است؛ کمی بعد تلاش کنید.",
          invalid_origin: "مبدأ درخواست معتبر نیست.",
        };
        throw new Error(messages[data.error] || data.error || (english ? "Could not submit the request." : "ثبت درخواست ناموفق بود."));
      }
      setResult(data.request);
      idempotencyRef.current = null;
      clear();
      setStep("complete");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (english ? "Unexpected error." : "خطای ناشناخته."));
      setStep("error");
    }
  }

  if (step === "complete" && result) {
    return (
      <main className="checkout-page" dir={english ? "ltr" : "rtl"}>
        <div className="checkout-wrap">
          <p className="catalog-eyebrow">NEMATISPORT · REQUEST RECEIVED</p>
          <h1>{english ? "Your purchase request was recorded." : "درخواست خرید شما ثبت شد."}</h1>
          <p className="catalog-lead">{english
            ? "The sales team must confirm current price, availability and delivery before this becomes a confirmed order. No payment has been taken."
            : "تیم فروش باید قیمت روز، موجودی و شرایط تحویل را تأیید کند. هنوز سفارش قطعی یا پرداختی انجام نشده است."}</p>
          <section className="checkout-confirmation">
            <span>{english ? "Request number" : "شماره پیگیری"}</span>
            <strong dir="ltr">{result.request_number}</strong>
            <span>{english ? "Server-calculated indicative total" : "جمع محاسبه‌شده توسط سرور"}</span>
            <strong>{money(result.total_toman, english)} {english ? "Toman" : "تومان"}</strong>
            <span>{english ? "Status" : "وضعیت"}</span>
            <strong>{english ? "Pending sales confirmation" : "در انتظار تأیید فروش"}</strong>
          </section>
          <Link href={english ? "/en/store" : "/store"} className="button button-lime">{english ? "Return to store" : "بازگشت به فروشگاه"}</Link>
        </div>
      </main>
    );
  }

  if (itemCount === 0 && step === "form") {
    return (
      <main className="checkout-page" dir={english ? "ltr" : "rtl"}>
        <div className="checkout-wrap">
          <Link href={english ? "/en/store" : "/store"} className="catalog-back">{english ? "← Back to store" : "← بازگشت به فروشگاه"}</Link>
          <h1>{english ? "Your cart is empty." : "سبد خرید خالی است."}</h1>
          <p className="catalog-lead">{english ? "Add an active product variant before continuing." : "برای ادامه، یک گزینه فعال از محصولات به سبد اضافه کنید."}</p>
          <Link href={english ? "/en/store" : "/store"} className="button button-lime">{english ? "Browse store" : "مشاهده فروشگاه"}</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page" dir={english ? "ltr" : "rtl"}>
      <div className="checkout-wrap">
        <Link href={english ? "/en/store" : "/store"} className="catalog-back">{english ? "← Back to store" : "← بازگشت به فروشگاه"}</Link>
        <p className="catalog-eyebrow">NEMATISPORT · CHECKOUT REQUEST</p>
        <h1>{english ? "Purchase request" : "ثبت درخواست خرید"}</h1>
        <p className="catalog-lead">{english
          ? "This local-first build records a request only. Prices and stock are checked from SQLite; external payment is not enabled."
          : "در این نسخه محلی فقط درخواست خرید ثبت می‌شود. قیمت و موجودی از SQLite بررسی می‌شوند و پرداخت آنلاین هنوز فعال نیست."}</p>
        <div className="checkout-grid">
          <form className="checkout-form" onSubmit={handleSubmit}>
            <label><span>{english ? "Full name *" : "نام و نام خانوادگی *"}</span>
              <input required minLength={2} maxLength={120} value={customerName} onChange={(e) => setCustomerName(e.target.value)} disabled={step === "sending"} />
            </label>
            <label><span>{english ? "Phone *" : "شماره تماس *"}</span>
              <input required minLength={8} maxLength={24} value={phone} onChange={(e) => setPhone(e.target.value)} disabled={step === "sending"} />
            </label>
            <label><span>{english ? "Email (optional)" : "ایمیل (اختیاری)"}</span>
              <input type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} disabled={step === "sending"} />
            </label>
            <label><span>{english ? "Delivery address (optional)" : "آدرس تحویل (اختیاری)"}</span>
              <textarea maxLength={1000} rows={3} value={address} onChange={(e) => setAddress(e.target.value)} disabled={step === "sending"} />
            </label>
            <label><span>{english ? "Notes (optional)" : "یادداشت (اختیاری)"}</span>
              <textarea maxLength={2000} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={step === "sending"} />
            </label>
            {(error || step === "error") && <div className="checkout-error" role="alert">
              {error}
              <button type="button" onClick={() => { setStep("form"); setError(null); }}>{english ? "Try again" : "تلاش مجدد"}</button>
            </div>}
            <button type="submit" className="button button-lime checkout-submit" disabled={!canSubmit}>
              {step === "sending" ? (english ? "Submitting..." : "در حال ثبت...") : (english ? "Submit purchase request" : "ثبت درخواست خرید")}
            </button>
          </form>
          <aside className="checkout-summary">
            <h2>{english ? "Request summary" : "خلاصه درخواست"}</h2>
            <ul>{items.map((item) => <li key={item.variantId}>
              <div><strong>{english ? item.nameEn || item.nameFa : item.nameFa}</strong>
                <span>{[item.size, item.color].filter(Boolean).join(" · ")} × {item.quantity}</span></div>
              <span>{money(item.unitPriceToman * item.quantity, english)} {english ? "Toman" : "تومان"}</span>
            </li>)}</ul>
            <div className="checkout-total"><span>{english ? "Browser estimate" : "برآورد مرورگر"}</span>
              <strong>{money(subtotalToman, english)} {english ? "Toman" : "تومان"}</strong></div>
            <p className="checkout-disclaimer">{english
              ? "The displayed subtotal is untrusted browser data. The server calculates the request total from the current SQLite catalogue and does not reserve stock."
              : "جمع نمایش‌داده‌شده در مرورگر قطعی نیست. سرور مبلغ را از کاتالوگ SQLite محاسبه می‌کند و موجودی را رزرو نمی‌کند."}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
