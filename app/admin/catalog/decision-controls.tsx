"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const stages = [
  ["commercial", "تأیید تجاری"],
  ["inventory", "تأیید موجودی"],
  ["media_rights", "حقوق رسانه"],
  ["catalog", "تأیید کاتالوگ"]
] as const;

export default function CatalogDecisionControls({ candidateId }: { candidateId: string }) {
  const router = useRouter();
  const [stage, setStage] = useState<(typeof stages)[number][0]>("commercial");
  const [status, setStatus] = useState<"approved" | "rejected">("approved");
  const [evidenceRef, setEvidenceRef] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (status === "approved" && !evidenceRef.trim()) {
      setMessage("برای تأیید، شناسه یا نشانی مدرک الزامی است.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`/api/admin/catalog/${encodeURIComponent(candidateId)}/decisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ stage, status, evidenceRef: evidenceRef.trim() || null, note: note.trim() || null })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errors: Record<string, string> = {
          unauthorized: "نشست شما معتبر نیست؛ دوباره وارد شوید.",
          forbidden: "مجوز ثبت تصمیم برای این حساب فعال نیست.",
          invalid_origin: "درخواست از مبدأ نامعتبر رد شد.",
          catalog_evidence_required: "مدرک تأیید الزامی است."
        };
        throw new Error(errors[payload.error] ?? "ثبت تصمیم انجام نشد؛ وضعیت دسترسی و سرور را بررسی کنید.");
      }
      setMessage("تصمیم ثبت شد و تاریخچه به‌روزرسانی شد.");
      setEvidenceRef("");
      setNote("");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "خطای نامشخص هنگام ثبت تصمیم.");
    } finally {
      setPending(false);
    }
  }

  return <form onSubmit={submit} className="mt-4 grid gap-3 rounded-xl border border-cyan-300/15 bg-cyan-300/[.035] p-3">
    <p className="text-xs font-semibold text-cyan-100">ثبت تصمیم مدیریتی</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-[11px] text-neutral-400">مرحله
        <select value={stage} onChange={(event) => setStage(event.target.value as typeof stage)} className="rounded-lg border border-white/10 bg-neutral-950 px-3 py-2 text-xs text-white">
          {stages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-[11px] text-neutral-400">نتیجه
        <select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="rounded-lg border border-white/10 bg-neutral-950 px-3 py-2 text-xs text-white">
          <option value="approved">تأیید</option>
          <option value="rejected">رد</option>
        </select>
      </label>
    </div>
    <label className="grid gap-1 text-[11px] text-neutral-400">شناسه / نشانی مدرک {status === "approved" ? "(الزامی)" : "(اختیاری)"}
      <input value={evidenceRef} onChange={(event) => setEvidenceRef(event.target.value)} maxLength={500} placeholder="مثلاً تأییدیه فروشنده یا مسیر سند" className="rounded-lg border border-white/10 bg-neutral-950 px-3 py-2 text-xs text-white" />
    </label>
    <label className="grid gap-1 text-[11px] text-neutral-400">یادداشت
      <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} rows={2} placeholder="دلیل تصمیم یا نکته بازبینی" className="rounded-lg border border-white/10 bg-neutral-950 px-3 py-2 text-xs text-white" />
    </label>
    <div className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className="rounded-lg bg-cyan-300 px-4 py-2 text-xs font-semibold text-neutral-950 disabled:opacity-50">{pending ? "در حال ثبت…" : "ثبت تصمیم"}</button>
      {message && <p role="status" aria-live="polite" className="text-[11px] text-neutral-300">{message}</p>}
    </div>
  </form>;
}
