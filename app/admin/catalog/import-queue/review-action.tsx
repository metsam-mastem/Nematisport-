"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ImportQueueReviewAction({
  id,
  revision,
  state
}: {
  id: string;
  revision: number;
  state: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (state !== "imported") return null;

  async function sendToReview() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/catalog/import-queue/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ state: "needs_review", expectedRevision: revision })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "انتقال به بازبینی ناموفق بود.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خطای نامشخص");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-4 flex flex-wrap items-center gap-3">
    <button type="button" onClick={sendToReview} disabled={busy}
      className="rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-xs text-cyan-100 disabled:opacity-50">
      {busy ? "در حال ثبت…" : "ارسال به بازبینی"}
    </button>
    {error ? <span role="alert" className="text-xs text-rose-300">{error}</span> : null}
  </div>;
}
