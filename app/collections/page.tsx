import Link from "next/link";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

const collections = [
  { slug: "combat", title: "پوشاک رزمی", description: "کاتالوگ شورت‌ها و ست‌های کیک‌بوکس منتشرشده در کانال نعمتی‌اسپرت.", count: mediaCatalog.items.length, active: true },
  { slug: "teamwear", title: "لباس تیمی", description: "برای سفارش لباس باشگاهی و تیمی، مشخصات پروژه را ارسال کنید.", count: 0, active: false },
  { slug: "training", title: "تمرین و فیتنس", description: "خانواده محصولات تمرینی پس از تأیید اطلاعات محصول اضافه می‌شود.", count: 0, active: false },
  { slug: "custom", title: "پوشاک سفارشی", description: "تولید بر اساس پارچه، رنگ، سایزبندی و طرح مورد تأیید.", count: 0, active: false },
];

export const metadata = { title: "مجموعه محصولات", description: "مجموعه‌های پوشاک ورزشی و رزمی نعمتی‌اسپرت." };

export default function CollectionsPage() {
  return <main className="catalog-page" dir="rtl">
    <div className="catalog-wrap">
      <Link href="/" className="catalog-back">← بازگشت به صفحه اصلی</Link>
      <p className="catalog-eyebrow">NEMATISPORT / COLLECTIONS</p>
      <h1>مجموعه‌های محصول</h1>
      <p className="catalog-lead">هر مجموعه مسیر مستقل برای بررسی محصول، مشخصات و استعلام دارد. اطلاعات قیمت و موجودی تا زمان تأیید نهایی قطعی نیست.</p>
      <div className="collection-grid">{collections.map((item, index) => <article className={item.active ? "collection-card collection-active" : "collection-card"} key={item.slug}>
        <span className="collection-index">0{index + 1} / COLLECTION</span>
        <div className="collection-mark">{item.active ? "NS" : "—"}</div>
        <h2>{item.title}</h2><p>{item.description}</p>
        <span className="collection-count">{item.active ? `${item.count} مرجع محصول` : "در انتظار محتوای تأییدشده"}</span>
        <Link href={`/collections/${item.slug}`}>{item.active ? "مشاهده مجموعه ↗" : "مشاهده وضعیت ↗"}</Link>
      </article>)}</div>
    </div>
  </main>;
}
