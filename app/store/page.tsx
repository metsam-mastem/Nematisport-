import Link from "next/link";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

type Product = {
  id: string; slug: string; name_fa: string; name_en: string; description_fa: string | null;
  category: string; product_variants: Array<{ id: string; sku: string; size: string | null; color: string | null; price_toman: number; stock_quantity: number }>;
};

async function getProducts(): Promise<Product[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/products?status=eq.active&select=id,slug,name_fa,name_en,description_fa,category,product_variants(id,sku,size,color,price_toman,stock_quantity)`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }, next: { revalidate: 60 },
    });
    if (!response.ok) return [];
    return response.json();
  } catch { return []; }
}

export default async function StorePage() {
  const products = await getProducts();
  return <main className="catalog-page" dir="rtl">
    <div className="catalog-wrap">
      <Link href="/" className="catalog-back">← بازگشت به صفحه اصلی</Link>
      <p className="catalog-eyebrow">NEMATISPORT / STORE / 2026</p>
      <h1>فروشگاه پوشاک ورزشی و رزمی</h1>
      <p className="catalog-lead">کاتالوگ تصویری محصولات منتشرشده در کانال رسمی نعمتی‌اسپرت. قیمت و موجودی نهایی پس از تأیید واحد فروش اعلام می‌شود؛ خرید مستقیم آنلاین در این مرحله فعال نیست.</p>
      <div className="catalog-products">
        {products.length ? products.map((product) => <article className="catalog-product" key={product.id}>
          <div className="catalog-product-image" />
          <div className="catalog-product-copy"><span>{product.category}</span><h2>{product.name_fa}</h2><p>{product.description_fa}</p>
            <p>{product.product_variants.map((variant) => `${variant.size || variant.color || variant.sku}: ${variant.stock_quantity > 0 ? "موجود" : "ناموجود"}`).join(" · ")}</p>
            {product.product_variants[0] && <strong>{new Intl.NumberFormat("fa-IR").format(product.product_variants[0].price_toman)} تومان</strong>}
          </div>
        </article>) : mediaCatalog.items.map((item) => <article className="catalog-product" key={item.code}>
          <Link href={`/products/${item.code}`} className="catalog-product-image" style={{ backgroundImage: `url("${item.images[0]}")` }} aria-label={`مشاهده محصول ${item.code}`} />
          <div className="catalog-product-copy"><span>CODE {item.code} · {item.brand}</span><h2>{item.nameFa}</h2><p>سایزبندی: {item.sizes.join("، ")}</p>
            <p>{item.stockStatus === "out_of_stock" ? "اتمام موجودی در پست مبدأ؛ وضعیت روز نیازمند بررسی" : "قیمت و موجودی روز نیازمند تأیید"}</p>
            <Link href={`/products/${item.code}`}>مشخصات و استعلام ↗</Link>
          </div>
        </article>)}
      </div>
      <section className="catalog-empty"><span>QUOTE / CUSTOM ORDER</span><h2>برای خرید عمده یا تولید سفارشی استعلام بگیرید.</h2><p>تعداد، سایزبندی، رنگ و نیاز چاپ را ارسال کنید تا درخواست از نظر فنی بررسی شود. هیچ قیمت یا زمان تحویلی بدون تأیید اعلام نمی‌شود.</p><Link href="/#custom">ثبت درخواست سفارش ↗</Link></section>
    </div>
  </main>;
}
