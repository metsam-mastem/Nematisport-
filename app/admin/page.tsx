import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {SESSION_COOKIE,verifySessionToken,authorizeAccess} from "@/lib/identity-access.mjs";
export default async function AdminPage(){const token=(await cookies()).get(SESSION_COOKIE)?.value;const session=verifySessionToken(token,process.env.NEMATI_SESSION_SECRET??"");if(!session)redirect("/login?next=%2Fadmin");if(!authorizeAccess(session,"portal:admin:view"))redirect("/forbidden");
 return <PortalShell title="مرکز ادمین" subtitle="کنترل سراسری هویت، نقش‌ها، پیکربندی و ممیزی." roleLabel="Administrator Console"><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{["کاربران و حساب‌ها","نقش‌ها و مجوزها","قلمروها و واحدها","تنظیمات سامانه","رویدادهای ممیزی","وضعیت امنیت"].map(x=><div key={x} className="rounded-xl border border-white/10 bg-white/[.04] p-5">{x}<p className="mt-2 text-xs text-neutral-500">پنل عملیاتی در فاز اتصال به مخزن داده</p></div>)}</div></PortalShell>}
