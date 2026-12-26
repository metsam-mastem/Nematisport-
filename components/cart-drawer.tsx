"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCart } from "./cart-provider";

function money(value: number, english: boolean) {
  return new Intl.NumberFormat(english ? "en-US" : "fa-IR").format(value);
}

export default function CartDrawer() {
  const { items, itemCount, subtotalToman, updateQuantity, removeItem, isOpen, closeCart } = useCart();
  const english = usePathname().startsWith("/en");
  if (!isOpen) return null;
  return (
    <div className="cart-overlay" role="dialog" aria-modal="true" aria-label={english ? "Shopping cart" : "سبد خرید"}>
      <button type="button" className="cart-backdrop" onClick={closeCart} aria-label={english ? "Close" : "بستن"} />
      <aside className="cart-drawer" dir={english ? "ltr" : "rtl"}>
        <header className="cart-header">
          <div><p className="cart-eyebrow">NEMATISPORT · CART</p><h2>{english ? "Cart" : "سبد خرید"} ({itemCount})</h2></div>
          <button type="button" className="cart-close" onClick={closeCart}>{english ? "Close" : "بستن"}</button>
        </header>
        {items.length === 0 ? (
          <div className="cart-empty"><p>{english ? "Your cart is empty." : "سبد خرید خالی است."}</p><button type="button" className="button button-dark" onClick={closeCart}>{english ? "Continue shopping" : "ادامه خرید"}</button></div>
        ) : <>
          <ul className="cart-list">
            {items.map((item) => <li key={item.variantId} className="cart-item">
              {item.image ? <Image src={item.image} alt="" className="cart-item-image" width={64} height={64} unoptimized /> : <div className="cart-item-image cart-item-placeholder" />}
              <div className="cart-item-body">
                <strong>{english ? item.nameEn || item.nameFa : item.nameFa}</strong>
                <span className="cart-item-meta">{[item.size, item.color, item.productCode].filter(Boolean).join(" · ")}</span>
                <span className="cart-item-price">{money(item.unitPriceToman, english)} {english ? "Toman" : "تومان"}</span>
                <div className="cart-item-actions">
                  <label><span className="sr-only">{english ? "Quantity" : "تعداد"}</span>
                    <input type="number" min={1} max={1000} value={item.quantity}
                      onChange={(event) => updateQuantity(item.variantId, Number(event.target.value))} />
                  </label>
                  <button type="button" onClick={() => removeItem(item.variantId)}>{english ? "Remove" : "حذف"}</button>
                </div>
              </div>
            </li>)}
          </ul>
          <footer className="cart-footer">
            <div className="cart-subtotal"><span>{english ? "Indicative subtotal" : "جمع موقت"}</span><strong>{money(subtotalToman, english)} {english ? "Toman" : "تومان"}</strong></div>
            <p className="cart-note">{english ? "The server recalculates final prices and stock during checkout. This browser subtotal is not authoritative." : "قیمت نهایی و موجودی هنگام ثبت سفارش در سرور محاسبه می‌شود؛ جمع مرورگر قطعی نیست."}</p>
            <Link href={english ? "/en/checkout" : "/checkout"} className="button button-lime cart-checkout-btn" onClick={closeCart}>{english ? "Continue to checkout" : "ادامه به تسویه حساب"}</Link>
          </footer>
        </>}
      </aside>
    </div>
  );
}
