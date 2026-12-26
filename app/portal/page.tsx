import Link from "next/link";
import PortalShell from "@/components/portal-shell";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {canEnterPortal} from "@/lib/identity-access.mjs";
const portals=[
 {href:"/account",key:"account" as const,title:"حساب کاربری",detail:"پروفایل، سفارش‌ها و درخواست‌های شخصی",access:"کاربران احراز هویت‌شده"},
 {href:"/manager",key:"manager" as const,title:"محیط مدیر",detail:"عملیات، سفارش‌ها، تولید و گزارش‌های قلمرویی",access:"مدیران دارای محدوده مجاز"},
 {href:"/admin",key:"admin" as const,title:"مرکز ادمین",detail:"کاربران، نقش‌ها، تنظیمات و ممیزی",access:"ادمین سراسری"}
];
export const runtime="nodejs";
export default async function PortalIndexPage(){
 const session=await getCurrentIdentitySession();
 const visible=portals.filter(portal=>canEnterPortal(session,portal.key));
 return <PortalShell title="درگاه دسترسی نعمتی" subtitle="نقطه ورود یکپارچه به محیط‌های کاربری و عملیاتی." roleLabel="Identity Gateway">
  {!session?<section className="max-w-2xl rounded-2xl border border-white/10 bg-white/[.04] p-6"><h2 className="text-xl font-semibold">برای شروع وارد شوید</h2><p className="mt-2 text-sm text-neutral-400">حساب کاربری پس از نخستین ورود موفق از طریق ارائه‌دهنده هویت ساخته می‌شود. هیچ رمز عبور یا حساب پیش‌فرضی وجود ندارد.</p><Link href="/login?next=%2Fportal" className="mt-5 inline-flex rounded-lg bg-cyan-300 px-4 py-2 font-semibold text-neutral-950">ورود امن</Link></section>:
  <div className="grid gap-4 md:grid-cols-3">{visible.map(p=><Link key={p.href} href={p.href} className="rounded-2xl border border-white/10 bg-white/[.04] p-5 transition hover:border-cyan-300/60"><h2 className="text-xl font-semibold">{p.title}</h2><p className="my-3 text-sm text-neutral-300">{p.detail}</p><span className="text-xs text-cyan-300">{p.access}</span><p className="mt-5 text-sm">ورود به محیط ←</p></Link>)}</div>}
  <p className="mt-8 text-sm text-neutral-500">فقط محیط‌های مجاز برای نقش فعلی نمایش داده می‌شوند. هر صفحه و API در سمت سرور مجدداً مجوز و قلمرو را بررسی می‌کند؛ لینک به‌تنهایی دسترسی ایجاد نمی‌کند.</p>
 </PortalShell>;
}
