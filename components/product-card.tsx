import Link from "next/link";
import Image from "next/image";
import { ArrowUpLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
type Locale="fa"|"en";
export interface ProductCardData{code:string;nameFa:string;nameEn:string;brand?:string;image?:string;post?:string;stockStatus?:"in_stock"|"out_of_stock"|"check"|string;priceToman?:number|null;href?:string}
interface ProductCardProps{product:ProductCardData;locale?:Locale;index?:number}
/** Display-only catalogue card. It does not create prices, stock, or order state. */
export default function ProductCard({product,locale="fa",index=0}:ProductCardProps){
 const isFa=locale==="fa"; const name=isFa?product.nameFa:product.nameEn;
 const safeHref=product.href?.startsWith("/")&&!product.href.startsWith("//")?product.href:null;
 const href=safeHref||(isFa?`/products/${encodeURIComponent(product.code)}`:`/en/products/${encodeURIComponent(product.code)}`);
 const stockLabel=product.stockStatus==="out_of_stock"?{text:isFa?"ناموجود":"Out of stock",variant:"error" as const}:product.stockStatus==="in_stock"?{text:isFa?"موجود":"In stock",variant:"success" as const}:{text:isFa?"استعلام موجودی":"Check availability",variant:"default" as const};
 const priceText=typeof product.priceToman==="number"&&Number.isFinite(product.priceToman)&&product.priceToman>0?(isFa?`${product.priceToman.toLocaleString("fa-IR")} تومان`:`${product.priceToman.toLocaleString("en-US")} Toman`):null;
 return <article className="ns-product-card">
  <Link href={href} className="ns-product-visual" aria-label={isFa?`مشاهده محصول ${name}`:`View product ${name}`}>
   {product.image?<Image src={product.image} alt={name} fill sizes="(max-width: 768px) 100vw, 33vw" unoptimized className="ns-product-image"/>:<div className="ns-product-placeholder" aria-hidden="true"><span>{product.code.slice(0,4)}</span></div>}
   <span className="ns-product-code">NEMATI / #{product.code}</span>{product.brand?<span className="ns-product-brand">{product.brand}</span>:null}<span className="ns-product-index">{String(index+1).padStart(2,"0")}</span>
  </Link>
  <div className="ns-product-info"><div className="ns-product-meta"><h3 className="ns-product-name">{name}</h3>{product.brand?<span className="ns-product-brand-text">{product.brand}</span>:null}</div>
   <div className="ns-product-status"><Badge variant={stockLabel.variant}>{stockLabel.text}</Badge>{priceText?<span className="ns-product-price">{priceText}</span>:null}</div>
   {product.post?<a href={product.post} target="_blank" rel="noopener noreferrer" className="ns-product-source" aria-label={isFa?"مشاهده منبع":"View source"}><ArrowUpLeft size={16}/></a>:null}
  </div>
 </article>;
}
