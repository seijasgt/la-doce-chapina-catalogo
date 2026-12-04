"use client";

import { useCart } from "@/lib/cart";

export default function CartButton() {
  const { count, open, ready } = useCart();
  return (
    <button
      type="button"
      onClick={open}
      className="relative inline-flex items-center justify-center w-10 h-10 rounded-full hover:bg-white/10 transition-colors"
      aria-label={`Ver carrito${count ? ` (${count})` : ""}`}
    >
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
        <path d="M6 7h12l-1 13H7L6 7z" strokeLinejoin="round" />
        <path d="M9 7V6a3 3 0 0 1 6 0v1" strokeLinecap="round" />
      </svg>
      {ready && count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[1.25rem] h-5 px-1 rounded-full bg-dorado text-azul-oscuro text-[11px] font-bold flex items-center justify-center">
          {count}
        </span>
      )}
    </button>
  );
}
