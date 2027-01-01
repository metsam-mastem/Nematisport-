import Link from "next/link";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {buildCatalogReview} from "@/lib/catalog-review.mjs";
import {listCatalogDecisions} from "@/lib/catalog-decision-ledger.mjs";
import CatalogDecisionControls from "./decision-controls";
import draft from "@/data/catalog/telegram-import-draft.json";
import manifest from "@/data/catalog/telegram-media-manifest.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CatalogDecisionView={id:string;stage:string;status:"approved"|"rejected";revision:number};
const number = (value:number) => new Intl.NumberFormat("fa-IR").format(value);
const issueLabels:Record<string,string> = {
  import_not_approved:"بسته واردسازی هنوز تأیید نشده",
  currency_unconfirmed:"واحد پول و مبنای قیمت تأیید نشده",
  media_mirror_unverified:"آینه رسانه کامل و تأیید نشده",
  source_data_stale:"شاهد منبع قدیمی است و نیاز به بازتأیید دارد",
  stock_not_verified_available:"موجودی قابل فروش تأیید نشده",
  stock_status_unrecognized:"وضعیت موجودی قابل تشخیص نیست",
  sizes_missing:"اطلاعات سایزبندی ناقص است",
  price_unit_unconfirmed:"واحد قیمت تاریخی نامشخص است",
  price_size_mapping_ambiguous:"نگاشت قیمت به سایزها مبهم است",
  product_media_missing:"رکورد رسانه متناظر وجود ندارد",
  local_media_missing:"فایل رسانه محلی موجود نیست",
  media_hash_invalid:"هش فایل رسانه معتبر نیست",
  source_post_missing:"نشانی پست منبع معتبر نیست",
  source_date_invalid:"تاریخ پست منبع معتبر نیست",
  product_identity_incomplete:"هویت محصول ناقص است",
  duplicate_product_code:"کد محصول تکراری است",
  products_missing:"رکورد محصولی در بسته وجود ندارد",
  extraction_date_invalid:"تاریخ استخراج نامعتبر است",
};
const stockLabels:Record<string,string> = {
  in_stock:"موجود در منبع؛ موجودی روز تأیید نشده",
  out_of_stock:"اتمام موجودی در پست منبع",
  unknown:"نامشخص؛ نیازمند تأیید فروشنده",
};
const importLabel = draft.importStatus === "approved" ? "تأییدشده برای بازبینی" : "پیش‌نویس؛ نیازمند بررسی تجاری";
const currencyLabel = draft.currencyStatus === "confirmed" ? "تأییدشده" : "تأییدنشده";

function IssueTag({code}:{code:string}) {
  return <span className="inline-flex rounded-lg border border-amber-300/20 bg-amber-300/[.06] px-2.5 py-1 text-[11px] text-amber-100">{issueLabels[code]??code}</span>;
}

export default async function AdminCatalogReviewPage() {
  const session=await getCurrentIdentitySession();
  if(!session)redirect("/login?next=%2Fadmin%2Fcatalog");
  if(!authorizeAccess(session,"catalog:read:any"))redirect("/forbidden");
  const canUpdateCatalog=authorizeAccess(session,"catalog:update:any");
  const review=buildCatalogReview(draft,manifest);
  const decisionEntries=await Promise.all(review.products.map(async item=>[item.code,await listCatalogDecisions(item.code) as CatalogDecisionView[]] as const));
  const decisionsByCode=new Map(decisionEntries);
  return <PortalShell title="بازبینی کاتالوگ" subtitle="ممیزی داخلی منابع و کیفیت داده؛ این صفحه هیچ قیمت، موجودی یا تعهد تولیدی را تأیید یا منتشر نمی‌کند." roleLabel="NEMATISPORT / CATALOG REVIEW">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Link href="/admin" className="text-sm text-cyan-300">بازگشت به مرکز ادمین</Link>\n      <Link href="/admin/catalog/import-queue" className="text-sm text-cyan-300">صف واردسازی پایدار ↗</Link>
      <span className="text-[11px] text-neutral-500">استخراج منبع: {draft.source.extractedAt}</span>
    </div>
    <section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <article className="rounded-2xl border border-white/10 bg-white/[.035] p-5"><p className="text-xs text-neutral-400">مراجع محصول</p><p className="mt-3 text-3xl font-semibold">{number(review.report.productCount)}</p><p className="mt-2 text-[11px] text-neutral-500">داده‌های منبع، نه کالاهای قابل فروش</p></article>
      <article className="rounded-2xl border border-white/10 bg-white/[.035] p-5"><p className="text-xs text-neutral-400">رکوردهای رسانه</p><p className="mt-3 text-3xl font-semibold">{number(review.report.mediaRecordCount)}</p><p className="mt-2 text-[11px] text-neutral-500">وضعیت آینه: {review.mediaMirrorStatus}</p></article>
      <article className="rounded-2xl border border-rose-300/20 bg-rose-300/[.05] p-5"><p className="text-xs text-neutral-400">خطاهای ساختاری</p><p className="mt-3 text-3xl font-semibold text-rose-200">{number(review.report.counts.error)}</p><p className="mt-2 text-[11px] text-neutral-500">مانع عبور از ممیزی</p></article>
      <article className="rounded-2xl border border-amber-300/20 bg-amber-300/[.05] p-5"><p className="text-xs text-neutral-400">هشدارهای بازبینی</p><p className="mt-3 text-3xl font-semibold text-amber-100">{number(review.report.counts.warning)}</p><p className="mt-2 text-[11px] text-neutral-500">نیازمند بررسی و تأیید انسانی</p></article>
    </section>
    <section className="mb-5 rounded-2xl border border-amber-300/20 bg-amber-300/[.045] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">وضعیت کنترل واردسازی</h2><span className="rounded-full border border-amber-300/25 px-3 py-1 text-xs text-amber-100">{review.report.publishable?"ممیزی ساختاری عبور کرده":"انتشار متوقف است"}</span></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
        <div><p className="text-neutral-500">وضعیت بسته</p><p className="mt-1 text-neutral-100">{importLabel}</p></div>
        <div><p className="text-neutral-500">واحد پول</p><p className="mt-1 text-neutral-100">{currencyLabel}</p></div>
        <div><p className="text-neutral-500">آینه فایل‌ها</p><p className="mt-1 text-neutral-100">{review.mediaMirrorStatus}</p></div>
      </div>
      {review.globalIssues.length>0&&<div className="mt-4 flex flex-wrap gap-2">{review.globalIssues.map((item,index)=><IssueTag key={item.code+"-"+index} code={item.code}/>)}</div>}
    </section>
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2"><h2 className="text-lg font-semibold">صف بازبینی منابع محصول</h2><span className="text-xs text-neutral-500">{number(review.products.length)} رکورد</span></div>
      {review.products.map((item)=><article key={item.code} className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-[11px] tracking-wider text-cyan-300">SOURCE RECORD / {item.code}</p><h3 className="mt-2 text-base font-semibold">{item.nameFa||"نام ثبت نشده"}</h3><p className="mt-1 text-xs text-neutral-400">{item.brand||"برند ثبت نشده"} · {item.sizes.join(" / ")||"بدون سایزبندی"}</p></div>
          <span className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-neutral-300">{stockLabels[item.stockStatus]??stockLabels.unknown}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-neutral-500"><span>تاریخ منبع: {item.sourceDate??"نامشخص"}</span><span>فایل‌های محلی: {number(item.mediaCount)}</span><span>قابل فروش: خیر</span></div>
        {item.issueCodes.length>0?<div className="mt-4 flex flex-wrap gap-2">{item.issueCodes.map((code,index)=><IssueTag key={code+"-"+index} code={code}/>)}</div>:<p className="mt-4 text-xs text-neutral-500">خطای ساختاری اختصاصی ثبت نشده؛ تأیید تجاری همچنان الزامی است.</p>}
        {(decisionsByCode.get(item.code)??[]).length>0&&<div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3"><p className="mb-2 text-xs font-semibold text-neutral-300">تاریخچه تصمیم‌های ثبت‌شده</p><div className="flex flex-wrap gap-2">{(decisionsByCode.get(item.code)??[]).map((decision)=><span key={decision.id} className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-neutral-300">{decision.stage} · {decision.status==="approved"?"تأیید":"رد"} · v{decision.revision}</span>)}</div></div>}
        {canUpdateCatalog&&<CatalogDecisionControls candidateId={item.code}/>}
        {item.sourcePost&&<a href={item.sourcePost} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-xs text-cyan-300 hover:text-cyan-200">مشاهده پست منبع ↗</a>}
      </article>)}
    </section>
    <p className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4 text-[11px] leading-6 text-neutral-500">محدودیت ایمنی: این ابزار فقط پیش‌نمایش و ممیزی می‌کند. قیمت‌های تاریخی، ارز، موجودی، زمان تحویل، حقوق رسانه و قابلیت فروش از این صفحه قابل تأیید نیستند. هیچ عملیات درج در پایگاه داده، ایجاد SKU، تغییر موجودی یا انتشار انجام نمی‌شود. حتی عبور از ممیزی ساختاری نیز جایگزین تأیید فروشنده و بازبینی حقوقی نیست.</p>
  </PortalShell>;
}
