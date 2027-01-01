import Link from "next/link";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import AdminUserControls from "@/components/admin-user-controls";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listIdentityUsers} from "@/lib/identity-store.mjs";
import {listCustomRoles} from "@/lib/custom-role-store.mjs";
export const runtime="nodejs";
export default async function AdminUsersPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Fadmin%2Fusers");
 if(!authorizeAccess(session,"roles:read"))redirect("/forbidden");
 const users=listIdentityUsers({limit:100});
 const customRoles=listCustomRoles({actorSession:session});
 return <PortalShell title="مدیریت کاربران" subtitle="حساب‌ها، نقش‌ها و قلمروهای دسترسی." roleLabel="Administrator / Users">
  <div className="mb-5 flex flex-wrap gap-4 text-sm"><Link href="/admin" className="text-cyan-300">مرکز ادمین</Link><Link href="/admin/audit" className="text-cyan-300">ممیزی رویدادها</Link></div>
  <div className="overflow-x-auto rounded-xl border border-white/10"><table className="w-full min-w-[760px] text-right text-sm">
   <thead className="bg-white/[.06] text-neutral-300"><tr><th className="p-3">حساب</th><th className="p-3">وضعیت</th><th className="p-3">نقش‌ها</th><th className="p-3">مدیریت دسترسی</th></tr></thead>
   <tbody>{users.map(user=><tr key={user.id} className="border-t border-white/10 align-top"><td className="p-3"><p className="font-medium">{user.displayName||"بدون نام"}</p><p className="mt-1 text-xs text-neutral-400">{user.email||"بدون ایمیل تأییدشده"}</p><p className="mt-1 break-all text-[10px] text-neutral-600">{user.id}</p></td>
    <td className="p-3 text-xs">{user.status==="active"?"فعال":user.status==="suspended"?"تعلیق‌شده":"غیرفعال"}</td>
    <td className="p-3"><div className="flex flex-wrap gap-1">{user.roleBindings.map((binding,i)=><span key={i} className="rounded-md bg-white/10 px-2 py-1 text-xs">{binding.role}{binding.scopeId?": "+binding.scopeId:""}</span>)}</div><div className="mt-2 flex flex-wrap gap-1">{(user.customRoleBindings??[]).map(binding=><span key={binding.id} className="rounded-md border border-cyan-300/20 bg-cyan-300/10 px-2 py-1 text-xs">{binding.name}{binding.scopeId?": "+binding.scopeId:""}</span>)}</div></td>
    <td className="p-3"><AdminUserControls userId={user.id} self={user.id===session.sub} customRoles={customRoles}/></td></tr>)}</tbody>
  </table></div>
  <p className="mt-4 text-xs text-neutral-500">نمایش حداکثر ۱۰۰ حساب اخیر. نقش ادمین از این فرم قابل اعطا نیست و فقط از مسیر bootstrap عملیاتی انجام می‌شود.</p>
 </PortalShell>;
}
