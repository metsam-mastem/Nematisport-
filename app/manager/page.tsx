import Link from "next/link";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import ManagerWorkflowControl from "@/components/manager-workflow-control";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listManagerCheckoutRequests,listManagerOrders,listManagerInquiries} from "@/lib/local-db.mjs";
export const runtime="nodejs";
const inquiryNext:Record<string,string[]>={pending:["in_review","rejected"],in_review:["quoted","rejected"],quoted:["accepted","rejected"],accepted:["completed"],rejected:[],completed:[]};
const productionNext:Record<string,string[]>={pending:["queued"],queued:["in_production"],in_production:["quality_check"],quality_check:["ready"],ready:["dispatched"],dispatched:[]};
export default async function ManagerPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Fmanager");
 if(!authorizeAccess(session,"portal:manager:view"))redirect("/forbidden");
 const scopes=session.roleBindings.filter(b=>b.role==="manager").map(b=>b.scopeId).filter((scope):scope is string=>typeof scope==="string"&&scope.length>0);
 if(!scopes.length)return <PortalShell title="محیط مدیریت" subtitle="حساب ادمین سراسری است؛ برای عملیات از مرکز ادمین استفاده کنید." roleLabel="Manager Workspace"><Link href="/admin" className="text-cyan-300">رفتن به مرکز ادمین ←</Link></PortalShell>;
 const requests=listManagerCheckoutRequests(scopes),orders=listManagerOrders(scopes),inquiries=listManagerInquiries(scopes);
 return <PortalShell title="محیط مدیریت" subtitle="داده‌ها و عملیات فقط در قلمروهای اختصاص‌یافته به این حساب." roleLabel="Manager Workspace">
  <div className="mb-5 flex flex-wrap gap-3 text-xs text-neutral-400"><span>قلمروها: {scopes.join("، ")}</span><span>درخواست‌ها: {requests.length}</span><span>سفارش‌ها: {orders.length}</span><span>استعلام‌ها: {inquiries.length}</span></div>
  <div className="grid gap-5 lg:grid-cols-2">
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><h2 className="mb-4 text-lg font-semibold">بررسی درخواست‌های خرید</h2>{requests.length?requests.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.request_number}</strong><span className="text-xs text-neutral-400">{x.scope_status}</span></div><p className="mt-1 text-xs text-neutral-300">{x.customer_name} · {x.phone}</p><p className="mt-1 text-xs text-cyan-300">{Number(x.scoped_subtotal_toman).toLocaleString("fa-IR")} تومان در قلمرو شما</p>
    {x.items.map(i=><div key={i.id} className="mt-3 rounded-lg bg-black/20 p-3"><p className="text-xs text-neutral-200">{i.product_name_snapshot} × {i.quantity}</p><p className="mt-1 text-[11px] text-neutral-500">وضعیت: {i.review_status}</p><ManagerWorkflowControl kind="request" recordId={x.id} itemId={i.id} currentStatus={i.review_status??"pending"} options={i.review_status==="pending"?["accepted","rejected"]:[]}/></div>)}
   </article>):<p className="text-sm text-neutral-500">درخواست فعالی در قلمرو شما نیست.</p>}</section>
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><h2 className="mb-4 text-lg font-semibold">تولید سفارش‌ها</h2>{orders.length?orders.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.order_number}</strong><span className="text-xs text-neutral-400">{x.status}</span></div><p className="mt-1 text-xs text-neutral-300">{x.customer_name} · {x.phone}</p><p className="mt-1 text-xs text-cyan-300">{Number(x.scoped_total_toman).toLocaleString("fa-IR")} تومان در قلمرو شما</p>
    {x.items.map(i=><div key={i.id} className="mt-3 rounded-lg bg-black/20 p-3"><p className="text-xs text-neutral-200">{i.product_name_snapshot} × {i.quantity}</p><p className="mt-1 text-[11px] text-neutral-500">مرحله تولید: {i.production_status}</p><ManagerWorkflowControl kind="production" recordId={x.id} itemId={i.id} currentStatus={i.production_status??"pending"} options={productionNext[i.production_status??"pending"]??[]} disabledReason={x.status!=="paid"?"شروع تولید پس از تأیید پرداخت فعال می‌شود.":undefined}/></div>)}
   </article>):<p className="text-sm text-neutral-500">سفارشی در قلمرو شما وجود ندارد.</p>}</section>
   <section className="rounded-2xl border border-white/10 bg-white/[.04] p-5 lg:col-span-2"><h2 className="mb-4 text-lg font-semibold">مدیریت استعلام‌های خدمات</h2>{inquiries.length?inquiries.map(x=><article key={x.id} className="border-t border-white/10 py-3"><div className="flex justify-between gap-3"><strong className="text-sm">{x.inquiry_type}</strong><span className="text-xs text-neutral-400">{x.status}</span></div><p className="mt-1 text-xs text-neutral-300">{x.customer_name} · {x.phone}</p><p className="mt-1 text-xs text-neutral-400">{x.details}</p>{x.manager_note&&<p className="mt-1 text-xs text-amber-200">یادداشت مدیر: {x.manager_note}</p>}<ManagerWorkflowControl kind="inquiry" recordId={x.id} currentStatus={x.status} options={inquiryNext[x.status]??[]}/></article>):<p className="text-sm text-neutral-500">استعلامی در قلمرو شما نیست.</p>}</section>
  </div>
 </PortalShell>;
}
