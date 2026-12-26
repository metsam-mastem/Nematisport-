import Link from "next/link";
import PortalShell from "@/components/portal-shell";
export default function LoginPage(){const configured=Boolean(process.env.NEMATI_OIDC_ISSUER&&process.env.NEMATI_OIDC_CLIENT_ID);return <PortalShell title="ورود امن" subtitle="احراز هویت مرکزی برای وب و کلاینت اندروید." roleLabel="Nemati Identity">
 <section className="max-w-2xl rounded-2xl border border-white/10 bg-white/[.04] p-6"><p className="text-sm text-neutral-300">{configured?"تنظیمات اولیه ارائه‌دهنده هویت شناسایی شده است؛ تکمیل callback و اعتبارسنجی OIDC برای فعال‌سازی ورود لازم است.":"درگاه ورود آماده اتصال به ارائه‌دهنده هویت است، اما سرویس احراز هویت هنوز پیکربندی نشده است."}</p>
 <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 text-sm text-amber-100">ورود موقت، رمز عبور پیش‌فرض یا ارتقای نقش از سمت مرورگر فعال نیست. این محدودیت عمدی است تا هیچ حساب یا دسترسی مدیریتی جعلی ایجاد نشود.</div>
 <Link href="/portal" className="mt-6 inline-flex rounded-lg bg-cyan-300 px-4 py-2 font-semibold text-neutral-950">بازگشت به درگاه‌ها</Link></section></PortalShell>}
