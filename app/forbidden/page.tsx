import Link from "next/link";
import PortalShell from "@/components/portal-shell";
export default function ForbiddenPage(){return <PortalShell title="دسترسی مجاز نیست" subtitle="نقش یا قلمرو حساب شما اجازه ورود به این محیط را نمی‌دهد." roleLabel="403 / Forbidden"><Link href="/portal" className="inline-flex rounded-lg border border-white/20 px-4 py-2">بازگشت به درگاه</Link></PortalShell>}
