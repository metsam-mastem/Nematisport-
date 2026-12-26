import Link from "next/link";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listIdentityAuditEvents} from "@/lib/identity-store.mjs";
export const runtime="nodejs";
export default async function AdminAuditPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Fadmin%2Faudit");
 if(!authorizeAccess(session,"audit:read"))redirect("/forbidden");
 const events=listIdentityAuditEvents({limit:100});
 return <PortalShell title="ممیزی و رویدادها" subtitle="ردیابی عملیات حساس، تغییر نقش و وضعیت حساب‌ها." roleLabel="Administrator / Audit">
  <Link href="/admin" className="mb-5 inline-block text-sm text-cyan-300">بازگشت به مرکز ادمین</Link>
  <div className="space-y-3">{events.map(event=><article key={event.id} className="rounded-xl border border-white/10 bg-white/[.03] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{event.eventType}</strong><time className="text-xs text-neutral-500">{new Date(event.createdAt).toLocaleString("fa-IR")}</time></div><p className="mt-2 break-all text-xs text-neutral-400">{event.entityType} / {event.entityId}</p><pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words text-[11px] text-neutral-500">{JSON.stringify(event.payload,null,2)}</pre></article>)}</div>
 </PortalShell>;
}
