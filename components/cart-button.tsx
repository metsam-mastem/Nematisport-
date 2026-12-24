"use client";

import { usePathname } from "next/navigation";
import { useCart } from "./cart-provider";

export default function CartButton() {
  const { itemCount, openCart } = useCart();
  const isEnglish = usePathname().startsWith("/en");
  return (
    <button type="button" className="cart-fab" onClick={openCart}
      aria-label={isEnglish ? "Shopping cart (" + itemCount + ")" : "سبد خرید (" + itemCount + ")"}>
      <span aria-hidden>🛒</span>
      <span>{isEnglish ? "Cart" : "سبد خرید"}</span>
      {itemCount > 0 && <span className="cart-fab-badge">{itemCount > 99 ? "99+" : itemCount}</span>}
    </button>
  );
}
