import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

const labels: Record<string, { title: string; description: string }> = {
  combat: { title: "Combat apparel", description: "Published kickboxing apparel references. Current prices and stock require sales confirmation." },
  teamwear: { title: "Teamwear", description: "No verified products have been added to this collection yet." },
  training: { title: "Training & fitness", description: "No verified products have been added to this collection yet." },
  custom: { title: "Custom apparel", description: "Made-to-order requests are reviewed against submitted technical specifications." },
};
export function generateStaticParams() { return Object.keys(labels).map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return { title: labels[slug]?.title ?? "Collections" }; }

export default async function CollectionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const collection = labels[slug]; if (!collection) notFound();
  const items = slug === "combat" ? mediaCatalog.items : [];
  return <main className="catalog-page" dir="ltr" lang="en"><div className="catalog-wrap">
    <Link href="/en/collections" className="catalog-back">← All collections</Link>
    <p className="catalog-eyebrow">NEMATISPORT / COLLECTION / {slug.toUpperCase()}</p><h1>{collection.title}</h1><p className="catalog-lead">{collection.description}</p>
    {items.length ? <div className="catalog-products">{items.map((item) => <article className="catalog-product" key={item.code}>
      <Link href={`/en/products/${item.code}`} className="catalog-product-image" aria-label={`View product ${item.code}`}><Image src={item.localAssets?.[0]?.path ?? item.images[0]} alt={`Product image ${item.code}`} fill sizes="(max-width: 680px) 50vw, 280px" unoptimized={!item.localAssets?.[0]?.path} /></Link>
      <div className="catalog-product-copy"><span>CODE {item.code} · {item.brand}</span><h2>{item.code === "43" ? "Professional kickboxing set" : "Professional kickboxing shorts"}</h2><p>Sizes: {item.sizes.join(", ")}</p><Link href={`/en/products/${item.code}`}>Specifications & enquiry ↗</Link></div>
    </article>)}</div> : <section className="catalog-empty"><span>COLLECTION / 0</span><h2>No verified products have been published yet.</h2><p>This collection remains empty until real product data is approved.</p><Link href="/en#custom">Request custom production ↗</Link></section>}
  </div></main>;
}
