import Link from "next/link";
import { redirect } from "next/navigation";
import PortalShell from "@/components/portal-shell";
import { getCurrentIdentitySession } from "@/lib/identity-server";
import { authorizeAccess } from "@/lib/identity-access.mjs";
import { getMigrationProjectSnapshot } from "@/lib/project-progress.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const implementationLabels: Record<string, string> = {
  completed: "پیاده‌سازی تکمیل‌شده",
  in_progress: "در حال پیاده‌سازی",
  not_started: "شروع‌نشده",
  blocked: "مسدود",
};
const verificationLabels: Record<string, string> = {
  passed: "تأییدشده",
  failed: "ناموفق",
  not_run: "اجرا نشده",
  blocked: "مسدود",
};
const stateClass: Record<string, string> = {
  completed: "border-emerald-300/25 bg-emerald-300/10 text-emerald-200",
  passed: "border-emerald-300/25 bg-emerald-300/10 text-emerald-200",
  in_progress: "border-cyan-300/25 bg-cyan-300/10 text-cyan-200",
  not_started: "border-white/10 bg-white/[.04] text-neutral-400",
  not_run: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  blocked: "border-rose-300/25 bg-rose-300/10 text-rose-200",
  failed: "border-rose-300/25 bg-rose-300/10 text-rose-200",
};

function ProgressTrack({ label, completed, total, percent }: { label: string; completed: number; total: number; percent: number }) {
  return <section className="rounded-2xl border border-white/10 bg-white/[.035] p-5">
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <h2 className="text-sm font-semibold text-neutral-100">{label}</h2>
      <p className="text-xs tabular-nums text-neutral-400">{completed} از {total} مرحله · {percent}٪</p>
    </div>
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-3 overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full bg-cyan-300 transition-[width] duration-500" style={{ width: percent + "%" }} />
    </div>
  </section>;
}

export default async function AdminProjectsPage() {
  const session = await getCurrentIdentitySession();
  if (!session) redirect("/login?next=%2Fadmin%2Fprojects");
  if (!authorizeAccess(session, "portal:admin:view")) redirect("/forbidden");
  const project = getMigrationProjectSnapshot();

  return <PortalShell title="مدیریت پروژه‌ها" subtitle="پایش مراحل اجرایی، شواهد اعتبارسنجی، موانع و وابستگی‌های پروژه." roleLabel="PROJECT CONTROL / ADMIN">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Link href="/admin" className="text-sm text-cyan-300 hover:text-cyan-100">بازگشت به مرکز ادمین</Link>
      <span className="text-[11px] text-neutral-500">آخرین snapshot ثبت‌شده: ۲۸ دسامبر ۲۰۲۶ · ۰۱:۰۷ UTC+03:30</span>
    </div>

    <section className="mb-5 rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-300/[.10] to-white/[.02] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[.18em] text-cyan-300">PROJECT ID · {project.id}</p>
          <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">{project.name}</h2>
          <p className="mt-2 text-xs text-neutral-400">مخزن: <span dir="ltr" className="inline-block">{project.repository}</span></p>
        </div>
        <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1.5 text-xs text-amber-200">در حال اجرا · بدون مجوز انتقال نهایی</span>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <ProgressTrack label="پیشرفت پیاده‌سازی" {...project.progress.implementation} />
        <ProgressTrack label="پیشرفت اعتبارسنجی" {...project.progress.verification} />
      </div>
      <p className="mt-4 text-[11px] leading-6 text-neutral-400">{project.sourceOfTruth}</p>
    </section>

    <section className="mb-5 grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-white/10 bg-white/[.035] p-4"><p className="text-xs text-neutral-500">تعداد مراحل</p><p className="mt-2 text-2xl font-semibold tabular-nums">{project.milestones.length}</p></div>
      <div className="rounded-xl border border-white/10 bg-white/[.035] p-4"><p className="text-xs text-neutral-500">پیاده‌سازی تکمیل‌شده</p><p className="mt-2 text-2xl font-semibold tabular-nums">{project.progress.implementation.completed}</p></div>
      <div className="rounded-xl border border-white/10 bg-white/[.035] p-4"><p className="text-xs text-neutral-500">اعتبارسنجی موفق</p><p className="mt-2 text-2xl font-semibold tabular-nums">{project.progress.verification.completed}</p></div>
    </section>

    <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">ساختار شکست و کنترل مراحل</h2>
        <span className="text-[11px] text-neutral-500">۷ مرحله · وضعیت مستقل پیاده‌سازی و آزمون</span>
      </div>
      <div className="space-y-3">
        {project.milestones.map((item: {
          id: string; title: string; detail: string; implementationStatus: string; verificationStatus: string;
          evidence: string; blocker: string; nextAction: string; href: string | null;
        }, index: number) => <article key={item.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[.06] text-xs tabular-nums text-neutral-300">{index + 1}</span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-neutral-400">{item.detail}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={"rounded-full border px-2.5 py-1 text-[10px] " + stateClass[item.implementationStatus]}>{implementationLabels[item.implementationStatus]}</span>
              <span className={"rounded-full border px-2.5 py-1 text-[10px] " + stateClass[item.verificationStatus]}>{verificationLabels[item.verificationStatus]}</span>
            </div>
          </div>
          <div className="mt-3 grid gap-3 border-t border-white/[.07] pt-3 text-xs sm:grid-cols-3">
            <div><p className="mb-1 text-[10px] text-neutral-500">شواهد</p><p className="leading-6 text-neutral-300">{item.evidence}</p></div>
            <div><p className="mb-1 text-[10px] text-neutral-500">مانع / وابستگی</p><p className="leading-6 text-amber-100/80">{item.blocker}</p></div>
            <div><p className="mb-1 text-[10px] text-neutral-500">اقدام بعدی</p><p className="leading-6 text-neutral-300">{item.nextAction}</p></div>
          </div>
          {item.href && <div className="mt-3"><Link href={item.href} target="_blank" rel="noreferrer" className="text-xs text-cyan-300 hover:text-cyan-100">مشاهده مرجع GitHub ↗</Link></div>}
        </article>)}
      </div>
    </section>

    <section className="mt-5 rounded-2xl border border-rose-300/20 bg-rose-300/[.045] p-5">
      <h2 className="text-sm font-semibold text-rose-100">محدودیت اجرای فعلی</h2>
      <p className="mt-2 text-xs leading-7 text-neutral-300">ورود واقعی داده، تغییر provider، dual-write، shadow-read، انتقال ترافیک و تغییر production اجرا نشده‌اند. تا تکمیل آزمون‌های یکپارچه، تطبیق داده و تمرین بازیابی، مرحله انتقال نهایی مسدود باقی می‌ماند.</p>
    </section>
  </PortalShell>;
}
