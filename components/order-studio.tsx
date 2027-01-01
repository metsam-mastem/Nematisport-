"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ClipboardList, Layers3, MessageCircle, Ruler, Shirt, Sparkles } from "lucide-react";
import { evaluateStudioBrief, serializeStudioBrief } from "@/lib/order-studio.mjs";
import styles from "./order-studio.module.css";

type OrderType = "apparel_custom" | "print_job" | "wholesale";
type FieldKey = "garment" | "fabric" | "sizes" | "colors" | "artwork" | "artworkStatus" | "category" | "process" | "dimensionUnit" | "colorProcess" | "width" | "height" | "substrate" | "finish" | "market" | "targetQuantity" | "requirements";
type Field = { key: FieldKey; label: string; placeholder: string; wide?: boolean; options?: { value: string; label: string }[] };

const fieldSets: Record<OrderType, Field[]> = {
  apparel_custom: [
    { key: "garment", label: "نوع پوشاک", placeholder: "مثلاً تیشرت تیمی، شورت رزمی، هودی" },
    { key: "fabric", label: "پارچه و ویژگی متریال", placeholder: "مثلاً پلی‌استر، پنبه، ترکیب الیاف" },
    { key: "sizes", label: "سایزبندی", placeholder: "مثلاً S تا XXL یا جدول سایز اختصاصی" },
    { key: "colors", label: "رنگ‌بندی", placeholder: "رنگ‌ها یا کد رنگ موردنظر" },
    { key: "artwork", label: "وضعیت فایل طرح", placeholder: "آماده است / نیاز به طراحی دارم / نیاز به اصلاح دارد", wide: true },
  ],
  print_job: [
    { key: "category", label: "کاربرد یا محصول چاپی", placeholder: "مثلاً بنر فروشگاهی، چاپ لوگو روی لباس، لیبل بسته‌بندی" },
    { key: "process", label: "روش چاپ", placeholder: "روش چاپ را انتخاب کنید", options: [
      { value: "dtf", label: "DTF" }, { value: "transfer", label: "ترانسفر" },
      { value: "sublimation", label: "سابلیمیشن" }, { value: "screen", label: "سیلک" },
      { value: "offset", label: "افست" }, { value: "digital", label: "دیجیتال" },
      { value: "textile", label: "چاپ پارچه" }, { value: "large_format", label: "فرمت عریض" },
      { value: "other", label: "سایر / نیازمند مشاوره" },
    ] },
    { key: "dimensionUnit", label: "واحد ابعاد", placeholder: "واحد را انتخاب کنید", options: [
      { value: "mm", label: "میلی‌متر" }, { value: "cm", label: "سانتی‌متر" }, { value: "m", label: "متر" },
    ] },
    { key: "width", label: "عرض", placeholder: "مثلاً ۲۰۰" },
    { key: "height", label: "ارتفاع", placeholder: "مثلاً ۱۰۰" },
    { key: "substrate", label: "جنس یا زیرکار", placeholder: "مثلاً پارچه، PVC، کاغذ، متریال دیگر" },
    { key: "colorProcess", label: "فرایند رنگ", placeholder: "فرایند رنگ را انتخاب کنید", options: [
      { value: "full_color", label: "تمام‌رنگی" }, { value: "spot_color", label: "رنگ موضعی" },
      { value: "mono", label: "تک‌رنگ / سیاه‌وسفید" }, { value: "unknown", label: "نامشخص / نیازمند مشاوره" },
    ] },
    { key: "artworkStatus", label: "وضعیت فایل طرح", placeholder: "وضعیت فایل را انتخاب کنید", options: [
      { value: "missing", label: "فایل موجود نیست" }, { value: "pending", label: "نیازمند طراحی یا اصلاح" },
      { value: "available", label: "فایل آماده است" }, { value: "not_required", label: "فایل لازم نیست" },
    ] },
    { key: "finish", label: "پرداخت و تکمیل", placeholder: "مثلاً پانچ، دوخت، لمینت، برش", wide: true },
    { key: "artwork", label: "توضیحات تکمیلی فایل (اختیاری)", placeholder: "نسخه، ابعاد فایل، نکات طراحی یا لینک مرجع را در ادامه هماهنگ کنید", wide: true },
  ],
  wholesale: [
    { key: "category", label: "گروه محصول یا خدمت", placeholder: "مثلاً پوشاک تیمی یا خدمات چاپ" },
    { key: "market", label: "نوع مصرف یا بازار", placeholder: "مثلاً باشگاه، فروشگاه، سازمان" },
    { key: "targetQuantity", label: "تیراژ هدف", placeholder: "مثلاً سفارش ماهانه یا فصلی" },
    { key: "requirements", label: "الزامات تجاری", placeholder: "بسته‌بندی، تحویل مرحله‌ای، برندینگ و موارد دیگر", wide: true },
  ],
};

const labels: Record<OrderType, string> = {
  apparel_custom: "تولید پوشاک اختصاصی",
  print_job: "سفارش خدمات چاپ",
  wholesale: "همکاری و خرید عمده",
};

const steps = [
  { title: "تعریف پروژه", caption: "مسیر سفارش", icon: Layers3 },
  { title: "پیکربندی", caption: "مشخصات فنی", icon: Ruler },
  { title: "مشاوره", caption: "نیاز و ارزیابی", icon: MessageCircle },
  { title: "ارسال", caption: "اطلاعات تماس", icon: ClipboardList },
];

export default function OrderStudio() {
  const [step, setStep] = useState(0);
  const [type, setType] = useState<OrderType>("apparel_custom");
  const [quantity, setQuantity] = useState("24");
  const [fields, setFields] = useState<Partial<Record<FieldKey, string>>>({});
  const [consultation, setConsultation] = useState("");
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [reference, setReference] = useState("");
  const evaluation = useMemo(() => evaluateStudioBrief({ type, quantity: Number(quantity), fields }), [type, quantity, fields]);
  const isFa = true;

  function changeType(next: OrderType) {
    setType(next);
    setFields({});
    setStep(0);
  }

  function updateField(key: FieldKey, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    try {
      const details = serializeStudioBrief({ type, quantity: Number(quantity), fields, consultation });
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...customer, type, quantity: Number(quantity), details }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error("submission_failed");
      setReference(typeof result.inquiryId === "string" ? result.inquiryId : "ثبت شد");
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <main className={styles.page} dir={isFa ? "rtl" : "ltr"}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}><span className={styles.brandMark}>N<span>•</span></span><span><b>NEMATI</b><small>INTERACTIVE ORDER STUDIO</small></span></Link>
        <Link href="/" className={styles.back}>بازگشت به وب‌سایت <ArrowLeft size={16} /></Link>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}><span /> ORDER EXPERIENCE / 01</div>
          <h1>سفارش را فقط ثبت نکنید؛<br /><em>آن را طراحی کنید.</em></h1>
          <p>از تعریف ایده تا مشخصات فنی، ارزیابی اولیه و گفت‌وگو با تیم نعمتی؛ مسیر سفارش را مرحله‌به‌مرحله و با کنترل کامل پیش ببرید.</p>
          <div className={styles.heroMeta}><span>FA / RTL</span><span>GUIDED WORKFLOW</span><span>LIVE BRIEF</span></div>
        </div>
        <div className={styles.heroVisual} aria-hidden="true">
          <div className={styles.visualGrid} /><div className={styles.orbit} /><div className={styles.orbitInner} />
          <div className={styles.visualCard}><span>PROJECT / N-01</span><strong>01—04</strong><small>IDEA → SPEC → REVIEW → REQUEST</small></div>
          <div className={styles.visualStamp}>NEMATI<br />STUDIO</div>
        </div>
      </section>

      <section className={styles.workspace}>
        <div className={styles.sectionIntro}>
          <div><span className={styles.eyebrow}><span /> CONFIGURATION WORKSPACE</span><h2>فضای طراحی سفارش</h2></div>
          <p>اطلاعات در هر مرحله در خلاصه زنده سفارش منعکس می‌شود.</p>
        </div>

        <div className={styles.stepper} aria-label="مراحل ثبت سفارش">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return <button type="button" key={item.title} onClick={() => setStep(index)} className={step === index ? styles.stepActive : step > index ? styles.stepDone : styles.step}>
              <span className={styles.stepIcon}>{step > index ? <Check size={17} /> : <Icon size={17} />}</span>
              <span><b>{item.title}</b><small>{item.caption}</small></span>
            </button>;
          })}
        </div>

        <div className={styles.workGrid}>
          <form className={styles.formPanel} onSubmit={submit}>
            {step === 0 && <div className={styles.formSection}>
              <span className={styles.kicker}>01 / PROJECT TYPE</span><h3>چه چیزی می‌خواهید بسازید؟</h3><p>مسیر متناسب با نیازتان را انتخاب کنید؛ فیلدهای فنی در مرحله بعد تغییر می‌کنند.</p>
              <div className={styles.typeGrid}>
                <button type="button" onClick={() => changeType("apparel_custom")} className={type === "apparel_custom" ? styles.typeSelected : styles.typeCard}><Shirt /><b>تولید پوشاک</b><small>لباس ورزشی، رزمی، تیمی و اختصاصی</small><span>APPAREL / 01</span></button>
                <button type="button" onClick={() => changeType("print_job")} className={type === "print_job" ? styles.typeSelected : styles.typeCard}><Sparkles /><b>خدمات چاپ</b><small>چاپ پوشاک، پارچه، بنر، لیبل و تجاری</small><span>PRINT / 02</span></button>
                <button type="button" onClick={() => changeType("wholesale")} className={type === "wholesale" ? styles.typeSelected : styles.typeCard}><Layers3 /><b>همکاری عمده</b><small>تأمین سازمانی و سفارش‌های تیراژ بالا</small><span>WHOLESALE / 03</span></button>
              </div>
              <label className={styles.label}>تعداد تقریبی / تیراژ<input type="number" min="1" max="100000" value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></label>
            </div>}

            {step === 1 && <div className={styles.formSection}>
              <span className={styles.kicker}>02 / TECHNICAL CONFIGURATION</span><h3>مشخصات را تعریف کنید.</h3><p>هرچه اطلاعات دقیق‌تر باشد، ارزیابی و برآورد اولیه قابل اتکاتر خواهد بود.</p>
              <div className={styles.fieldsGrid}>
                {fieldSets[type].map((field) => <label key={field.key} className={field.wide ? styles.wide : ""}>{field.label}{field.options ? <select value={fields[field.key] ?? ""} onChange={(event) => updateField(field.key, event.target.value)}><option value="">{field.placeholder}</option>{field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input value={fields[field.key] ?? ""} onChange={(event) => updateField(field.key, event.target.value)} placeholder={field.placeholder} maxLength={500} />}</label>)}
              </div>
              <div className={styles.hint}>اطلاعات ناقص مانع ارسال درخواست نمی‌شود؛ موارد تکمیل‌نشده برای مشاوره و بررسی مشخص می‌شوند.</div>
            </div>}

            {step === 2 && <div className={styles.formSection}>
              <span className={styles.kicker}>03 / CONSULTATION & REVIEW</span><h3>چه چیزی نیاز به بررسی دارد؟</h3><p>مسئله، ابهام یا محدودیت پروژه را بنویسید تا همراه مشخصات سفارش به تیم مربوطه منتقل شود.</p>
              <label className={styles.label}>شرح نیاز مشاوره<textarea rows={7} maxLength={2000} value={consultation} onChange={(event) => setConsultation(event.target.value)} placeholder="مثلاً برای انتخاب پارچه مناسب تمرین حرفه‌ای راهنمایی می‌خواهم؛ یا درباره روش چاپ، دوام رنگ و آماده‌سازی فایل سؤال دارم..." /></label>
              <div className={styles.reviewNote}><Sparkles size={18} /><span><b>ارزیابی اولیه خودکار</b><small>کامل بودن اطلاعات، فیلدهای ضروری و موارد نیازمند بررسی را مشخص می‌کند؛ تأیید فنی و تجاری نهایی با کارشناسان مجموعه است.</small></span></div>
            </div>}

            {step === 3 && <div className={styles.formSection}>
              <span className={styles.kicker}>04 / CONTACT & SUBMISSION</span><h3>برای پیگیری درخواست</h3><p>مشخصات تماس را وارد کنید. پس از ارسال، درخواست شما در سامانه ثبت و برای بررسی ارجاع می‌شود.</p>
              <div className={styles.fieldsGrid}>
                <label>نام و نام خانوادگی<input required minLength={2} maxLength={120} autoComplete="name" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></label>
                <label>شماره تماس<input required minLength={8} maxLength={24} autoComplete="tel" value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} /></label>
                <label className={styles.wide}>ایمیل (اختیاری)<input type="email" maxLength={254} autoComplete="email" value={customer.email} onChange={(event) => setCustomer({ ...customer, email: event.target.value })} /></label>
              </div>
              <div className={styles.finalNotice}>ارسال این فرم به معنی ثبت درخواست بررسی است؛ قیمت، موجودی، ظرفیت تولید، زمان تحویل و پرداخت تا زمان تأیید رسمی قطعی نیستند.</div>
              {status === "success" && <div className={styles.success} role="status"><Check /> درخواست ثبت شد. شناسه پیگیری: {reference}</div>}
              {status === "error" && <div className={styles.error} role="alert">ثبت درخواست انجام نشد. لطفاً دوباره تلاش کنید.</div>}
            </div>}

            <div className={styles.formActions}>
              <button type="button" className={styles.secondaryButton} onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0}>مرحله قبل</button>
              {step < 3 ? <button type="button" className={styles.primaryButton} onClick={() => setStep((current) => Math.min(3, current + 1))}>ادامه <ArrowLeft size={17} /></button> : <button type="submit" className={styles.primaryButton} disabled={status === "sending" || status === "success"}>{status === "sending" ? "در حال ارسال..." : "ثبت درخواست و دریافت شناسه"} <ArrowLeft size={17} /></button>}
            </div>
          </form>

          <aside className={styles.summary}>
            <div className={styles.summaryTop}><span>LIVE ORDER BRIEF</span><span className={styles.liveDot}>LIVE</span></div>
            <h3>خلاصه زنده پروژه</h3>
            <div className={styles.summaryType}>{labels[type]}<small>PROJECT TYPE</small></div>
            <div className={styles.progressHead}><span>تکمیل مشخصات فنی</span><b>{evaluation.completeness ?? 0}%</b></div>
            <div className={styles.progress}><span style={{ width: `${evaluation.completeness ?? 0}%` }} /></div>
            <div className={styles.summaryQuantity}><span>تیراژ تقریبی</span><b>{Number(quantity) > 0 ? Number(quantity).toLocaleString("fa-IR") : "—"}</b></div>
            <div className={styles.summaryFields}>
              {fieldSets[type].map((field) => <div key={field.key}><span>{field.label}</span><b>{fields[field.key]?.trim() || "تکمیل نشده"}</b></div>)}
            </div>
            <div className={styles.evaluation}><span className={evaluation.status === "ready_for_review" ? styles.ready : styles.incomplete}>{evaluation.status === "ready_for_review" ? "آماده بررسی کارشناسی" : "نیازمند تکمیل اطلاعات"}</span><small>{evaluation.missing?.length ? `موارد باز: ${evaluation.missing.length}` : "فیلدهای اصلی تکمیل شده‌اند."}</small>
              {type === "print_job" && evaluation.printReadiness && <small>وضعیت پیش‌ازچاپ: {evaluation.printReadiness.state}</small>}</div>
            <div className={styles.summaryFooter}>NEMATI / ORDER INTELLIGENCE<br />قیمت و امکان اجرا پس از بررسی کارشناسی اعلام می‌شود.</div>
          </aside>
        </div>
      </section>

      <footer className={styles.footer}><span>NEMATI INTERACTIVE STUDIO</span><span>IDEA / CONFIGURATION / EVALUATION / REQUEST</span><Link href="/">NEMATISPORT.COM <ArrowRight size={14} /></Link></footer>
    </main>
  );
}
