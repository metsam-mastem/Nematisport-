import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import Link from "next/link";
export const runtime="nodejs";
export default async function AdminPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Fadmin");
 if(!authorizeAccess(session,"portal:admin:view"))redirect("/forbidden");
 return <PortalShell title="مرکز ادمین" subtitle="کنترل سراسری هویت، نقش‌ها، پیکربندی و ممیزی." roleLabel="Administrator Console">
  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
   <Link href="/admin/analytics" className="rounded-xl border border-cyan-300/25 bg-gradient-to-br from-cyan-300/[.12] to-white/[.025] p-5 hover:border-cyan-300/50">تحلیل و پایش عملیات<p className="mt-2 text-xs text-neutral-400">شاخص‌های فروش، سفارش، موجودی، تولید و تراکنش‌ها</p></Link>
   <Link href="/admin/ai-receptionist" className="rounded-xl border border-cyan-300/25 bg-gradient-to-br from-cyan-300/[.12] to-white/[.025] p-5 hover:border-cyan-300/50">دستیار هوشمند و منشی سایت<p className="mt-2 text-xs text-neutral-400">پایگاه دانش، مکالمات، تیکت‌ها و گزارش عملکرد</p></Link>
   <Link href="/admin/users" className="rounded-xl border border-white/10 bg-white/[.04] p-5 hover:border-cyan-300/50">کاربران و کارکنان<p className="mt-2 text-xs text-neutral-500">حساب‌ها، نقش‌های پایه، قلمروها و تعلیق</p></Link>
   <Link href="/admin/roles" className="rounded-xl border border-cyan-300/25 bg-cyan-300/[.06] p-5 hover:border-cyan-300/50">مدیریت نقش‌ها و مجوزها<p className="mt-2 text-xs text-neutral-400">تعریف نقش سفارشی و پیکربندی مجوزهای عملیاتی</p></Link>
   <Link href="/admin/audit" className="rounded-xl border border-white/10 bg-white/[.04] p-5 hover:border-cyan-300/50">رویدادهای ممیزی<p className="mt-2 text-xs text-neutral-500">ردیابی عملیات و تغییرات امنیتی</p></Link>
   {["قلمروها و واحدها","تنظیمات سامانه","وضعیت امنیت"].map(x=><div key={x} className="rounded-xl border border-white/10 bg-white/[.04] p-5">{x}<p className="mt-2 text-xs text-neutral-500">در صف توسعه عملیاتی</p></div>)}
  </div>
 </PortalShell>;
}
