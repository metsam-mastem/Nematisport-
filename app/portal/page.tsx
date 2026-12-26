import Link from "next/link";
import PortalShell from "@/components/portal-shell";
const portals=[
 {href:"/account",title:"حساب کاربری",detail:"پروفایل، سفارش‌ها و درخواست‌های شخصی",access:"کاربران احراز هویت‌شده"},
 {href:"/manager",title:"محیط مدیر",detail:"عملیات، سفارش‌ها، تولید و گزارش‌های قلمرویی",access:"مدیران دارای محدوده مجاز"},
 {href:"/admin",title:"مرکز ادمین",detail:"کاربران، نقش‌ها، تنظیمات و ممیزی",access:"ادمین سراسری"}
];
export default function PortalIndexPage(){return <PortalShell title="درگاه دسترسی نعمتی" subtitle="نقطه ورود یکپارچه به محیط‌های کاربری و عملیاتی." roleLabel="Identity Gateway">
 <div className="grid gap-4 md:grid-cols-3">{portals.map(p=><Link key={p.href} href={p.href} className="rounded-2xl border border-white/10 bg-white/[.04] p-5 transition hover:border-cyan-300/60"><h2 className="text-xl font-semibold">{p.title}</h2><p className="my-3 text-sm text-neutral-300">{p.detail}</p><span className="text-xs text-cyan-300">{p.access}</span><p className="mt-5 text-sm">ورود به محیط ←</p></Link>)}</div>
 <p className="mt-8 text-sm text-neutral-500">هر محیط در سمت سرور مجوزهای خود را بررسی می‌کند؛ دانستن نشانی یا داشتن لینک، دسترسی ایجاد نمی‌کند.</p></PortalShell>}
