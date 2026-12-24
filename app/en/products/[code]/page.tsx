import Link from "next/link";
import { notFound } from "next/navigation";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";
import { getProductImagePaths } from "@/lib/telegram-media-sync.mjs";

export function generateStaticParams() { return mediaCatalog.items.map((item) => ({ code: item.code })); }
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) { const { code } = await params; const item = mediaCatalog.items.find((entry) => entry.code === code); return { title: item ? `Product ${item.code} · ${item.brand}` : "Product" }; }

export default async function ProductDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params; const item = mediaCatalog.items.find((entry) => entry.code === code); if (!item) notFound();
  const galleryImages = getProductImagePaths(item);
  return <main className="catalog-page" dir="ltr" lang="en"><div className="catalog-wrap">
    <Link href="/en/collections/combat" className="catalog-back">← Back to combat apparel</Link>
    <div className="product-detail-layout"><div className="product-detail-gallery">{galleryImages.map((image, index) => <div key={image} className="product-detail-image"><img src={image} alt={`Product image ${index + 1} for ${code}`} loading={index === 0 ? "eager" : "lazy"} decoding="async" /></div>)}</div>
      <div className="product-detail-copy"><p className="catalog-eyebrow">NEMATISPORT / PRODUCT / {item.code}</p><h1>{item.code === "43" ? "Professional kickboxing set" : "Professional kickboxing shorts"}</h1><p className="product-brand">{item.brand}</p>
        <p className="catalog-lead">This product reference comes from a post on the official channel. Current pricing and size-level stock must be confirmed before an order is placed.</p>
        <h2>Sizes listed in source</h2><div className="size-list">{item.sizes.map((size) => <span key={size}>{size}</span>)}</div>
        <div className={item.stockStatus === "out_of_stock" ? "stock-note stock-out" : "stock-note"}>{item.stockStatus === "out_of_stock" ? "Listed as out of stock in the source post; current status must be checked." : "Current inventory is not verified."}</div>
        <a className="button button-lime" href={item.post} target="_blank" rel="noreferrer">Open source post ↗</a>
        <Link className="button button-dark" href="/en#custom">Request price and availability</Link>
      </div>
    </div>
  </div></main>;
}
