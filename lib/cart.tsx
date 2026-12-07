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
  /** "pedido" = catálogo bajo pedido (sin stock, se trae para el cliente). Sin valor = en stock. */
  kind?: "stock" | "pedido";
  /** Personalización (solo bajo pedido) */
  custom?: CartCustom;
  /** Link de la página del producto (si no es la de stock) */
  href?: string;
};

export type CartCustom = {
  mangaLarga?: boolean;
  dorsalName?: string;
  dorsalNumber?: string;
  patches?: string[];
};

/** Texto corto de la personalización, ej. "Dorsal: MESSI 10 · Parches: Champions League" */
export function customLabel(c?: CartCustom): string {
  if (!c) return "";
  const parts: string[] = [];
  if (c.mangaLarga) parts.push("Manga larga");
  const dorsal = [c.dorsalName?.trim().toUpperCase(), c.dorsalNumber?.trim()].filter(Boolean).join(" ");
  if (dorsal) parts.push(`Dorsal: ${dorsal}`);
  if (c.patches?.length) parts.push(`Parches: ${c.patches.join(", ")}`);
  return parts.join(" · ");
}

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  /** Ajusta los topes con el stock real (ej. al entrar al checkout) */
  syncStock: (stock: Map<string, number>) => void;
};

const STORAGE_KEY = "l12-carrito";
const CartContext = createContext<CartContextValue | null>(null);
export const itemKey = (productId: number, size: string) => `${productId}|${size}`;
/** Identifica una línea del carrito: misma camisa y talla, pero distinta personalización = otra línea */
export const lineKey = (i: Pick<CartItem, "productId" | "size" | "kind" | "custom">) =>
  i.kind === "pedido" ? `p${i.productId}|${i.size}|${customLabel(i.custom)}` : itemKey(i.productId, i.size);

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
      const k = lineKey(item);
      const found = prev.find((i) => lineKey(i) === k);
      if (found) {
        return prev.map((i) => (lineKey(i) === k ? { ...i, ...item, qty: Math.min(i.qty + qty, item.max) } : i));
      }
      return [...prev, { ...item, qty: Math.min(qty, item.max) }];
    });
    setOpen(true);
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setItems((prev) => prev.map((i) => (lineKey(i) === key ? { ...i, qty: Math.max(1, Math.min(qty, i.max)) } : i)));
  }, []);

  const remove = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => lineKey(i) !== key));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const syncStock = useCallback((stock: Map<string, number>) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.kind === "pedido") return i; // bajo pedido no depende del stock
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
