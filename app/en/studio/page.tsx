import type { Metadata } from "next";
import StudioClient from "@/components/studio/studio-client";
import "../../studio/studio.css";

export const metadata: Metadata = {
  title: "AI Studio",
  description: "Nematisport AI workspace for sales, products, production, print and marketing.",
  robots: { index: false, follow: false },
};

export default function EnglishStudioPage() {
  return <StudioClient locale="en" />;
}
