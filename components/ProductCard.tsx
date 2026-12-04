"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import type { Product } from "@/lib/types";
import { computeStatus, fmtQ, productImages, productHref, sellableSizes, LOW_STOCK } from "@/lib/utils";
import { useCart } from "@/lib/cart";
import StatusBadge from "./StatusBadge";
import { supabase } from "@/lib/supabase";

export default function ProductCard({ product }: { product: Product }) {
  const cart = useCart();
  const variants = useMemo(() => sellableSizes(product), [product]);
  const tags = [product.era, ...(product.collections ?? [])].filter(Boolean) as string[];
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const images = useMemo(() => productImages(product), [product]);
  const cover = images[0] ?? null;
  const hoverImg = images[1] ?? null; // en compu, al pasar el mouse se ve la 2a foto (normalmente el dorsal)
  const href = productHref(product);

  const overallStatus = computeStatus(product);
  const selected = variants.find((v) => v.size === selectedSize) ?? null;
  const inCart = cart.items.find((i) => i.productId === product.id && i.size === selectedSize)?.qty ?? 0;
  const full = !!selected && inCart >= selected.stock_available;

  function addToCart() {
    if (!selected || full) return;
    cart.add({
      productId: product.id,
      size: selected.size,
      name: product.name,
      team: product.team,
      sku: product.sku,
      price: product.sale_price,
      image: cover,
      max: selected.stock_available,
    });
    supabase
      .from("catalog_leads")
      .insert({ product_id: product.id, size: selected.size, type: "carrito" })
      .then(() => {}, () => {});
  }

  return (
    <article className="bg-white rounded-xl border border-azul-oscuro/10 overflow-hidden flex flex-col h-full hover:shadow-md transition-shadow">
      <Link
        href={href}
        className="group relative aspect-square bg-crema flex items-center justify-center overflow-hidden w-full"
        aria-label={`Ver ${product.name}`}
      >
        {cover ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
            {hoverImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hoverImg}
                alt=""
                aria-hidden
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-300 [@media(hover:hover)]:group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <span className="text-6xl" aria-hidden>
            {product.img || "⚽"}
          </span>
        )}
        <div className="absolute top-2.5 left-2.5">
          <StatusBadge status={overallStatus} />
        </div>
        {product.on_sale && (
          <div className="absolute top-2.5 right-2.5 bg-dorado text-azul-oscuro text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full shadow-sm">
            🔥 Oferta
          </div>
        )}
        {images.length > 1 && (
          <div className="absolute bottom-2 right-2 bg-black/55 text-white rounded-full px-2 py-1 flex items-center gap-1 text-[11px] font-bold leading-none">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden>
              <path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
            </svg>
            {images.length}
          </div>
        )}
      </Link>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div>
          {product.team && (
            <p className="text-[10px] uppercase tracking-[0.12em] text-azul font-bold mb-0.5">{product.team}</p>
          )}
          <h3 className="font-display text-lg leading-tight text-azul-oscuro">
            <Link href={href} className="hover:text-azul transition-colors">
              {product.name}
            </Link>
          </h3>
          {tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {tags.map((t) => (
                <span
                  key={t}
                  className="text-[10px] font-bold uppercase tracking-wide text-azul-oscuro/60 bg-crema border border-azul-oscuro/10 rounded px-1.5 py-0.5"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        <p className="font-display text-xl text-azul-oscuro">{fmtQ(product.sale_price)}</p>

        {/* Selector de talla */}
        <div>
          <p className="text-[10px] uppercase tracking-wide text-azul-oscuro/50 mb-1.5">Tallas</p>
          <div className="flex gap-1.5 flex-wrap">
            {variants.length === 0 && <span className="text-xs text-azul-oscuro/40">Agotado</span>}
            {variants.map((v) => {
              const active = selectedSize === v.size;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedSize(active ? null : v.size)}
                  title={v.stock_available <= LOW_STOCK ? `Últimas ${v.stock_available} unidades` : "Disponible"}
                  aria-pressed={active}
                  className={`relative min-w-[2.25rem] h-9 px-2 rounded-md text-xs font-bold border transition-colors ${
                    active
                      ? "bg-azul-oscuro text-white border-azul-oscuro"
                      : "border-azul-oscuro/20 text-azul-oscuro hover:border-azul"
                  }`}
                >
                  {v.size}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-auto pt-1 space-y-2">
          <button
            type="button"
            onClick={addToCart}
            disabled={!selected || full}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md bg-dorado hover:bg-azul-oscuro hover:text-white text-azul-oscuro text-sm font-bold transition-colors disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            {variants.length === 0
              ? "Agotado"
              : !selected
              ? "Selecciona una talla"
              : full
              ? "Ya está en tu carrito"
              : "Agregar al carrito"}
          </button>
          <Link
            href={href}
            className="block text-center text-[11px] font-bold uppercase tracking-wide text-azul-oscuro/60 hover:text-azul"
          >
            Ver detalles y tallas →
          </Link>
        </div>
      </div>
    </article>
  );
}
