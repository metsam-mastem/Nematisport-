type Product = {
  id: string;
  slug: string;
  name_fa: string;
  name_en: string;
  description_fa: string | null;
  description_en: string | null;
  category: string;
  product_variants: Array<{ id: string; sku: string; size: string | null; color: string | null; price_toman: number; stock_quantity: number }>;
};

async function getProducts(): Promise<Product[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/products?status=eq.active&select=id,slug,name_fa,name_en,description_fa,description_en,category,product_variants(id,sku,size,color,price_toman,stock_quantity)`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    next: { revalidate: 60 },
  });
  if (!response.ok) return [];
  return response.json();
}

export default async function StorePage() {
  const products = await getProducts();
  return (
    <main dir="rtl" style={{ maxWidth: 1200, margin: "0 auto", padding: "64px 24px" }}>
      <p className="eyebrow">NEMATISPORT · STORE</p>
      <h1 style={{ fontSize: "clamp(32px, 5vw, 56px)", margin: "16px 0" }}>فروشگاه پوشاک ورزشی و رزمی</h1>
      <p style={{ maxWidth: 680, lineHeight: 2, opacity: 0.8 }}>محصولات تولیدی نعمتی‌اسپرت؛ مشاهده مشخصات، سایزبندی و وضعیت موجودی. سفارش عمده و تولید اختصاصی نیز از مسیر درخواست ثبت می‌شود.</p>
      {products.length === 0 ? (
        <section style={{ marginTop: 48, padding: 32, border: "1px solid var(--border, #333)", borderRadius: 16 }}>
          <h2>کاتالوگ در حال تکمیل است</h2>
          <p style={{ lineHeight: 2 }}>اطلاعات و تصاویر محصولات در حال تطبیق با موجودی و قیمت روز هستند. تا زمان تأیید نهایی، محصولی با قیمت یا موجودی تأییدنشده برای خرید فعال نمی‌شود.</p>
          <a className="button button-lime" href="/#custom-order" style={{ display: "inline-flex", marginTop: 16 }}>ثبت درخواست خرید عمده یا سفارشی</a>
        </section>
      ) : (
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 20, marginTop: 40 }}>
          {products.map((product) => (
            <article key={product.id} style={{ border: "1px solid var(--border, #333)", borderRadius: 16, padding: 20 }}>
              <p className="eyebrow">{product.category}</p>
              <h2>{product.name_fa}</h2>
              <p style={{ lineHeight: 1.8 }}>{product.description_fa}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {product.product_variants.map((variant) => (
                  <span key={variant.id} style={{ border: "1px solid var(--border, #333)", padding: "6px 10px", borderRadius: 999 }}>
                    {variant.size || variant.color || variant.sku} · {variant.stock_quantity > 0 ? "موجود" : "ناموجود"}
                  </span>
                ))}
              </div>
              {product.product_variants[0] && <p style={{ marginTop: 16, fontWeight: 700 }}>{new Intl.NumberFormat("fa-IR").format(product.product_variants[0].price_toman)} تومان</p>}
            </article>
          ))}
        </section>
      )}
      <p style={{ marginTop: 48, opacity: 0.65, fontSize: 13 }}>پرداخت آنلاین پس از تکمیل تنظیمات پذیرندگی و تأیید قیمت/موجودی فعال می‌شود.</p>
    </main>
  );
}
