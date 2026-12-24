import type { Metadata } from "next";
import StudioClient from "@/components/studio/studio-client";
import "./studio.css";

export const metadata: Metadata = {
  title: "استودیو هوشمند",
  description: "محیط هوش مصنوعی نعمتی‌اسپرت برای فروش، محصول، تولید، چاپ و بازاریابی.",
  robots: { index: false, follow: false },
};

export default function StudioPage() {
  return <StudioClient locale="fa" />;
}
