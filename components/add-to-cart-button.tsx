"use client";

import { useCart } from "./cart-provider";

type Props = {
  variantId: string;
  nameFa: string;
  nameEn?: string;
  unitPriceToman: number;
  size?: string | null;
  color?: string | null;
  productCode?: string;
  image?: string;
  locale?: "fa" | "en";
};

export default function AddToCartButton(props: Props) {
  const { addItem } = useCart();
  const english = props.locale === "en";
  const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(props.variantId);
  if (!validId) return <button type="button" className="button button-outline" disabled>{english ? "Unavailable" : "غیرفعال"}</button>;
  return <button type="button" className="button button-lime" onClick={() => addItem({
    variantId: props.variantId, nameFa: props.nameFa, nameEn: props.nameEn,
    unitPriceToman: props.unitPriceToman, size: props.size, color: props.color,
    productCode: props.productCode, image: props.image, quantity: 1,
  })}>{english ? "Add to cart" : "افزودن به سبد"}</button>;
}
