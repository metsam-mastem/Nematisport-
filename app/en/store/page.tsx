import Link from "next/link";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";
import StoreCatalog from "@/components/store-catalog";
import AddToCartButton from "@/components/add-to-cart-button";
import { listActiveProducts } from "@/lib/local-db.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Variant = { id: string; sku: string; size: string | null; color: string | null; price_toman: number; stock_quantity: number };
type Product = { id: string; slug: string; name_fa: string; name_en: string; description_fa: string | null; category: string; product_variants: Variant[] };

export default async function EnglishStorePage() {
  let products: Product[] = [];
  try { products = listActiveProducts() as Product[]; } catch { products = []; }
  return (
    <main className="catalog-page" dir="ltr" lang="en"><div className="catalog-wrap">
      <Link href="/en" className="catalog-back">← Back to home</Link>
      <p className="catalog-eyebrow">NEMATISPORT / STORE / LOCAL</p><h1>Combat & sportswear store</h1>
      <p className="catalog-lead">Only active local product variants with available stock can be added to a purchase request.</p>
      {products.length > 0 && <section className="verified-products">
        <h2>Active products in the local catalogue</h2>
        <div className="catalog-products">
          {products.map((product) => <article className="catalog-product" key={product.id}>
            <div className="catalog-product-image catalog-product-placeholder" aria-hidden="true" />
            <div className="catalog-product-copy">
              <span>{product.category} · {product.slug}</span><h2>{product.name_en || product.name_fa}</h2>
              <div className="variant-list">
                {product.product_variants.map((variant) => <div className="variant-row" key={variant.id}>
                  <span>{[variant.size, variant.color, variant.sku].filter(Boolean).join(" · ")}</span>
                  <strong>{new Intl.NumberFormat("en-US").format(variant.price_toman)} Toman</strong>
                  {variant.stock_quantity > 0
                    ? <AddToCartButton locale="en" variantId={variant.id} nameFa={product.name_fa} nameEn={product.name_en} unitPriceToman={variant.price_toman} size={variant.size} color={variant.color} productCode={variant.sku} />
                    : <span className="stock-out">Out of stock</span>}
                </div>)}
              </div>
            </div>
          </article>)}
        </div>
      </section>}
      <StoreCatalog items={mediaCatalog.items} locale="en" />
      <section className="catalog-empty"><span>QUOTE / CUSTOM ORDER</span><h2>Request a wholesale or custom production quote.</h2>
        <p>Submit quantity, size mix, colors and decoration requirements for technical review.</p><Link href="/en#custom">Submit an enquiry ↗</Link>
      </section>
    </div></main>
  );
}
