import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

const labels: Record<string, { title: string; description: string }> = {
  combat: { title: "پوشاک رزمی", description: "مراجع منتشرشده پوشاک کیک‌بوکسینگ؛ موجودی و قیمت روز نیازمند تأیید واحد فروش است." },
  teamwear: { title: "لباس تیمی", description: "برای این مجموعه هنوز محصول تأییدشده‌ای در کاتالوگ ثبت نشده است." },
  training: { title: "تمرین و فیتنس", description: "برای این مجموعه هنوز محصول تأییدشده‌ای در کاتالوگ ثبت نشده است." },
  custom: { title: "پوشاک سفارشی", description: "درخواست تولید سفارشی از طریق مشخصات فنی و استعلام بررسی می‌شود." },
};

export function generateStaticParams() { return Object.keys(labels).map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; return { title: labels[slug]?.title ?? "مجموعه محصولات" };
}

export default async function CollectionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const collection = labels[slug]; if (!collection) notFound();
  const items = slug === "combat" ? mediaCatalog.items : [];
  return <main className="catalog-page" dir="rtl"><div className="catalog-wrap">
    <Link href="/collections" className="catalog-back">← همه مجموعه‌ها</Link>
    <p className="catalog-eyebrow">NEMATISPORT / COLLECTION / {slug.toUpperCase()}</p><h1>{collection.title}</h1><p className="catalog-lead">{collection.description}</p>
    {items.length ? <div className="catalog-products">{items.map((item) => <article className="catalog-product" key={item.code}>
      <Link href={`/products/${item.code}`} className="catalog-product-image" aria-label={`مشاهده محصول ${item.code}`}><Image src={item.localAssets?.[0]?.path ?? item.images[0]} alt={`تصویر محصول ${item.code}`} fill sizes="(max-width: 680px) 50vw, 280px" unoptimized={!item.localAssets?.[0]?.path} /></Link>
      <div className="catalog-product-copy"><span>CODE {item.code} · {item.brand}</span><h2>{item.nameFa}</h2><p>سایزها: {item.sizes.join("، ")}</p><Link href={`/products/${item.code}`}>مشخصات و استعلام ↗</Link></div>
    </article>)}</div> : <section className="catalog-empty"><span>COLLECTION / 0</span><h2>محتوای تأییدشده‌ای ثبت نشده است.</h2><p>برای جلوگیری از نمایش اطلاعات ساختگی، این مجموعه تا زمان ورود محصولات واقعی خالی نگه داشته شده است.</p><Link href="/#custom">ثبت درخواست تولید سفارشی ↗</Link></section>}
  </div></main>;
}
