import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listCustomerCheckoutRequests,listCustomerOrders,listCustomerInquiries} from "@/lib/local-db.mjs";
import {labelStatus} from "@/lib/status-labels.mjs";
export const runtime="nodejs";
export default async function AccountPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Faccount");
 if(!authorizeAccess(session,"account:read:self",{ownerId:session.sub}))redirect("/forbidden");
 const requests=listCustomerCheckoutRequests(session.sub),orders=listCustomerOrders(session.sub),inquiries=listCustomerInquiries(session.sub);
 return <PortalShell title="حساب من" subtitle="پروفایل، سفارش‌ها و درخواست‌های متعلق به حساب شما." roleLabel="Customer Workspace">
  <div className="mb-5 flex flex-wrap gap-3 text-xs text-neutral-400"><span>درخواست‌ها: {requests.length}</span><span>سفارش‌ها: {orders.length}</span><span>استعلام‌ها: {inquiries.length}</span></div>
  <div className="grid gap-5 lg:grid-cols-2">
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><h2 className="mb-4 text-lg font-semibold">درخواست‌های خرید</h2>{requests.length?requests.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.request_number}</strong><span className="text-xs text-neutral-400">{labelStatus(x.status)}</span></div><p className="mt-1 text-xs text-neutral-400">{x.items.length} قلم · {Number(x.subtotal_toman).toLocaleString("fa-IR")} تومان</p></article>):<p className="text-sm text-neutral-500">درخواستی برای این حساب ثبت نشده است.</p>}</section>
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><h2 className="mb-4 text-lg font-semibold">سفارش‌ها</h2>{orders.length?orders.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.order_number}</strong><span className="text-xs text-neutral-400">{labelStatus(x.status)}</span></div><p className="mt-1 text-xs text-neutral-400">{Number(x.total_toman).toLocaleString("fa-IR")} تومان</p></article>):<p className="text-sm text-neutral-500">هنوز سفارش نهایی ثبت نشده است.</p>}</section>
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5 lg:col-span-2"><h2 className="mb-4 text-lg font-semibold">استعلام‌ها و درخواست‌های خدمات</h2>{inquiries.length?inquiries.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.inquiry_type}</strong><span className="text-xs text-neutral-400">{labelStatus(x.status)}</span></div><p className="mt-1 text-xs text-neutral-400">{x.quantity} واحد · {x.details}</p></article>):<p className="text-sm text-neutral-500">استعلامی برای این حساب ثبت نشده است.</p>}</section>
  </div>
  <div className="mt-6 rounded-xl border border-white/10 p-4"><p className="break-all text-xs text-neutral-500">شناسه داخلی: {session.sub}</p><form action="/api/auth/logout" method="post" className="mt-4"><button className="rounded-lg border border-white/20 px-4 py-2 text-sm" type="submit">خروج امن</button></form></div>
 </PortalShell>;
}
