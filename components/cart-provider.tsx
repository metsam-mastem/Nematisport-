"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartItem = {
  variantId: string;
  productCode?: string;
  nameFa: string;
  nameEn?: string;
  size?: string | null;
  color?: string | null;
  /** Display-only. The SQLite checkout transaction is authoritative for price and stock. */
  unitPriceToman: number;
  quantity: number;
  image?: string;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotalToman: number;
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};
const STORAGE_KEY = "nematisport_cart_v1";
const CartContext = createContext<CartContextValue | null>(null);

function loadInitial(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is CartItem =>
      !!item &&
      typeof item.variantId === "string" &&
      typeof item.nameFa === "string" &&
      Number.isSafeInteger(item.unitPriceToman) &&
      item.unitPriceToman >= 0 &&
      Number.isInteger(item.quantity) &&
      item.quantity >= 1 &&
      item.quantity <= 1000
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setItems(loadInitial());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* storage may be unavailable */ }
  }, [items, hydrated]);

  const addItem = useCallback((incoming: Omit<CartItem, "quantity"> & { quantity?: number }) => {
    const requested = incoming.quantity ?? 1;
    const qty = Number.isFinite(requested) ? Math.max(1, Math.min(1000, Math.floor(requested))) : 1;
    setItems((previous) => {
      const existing = previous.find((item) => item.variantId === incoming.variantId);
      if (existing) return previous.map((item) => item.variantId === incoming.variantId
        ? { ...item, quantity: Math.min(1000, item.quantity + qty) } : item);
      return [...previous, { ...incoming, quantity: qty }];
    });
    setIsOpen(true);
  }, []);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    if (!Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) return;
    setItems((previous) => previous.map((item) => item.variantId === variantId
      ? { ...item, quantity } : item));
  }, []);
  const removeItem = useCallback((variantId: string) => setItems((previous) => previous.filter((item) => item.variantId !== variantId)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotalToman: items.reduce((sum, item) => sum + item.unitPriceToman * item.quantity, 0),
    addItem, updateQuantity, removeItem, clear, isOpen,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
  }), [items, addItem, updateQuantity, removeItem, clear, isOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>");
  return context;
}
