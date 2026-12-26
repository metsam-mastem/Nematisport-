import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
export const runtime="nodejs";
export default async function AccountPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Faccount");
 if(!authorizeAccess(session,"account:read:self",{ownerId:session.sub}))redirect("/forbidden");
 return <PortalShell title="حساب من" subtitle="پروفایل، سفارش‌ها و درخواست‌های متعلق به حساب شما." roleLabel="Customer Workspace">
  <div className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><p className="text-sm text-neutral-300">نشست معتبر و قابل ابطال است. داده‌های شخصی فقط با شناسه همین حساب قابل بازیابی خواهند بود.</p><p className="mt-3 break-all text-xs text-neutral-500">شناسه داخلی: {session.sub}</p><form action="/api/auth/logout" method="post" className="mt-5"><button className="rounded-lg border border-white/20 px-4 py-2 text-sm" type="submit">خروج امن</button></form></div>
 </PortalShell>;
}
