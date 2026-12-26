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
  return { title: item ? "Product " + item.code + " · " + item.brand : "Product" };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const item = catalogItems.find((entry) => entry.code === code);
  if (!item) notFound();
  const galleryImages: string[] = item.localAssets?.length
    ? item.localAssets.map((asset) => asset.path)
    : item.images;

  return (
    <main className="catalog-page" dir="ltr" lang="en">
      <div className="catalog-wrap">
        <Link href="/en/collections/combat" className="catalog-back">← Back to combat apparel</Link>
        <div className="product-detail-layout">
          <div className="product-detail-gallery">
            {galleryImages.map((image, index) => (
              <div key={image} className="product-detail-image">
                <Image src={image} alt={"Product image " + (index + 1) + " for " + code} fill sizes="(max-width: 768px) 100vw, 50vw" priority={index === 0} unoptimized={!image.startsWith("/media/products/telegram/")} />
              </div>
            ))}
          </div>
          <div className="product-detail-copy">
            <p className="catalog-eyebrow">NEMATISPORT / PRODUCT / {item.code}</p>
            <h1>{item.code === "43" ? "Professional kickboxing set" : item.code === "36" ? "19-piece professional kickboxing shorts" : "Professional kickboxing shorts"}</h1>
            <p className="product-brand">{item.brand}</p>
            <p className="catalog-lead">This product reference comes from a post on the official channel. Current pricing and size-level stock must be confirmed before an order is placed.</p>
            <h2>Sizes listed in source</h2>
            <div className="size-list">{item.sizes.map((size) => <span key={size}>{size}</span>)}</div>
            <div className={item.stockStatus === "out_of_stock" ? "stock-note stock-out" : "stock-note"}>
              {item.stockStatus === "out_of_stock" ? "Listed as out of stock in the source post; current status must be checked." : "Current inventory is not verified."}
            </div>
            <a className="button button-lime" href={item.post} target="_blank" rel="noreferrer">Open source post ↗</a>
            <Link className="button button-dark" href="/en#custom">Request price and availability</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
