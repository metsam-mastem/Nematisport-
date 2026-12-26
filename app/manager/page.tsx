import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {SESSION_COOKIE,verifySessionToken,authorizeAccess} from "@/lib/identity-access.mjs";
export default async function ManagerPage(){const token=(await cookies()).get(SESSION_COOKIE)?.value;const session=verifySessionToken(token,process.env.NEMATI_SESSION_SECRET??"");if(!session)redirect("/login?next=%2Fmanager");if(!authorizeAccess(session,"portal:manager:view"))redirect("/forbidden");
 const scopes=session.roleBindings.filter((b)=>b.role==="manager").map((b)=>b.scopeId);
 return <PortalShell title="محیط مدیریت" subtitle="عملیات و داده‌ها بر اساس قلمرو سازمانی اختصاص‌یافته." roleLabel="Manager Workspace"><div className="grid gap-4 md:grid-cols-2">{["سفارش‌ها و درخواست‌ها","تولید و چاپ","کاتالوگ و موجودی","گزارش‌های عملیاتی"].map(x=><div key={x} className="rounded-xl border border-white/10 bg-white/[.04] p-5">{x}<p className="mt-2 text-xs text-neutral-500">دسترسی داده‌ای با کنترل محدوده در هر عملیات</p></div>)}</div><p className="mt-6 text-xs text-neutral-400">قلمروهای مجاز: {scopes.join("، ")||"مدیریت سراسری از طریق نقش ادمین"}</p></PortalShell>}
