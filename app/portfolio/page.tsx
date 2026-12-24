import Link from "next/link";

export const metadata = { title: "نمونه‌کارها", description: "آرشیو پروژه‌های تأییدشده تولید پوشاک و چاپ نعمتی‌اسپرت." };

export default function PortfolioPage() {
  return <main className="catalog-page" dir="rtl"><div className="catalog-wrap">
    <Link href="/" className="catalog-back">← بازگشت به صفحه اصلی</Link><p className="catalog-eyebrow">NEMATISPORT / PORTFOLIO</p><h1>آرشیو پروژه‌ها</h1>
    <p className="catalog-lead">این بخش برای نمایش پروژه‌های واقعی پوشاک، چاپ لباس، چاپ تجاری و سفارش‌های اختصاصی آماده شده است.</p>
    <section className="catalog-empty"><span>PORTFOLIO / AWAITING APPROVED MEDIA</span><h2>هنوز پروژه تأییدشده‌ای برای انتشار ثبت نشده است.</h2><p>برای جلوگیری از ساخت نمونه‌کار غیرواقعی، گالری پس از دریافت تصاویر، شرح پروژه و مجوز انتشار تکمیل می‌شود.</p><Link href="/#custom">ثبت درخواست پروژه مشابه ↗</Link></section>
  </div></main>;
}
