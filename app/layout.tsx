import type { Metadata } from "next";
import "@fontsource-variable/vazirmatn";
import "@fontsource-variable/estedad";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "../styles/design-tokens.css";
import "./globals.css";
import "../styles/ui-primitives.css";
import PwaRegister from "@/components/pwa-register";
import { CartProvider } from "@/components/cart-provider";
import CartDrawer from "@/components/cart-drawer";
import CartButton from "@/components/cart-button";

export const metadata: Metadata = {
  title: { default: "نعمتی اسپرت | تولید پوشاک ورزشی و خدمات چاپ", template: "%s | Nematisport" },
  description: "تولید پوشاک ورزشی و رزمی، سفارش عمده و اختصاصی، خدمات چاپ لباس و چاپ تجاری.",
  applicationName: "Nematisport",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Nematisport" },
  openGraph: { title: "Nematisport — Apparel & Print", description: "پوشاک ورزشی، تولید سفارشی و خدمات چاپ", locale: "fa_IR", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa-IR" dir="rtl">
      <body>
        <PwaRegister />
        <CartProvider>
          {children}
          <CartDrawer />
          <CartButton />
        </CartProvider>
      </body>
    </html>
  );
}
