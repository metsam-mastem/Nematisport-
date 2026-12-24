import Link from "next/link";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

const collections = [
  { slug: "combat", title: "Combat apparel", description: "Published kickboxing shorts and set references from the Nematisport channel.", count: mediaCatalog.items.length, active: true },
  { slug: "teamwear", title: "Teamwear", description: "Send your club and team kit requirements for review.", count: 0, active: false },
  { slug: "training", title: "Training & fitness", description: "Training product families will be added after product data is verified.", count: 0, active: false },
  { slug: "custom", title: "Custom apparel", description: "Made-to-spec garments based on approved fabric, color, size and artwork details.", count: 0, active: false },
];

export const metadata = { title: "Product collections", description: "Nematisport sportswear and combatwear collections." };

export default function EnglishCollectionsPage() {
  return <main className="catalog-page" dir="ltr" lang="en"><div className="catalog-wrap">
    <Link href="/en" className="catalog-back">← Back to home</Link>
    <p className="catalog-eyebrow">NEMATISPORT / COLLECTIONS</p><h1>Product collections</h1>
    <p className="catalog-lead">Each collection has a dedicated product and enquiry path. Prices and stock remain unconfirmed until verified.</p>
    <div className="collection-grid">{collections.map((item, index) => <article className={item.active ? "collection-card collection-active" : "collection-card"} key={item.slug}>
      <span className="collection-index">0{index + 1} / COLLECTION</span><div className="collection-mark">{item.active ? "NS" : "—"}</div>
      <h2>{item.title}</h2><p>{item.description}</p><span className="collection-count">{item.active ? `${item.count} product references` : "Awaiting verified content"}</span>
      <Link href={`/en/collections/${item.slug}`}>{item.active ? "Explore collection ↗" : "View status ↗"}</Link>
    </article>)}</div>
  </div></main>;
}
