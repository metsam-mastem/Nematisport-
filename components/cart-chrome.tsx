"use client";

import { usePathname } from "next/navigation";
import CartDrawer from "@/components/cart-drawer";
import CartButton from "@/components/cart-button";
import { shouldShowCartChrome } from "@/lib/route-surfaces.mjs";

/** Keep shared cart UI out of identity, account and operational workspaces. */
export default function CartChrome() {
  const pathname = usePathname() ?? "/";
  if (!shouldShowCartChrome(pathname)) return null;
  return (
    <>
      <CartDrawer />
      <CartButton />
    </>
  );
}
