import Link from "next/link";
import PortalShell from "@/components/portal-shell";
type Props={searchParams:Promise<{error?:string;next?:string;signedOut?:string}>};
export default async function LoginPage({searchParams}:Props){
 const params=await searchParams,configured=Boolean(process.env.NEMATI_OIDC_ISSUER&&process.env.NEMATI_OIDC_CLIENT_ID&&process.env.NEMATI_OIDC_REDIRECT_URI);
 const next=params.next&&params.next.startsWith("/")&&!params.next.startsWith("//")?params.next:"/account";
 const loginHref="/api/auth/login?next="+encodeURIComponent(next);
 const messages:Record<string,string>={provider_unavailable:"سرویس ورود پیکربندی نشده یا در دسترس نیست.",invalid_state:"درخواست ورود معتبر نیست؛ دوباره تلاش کنید.",expired_state:"مهلت ورود تمام شده است؛ دوباره تلاش کنید.",provider_denied:"ورود توسط ارائه‌دهنده هویت لغو شد.",invalid_callback_origin:"مبدأ بازگشت ورود معتبر نیست.",authentication_failed:"احراز هویت انجام نشد؛ دوباره تلاش کنید."};
 return <PortalShell title="ورود امن" subtitle="ورود یکپارچه با ارائه‌دهنده هویت سازمانی." roleLabel="Nemati Identity">
  <section className="max-w-2xl rounded-2xl border border-white/10 bg-white/[.04] p-6">
   {params.signedOut==="1"&&<p className="mb-4 text-sm text-emerald-300">با موفقیت خارج شدید.</p>}
   {params.error&&<p role="alert" className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/5 p-3 text-sm text-rose-200">{messages[params.error]??"ورود انجام نشد."}</p>}
   <p className="text-sm text-neutral-300">{configured?"برای ورود به حساب خود از ارائه‌دهنده هویت متصل‌شده استفاده کنید.":"اتصال ارائه‌دهنده هویت هنوز در تنظیمات محیط اجرا تکمیل نشده است."}</p>
   {configured?<Link href={loginHref} className="mt-6 inline-flex rounded-lg bg-cyan-300 px-4 py-2 font-semibold text-neutral-950">ادامه با ورود امن</Link>:<div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 text-sm text-amber-100">تا زمان پیکربندی OIDC هیچ ورود آزمایشی، رمز عبور پیش‌فرض یا حساب ادمین مشترکی فعال نیست.</div>}
   <Link href="/portal" className="mt-6 block text-sm text-neutral-400">بازگشت به درگاه‌ها</Link>
  </section>
 </PortalShell>;
}
