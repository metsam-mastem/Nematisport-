import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

type CatalogMediaItem = (typeof mediaCatalog.items)[number] & { localAssets?: { path: string }[] };
const catalogItems = mediaCatalog.items as CatalogMediaItem[];

export function generateStaticParams() {
  return catalogItems.map((item) => ({ code: item.code }));
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const item = catalogItems.find((entry) => entry.code === code);
  return { title: item ? item.nameFa + " · " + item.brand : "محصول" };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const item = catalogItems.find((entry) => entry.code === code);
  if (!item) notFound();
  const galleryImages: string[] = item.localAssets?.length
    ? item.localAssets.map((asset) => asset.path)
    : item.images;

  return (
    <main className="catalog-page" dir="rtl">
      <div className="catalog-wrap">
        <Link href="/collections/combat" className="catalog-back">← بازگشت به پوشاک رزمی</Link>
        <div className="product-detail-layout">
          <div className="product-detail-gallery">
            {galleryImages.map((image, index) => (
              <div key={image} className="product-detail-image">
                <Image src={image} alt={"تصویر " + (index + 1) + " محصول " + code} fill sizes="(max-width: 768px) 100vw, 50vw" priority={index === 0} unoptimized={!image.startsWith("/media/products/telegram/")} />
              </div>
            ))}
          </div>
          <div className="product-detail-copy">
            <p className="catalog-eyebrow">NEMATISPORT / PRODUCT / {item.code}</p>
            <h1>{item.nameFa}</h1>
            <p className="product-brand">{item.brand}</p>
            <p className="catalog-lead">مرجع محصول برگرفته از پست منتشرشده در کانال رسمی. قیمت فعلی و موجودی سایزها باید پیش از ثبت سفارش تأیید شود.</p>
            <h2>سایزبندی درج‌شده در منبع</h2>
            <div className="size-list">{item.sizes.map((size) => <span key={size}>{size}</span>)}</div>
            <div className={item.stockStatus === "out_of_stock" ? "stock-note stock-out" : "stock-note"}>
              {item.stockStatus === "out_of_stock" ? "در پست مبدأ با وضعیت اتمام موجودی ثبت شده؛ وضعیت روز باید بررسی شود." : "موجودی روز تأیید نشده است."}
            </div>
            <a className="button button-lime" href={item.post} target="_blank" rel="noreferrer">مشاهده منبع محصول ↗</a>
            <Link className="button button-dark" href="/#custom">استعلام قیمت و موجودی</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
