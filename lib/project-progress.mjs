const IMPLEMENTATION_STATES = new Set(["completed", "in_progress", "not_started", "blocked"]);
const VERIFICATION_STATES = new Set(["passed", "failed", "not_run", "blocked"]);

export function summarizeProjectProgress(milestones) {
  if (!Array.isArray(milestones)) throw new Error("invalid_project_milestones");
  for (const milestone of milestones) {
    if (!IMPLEMENTATION_STATES.has(milestone.implementationStatus) ||
        !VERIFICATION_STATES.has(milestone.verificationStatus)) {
      throw new Error("invalid_project_progress_status");
    }
  }
  const total = milestones.length;
  const implementationCompleted = milestones.filter((item) => item.implementationStatus === "completed").length;
  const verificationCompleted = milestones.filter((item) => item.verificationStatus === "passed").length;
  const percent = (completed) => total ? Math.round((completed / total) * 100) : 0;
  return {
    implementation: { completed: implementationCompleted, total, percent: percent(implementationCompleted) },
    verification: { completed: verificationCompleted, total, percent: percent(verificationCompleted) },
  };
}

/**
 * Evidence snapshot for the SQLite -> PostgreSQL migration project.
 * Statuses are deliberately separated: implemented code is not equivalent to a passed test or a production cutover.
 */
export function getMigrationProjectSnapshot() {
  const milestones = [
    {
      id: "preflight",
      title: "پیش‌بررسی و کنترل نوع داده",
      detail: "پیش‌بررسی جریانی، کنترل BLOB و اعتبارسنجی مقادیر متنی",
      implementationStatus: "completed",
      verificationStatus: "passed",
      evidence: "PR #140 — بررسی‌های CI ثبت‌شده موفق؛ PR هنوز ادغام نشده است.",
      blocker: "ادغام PR #140 و حفظ شواهد CI روی شاخه مقصد.",
      nextAction: "بازبینی نهایی و تکمیل چرخه ادغام پس از تأیید.",
      href: "https://github.com/metsam-mastem/Nematisport-/pull/140",
    },
    {
      id: "import-engine",
      title: "موتور ورود مرحله‌ای PostgreSQL",
      detail: "ورود دسته‌ای، checkpoint، ادامه‌پذیری، قفل هم‌زمانی و quarantine",
      implementationStatus: "completed",
      verificationStatus: "not_run",
      evidence: "کد در PR #141 ثبت شده؛ اجرای تست یکپارچه هنوز شواهد اجرایی ندارد.",
      blocker: "اجرای workflow یکپارچه PostgreSQL برای commit فعلی.",
      nextAction: "اجرای تست روی پایگاه داده disposable و بررسی نتیجه هر checkpoint.",
      href: "https://github.com/metsam-mastem/Nematisport-/pull/141",
    },
    {
      id: "integration-test",
      title: "آزمون یکپارچه پایگاه داده موقت",
      detail: "آزمون توقف/ادامه، ترتیب ردیف‌ها، quarantine و تغییر fingerprint",
      implementationStatus: "completed",
      verificationStatus: "not_run",
      evidence: "اسکریپت تست و اتصال CI در PR #141 اضافه شده‌اند؛ اجرا هنوز تأیید نشده است.",
      blocker: "نبود اجرای ثبت‌شده برای commit فعلی PR #141.",
      nextAction: "اجرای workflow و ثبت خروجی واقعی.",
      href: "https://github.com/metsam-mastem/Nematisport-/pull/141",
    },
    {
      id: "reconciliation",
      title: "موتور تطبیق داده",
      detail: "مقایسه شمارش، کلیدها، مقادیر مالی، روابط و checksum بین مبدأ و مقصد",
      implementationStatus: "not_started",
      verificationStatus: "not_run",
      evidence: "هنوز پیاده‌سازی یا گزارش تطبیق قابل استناد ثبت نشده است.",
      blocker: "نیازمند موفقیت آزمون ورود مرحله‌ای.",
      nextAction: "تعریف invariantها و گزارش اختلافات قابل بازتولید.",
      href: null,
    },
    {
      id: "shadow-read",
      title: "اعتبارسنجی Shadow Read",
      detail: "مقایسه پاسخ خواندن SQLite و PostgreSQL بدون تغییر مسیر ترافیک",
      implementationStatus: "not_started",
      verificationStatus: "not_run",
      evidence: "هیچ اجرای shadow-read ثبت نشده است.",
      blocker: "نیازمند تطبیق داده و محیط staging.",
      nextAction: "طراحی مسیر خواندن موازی فقط در محیط آزمایشی.",
      href: null,
    },
    {
      id: "restore",
      title: "تمرین پشتیبان‌گیری و بازیابی",
      detail: "تست restore، صحت snapshot و زمان بازیابی قابل اندازه‌گیری",
      implementationStatus: "not_started",
      verificationStatus: "not_run",
      evidence: "گزارش restore مخصوص سناریوی مهاجرت ثبت نشده است.",
      blocker: "نیازمند snapshot آزمایشی و محیط ایزوله.",
      nextAction: "ساخت سناریوی بازیابی و ثبت زمان/نتیجه.",
      href: null,
    },
    {
      id: "cutover",
      title: "انتقال نهایی ترافیک",
      detail: "تغییر provider، پایش، rollback و تأیید نهایی",
      implementationStatus: "blocked",
      verificationStatus: "blocked",
      evidence: "هیچ cutover یا تغییر production انجام نشده است.",
      blocker: "وابسته به تکمیل همه مراحل قبلی و مجوز صریح انتشار.",
      nextAction: "غیرفعال تا عبور از تمام دروازه‌های پذیرش.",
      href: null,
    },
  ];
  return {
    id: "sqlite-postgresql-migration",
    name: "مهاجرت SQLite به PostgreSQL",
    repository: "metsam-mastem/Nematisport-",
    branch: "feat/postgres-rehearsal-import-engine-2026-12-28",
    updatedAt: "2026-12-28T01:07:00+03:30",
    sourceOfTruth: "وضعیت‌های این صفحه snapshot مستند از شواهد بررسی‌شده‌اند؛ اجرای CI و وضعیت PR باید پیش از هر تصمیم دوباره بررسی شوند.",
    milestones,
    progress: summarizeProjectProgress(milestones),
  };
}
