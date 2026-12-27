import {redirect} from "next/navigation";
import PortalShell from "@/components/portal-shell";
import AiReceptionistAdmin from "@/components/ai-receptionist-admin";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
export const runtime="nodejs";
export default async function AiReceptionistAdminPage(){
 const session=await getCurrentIdentitySession();
 if(!session)redirect("/login?next=%2Fadmin%2Fai-receptionist");
 if(!authorizeAccess(session,"portal:admin:view"))redirect("/forbidden");
 return <PortalShell title="دستیار هوشمند نعمتی" subtitle="مدیریت پایگاه دانش، مکالمات و تیکت‌های مشتریان." roleLabel="AI Receptionist Control"><AiReceptionistAdmin/></PortalShell>;
}
