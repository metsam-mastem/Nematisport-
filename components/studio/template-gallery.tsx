"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Check, Layers3, Search, Sparkles } from "lucide-react";

type TemplateCategory = "apparel" | "print" | "motion";
type TemplatePreset = {
  id: string;
  category: TemplateCategory;
  title: string;
  subtitle: string;
  description: string;
  ratio: string;
  workflow: string[];
  preview: string;
};

const HighPolyFabricMesh = dynamic(() => import("@/components/high-poly-fabric-mesh"), { ssr: false, loading: () => null });

const presets: TemplatePreset[] = [
  {
    id: "apparel-editorial",
    category: "apparel",
    title: "معرفی پوشاک ادیتوریال",
    subtitle: "APPAREL / EDITORIAL",
    description: "قالب معرفی محصول با فضای خالی کنترل‌شده، تصویر بزرگ و مشخصات فنی قابل خواندن.",
    ratio: "4:5",
    workflow: ["انتخاب تصویر محصول", "ثبت مشخصات و سایزبندی", "تنظیم تیتر و رنگ", "خروجی برای وب و شبکه اجتماعی"],
    preview: "apparel",
  },
  {
    id: "sticker-sheet",
    category: "print",
    title: "شیت استیکر و برش",
    subtitle: "PRINT / STICKER SHEET",
    description: "چیدمان چند استیکر روی شیت، حاشیه برش و ناحیه امن برای آماده‌سازی چاپ.",
    ratio: "1:1",
    workflow: ["انتخاب فرم استیکر", "تنظیم فاصله و حاشیه برش", "بررسی ناحیه امن", "آماده‌سازی فایل چاپ"],
    preview: "sticker",
  },
  {
    id: "garment-print",
    category: "print",
    title: "پیش‌نمایش چاپ روی تیشرت",
    subtitle: "GARMENT / PRINT",
    description: "نمایش محل چاپ روی لباس با کنترل مقیاس، موقعیت طرح و ترکیب رنگ.",
    ratio: "4:5",
    workflow: ["انتخاب نمای لباس", "بارگذاری طرح", "تنظیم موقعیت و مقیاس", "تأیید پیش‌نمایش"],
    preview: "shirt",
  },
  {
    id: "product-mesh",
    category: "motion",
    title: "نمایش سه‌بعدی محصول",
    subtitle: "3D / PRODUCT VIEW",
    description: "قالب ارائه محصول با ناحیه نمایش مش، اطلاعات محصول و کنترل حرکت تدریجی.",
    ratio: "16:9",
    workflow: ["انتخاب مدل سه‌بعدی", "بررسی تعداد چندضلعی‌ها", "تنظیم نور و متریال", "بهینه‌سازی برای موبایل"],
    preview: "mesh",
  },
];

const filters = [
  { id: "all", label: "همه قالب‌ها" },
  { id: "apparel", label: "پوشاک" },
  { id: "print", label: "چاپ" },
  { id: "motion", label: "سه‌بعدی و حرکت" },
] as const;

export default function VisualTemplateGallery() {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(presets[0].id);

  const visiblePresets = useMemo(() => presets.filter((preset) => {
    const matchesCategory = filter === "all" || preset.category === filter;
    const matchesQuery = `${preset.title} ${preset.subtitle} ${preset.description}`.toLocaleLowerCase("fa").includes(query.trim().toLocaleLowerCase("fa"));
    return matchesCategory && matchesQuery;
  }), [filter, query]);

  const selected = presets.find((preset) => preset.id === selectedId) ?? presets[0];

  return (
    <main className="ns-template-page" dir="rtl" lang="fa-IR">
      <header className="ns-template-header">
        <Link className="ns-template-brand" href="/">NEMATI<span>SPORT</span></Link>
        <span className="ns-template-context"><Layers3 size={15} /> استودیوی قالب‌های بصری</span>
      </header>

      <section className="ns-template-intro">
        <div>
          <div className="ns-template-kicker"><Sparkles size={14} /> VISUAL WORKSPACE / TEMPLATE LIBRARY</div>
          <h1>قالب را انتخاب کن؛ مسیر طراحی را سریع‌تر شروع کن.</h1>
          <p>الگوهای آماده برای معرفی پوشاک، طراحی چاپ، استیکر و ارائه سه‌بعدی محصول. این بخش فعلاً لایه انتخاب و پیش‌نمایش است؛ تولید فایل و اتصال به موتورهای خارجی در این نسخه فعال نیست.</p>
        </div>
        <div className="ns-template-counter"><strong>0{presets.length}</strong><span>قالب قابل انتخاب</span></div>
      </section>

      <section className="ns-template-workspace">
        <div className="ns-template-library">
          <div className="ns-template-toolbar">
            <label className="ns-template-search">
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جست‌وجوی قالب..." aria-label="جست‌وجوی قالب" />
            </label>
            <div className="ns-template-filters" role="group" aria-label="فیلتر دسته‌بندی قالب‌ها">
              {filters.map((item) => (
                <button key={item.id} type="button" className={filter === item.id ? "is-active" : ""} onClick={() => setFilter(item.id)}>{item.label}</button>
              ))}
            </div>
          </div>

          <div className="ns-template-grid">
            {visiblePresets.map((preset, index) => (
              <button key={preset.id} type="button" className={selectedId === preset.id ? "ns-template-card is-selected" : "ns-template-card"} onClick={() => setSelectedId(preset.id)} aria-pressed={selectedId === preset.id}>
                <span className={`ns-template-preview ns-preview-${preset.preview}`} aria-hidden="true">
                  <span className="ns-preview-mark">{preset.preview === "mesh" ? "3D" : preset.preview === "sticker" ? "CUT" : "NS"}</span>
                  <span className="ns-preview-shape ns-preview-shape-a" />
                  <span className="ns-preview-shape ns-preview-shape-b" />
                  <span className="ns-preview-shape ns-preview-shape-c" />
                  <span className="ns-preview-meta">{preset.ratio} / 0{index + 1}</span>
                </span>
                <span className="ns-template-card-copy">
                  <span className="ns-template-card-top"><small>{preset.subtitle}</small>{selectedId === preset.id && <Check size={16} />}</span>
                  <strong>{preset.title}</strong>
                  <span>{preset.description}</span>
                </span>
              </button>
            ))}
            {visiblePresets.length === 0 && <p className="ns-template-empty">قالبی با این مشخصات پیدا نشد.</p>}
          </div>
        </div>

        <aside className="ns-template-inspector" aria-live="polite">
          <div className="ns-inspector-heading"><span>PREVIEW / 01</span><span className="ns-inspector-status">قالب انتخاب‌شده</span></div>
          <div className={`ns-inspector-art ns-preview-${selected.preview}`}>
            <span className="ns-inspector-art-label">{selected.subtitle}</span>
            {selected.preview === "mesh" && <HighPolyFabricMesh />}
            <span className="ns-inspector-art-shape ns-inspector-shape-a" />
            <span className="ns-inspector-art-shape ns-inspector-shape-b" />
            <span className="ns-inspector-art-shape ns-inspector-shape-c" />
            <span className="ns-inspector-art-foot">NEMATI / VISUAL SYSTEM</span>
          </div>
          <div className="ns-inspector-details">
            <div><small>قالب فعال</small><h2>{selected.title}</h2></div>
            <span className="ns-inspector-ratio">{selected.ratio}</span>
          </div>
          <p className="ns-inspector-description">{selected.description}</p>
          <div className="ns-inspector-workflow">
            <h3>مراحل آماده‌سازی</h3>
            {selected.workflow.map((step, index) => <div key={step}><span>0{index + 1}</span>{step}</div>)}
          </div>
          <div className="ns-template-select" role="status">قالب انتخاب شده است <Check size={16} /></div>
          <Link className="ns-template-back" href="/">بازگشت به وب‌سایت <ArrowLeft size={15} /></Link>
        </aside>
      </section>
      <footer className="ns-template-footer"><span>NEMATISPORT / VISUAL TEMPLATE SYSTEM</span><span>FA / RTL · MOBILE FIRST</span></footer>
    </main>
  );
}
