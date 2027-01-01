import Link from "next/link";
import { redirect } from "next/navigation";
import PortalShell from "@/components/portal-shell";
import { getCurrentIdentitySession } from "@/lib/identity-server";
import { authorizeAccess } from "@/lib/identity-access.mjs";
import { listCatalogImportQueue } from "@/lib/catalog-import-queue-store.mjs";
import ImportQueueReviewAction from "./review-action";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const labels: Record<string,string> = {
  imported:"واردشده", needs_review:"در انتظار بازبینی", verified:"راستی‌آزمایی‌شده",
  approved:"تأییدشده", published:"منتشرشده", rejected:"ردشده"
};
type QueueItem = { id: string; sourceRef: string; state: string; revision: number; createdBy: string; updatedAt: string | number | Date };
export default async function CatalogImportQueuePage() {
  const session = await getCurrentIdentitySession();
  if (!session) redirect("/login?next=%2Fadmin%2Fcatalog%2Fimport-queue");
  if (!authorizeAccess(session,"catalog:read:any")) redirect("/forbidden");
  let items: QueueItem[] = [];
  let unavailable = false;
  try { items = await listCatalogImportQueue(); } catch { unavailable = true; }
  return <PortalShell title="صف واردسازی کاتالوگ" subtitle="ثبت و پیگیری منابع واردشده؛ این صف به‌تنهایی مجوز فروش یا انتشار محصول نیست." roleLabel="NEMATISPORT / IMPORT QUEUE">
    <div className="mb-5 flex items-center justify-between gap-3">
      <Link href="/admin/catalog" className="text-sm text-cyan-300">بازگشت به بازبینی کاتالوگ</Link>
      <span className="text-xs text-neutral-500">{items.length.toLocaleString("fa-IR")} رکورد</span>
    </div>
    {unavailable ? <p className="rounded-xl border border-rose-300/20 p-4 text-sm text-rose-200">دسترسی به صف ممکن نیست؛ اتصال پایگاه داده را بررسی کنید.</p> :
      items.length === 0 ? <p className="rounded-xl border border-white/10 bg-white/[.03] p-5 text-sm text-neutral-400">هنوز رکوردی در صف پایدار ثبت نشده است.</p> :
      <div className="space-y-3">{items.map((item) => <article key={item.id} className="rounded-xl border border-white/10 bg-white/[.03] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs text-cyan-300">QUEUE / {item.id}</p><p className="mt-2 text-sm text-neutral-100">{item.sourceRef}</p></div>
          <span className="rounded-lg border border-white/10 px-3 py-1.5 text-xs">{labels[item.state] ?? item.state}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-neutral-500">
          <span>نسخه: {item.revision}</span><span>ثبت‌کننده: {item.createdBy}</span>
          <span>آخرین تغییر: {new Date(item.updatedAt).toLocaleString("fa-IR")}</span>
          <ImportQueueReviewAction id={item.id} revision={item.revision} state={item.state} />
        </div>
      </article>)}</div>}
    <p className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/[.04] p-4 text-xs leading-6 text-amber-100/80">انتقال به وضعیت انتشار در API تا زمان اتصال ممیزی ساختاری و چهار تأیید مستندشده مسدود است. هیچ‌یک از این رکوردها به‌صورت خودکار به محصولات فروشگاه تبدیل نمی‌شوند.</p>
  </PortalShell>;
}
