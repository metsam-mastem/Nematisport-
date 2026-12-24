import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

export default function EnglishStorePage() {
  return (
    <main lang="en" dir="ltr" style={{ maxWidth: 1200, margin: "0 auto", padding: "64px 24px" }}>
      <p className="eyebrow">NEMATISPORT · STORE</p>
      <h1 style={{ fontSize: "clamp(32px, 5vw, 56px)", margin: "16px 0" }}>Combat & sportswear store</h1>
      <p style={{ maxWidth: 680, lineHeight: 2, opacity: 0.8 }}>A visual catalogue of products published on the official Nematisport channel. Current prices and size-level stock are confirmed by the sales team before checkout.</p>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 20, marginTop: 40 }}>
        {mediaCatalog.items.map((item) => (
          <article key={item.code} style={{ overflow: "hidden", border: "1px solid var(--border, #333)", borderRadius: 16 }}>
            <div role="img" aria-label={`Product code ${item.code}, ${item.brand}`} style={{ width: "100%", aspectRatio: "4 / 5", backgroundImage: `url("${item.images[0]}")`, backgroundSize: "cover", backgroundPosition: "center", backgroundColor: "#202020" }} />
            <div style={{ padding: 18 }}>
              <p className="eyebrow">CODE {item.code} · {item.brand}</p>
              <h2 style={{ margin: "8px 0" }}>{item.code === "43" ? "Kickboxing T-shirt and shorts set" : item.code === "36" ? "19-piece professional kickboxing shorts" : "Professional kickboxing shorts"}</h2>
              <p style={{ opacity: 0.75 }}>Sizes: {item.sizes.join(", ")}</p>
              <p style={{ marginTop: 10, fontSize: 13 }}>{item.stockStatus === "out_of_stock" ? "Listed as out of stock in the source post" : "Current price and stock require confirmation"}</p>
              <a href={item.post} target="_blank" rel="noreferrer" style={{ display: "inline-flex", marginTop: 12, textDecoration: "underline" }}>Open source post</a>
            </div>
          </article>
        ))}
      </section>
      <section style={{ marginTop: 48, padding: 24, border: "1px solid var(--border, #333)", borderRadius: 16 }}>
        <h2>Request a quote</h2>
        <p style={{ lineHeight: 2 }}>Retail checkout will be enabled after current prices, size-level inventory and merchant payment credentials are verified. Wholesale and custom orders can be submitted now.</p>
        <a className="button button-lime" href="/en#custom" style={{ display: "inline-flex", marginTop: 12 }}>Submit a wholesale or custom request</a>
      </section>
    </main>
  );
}
