import Link from "next/link";

export const metadata = { title: "Portfolio", description: "Verified Nematisport apparel and print project archive." };

export default function PortfolioPage() {
  return <main className="catalog-page" dir="ltr" lang="en"><div className="catalog-wrap">
    <Link href="/en" className="catalog-back">← Back to home</Link><p className="catalog-eyebrow">NEMATISPORT / PORTFOLIO</p><h1>Project archive</h1>
    <p className="catalog-lead">A dedicated archive for verified sportswear, garment decoration, commercial print and custom production projects.</p>
    <section className="catalog-empty"><span>PORTFOLIO / AWAITING APPROVED MEDIA</span><h2>No approved project assets have been published yet.</h2><p>To avoid fabricated case studies, this gallery will be populated after project images, descriptions and publication permission are supplied.</p><Link href="/en#custom">Request a similar project ↗</Link></section>
  </div></main>;
}
