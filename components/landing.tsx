"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowDownLeft, ArrowLeft, ArrowUpLeft, Check, ChevronLeft, Menu, Printer, Shirt, Sparkles, X } from "lucide-react";
import { useState } from "react";
import OrderInquiryForm from "@/components/order-inquiry-form";
import ImmersiveMotion from "@/components/immersive-motion";
import WebGLFabricScene from "@/components/webgl-fabric-scene";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

type Locale = "fa" | "en";

const copy = {
  fa: {
    eyebrow: "تولید پوشاک • چاپ تخصصی • سفارش سازمانی",
    nav: ["پوشاک ورزشی", "مجموعه‌ها", "خدمات چاپ", "تولید سفارشی", "نمونه‌کارها", "درباره مجموعه"],
    wholesale: "همکاری عمده",
    heroTag: "از ایده تا محصول نهایی",
    heroTitle: "لباس تیم شما،\nبا امضای شما.",
    heroText: "تولید پوشاک ورزشی و رزمی، چاپ تخصصی روی لباس و خدمات چاپ تجاری؛ با امکان سفارش تکی، عمده و اختصاصی.",
    ctaPrimary: "مشاهده محصولات",
    ctaSecondary: "ثبت سفارش اختصاصی",
    stats: [["۲ مسیر", "تولید و چاپ"], ["۳ مدل", "فروش و سفارش"], ["FA / EN", "دو زبانه"]],
    sectionLabel: "توانمندی‌های ما",
    sectionTitle: "دو تخصص، یک مسیر سفارش",
    sectionText: "برای خرید محصول آماده یا ساخت سفارش اختصاصی، مسیر متناسب با نیازتان را انتخاب کنید.",
    apparelTitle: "تولید پوشاک ورزشی",
    apparelText: "از شورت رزمی و لباس تمرین تا ست تیمی و پوشاک باشگاهی؛ با امکان انتخاب رنگ، سایز، طرح و چاپ اختصاصی.",
    printCardTitle: "چاپخانه و چاپ تجاری",
    printText: "چاپ DTF، سابلیمیشن، سیلک، افست و دیجیتال، بسته‌بندی، پارچه و اقلام تبلیغاتی.",
    explore: "بررسی خدمات",
    productsLabel: "دسته‌بندی محصولات",
    productsTitle: "برای تمرین، مسابقه و تیم شما",
    productsText: "کاتالوگ اولیه برای معرفی خانواده‌های محصول؛ موجودی و قیمت هر مدل پس از تکمیل اطلاعات تولید فعال می‌شود.",
    categories: ["پوشاک رزمی", "لباس تیمی", "فیتنس و تمرین", "پوشاک سفارشی"],
    customLabel: "سفارش‌سازی",
    customTitle: "طرح شما؛ تولید با مشخصات شما",
    customText: "تعداد، پارچه، رنگ، سایزبندی، نوع چاپ و جزئیات دوخت را ارسال کنید تا درخواست شما بررسی و پیش‌فاکتور صادر شود.",
    steps: ["ارسال مشخصات و فایل طرح", "بررسی فنی و برآورد هزینه", "تأیید نمونه و زمان‌بندی", "تولید، کنترل کیفیت و تحویل"],
    printLabel: "خدمات چاپ",
    printTitle: "راهکار چاپ متناسب با محصول",
    printServices: ["DTF و چاپ انتقالی", "سابلیمیشن", "چاپ سیلک", "چاپ افست و دیجیتال", "بسته‌بندی و لیبل", "چاپ پارچه", "بنر و تبلیغات", "طراحی و پیش‌ازچاپ"],
    note: "وضعیت ارائه هر خدمت (تولید داخلی یا برون‌سپاری) و مشخصات فنی پس از تأیید ظرفیت مجموعه اعلام می‌شود.",
    footer: "تولید پوشاک ورزشی و خدمات چاپ",
    contact: "ارتباط و استعلام",
    telegram: "کانال تلگرام",
    location: "بازار اصلی: ایران",
  },
  en: {
    eyebrow: "APPAREL • SPECIALTY PRINT • CUSTOM PRODUCTION",
    nav: ["Sportswear", "Collections", "Print services", "Custom production", "Portfolio", "About"],
    wholesale: "Wholesale",
    heroTag: "From concept to finished product",
    heroTitle: "Your teamwear.\nYour signature.",
    heroText: "Sports and combat apparel manufacturing, garment decoration and commercial printing — with retail, wholesale and custom order paths.",
    ctaPrimary: "Explore products",
    ctaSecondary: "Start a custom order",
    stats: [["02", "Business units"], ["03", "Order paths"], ["FA / EN", "Bilingual"]],
    sectionLabel: "What we do",
    sectionTitle: "Two capabilities. One order experience.",
    sectionText: "Choose the right path, whether you need ready-made products or a made-to-spec production run.",
    apparelTitle: "Sportswear manufacturing",
    apparelText: "From combat shorts and training apparel to team kits and clubwear, with custom colors, sizing, artwork and decoration.",
    printCardTitle: "Printing & commercial services",
    printText: "DTF, sublimation, screen, offset and digital printing, packaging, textile printing and promotional graphics.",
    explore: "Explore services",
    productsLabel: "Product families",
    productsTitle: "Built for training, competition and teams",
    productsText: "An initial product catalogue. Live inventory and pricing will be enabled after production data is confirmed.",
    categories: ["Combat apparel", "Teamwear", "Fitness & training", "Custom apparel"],
    customLabel: "Made to order",
    customTitle: "Your artwork. Your production specification.",
    customText: "Share quantity, fabric, colors, size range, print method and construction details to receive a technical review and quotation.",
    steps: ["Submit specifications and artwork", "Technical review and estimate", "Approve sample and schedule", "Production, QC and delivery"],
    printLabel: "Print services",
    printTitle: "The right print process for the job",
    printServices: ["DTF & transfer printing", "Sublimation", "Screen printing", "Offset & digital", "Packaging & labels", "Textile printing", "Large format & promo", "Design & prepress"],
    note: "Service availability, in-house capability and technical specifications will be published after capacity verification.",
    footer: "Sportswear manufacturing & print services",
    contact: "Contact & quotation",
    telegram: "Telegram channel",
    location: "Primary market: Iran",
  },
} as const;

const productVisuals = [...mediaCatalog.items].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map((item) => ({
  code: item.code,
  className: "visual-combat",
  labelFa: item.nameFa,
  labelEn: item.code === "36" ? "19-piece professional kickboxing shorts" : item.code === "43" ? "Professional kickboxing set" : "Professional kickboxing shorts",
  brand: item.brand,
  image: item.localAssets?.[0]?.path ?? item.images[0],
  post: item.post,
  stockStatus: item.stockStatus,
}));

export default function Landing({ locale = "fa" }: { locale?: Locale }) {
  const t = copy[locale];
  const isFa = locale === "fa";
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main className={isFa ? "site site-fa" : "site site-en"} dir={isFa ? "rtl" : "ltr"} lang={isFa ? "fa-IR" : "en"}>
      <ImmersiveMotion />
      <div className="topline"><span>{t.eyebrow}</span><span className="topline-right">{t.location} <span className="status-dot" /> ONLINE INQUIRIES</span></div>
      <header className="header wrap">
        <Link href={isFa ? "/" : "/en"} className="brand" aria-label="Nematisport home">
          <span className="brand-symbol">N<span>•</span></span>
          <span className="brand-name">NEMATI<span>SPORT</span><small>APPAREL / PRINT</small></span>
        </Link>
        <nav className={menuOpen ? "nav nav-open" : "nav"}>
          {t.nav.map((item, i) => <Link key={item} href={["#apparel", isFa ? "/collections" : "/en/collections", "#printing", isFa ? "/studio" : "#custom", isFa ? "/portfolio" : "/en/portfolio", "#about"][i]} onClick={() => setMenuOpen(false)}>{item}</Link>)}
        </nav>
        <div className="header-actions">
          <Link className="language" href={isFa ? "/en" : "/"}>{isFa ? "EN" : "FA"} <span>↗</span></Link>
          <a className="button button-dark button-small" href="https://t.me/nemati_sport" target="_blank" rel="noreferrer">{t.wholesale}<ArrowUpLeft size={15} /></a>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"}>{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </header>

      <section className="hero wrap" data-reveal>
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" />{t.heroTag}</div>
          <h1>{t.heroTitle.split("\n").map((line, i) => <span key={line}>{line}{i === 0 && <br />}</span>)}</h1>
          <p>{t.heroText}</p>
          <div className="hero-actions">
            <Link className="button button-lime" href={isFa ? "/store" : "/en/store"}>{t.ctaPrimary}<ArrowLeft size={17} /></Link>
            <Link className="button button-outline" href={isFa ? "/studio" : "#custom"}>{t.ctaSecondary}<ArrowDownLeft size={16} /></Link>
          </div>
          <div className="hero-meta"><span><i /> {isFa ? "پاسخ‌گویی به سفارش‌های سازمانی" : "B2B & custom enquiries"}</span><span>{isFa ? "ایران / سفارش آنلاین" : "Iran / Online orders"}</span></div>
        </div>
        <div className="hero-art" aria-label="Nematisport sportswear and print visual presentation">
          <WebGLFabricScene />
          <div className="hero-image-stack" aria-hidden="true">{mediaCatalog.items.slice(0, 3).map((item, index) => <div className={`hero-image hero-image-${index + 1}`} key={item.code} style={{ backgroundImage: `url("${item.localAssets?.[0]?.path ?? item.images[0]}")` }} />)}</div>
          <div className="art-grid" />
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-number">N°01</div>
          <div className="art-slab slab-back" /><div className="art-slab slab-front"><span>NS</span></div>
          <div className="art-stamp">DESIGNED<br />TO MOVE</div>
          <div className="art-caption"><span>PERFORMANCE / 01</span><span>APPAREL × PRINT / NEMATISPORT</span></div>
          <div className="hero-art-label"><span>01—03</span><strong>BUILT TO PERFORM</strong></div>
        </div>
      </section>

      <section className="stats wrap" data-reveal>
        {t.stats.map(([value, label]) => <div className="stat" key={label}><strong>{value}</strong><span>{label}</span></div>)}
        <div className="stats-aside">{isFa ? "کیفیت ساخت، دقت چاپ، تعهد در تحویل." : "Built with precision. Printed with intent."}</div>
      </section>

      <section className="capabilities section-pad" id="about" data-reveal>
        <div className="wrap">
          <div className="section-head"><div><div className="eyebrow"><span className="eyebrow-line" />{t.sectionLabel}</div><h2>{t.sectionTitle}</h2></div><p>{t.sectionText}</p></div>
          <div className="capability-grid">
            <article className="capability-card capability-apparel" id="apparel">
              <div className="card-index">01 / APPAREL</div><div className="capability-icon"><Shirt size={25} /></div>
              <h3>{t.apparelTitle}</h3><p>{t.apparelText}</p>
              <a href="#products" className="text-link">{t.explore}<ChevronLeft size={16} /></a>
              <div className="capability-graphic"><span>NS</span><i>PERFORMANCE<br />SYSTEM</i></div>
            </article>
            <article className="capability-card capability-print" id="printing">
              <div className="card-index">02 / PRINT</div><div className="capability-icon"><Printer size={25} /></div>
              <h3>{t.printCardTitle}</h3><p>{t.printText}</p>
              <a href="#print-services" className="text-link">{t.explore}<ChevronLeft size={16} /></a>
              <div className="print-bars"><i /><i /><i /><i /><i /></div>
            </article>
          </div>
        </div>
      </section>

      <section className="products section-pad" id="products" data-reveal>
        <div className="wrap">
          <div className="section-head"><div><div className="eyebrow"><span className="eyebrow-line" />{t.productsLabel}</div><h2>{t.productsTitle}</h2></div><p>{t.productsText}</p></div>
          <div className="product-grid">
            {productVisuals.map((product, i) => <article className="product-card" key={product.code}>
              <Link href={isFa ? `/products/${product.code}` : `/en/products/${product.code}`} className={`product-visual product-photo ${product.className}`} aria-label={isFa ? `مشاهده محصول ${product.labelFa}` : `Explore product ${product.code}`}>
                <Image src={product.image} alt={isFa ? product.labelFa : product.labelEn} fill sizes="(max-width: 680px) 50vw, (max-width: 1100px) 25vw, 300px" unoptimized={!product.image.startsWith("/")} />
                <span className="product-code">NEMATI / #{product.code}</span>
                <span className="product-brand">{product.brand}</span>
                <span className="product-number">0{i + 1}</span>
              </Link>
              <div className="product-info">
                <div><h3>{isFa ? product.labelFa : product.labelEn}</h3><span>{isFa ? product.brand : product.brand}</span></div>
                <span className={product.stockStatus === "out_of_stock" ? "stock-label stock-out" : "stock-label"}>{isFa ? (product.stockStatus === "out_of_stock" ? "ناموجود" : "استعلام موجودی") : (product.stockStatus === "out_of_stock" ? "Out of stock" : "Check availability")}</span>
                <a href={product.post} target="_blank" rel="noreferrer" aria-label={isFa ? "مشاهده پست اصلی تلگرام" : "View original Telegram post"}><ArrowUpLeft size={17} /></a>
              </div>
            </article>)}
          </div>
        </div>
      </section>

      <section className="custom section-pad" id="custom" data-reveal>
        <div className="wrap custom-layout">
          <div className="custom-copy"><div className="eyebrow"><span className="eyebrow-line" />{t.customLabel}</div><h2>{t.customTitle}</h2><p>{t.customText}</p><a className="button button-lime" href="https://t.me/nemati_sport" target="_blank" rel="noreferrer">{t.ctaSecondary}<ArrowLeft size={17} /></a></div>
          <div className="process-list">{t.steps.map((step, i) => <div className="process-step" key={step}><span>0{i + 1}</span><strong>{step}</strong><Check size={17} /></div>)}</div>
          <OrderInquiryForm locale={locale} initialType="apparel_custom" />
        </div>
      </section>

      <section className="print-services section-pad" id="print-services" data-reveal>
        <div className="wrap">
          <div className="section-head"><div><div className="eyebrow"><span className="eyebrow-line" />{t.printLabel}</div><h2>{t.printTitle}</h2></div><Printer className="section-icon" size={35} /></div>
          <div className="service-grid">{t.printServices.map((service, i) => <div className="service-item" key={service}><span>0{i + 1}</span><strong>{service}</strong><ArrowUpLeft size={16} /></div>)}</div>
          <p className="capability-note"><Sparkles size={15} />{t.note}</p>
        </div>
      </section>

      <section className="contact-band" data-reveal>
        <div className="wrap contact-inner"><div><span className="eyebrow">{t.contact}</span><h2>{isFa ? "برای شروع، درباره سفارش‌تان صحبت کنیم." : "Let's discuss what you need."}</h2></div><a className="button button-lime" href="https://t.me/nemati_sport" target="_blank" rel="noreferrer">{t.telegram}<ArrowUpLeft size={17} /></a></div>
      </section>

      <footer className="footer wrap">
        <Link href={isFa ? "/" : "/en"} className="brand"><span className="brand-symbol">N<span>•</span></span><span className="brand-name">NEMATI<span>SPORT</span><small>APPAREL / PRINT</small></span></Link>
        <p>{t.footer} · © 2026 Nematisport</p>
        <Link href={isFa ? "/portfolio" : "/en/portfolio"}>{isFa ? "نمونه‌کارها" : "Portfolio"}</Link>
        <a href="https://t.me/nemati_sport" target="_blank" rel="noreferrer" aria-label="Telegram channel — @nemati_sport">{isFa ? "تلگرام: @nemati_sport" : "Telegram: @nemati_sport"}</a>
        <a href="tel:02634090698">{isFa ? "تماس: 02634090698" : "Call: +98 26 3409 0698"}</a>
      </footer>
    </main>
  );
}