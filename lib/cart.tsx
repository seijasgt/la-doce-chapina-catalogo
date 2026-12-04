"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/** Una línea del carrito: una camisa en una talla */
export type CartItem = {
  productId: number;
  size: string;
  name: string;
  team: string | null;
  sku: string | null;
  price: number;
  image: string | null;
  qty: number;
  /** Unidades disponibles de esa talla cuando se agregó (tope de cantidad) */
  max: number;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (productId: number, size: string, qty: number) => void;
  remove: (productId: number, size: string) => void;
  clear: () => void;
  /** Ajusta los topes con el stock real (ej. al entrar al checkout) */
  syncStock: (stock: Map<string, number>) => void;
};

const STORAGE_KEY = "l12-carrito";
const CartContext = createContext<CartContextValue | null>(null);
export const itemKey = (productId: number, size: string) => `${productId}|${size}`;

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [isOpen, setOpen] = useState(false);

  // El carrito se guarda en el navegador, así no se pierde al recargar o volver otro día
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, ready]);

  // Si el carrito cambia en otra pestaña, se refleja aquí
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      try {
        setItems(e.newValue ? JSON.parse(e.newValue) : []);
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    setItems((prev) => {
      const k = itemKey(item.productId, item.size);
      const found = prev.find((i) => itemKey(i.productId, i.size) === k);
      if (found) {
        return prev.map((i) =>
          itemKey(i.productId, i.size) === k ? { ...i, ...item, qty: Math.min(i.qty + qty, item.max) } : i
        );
      }
      return [...prev, { ...item, qty: Math.min(qty, item.max) }];
    });
    setOpen(true);
  }, []);

  const setQty = useCallback((productId: number, size: string, qty: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.size === size ? { ...i, qty: Math.max(1, Math.min(qty, i.max)) } : i
      )
    );
  }, []);

  const remove = useCallback((productId: number, size: string) => {
    setItems((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const syncStock = useCallback((stock: Map<string, number>) => {
    setItems((prev) =>
      prev.map((i) => {
        const max = stock.get(itemKey(i.productId, i.size)) ?? 0;
        return { ...i, max, qty: max > 0 ? Math.min(i.qty, max) : i.qty };
      })
    );
  }, []);

  // Bloquea el scroll del fondo con el carrito abierto
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((a, i) => a + i.qty, 0),
      subtotal: items.reduce((a, i) => a + i.qty * i.price, 0),
      ready,
      isOpen,
      open: () => setOpen(true),
      close: () => setOpen(false),
      add,
      setQty,
      remove,
      clear,
      syncStock,
    }),
    [items, ready, isOpen, add, setQty, remove, clear, syncStock]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de <CartProvider>");
  return ctx;
}
