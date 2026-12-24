import Link from "next/link";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

export default function EnglishStorePage() {
  return <main className="catalog-page" dir="ltr" lang="en"><div className="catalog-wrap">
    <Link href="/en" className="catalog-back">← Back to home</Link>
    <p className="catalog-eyebrow">NEMATISPORT / STORE / 2026</p><h1>Combat & sportswear store</h1>
    <p className="catalog-lead">A visual catalogue of products published on the official Nematisport channel. Current prices and size-level stock are confirmed by the sales team; direct online checkout is not active yet.</p>
    <div className="catalog-products">{mediaCatalog.items.map((item) => <article className="catalog-product" key={item.code}>
      <Link href={`/en/products/${item.code}`} className="catalog-product-image" style={{ backgroundImage: `url("${item.images[0]}")` }} aria-label={`View product ${item.code}`} />
      <div className="catalog-product-copy"><span>CODE {item.code} · {item.brand}</span><h2>{item.code === "43" ? "Professional kickboxing set" : item.code === "36" ? "19-piece professional kickboxing shorts" : "Professional kickboxing shorts"}</h2>
        <p>Sizes: {item.sizes.join(", ")}</p><p>{item.stockStatus === "out_of_stock" ? "Listed as out of stock in the source post; current status must be checked." : "Current price and stock require confirmation."}</p>
        <Link href={`/en/products/${item.code}`}>Specifications & enquiry ↗</Link>
      </div>
    </article>)}</div>
    <section className="catalog-empty"><span>QUOTE / CUSTOM ORDER</span><h2>Request a wholesale or custom production quote.</h2><p>Submit quantity, size mix, colors and decoration requirements for technical review. Prices and lead times are not invented.</p><Link href="/en#custom">Submit an enquiry ↗</Link></section>
  </div></main>;
}
