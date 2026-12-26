import Link from "next/link";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listManagerCheckoutRequests,listManagerOrders,listManagerInquiries} from "@/lib/local-db.mjs";
export const runtime="nodejs";
export default async function ManagerPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Fmanager");
 if(!authorizeAccess(session,"portal:manager:view"))redirect("/forbidden");
 const scopes=session.roleBindings.filter(b=>b.role==="manager").map(b=>b.scopeId).filter((scope):scope is string=>typeof scope==="string"&&scope.length>0);
 if(!scopes.length)return <PortalShell title="محیط مدیریت" subtitle="حساب ادمین سراسری است؛ برای عملیات از مرکز ادمین استفاده کنید." roleLabel="Manager Workspace"><Link href="/admin" className="text-cyan-300">رفتن به مرکز ادمین ←</Link></PortalShell>;
 const requests=listManagerCheckoutRequests(scopes),orders=listManagerOrders(scopes),inquiries=listManagerInquiries(scopes);
 return <PortalShell title="محیط مدیریت" subtitle="فقط داده‌های قلمروهای اختصاص‌یافته به این حساب." roleLabel="Manager Workspace">
  <div className="mb-5 flex flex-wrap gap-3 text-xs text-neutral-400"><span>قلمروها: {scopes.join("، ")}</span><span>درخواست‌ها: {requests.length}</span><span>سفارش‌ها: {orders.length}</span><span>استعلام‌ها: {inquiries.length}</span></div>
  <div className="grid gap-5 lg:grid-cols-2">
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><h2 className="mb-4 text-lg font-semibold">درخواست‌های خرید در قلمرو</h2>{requests.length?requests.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.request_number}</strong><span className="text-xs text-neutral-400">{x.status}</span></div><p className="mt-1 text-xs text-neutral-300">{x.customer_name} · {x.phone}</p><p className="mt-1 text-xs text-neutral-400">{x.items.map(i=>i.product_name_snapshot+" × "+i.quantity).join("، ")}</p><p className="mt-1 text-xs text-cyan-300">{Number(x.scoped_subtotal_toman).toLocaleString("fa-IR")} تومان در قلمرو شما</p></article>):<p className="text-sm text-neutral-500">درخواست فعالی در قلمرو شما نیست.</p>}</section>
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><h2 className="mb-4 text-lg font-semibold">سفارش‌ها</h2>{orders.length?orders.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.order_number}</strong><span className="text-xs text-neutral-400">{x.status}</span></div><p className="mt-1 text-xs text-neutral-300">{x.customer_name} · {x.phone}</p><p className="mt-1 text-xs text-neutral-400">{x.items.map(i=>i.product_name_snapshot+" × "+i.quantity).join("، ")}</p><p className="mt-1 text-xs text-cyan-300">{Number(x.scoped_total_toman).toLocaleString("fa-IR")} تومان در قلمرو شما</p></article>):<p className="text-sm text-neutral-500">سفارش نهایی در قلمرو شما وجود ندارد.</p>}</section>
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5 lg:col-span-2"><h2 className="mb-4 text-lg font-semibold">استعلام‌های خدمات</h2>{inquiries.length?inquiries.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.inquiry_type}</strong><span className="text-xs text-neutral-400">{x.status}</span></div><p className="mt-1 text-xs text-neutral-300">{x.customer_name} · {x.phone}</p><p className="mt-1 text-xs text-neutral-400">{x.details}</p></article>):<p className="text-sm text-neutral-500">استعلامی در قلمرو شما نیست.</p>}</section>
  </div>
 </PortalShell>;
}
