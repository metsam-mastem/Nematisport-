"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { generateFirebaseStudioResponse, isFirebaseStudioConfigured, observeFirebaseStudioAuth, signInFirebaseStudio, signOutFirebaseStudio } from "@/lib/firebase-studio";

type Role = "general" | "sales" | "product" | "production" | "marketing" | "operations";
type Format = "conversation" | "product_copy" | "quotation_draft" | "technical_brief" | "social_post" | "production_checklist";
type Message = { role: "user" | "model"; text: string; toolsUsed?: number };
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const roles: { id: Role; fa: string; en: string; detail: string }[] = [
  { id: "general", fa: "مشاور عمومی", en: "Business advisor", detail: "پاسخ‌گویی و تحلیل" },
  { id: "sales", fa: "فروش و مشتری", en: "Sales", detail: "سرنخ، استعلام و پیش‌فاکتور" },
  { id: "product", fa: "مدیریت محصول", en: "Product", detail: "کاتالوگ و مشخصات محصول" },
  { id: "production", fa: "تولید و چاپ", en: "Production", detail: "فرآیند، مواد و کنترل کیفیت" },
  { id: "marketing", fa: "بازاریابی", en: "Marketing", detail: "محتوا و کمپین" },
  { id: "operations", fa: "عملیات", en: "Operations", detail: "گردش کار و بهره‌وری" },
];

const formats: { id: Format; fa: string; en: string }[] = [
  { id: "conversation", fa: "گفت‌وگو", en: "Conversation" },
  { id: "product_copy", fa: "محتوای محصول", en: "Product content" },
  { id: "quotation_draft", fa: "پیش‌نویس پیش‌فاکتور", en: "Quotation draft" },
  { id: "technical_brief", fa: "شرح فنی", en: "Technical brief" },
  { id: "social_post", fa: "پست شبکه اجتماعی", en: "Social post" },
  { id: "production_checklist", fa: "چک‌لیست تولید", en: "Production checklist" },
];

const labels = {
  fa: {
    eyebrow: "NEMATISPORT / INTELLIGENCE WORKSPACE",
    title: "استودیو هوشمند",
    subtitle: "محیط کار هوش مصنوعی برای فروش، محصول، تولید، چاپ و بازاریابی نعمتی‌اسپرت.",
    role: "عامل تخصصی",
    format: "قالب خروجی",
    placeholder: "درخواست، مسئله یا مشخصات کار را بنویسید...",
    send: "ارسال درخواست",
    listening: "در حال شنیدن...",
    voice: "ورودی صوتی",
    speak: "خواندن پاسخ",
    stop: "توقف صدا",
    download: "دریافت فایل Markdown",
    copy: "کپی خروجی",
    emptyTitle: "شروع یک گردش کار",
    emptyText: "عامل تخصصی و قالب خروجی را انتخاب کنید. اطلاعات کسب‌وکار در هر درخواست به مدل ارائه می‌شود.",
    accessCode: "کد دسترسی استودیو",
    accessPlaceholder: "کد دسترسی را وارد کنید",
    accessRequired: "برای ارسال درخواست، کد دسترسی را وارد کنید.",
    accessDenied: "کد دسترسی معتبر نیست.",
    accessSetup: "برای فعال‌سازی، STUDIO_ACCESS_CODE و GEMINI_API_KEY را در Vercel تنظیم کنید.",
    model: "مدل",
    disclaimer: "اطلاعات زمینه‌ای در هر درخواست به مدل تزریق می‌شود؛ این فرایند آموزش مجدد یا حافظه دائمی مدل نیست. قیمت، موجودی، ظرفیت و زمان تحویل بدون داده تأییدشده اعلام نمی‌شود.",
    error: "پاسخ دریافت نشد. اتصال، سهمیه Gemini و پیکربندی کلید را بررسی کنید.",
    setup: "برای فعال‌سازی، GEMINI_API_KEY باید در متغیرهای محیطی محرمانه Vercel ثبت شود.",
    unavailable: "قابلیت تشخیص گفتار به مرورگر یا زبان دستگاه وابسته است.",
    new: "گفت‌وگوی جدید",
    connected: "اتصال آماده",
    notConnected: "کلید Gemini تنظیم نشده",
    quota: "سهمیه Gemini تمام شده یا محدودیت نرخ اعمال شده است.",
    throttled: "تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.",
    exportChat: "دریافت کل گفت‌وگو",
    printChat: "چاپ / ذخیره PDF",
    email: "ایمیل اپراتور",
    password: "گذرواژه",
    signIn: "ورود امن",
    signOut: "خروج",
    authRequired: "برای استفاده از استودیو، ابتدا وارد حساب اپراتور شوید.",
    authLoading: "در حال بررسی نشست...",
    firebaseSetup: "پیکربندی Firebase کامل نیست. متغیرهای عمومی Firebase و کلید سایت reCAPTCHA Enterprise را تنظیم کنید.",
    authError: "ورود ناموفق بود. اطلاعات حساب و فعال‌بودن Email/Password را بررسی کنید.",
    starters: ["برای یک سفارش عمده لباس رزمی، اطلاعات لازم برای پیش‌فاکتور را استخراج کن.", "برای یک محصول ورزشی، محتوای کامل صفحه محصول بنویس.", "برای سفارش چاپ DTF، چک‌لیست فنی و کنترل کیفیت بساز."],
  },
  en: {
    eyebrow: "NEMATISPORT / INTELLIGENCE WORKSPACE",
    title: "AI Studio",
    subtitle: "An AI workspace for Nematisport sales, products, production, print and marketing.",
    role: "Specialist agent",
    format: "Output format",
    placeholder: "Describe the task, question or production requirements...",
    send: "Run request",
    listening: "Listening...",
    voice: "Voice input",
    speak: "Read response",
    stop: "Stop audio",
    download: "Download Markdown",
    copy: "Copy output",
    emptyTitle: "Start a workflow",
    emptyText: "Choose a specialist agent and output format. Business context is supplied with every request.",
    accessCode: "Studio access code",
    accessPlaceholder: "Enter the operator access code",
    accessRequired: "Enter the access code before submitting.",
    accessDenied: "The access code is not valid.",
    accessSetup: "Set STUDIO_ACCESS_CODE and GEMINI_API_KEY in Vercel to activate the Studio.",
    model: "Model",
    disclaimer: "Business context is injected per request; this is not model fine-tuning or persistent model memory. Prices, stock, capacity and lead times are never invented.",
    error: "No response. Check connectivity, Gemini quota and API key configuration.",
    setup: "Set GEMINI_API_KEY as a server-only Vercel environment variable to activate the Studio.",
    unavailable: "Speech recognition depends on browser and device language support.",
    new: "New conversation",
    connected: "Provider configured",
    notConnected: "Gemini key not configured",
    quota: "Gemini quota exhausted or rate limited.",
    throttled: "Too many requests. Try again shortly.",
    exportChat: "Export conversation",
    printChat: "Print / Save PDF",
    email: "Operator email",
    password: "Password",
    signIn: "Secure sign in",
    signOut: "Sign out",
    authRequired: "Sign in with an operator account to use the Studio.",
    authLoading: "Checking session...",
    firebaseSetup: "Firebase configuration is incomplete. Set the public Firebase configuration and reCAPTCHA Enterprise site key.",
    authError: "Sign-in failed. Check the operator account and Email/Password provider configuration.",
    starters: ["Prepare an information checklist for a wholesale combatwear quotation.", "Write a complete product page for a sportswear item.", "Create a technical and quality checklist for a DTF print order."],
  },
};

export default function StudioClient({ locale = "fa" }: { locale?: "fa" | "en" }) {
  const isFa = locale === "fa";
  const t = labels[locale];
  const firebaseMode = process.env.NEXT_PUBLIC_STUDIO_PROVIDER === "firebase";
  const firebaseConfig = isFirebaseStudioConfigured();
  const [role, setRole] = useState<Role>("general");
  const [accessCode, setAccessCode] = useState("");
  const [format, setFormat] = useState<Format>("conversation");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const [model, setModel] = useState("");
  const [providerReady, setProviderReady] = useState<boolean | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthLoading, setFirebaseAuthLoading] = useState(true);
  const [operatorEmail, setOperatorEmail] = useState("");
  const [operatorPassword, setOperatorPassword] = useState("");
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthLoading, setFirebaseAuthLoading] = useState(true);
  const [operatorEmail, setOperatorEmail] = useState("");
  const [operatorPassword, setOperatorPassword] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestAnswer = useMemo(() => [...messages].reverse().find((item) => item.role === "model")?.text ?? "", [messages]);

  useEffect(() => {
    if (firebaseMode) {
      setProviderReady(firebaseConfig.configured);
      setModel(firebaseConfig.model);
      return;
    }
    let active = true;
    fetch("/api/studio/chat", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("status_unavailable")))
      .then((status: { configured?: boolean; model?: string }) => {
        if (!active) return;
        setProviderReady(Boolean(status.configured));
        if (status.model) setModel(status.model);
      })
      .catch(() => { if (active) setProviderReady(false); });
    return () => { active = false; };
  }, [firebaseMode, firebaseConfig.configured, firebaseConfig.model]);

  useEffect(() => {
    if (!firebaseMode || !firebaseConfig.configured) {
      setFirebaseAuthLoading(false);
      return;
    }
    try {
      return observeFirebaseStudioAuth((user) => {
        setFirebaseUser(user);
        setFirebaseAuthLoading(false);
      });
    } catch {
      setFirebaseAuthLoading(false);
      setError(t.firebaseSetup);
    }
  }, [firebaseMode, firebaseConfig.configured, t.firebaseSetup]);

  async function signInOperator(event: FormEvent) {
    event.preventDefault();
    if (!operatorEmail.trim() || !operatorPassword) {
      setError(t.authRequired);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await signInFirebaseStudio(operatorEmail, operatorPassword);
      setOperatorPassword("");
    } catch {
      setError(t.authError);
    } finally {
      setBusy(false);
    }
  }

  async function signOutOperator() {
    try {
      await signOutFirebaseStudio();
      setMessages([]);
      setError("");
    } catch {
      setError(t.authError);
    }
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    if (firebaseMode && !firebaseUser) {
      setError(t.authRequired);
      return;
    }
    if (!firebaseMode && !accessCode.trim()) {
      setError(t.accessRequired);
      return;
    }
    const history = messages.slice(-8).map((item) => ({ role: item.role, text: item.text }));
    setMessages((current) => [...current, { role: "user", text: message }]);
    setInput("");
    setBusy(true);
    setError("");
    try {
      if (firebaseMode) {
        const result = await generateFirebaseStudioResponse({ message, role, format, history });
        setMessages((current) => [...current, { role: "model", text: result.text, toolsUsed: result.toolsUsed }]);
        setModel(result.model);
        return;
      }
      const response = await fetch("/api/studio/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-studio-access-code": accessCode },
        body: JSON.stringify({ message, role, format, history }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error === "studio_access_not_configured" ? t.accessSetup : result.error === "studio_access_denied" ? t.accessDenied : result.error === "gemini_quota_exceeded" ? t.quota : result.error === "rate_limit_exceeded" ? t.throttled : result.setup ? t.setup : result.error === "gemini_not_configured" ? t.setup : t.error);
        return;
      }
      setMessages((current) => [...current, { role: "model", text: result.text, toolsUsed: Number(result.toolsUsed ?? 0) }]);
      setModel(result.model ?? "");
    } catch (caught) {
      const code = caught instanceof Error ? caught.message : "";
      setError(code === "firebase_studio_auth_required" ? t.authRequired : code === "firebase_studio_not_configured" ? t.firebaseSetup : t.error);
    } finally {
      setBusy(false);
    }
  }

  function startVoice() {
    const browserWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Constructor = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition;
    if (!Constructor) {
      setError(t.unavailable);
      return;
    }
    const recognition = new Constructor();
    recognition.lang = isFa ? "fa-IR" : "en-US";
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join("");
      setInput(transcript);
    };
    recognition.onerror = () => {
      setListening(false);
      setError(t.unavailable);
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    setError("");
    recognition.start();
  }

  function stopVoice() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function speakAnswer() {
    if (!latestAnswer || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(latestAnswer);
    utterance.lang = isFa ? "fa-IR" : "en-US";
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }

  function downloadAnswer() {
    if (!latestAnswer) return;
    const content = `# Nematisport Studio\n\nRole: ${role}\nFormat: ${format}\nModel: ${model || "Gemini"}\n\n---\n\n${latestAnswer}\n`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `nematisport-studio-${format}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function copyAnswer() {
    if (latestAnswer) void navigator.clipboard?.writeText(latestAnswer);
  }

  function downloadConversation() {
    if (!messages.length) return;
    const transcript = messages.map((item) => `${item.role === "user" ? (isFa ? "درخواست" : "User") : "Nematisport AI"}\n\n${item.text}`).join("\n\n---\n\n");
    const content = `# Nematisport Studio\n\n${isFa ? "گفت‌وگوی کاری" : "Workspace conversation"}\n\n${transcript}\n`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `nematisport-studio-conversation-${new Date().toISOString().slice(0, 10)}.md`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printConversation() {
    if (!messages.length) return;
    window.print();
  }

  function reset() {
    setMessages([]);
    setError("");
    setInput("");
    window.speechSynthesis?.cancel();
  }

  return (
    <main className={isFa ? "studio-shell studio-fa" : "studio-shell studio-en"} dir={isFa ? "rtl" : "ltr"} lang={isFa ? "fa-IR" : "en"}>
      <header className="studio-header">
        <a className="studio-brand" href={isFa ? "/" : "/en"}><span className="studio-mark">N<span>•</span></span><span>NEMATI<span>SPORT</span><small>APPAREL / PRINT</small></span></a>
        <div className="studio-header-actions">{firebaseMode && firebaseUser && <><span className="studio-user-email">{firebaseUser.email}</span><button type="button" onClick={signOutOperator}>{t.signOut}</button></>}{firebaseMode && firebaseUser && <><span className="studio-user-email">{firebaseUser.email}</span><button type="button" onClick={signOutOperator}>{t.signOut}</button></>}<a href={isFa ? "/en/studio" : "/studio"}>{isFa ? "EN" : "FA"} ↗</a><a href={isFa ? "/" : "/en"}>{isFa ? "وب‌سایت" : "Website"} ↗</a></div>
      </header>

      <section className="studio-intro">
        <div className="studio-eyebrow">{t.eyebrow}</div>
        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>
      </section>

      {firebaseMode && !firebaseUser ? (
        <section className="studio-auth-card">
          <div className="studio-eyebrow">FIREBASE AUTH / OPERATOR SESSION</div>
          <h2>{isFa ? "ورود اپراتور" : "Operator sign in"}</h2>
          {!firebaseConfig.configured ? <p>{t.firebaseSetup}</p> : firebaseAuthLoading ? <p>{t.authLoading}</p> : <form onSubmit={signInOperator}>
            <label htmlFor="studio-operator-email">{t.email}</label>
            <input id="studio-operator-email" type="email" autoComplete="username" value={operatorEmail} onChange={(event) => setOperatorEmail(event.target.value)} required />
            <label htmlFor="studio-operator-password">{t.password}</label>
            <input id="studio-operator-password" type="password" autoComplete="current-password" value={operatorPassword} onChange={(event) => setOperatorPassword(event.target.value)} required />
            <button type="submit" disabled={busy || !operatorEmail.trim() || !operatorPassword}>{busy ? "…" : t.signIn}</button>
          </form>}
          {error && <div className="studio-error" role="alert">{error}</div>}
        </section>
      ) : <div className="studio-workspace">
        <aside className="studio-sidebar">
          <div className="studio-field-label">{t.role}</div>
          {!firebaseMode && <><label className="studio-field-label" htmlFor="studio-access-code">{t.accessCode}</label>
          <input id="studio-access-code" className="studio-access-input" type="password" autoComplete="off" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} placeholder={t.accessPlaceholder} /></>}
          <div className="studio-role-list">
            {roles.map((item) => (
              <button key={item.id} className={role === item.id ? "studio-role active" : "studio-role"} onClick={() => setRole(item.id)} type="button">
                <strong>{isFa ? item.fa : item.en}</strong><small>{item.detail}</small>
              </button>
            ))}
          </div>
          <label className="studio-field-label" htmlFor="studio-format">{t.format}</label>
          <select id="studio-format" value={format} onChange={(event) => setFormat(event.target.value as Format)}>
            {formats.map((item) => <option key={item.id} value={item.id}>{isFa ? item.fa : item.en}</option>)}
          </select>
          <div className="studio-context-card"><span>CONTEXT / 01</span><strong>Nematisport Business Profile</strong><p>{isFa ? "بازار ایران · پوشاک ورزشی و رزمی · چاپ و سفارش اختصاصی" : "Iran market · sportswear · combat apparel · print & custom orders"}</p></div>
          <p className="studio-disclaimer">{t.disclaimer}</p>
        </aside>

        <section className="studio-chat">
          <div className="studio-chat-top"><div><span className={providerReady ? "studio-live-dot" : "studio-live-dot studio-live-dot-off"} /> GEMINI WORKSPACE <small>{providerReady === null ? (isFa ? "در حال بررسی اتصال..." : "Checking provider...") : providerReady ? `${t.connected} · ${model || "Gemini"}` : t.notConnected}</small></div><div className="studio-chat-tools">{messages.length > 0 && <><button type="button" onClick={downloadConversation}>{t.exportChat}</button><button type="button" onClick={printConversation}>{t.printChat}</button></>}<button type="button" onClick={reset}>{t.new}</button></div></div>
          <div className="studio-messages" aria-live="polite">
            {messages.length === 0 ? <div className="studio-empty"><div className="studio-empty-mark">N<span>•</span></div><h2>{t.emptyTitle}</h2><p>{t.emptyText}</p><div className="studio-starters">{t.starters.map((starter) => <button key={starter} type="button" onClick={() => setInput(starter)}>{starter}</button>)}</div></div> : messages.map((item, index) => (
              <article className={item.role === "user" ? "studio-message user" : "studio-message model"} key={index}>
                <span>{item.role === "user" ? (isFa ? "درخواست شما" : "Your request") : `NEMATISPORT AI${item.toolsUsed ? ` · ${item.toolsUsed} ${isFa ? "ابزار خواندنی" : "read-only tools"}` : ""}`}</span>
                <div dir="auto">{item.text}</div>
              </article>
            ))}
            {busy && <div className="studio-thinking"><i /><i /><i /> {isFa ? "در حال پردازش درخواست..." : "Processing request..."}</div>}
          </div>
          {error && <div className="studio-error" role="alert">{error}</div>}
          <form className="studio-composer" onSubmit={submit}>
            <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder={t.placeholder} rows={3} maxLength={12000} />
            <div className="studio-composer-actions">
              <button className="studio-voice" type="button" onClick={listening ? stopVoice : startVoice}>{listening ? t.listening : t.voice}</button>
              <span>{input.length.toLocaleString(isFa ? "fa-IR" : "en-US")} / 12000</span>
              <button className="studio-submit" type="submit" disabled={busy || !input.trim()}>{busy ? "…" : t.send} ↗</button>
            </div>
          </form>
          {latestAnswer && <div className="studio-output-actions"><button type="button" onClick={copyAnswer}>{t.copy}</button><button type="button" onClick={downloadAnswer}>{t.download}</button><button type="button" onClick={speakAnswer}>{t.speak}</button><button type="button" onClick={() => window.speechSynthesis?.cancel()}>{t.stop}</button></div>}
          <p className="studio-footnote">{t.disclaimer}</p>
        </section>
      </div>
    </main>
  );
}
