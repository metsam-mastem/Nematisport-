import Link from "next/link";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";
import StoreCatalog from "@/components/store-catalog";
import { listActiveProducts } from "@/lib/local-db.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
type Product={id:string;slug:string;name_fa:string;name_en:string;description_fa:string|null;category:string;product_variants:Array<{id:string;sku:string;size:string|null;color:string|null;price_toman:number;stock_quantity:number}>};
export default async function StorePage(){
  let products:Product[]=[];try{products=listActiveProducts() as Product[];}catch{products=[];}
  return <main className="catalog-page" dir="rtl"><div className="catalog-wrap">
    <Link href="/" className="catalog-back">← بازگشت به صفحه اصلی</Link><p className="catalog-eyebrow">NEMATISPORT / STORE / LOCAL</p>
    <h1>فروشگاه پوشاک ورزشی و رزمی</h1><p className="catalog-lead">کاتالوگ محلی محصولات تأییدشده. قیمت و موجودی فقط پس از ثبت و تأیید در پایگاه داده محلی نمایش داده می‌شود.</p>
    {products.length>0&&<section className="verified-products"><h2>محصولات فعال ثبت‌شده در سامانه محلی</h2><div className="catalog-products">{products.map(product=><article className="catalog-product" key={product.id}><div className="catalog-product-image"/><div className="catalog-product-copy"><span>{product.category}</span><h2>{product.name_fa}</h2><p>{product.description_fa}</p><p>{product.product_variants.map(v=>`${v.size||v.color||v.sku}: ${v.stock_quantity>0?"موجود":"ناموجود"}`).join(" · ")}</p>{product.product_variants[0]&&<strong>{new Intl.NumberFormat("fa-IR").format(product.product_variants[0].price_toman)} تومان</strong>}</div></article>)}</div></section>}
    <StoreCatalog items={mediaCatalog.items} locale="fa"/>
    <section className="catalog-empty"><span>QUOTE / CUSTOM ORDER</span><h2>برای خرید عمده یا تولید سفارشی استعلام بگیرید.</h2><p>تعداد، سایزبندی، رنگ و نیاز چاپ را ارسال کنید تا درخواست از نظر فنی بررسی شود. هیچ قیمت یا زمان تحویلی بدون تأیید اعلام نمی‌شود.</p><Link href="/#custom">ثبت درخواست سفارش ↗</Link></section>
  </div></main>;
}
