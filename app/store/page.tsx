import Link from "next/link";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";
import StoreCatalog from "@/components/store-catalog";
import AddToCartButton from "@/components/add-to-cart-button";
import { listActiveProducts } from "@/lib/local-db.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Variant = { id: string; sku: string; size: string | null; color: string | null; price_toman: number; stock_quantity: number };
type Product = { id: string; slug: string; name_fa: string; name_en: string; description_fa: string | null; category: string; product_variants: Variant[] };

export default async function StorePage() {
  let products: Product[] = [];
  try { products = listActiveProducts() as Product[]; } catch { products = []; }
  return (
    <main className="catalog-page" dir="rtl">
      <div className="catalog-wrap">
        <Link href="/" className="catalog-back">← بازگشت به صفحه اصلی</Link>
        <p className="catalog-eyebrow">NEMATISPORT / STORE / LOCAL</p>
        <h1>فروشگاه پوشاک ورزشی و رزمی</h1>
        <p className="catalog-lead">کاتالوگ محلی محصولات تأییدشده. فقط گزینه‌های فعال و دارای موجودی امکان ثبت درخواست خرید دارند.</p>
        {products.length > 0 && <section className="verified-products">
          <h2>محصولات فعال ثبت‌شده در سامانه محلی</h2>
          <div className="catalog-products">
            {products.map((product) => <article className="catalog-product" key={product.id}>
              <div className="catalog-product-image catalog-product-placeholder" aria-hidden="true" />
              <div className="catalog-product-copy">
                <span>{product.category} · {product.slug}</span>
                <h2>{product.name_fa}</h2>
                {product.description_fa && <p>{product.description_fa}</p>}
                <div className="variant-list">
                  {product.product_variants.map((variant) => <div className="variant-row" key={variant.id}>
                    <span>{[variant.size, variant.color, variant.sku].filter(Boolean).join(" · ")}</span>
                    <strong>{new Intl.NumberFormat("fa-IR").format(variant.price_toman)} تومان</strong>
                    {variant.stock_quantity > 0
                      ? <AddToCartButton variantId={variant.id} nameFa={product.name_fa} nameEn={product.name_en} unitPriceToman={variant.price_toman} size={variant.size} color={variant.color} productCode={variant.sku} />
                      : <span className="stock-out">ناموجود</span>}
                  </div>)}
                </div>
              </div>
            </article>)}
          </div>
        </section>}
        <StoreCatalog items={mediaCatalog.items} locale="fa" />
        <section className="catalog-empty">
          <span>QUOTE / CUSTOM ORDER</span><h2>برای خرید عمده یا تولید سفارشی استعلام بگیرید.</h2>
          <p>تعداد، سایزبندی، رنگ و نیاز چاپ را ارسال کنید تا درخواست از نظر فنی بررسی شود.</p>
          <Link href="/#custom">ثبت درخواست سفارش ↗</Link>
        </section>
      </div>
    </main>
  );
}
