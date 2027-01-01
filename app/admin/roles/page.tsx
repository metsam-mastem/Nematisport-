import Link from "next/link";
import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import AdminRoleManager from "@/components/admin-role-manager";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
export const runtime="nodejs";
export default async function AdminRolesPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Fadmin%2Froles");
 if(!authorizeAccess(session,"roles:assign"))redirect("/forbidden");
 return <PortalShell title="مدیریت نقش‌ها و مجوزها" subtitle="تعریف نقش‌های سفارشی، انتخاب مجوزها و تخصیص دسترسی محدوده‌ای." roleLabel="Administrator / Authorization">
  <div className="mb-5 flex flex-wrap gap-4 text-sm"><Link href="/admin" className="text-cyan-300">مرکز ادمین</Link><Link href="/admin/users" className="text-cyan-300">مدیریت کارکنان و کاربران</Link><Link href="/admin/audit" className="text-cyan-300">ممیزی رویدادها</Link></div>
  <AdminRoleManager/>
 </PortalShell>;
}
