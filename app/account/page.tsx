import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {SESSION_COOKIE,verifySessionToken} from "@/lib/identity-access.mjs";
export default async function AccountPage(){const token=(await cookies()).get(SESSION_COOKIE)?.value;const session=verifySessionToken(token,process.env.NEMATI_SESSION_SECRET??"");if(!session)redirect("/login?next=%2Faccount");
 return <PortalShell title="حساب من" subtitle="پروفایل، سفارش‌ها و درخواست‌های متعلق به حساب شما." roleLabel="Customer Workspace"><div className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><p className="text-sm text-neutral-300">نشست معتبر است. داده‌های شخصی فقط با شناسه همین حساب قابل بازیابی خواهند بود.</p><p className="mt-3 break-all text-xs text-neutral-500">شناسه داخلی: {session.sub}</p></div></PortalShell>}
