"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";

type CatalogItem = {
  code: string;
  nameFa: string;
  brand: string;
  sizes: string[];
  stockStatus: string;
  post: string;
  date: string;
  images: string[];
  localAssets?: { path: string }[];
};

export default function StoreCatalog({ items, locale = "fa" }: { items: CatalogItem[]; locale?: "fa" | "en" }) {
  const isFa = locale === "fa";
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("all");
  const [stock, setStock] = useState("all");
  const [sort, setSort] = useState("newest");
  const brands = useMemo(() => Array.from(new Set(items.map((item) => item.brand))).sort(), [items]);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    const productName = (item: CatalogItem) => item.code === "43" ? "Professional kickboxing set" : item.code === "36" ? "19-piece professional kickboxing shorts" : "Professional kickboxing shorts";
    return items.filter((item) => {
      const matchesQuery = !normalized || [item.code, item.brand, item.nameFa, productName(item)].some((value) => value.toLocaleLowerCase().includes(normalized));
      const matchesBrand = brand === "all" || item.brand === brand;
      const matchesStock = stock === "all" || item.stockStatus === stock;
      return matchesQuery && matchesBrand && matchesStock;
    }).sort((a, b) => {
      if (sort === "oldest") return a.date.localeCompare(b.date);
      if (sort === "brand") return a.brand.localeCompare(b.brand) || a.code.localeCompare(b.code);
      if (sort === "code") return a.code.localeCompare(b.code);
      return b.date.localeCompare(a.date);
    });
  }, [items, query, brand, stock, sort]);

  return <>
    <div className="catalog-controls">
      <label className="catalog-search"><span>{isFa ? "جست‌وجوی محصول" : "Search products"}</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isFa ? "کد، نام یا برند..." : "Code, name or brand..."} /></label>
      <label><span>{isFa ? "برند" : "Brand"}</span><select value={brand} onChange={(event) => setBrand(event.target.value)}><option value="all">{isFa ? "همه برندها" : "All brands"}</option>{brands.map((name) => <option value={name} key={name}>{name}</option>)}</select></label>
      <label><span>{isFa ? "وضعیت منبع" : "Source stock status"}</span><select value={stock} onChange={(event) => setStock(event.target.value)}><option value="all">{isFa ? "همه وضعیت‌ها" : "All statuses"}</option><option value="unknown">{isFa ? "نیازمند تأیید" : "Needs confirmation"}</option><option value="out_of_stock">{isFa ? "اتمام موجودی در پست مبدأ" : "Out of stock in source post"}</option></select></label>
      <label><span>{isFa ? "مرتب‌سازی" : "Sort by"}</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">{isFa ? "جدیدترین منبع" : "Newest source"}</option><option value="oldest">{isFa ? "قدیمی‌ترین منبع" : "Oldest source"}</option><option value="brand">{isFa ? "برند" : "Brand"}</option><option value="code">{isFa ? "کد محصول" : "Product code"}</option></select></label>
      <button type="button" className="catalog-reset" onClick={() => { setQuery(""); setBrand("all"); setStock("all"); setSort("newest"); }}>{isFa ? "پاک‌سازی فیلترها" : "Reset filters"}</button>
    </div>
    <div className="catalog-result-count" aria-live="polite">{isFa ? `${filtered.length} مورد از ${items.length} مرجع` : `${filtered.length} of ${items.length} references`}</div>
    {filtered.length ? <div className="catalog-products">{filtered.map((item) => <article className="catalog-product" key={item.code}>
      <Link href={isFa ? `/products/${item.code}` : `/en/products/${item.code}`} className="catalog-product-image" aria-label={isFa ? `مشاهده محصول ${item.code}` : `View product ${item.code}`}><Image src={item.localAssets?.[0]?.path ?? item.images[0]} alt={isFa ? `تصویر محصول ${item.code}` : `Product image ${item.code}`} fill sizes="(max-width: 680px) 50vw, (max-width: 1100px) 33vw, 280px" unoptimized={!item.localAssets?.[0]?.path} /></Link>
      <div className="catalog-product-copy"><span>CODE {item.code} · {item.brand}</span><h2>{isFa ? item.nameFa : item.code === "43" ? "Professional kickboxing set" : item.code === "36" ? "19-piece professional kickboxing shorts" : "Professional kickboxing shorts"}</h2>
        <p>{isFa ? `سایزبندی منبع: ${item.sizes.join("، ")}` : `Source sizes: ${item.sizes.join(", ")}`}</p>
        <p>{isFa ? item.stockStatus === "out_of_stock" ? "اتمام موجودی در پست مبدأ؛ وضعیت روز باید بررسی شود." : "قیمت و موجودی روز نیازمند تأیید است." : item.stockStatus === "out_of_stock" ? "Listed as out of stock in the source post; current status must be checked." : "Current price and stock require confirmation."}</p>
        <Link href={isFa ? `/products/${item.code}` : `/en/products/${item.code}`}>{isFa ? "مشخصات و استعلام ↗" : "Specifications & enquiry ↗"}</Link>
      </div>
    </article>)}</div> : <section className="catalog-empty catalog-empty-compact"><span>NO MATCH / 0</span><h2>{isFa ? "محصولی با این فیلترها پیدا نشد." : "No products match these filters."}</h2><p>{isFa ? "فیلترها را تغییر دهید یا پاک‌سازی کنید." : "Adjust or reset the selected filters."}</p></section>}
  </>;
}
