import type { Metadata } from "next";
import "@fontsource-variable/vazirmatn";
import "@fontsource-variable/estedad";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "نعمتی اسپرت | تولید پوشاک ورزشی و خدمات چاپ",
    template: "%s | Nematisport",
  },
  description:
    "تولید پوشاک ورزشی و رزمی، سفارش عمده و اختصاصی، خدمات چاپ لباس و چاپ تجاری.",
  applicationName: "Nematisport",
  metadataBase: new URL("https://nematisport-platform.vercel.app"),
  openGraph: {
    title: "Nematisport — Apparel & Print",
    description: "پوشاک ورزشی، تولید سفارشی و خدمات چاپ",
    locale: "fa_IR",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa-IR" dir="rtl">
      <body>{children}</body>
    </html>
  );
}