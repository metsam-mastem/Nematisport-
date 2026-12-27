import Link from "next/link";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {getAdminAnalytics} from "@/lib/admin-analytics.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const number = (value:number) => new Intl.NumberFormat("fa-IR").format(value);
const money = (value:number) => number(value) + " تومان";
const statusLabel:Record<string,string> = {
  paid:"پرداخت‌شده", pending_payment:"در انتظار پرداخت", cancelled:"لغوشده",
  pending_confirmation:"در انتظار بررسی", accepted:"پذیرفته‌شده", rejected:"ردشده",
  pending:"در انتظار رسیدگی", in_review:"در حال بررسی", quoted:"قیمت‌گذاری‌شده",
  queued:"در صف تولید", in_production:"در حال تولید", quality_check:"کنترل کیفیت",
  ready:"آماده", dispatched:"ارسال‌شده", verified:"تأییدشده", initiated:"آغازشده", failed:"ناموفق"
};

function MetricCard({label,value,detail,accent=false}:{label:string;value:string;detail:string;accent?:boolean}) {
  return <article className={"relative overflow-hidden rounded-2xl border p-5 " + (accent?"border-cyan-300/30 bg-cyan-300/[.08]":"border-white/10 bg-white/[.035]")}>
    <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-cyan-300/[.06] blur-2xl"/>
    <p className="relative text-xs text-neutral-400">{label}</p>
    <p className="relative mt-3 break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">{value}</p>
    <p className="relative mt-2 text-[11px] text-neutral-500">{detail}</p>
  </article>;
}

function StatusList({title,items}:{title:string;items:{status:string;count:number}[]}) {
  const maximum=Math.max(1,...items.map((item)=>item.count));
  return <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
    <h2 className="mb-4 text-sm font-semibold text-neutral-100">{title}</h2>
    {items.length ? <div className="space-y-4">{items.map((item)=><div key={item.status}>
      <div className="mb-2 flex items-center justify-between gap-3 text-xs"><span className="text-neutral-300">{statusLabel[item.status]??item.status}</span><span className="tabular-nums text-neutral-400">{number(item.count)}</span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300/80" style={{width:(item.count/maximum*100)+"%"}}/></div>
    </div>)}</div> : <p className="text-xs text-neutral-500">داده‌ای در این بازه ثبت نشده است.</p>}
  </section>;
}

export default async function AdminAnalyticsPage() {
  const session=await getCurrentIdentitySession();
  if(!session)redirect("/login?next=%2Fadmin%2Fanalytics");
  if(!authorizeAccess(session,"reports:read:any"))redirect("/forbidden");
  const data=getAdminAnalytics(undefined,{days:30});
  return <PortalShell title="تحلیل و پایش عملیات" subtitle="نمای تجمیعی داده‌های ثبت‌شده در سامانه؛ مقادیر مالی فقط از سفارش‌های پرداخت‌شده محاسبه می‌شوند." roleLabel="NEMATISPORT / ANALYTICS">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Link href="/admin" className="text-sm text-cyan-300">بازگشت به مرکز ادمین</Link>
      <span className="text-[11px] text-neutral-500">بازه ۳۰ روزه · تولید گزارش: {new Date(data.period.generatedAt).toLocaleString("fa-IR")}</span>
    </div>
    <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="درآمد سفارش‌های پرداخت‌شده" value={money(data.orders.paidRevenueToman)} detail={number(data.orders.paidCount)+" سفارش پرداخت‌شده"} accent/>
      <MetricCard label="کل سفارش‌های ثبت‌شده" value={number(data.orders.total)} detail="فقط سفارش‌های دارای رکورد پایدار"/>
      <MetricCard label="درخواست‌های خرید" value={number(data.purchaseRequests.total)} detail={"ارزش درخواستی: "+money(data.purchaseRequests.requestedValueToman)+" · درآمد محسوب نمی‌شود"}/>
      <MetricCard label="استعلام‌های خدمات" value={number(data.inquiries.total)} detail="درخواست‌های ثبت‌شده مشتریان"/>
      <MetricCard label="محصولات فعال" value={number(data.catalogue.productsActive)} detail={"از "+number(data.catalogue.productsTotal)+" محصول"}/>
      <MetricCard label="تنوع فعال کالا" value={number(data.catalogue.variantsActive)} detail={"از "+number(data.catalogue.variantsTotal)+" تنوع ثبت‌شده"}/>
      <MetricCard label="تنوع فعال بدون موجودی" value={number(data.catalogue.activeVariantsOutOfStock)} detail="نیازمند بازبینی موجودی"/>
      <MetricCard label="رویدادهای ممیزی" value={number(data.audit.events)} detail={data.audit.latestAt?new Date(String(data.audit.latestAt)).toLocaleString("fa-IR"):"بدون رویداد در بازه"}/>
    </section>
    <section className="grid gap-3 lg:grid-cols-2">
      <StatusList title="وضعیت سفارش‌ها" items={data.orders.byStatus}/>
      <StatusList title="وضعیت درخواست‌های خرید" items={data.purchaseRequests.byStatus}/>
      <StatusList title="وضعیت استعلام‌ها" items={data.inquiries.byStatus}/>
      <StatusList title="تغییر وضعیت تولید در بازه" items={data.production.byStatus}/>
    </section>
    <section className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-5">
      <h2 className="mb-3 text-sm font-semibold">وضعیت تراکنش‌های ثبت‌شده</h2>
      {data.payments.byStatus.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.payments.byStatus.map((item)=><div key={item.status} className="rounded-xl border border-white/10 bg-white/[.03] p-4"><p className="text-xs text-neutral-400">{statusLabel[item.status]??item.status}</p><p className="mt-2 text-xl font-semibold">{number(item.count)}</p><p className="mt-1 text-xs text-neutral-500">{money(item.amountToman)}</p></div>)}</div>:<p className="text-xs text-neutral-500">تراکنشی در بازه انتخاب‌شده ثبت نشده است. درگاه خارجی در وضعیت غیرفعال باقی می‌ماند.</p>}
    </section>
    <p className="mt-5 text-[11px] leading-6 text-neutral-500">محدودیت داده: این نسخه فقط شاخص‌هایی را نمایش می‌دهد که منبع پایدار آن‌ها در پایگاه داده فعلی وجود دارد. نرخ تبدیل استعلام به پیش‌فاکتور، بازپرداخت، زمان تحویل، نرخ عیب و SLA تا زمان پیاده‌سازی گردش‌کار و ثبت داده معتبر گزارش نمی‌شوند. این داشبورد ابزار تأیید پرداخت یا تغییر وضعیت سفارش نیست.</p>
  </PortalShell>;
}
