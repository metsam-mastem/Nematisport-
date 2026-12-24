import Link from "next/link";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";
import StoreCatalog from "@/components/store-catalog";

export default function EnglishStorePage() {
  return <main className="catalog-page" dir="ltr" lang="en"><div className="catalog-wrap">
    <Link href="/en" className="catalog-back">← Back to home</Link>
    <p className="catalog-eyebrow">NEMATISPORT / STORE / 2026</p><h1>Combat & sportswear store</h1>
    <p className="catalog-lead">A visual catalogue of products published on the official Nematisport channel. Current prices and size-level stock are confirmed by the sales team; direct online checkout is not active yet.</p>
    <StoreCatalog items={mediaCatalog.items} locale="en" />
    <section className="catalog-empty"><span>QUOTE / CUSTOM ORDER</span><h2>Request a wholesale or custom production quote.</h2><p>Submit quantity, size mix, colors and decoration requirements for technical review. Prices and lead times are not invented.</p><Link href="/en#custom">Submit an enquiry ↗</Link></section>
  </div></main>;
}
