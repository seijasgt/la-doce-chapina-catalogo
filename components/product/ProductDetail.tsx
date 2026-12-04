"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/lib/cart";
import { chartsFor } from "@/lib/sizeChart";
import { whatsAppLink } from "@/lib/site";
import { computeStatus, fmtQ, onlyInStock, productImages, sellableSizes, LOW_STOCK } from "@/lib/utils";
import StatusBadge from "@/components/StatusBadge";
import ImageLightbox from "@/components/ImageLightbox";
import ProductRail from "@/components/landing/ProductRail";
import QtyStepper from "@/components/cart/QtyStepper";
import SizeChartTable from "./SizeChartTable";
import DeliveryNote from "@/components/cart/DeliveryNote";

export default function ProductDetail({ initial, related }: { initial: Product; related: Product[] }) {
  const [product, setProduct] = useState(initial);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [added, setAdded] = useState(false);
  const cart = useCart();

  // Stock fresco al abrir la página y en vivo mientras está abierta
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const { data } = await supabase
        .from("products")
        .select("*, product_sizes(*)")
        .eq("id", initial.id)
        .maybeSingle();
      if (!alive || !data) return;
      const [p] = onlyInStock([data as unknown as Product]);
      setProduct(p ?? { ...(data as unknown as Product), product_sizes: [] });
    };
    refresh();
    const channel = supabase
      .channel(`producto-${initial.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "product_sizes", filter: `product_id=eq.${initial.id}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "products", filter: `id=eq.${initial.id}` }, refresh)
      .subscribe();
    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
  }, [initial.id]);

  const images = useMemo(() => productImages(product), [product]);
  const variants = useMemo(() => sellableSizes(product), [product]);
  const charts = useMemo(() => chartsFor(product), [product]);
  const status = computeStatus(product);
  const soldOut = variants.length === 0 || product.active === false;
  const selected = variants.find((v) => v.size === size) ?? null;
  const inCart = cart.items.find((i) => i.productId === product.id && i.size === size)?.qty ?? 0;
  const maxQty = selected ? Math.max(0, selected.stock_available - inCart) : 1;
  const tags = [product.era, ...(product.collections ?? [])].filter(Boolean) as string[];

  // Si la talla elegida se agota mientras está abierta la página, se deselecciona
  useEffect(() => {
    if (size && !selected) setSize(null);
  }, [size, selected]);
  useEffect(() => {
    setQty((q) => Math.max(1, Math.min(q, maxQty || 1)));
  }, [maxQty]);

  function addToCart() {
    if (!selected) {
      setSizeError(true);
      return;
    }
    if (maxQty <= 0) return;
    cart.add(
      {
        productId: product.id,
        size: selected.size,
        name: product.name,
        team: product.team,
        sku: product.sku,
        price: product.sale_price,
        image: images[0] ?? null,
        max: selected.stock_available,
      },
      qty
    );
    setAdded(true);
    setQty(1);
    supabase
      .from("catalog_leads")
      .insert({ product_id: product.id, size: selected.size, type: "carrito" })
      .then(() => {}, () => {});
  }

  const waLink = whatsAppLink(
    `Hola, vi en la página de La Doce Chapina la camisa ${product.name}${size ? ` en talla ${size}` : ""}. Tengo una consulta.`
  );

  const description =
    product.description?.trim() ||
    `Camisa ${product.name}${product.team ? ` de ${product.team}` : ""}. Disponible en stock en Guatemala, lista para enviarse a todo el país.`;

  const details: [string, string][] = [
    ["Equipo", product.team ?? ""],
    ["Tipo", product.team_type ?? ""],
    ["Época", product.era ?? ""],
    ["Colección", (product.collections ?? []).join(", ")],
    ["Código", product.sku ?? ""],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <>
      <div className="max-w-6xl mx-auto px-4 pt-5 pb-10">
        <nav className="text-xs text-azul-oscuro/60 mb-4 flex items-center gap-1.5 flex-wrap" aria-label="Ruta">
          <Link href="/" className="hover:text-azul">Inicio</Link>
          <span>/</span>
          <Link href="/catalogo" className="hover:text-azul">En stock</Link>
          {product.team && (
            <>
              <span>/</span>
              <Link href={`/catalogo?equipo=${encodeURIComponent(product.team)}`} className="hover:text-azul">
                {product.team}
              </Link>
            </>
          )}
        </nav>

        <div className="grid md:grid-cols-2 gap-6 md:gap-10 items-start">
          {/* ── Fotos ── */}
          <div className="md:sticky md:top-20">
            <button
              type="button"
              onClick={() => images.length && setLightbox(true)}
              className="relative w-full aspect-square bg-white rounded-2xl border border-azul-oscuro/10 overflow-hidden flex items-center justify-center cursor-zoom-in"
              aria-label="Ver foto en grande"
            >
              {images.length ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={images[photo]} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-8xl">{product.img || "⚽"}</span>
              )}
              <div className="absolute top-3 left-3">
                <StatusBadge status={status} />
              </div>
              {product.on_sale && (
                <div className="absolute top-3 right-3 bg-dorado text-azul-oscuro text-[11px] font-bold uppercase tracking-wide px-3 py-1 rounded-full shadow-sm">
                  🔥 Oferta
                </div>
              )}
            </button>
            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setPhoto(i)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-lg overflow-hidden border-2 ${
                      i === photo ? "border-dorado" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                    aria-label={`Foto ${i + 1}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Información y compra ── */}
          <div>
            {product.team && (
              <p className="text-[11px] uppercase tracking-[0.16em] text-azul font-bold">{product.team}</p>
            )}
            <h1 className="font-display text-3xl sm:text-4xl uppercase leading-tight text-azul-oscuro mt-1">
              {product.name}
            </h1>
            {tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="text-[10px] font-bold uppercase tracking-wide text-azul-oscuro/60 bg-white border border-azul-oscuro/10 rounded px-2 py-0.5"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
            <p className="font-display text-3xl text-azul-oscuro mt-4">{fmtQ(product.sale_price)}</p>

            {/* Tallas */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-azul-oscuro">
                  Talla{size && <span className="text-azul-oscuro/60 normal-case tracking-normal font-normal">: {size}</span>}
                </p>
                <a href="#tabla-de-tallas" className="text-xs font-bold text-azul underline underline-offset-2">
                  ¿Cuál es mi talla?
                </a>
              </div>
              {soldOut ? (
                <p className="text-sm text-azul-oscuro/60">Esta camisa está agotada por ahora.</p>
              ) : (
                <div className="flex gap-2 flex-wrap">
                  {variants.map((v) => {
                    const active = size === v.size;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSize(active ? null : v.size);
                          setSizeError(false);
                          setAdded(false);
                        }}
                        className={`min-w-[3rem] h-11 px-3 rounded-md text-sm font-bold border-2 transition-colors ${
                          active
                            ? "bg-azul-oscuro text-white border-azul-oscuro"
                            : "bg-white border-azul-oscuro/15 text-azul-oscuro hover:border-azul"
                        }`}
                        aria-pressed={active}
                      >
                        {v.size}
                      </button>
                    );
                  })}
                </div>
              )}
              {selected && selected.stock_available <= LOW_STOCK && (
                <p className="mt-2 text-xs font-bold text-dorado">
                  {selected.stock_available === 1 ? "¡Queda solo 1!" : `¡Quedan solo ${selected.stock_available}!`}
                </p>
              )}
              {sizeError && <p className="mt-2 text-xs font-bold text-red-600">Elige una talla para continuar.</p>}
            </div>

            {/* Cantidad + agregar */}
            {!soldOut && (
              <div className="mt-6 flex gap-3 items-stretch">
                <QtyStepper value={qty} max={Math.max(1, maxQty)} onChange={setQty} />
                <button
                  type="button"
                  onClick={addToCart}
                  disabled={!!selected && maxQty <= 0}
                  className="flex-1 rounded-full bg-dorado hover:bg-azul-oscuro hover:text-white text-azul-oscuro text-sm font-bold uppercase tracking-[0.08em] transition-colors disabled:bg-gray-200 disabled:text-gray-400"
                >
                  {selected && maxQty <= 0 ? "Ya tienes todas en el carrito" : "Agregar al carrito"}
                </button>
              </div>
            )}
            {added && (
              <p className="mt-3 text-sm text-azul-oscuro">
                ✓ Agregada al carrito.{" "}
                <Link href="/checkout" className="font-bold text-azul underline underline-offset-2">
                  Finalizar pedido
                </Link>
              </p>
            )}

            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 w-full flex items-center justify-center gap-2 py-3 rounded-full border-2 border-[#25D366] text-[#128C4B] hover:bg-[#25D366] hover:text-white text-sm font-bold transition-colors"
            >
              ¿Dudas? Pregúntanos por WhatsApp
            </a>

            <DeliveryNote className="mt-6" />

            {/* Beneficios */}
            <ul className="mt-4 grid gap-2 text-sm text-azul-oscuro/80">
              <li className="flex gap-2.5"><span aria-hidden>🚚</span> Envío a toda Guatemala con Forza Delivery y Cargo Expreso.</li>
              <li className="flex gap-2.5"><span aria-hidden>💵</span> Paga contra entrega, por transferencia o con tarjeta.</li>
              <li className="flex gap-2.5"><span aria-hidden>📦</span> En stock: sale en cuanto confirmas tu pedido.</li>
            </ul>

            {/* Descripción */}
            <section className="mt-8 border-t border-azul-oscuro/10 pt-6">
              <h2 className="font-display text-xl uppercase text-azul-oscuro">Descripción</h2>
              <p className="mt-2 text-sm leading-relaxed text-azul-oscuro/80 whitespace-pre-line">{description}</p>
              {details.length > 0 && (
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
                  {details.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-azul-oscuro/50">{k}</dt>
                      <dd className="text-azul-oscuro font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            {/* Tabla de tallas */}
            <section id="tabla-de-tallas" className="mt-8 border-t border-azul-oscuro/10 pt-6 scroll-mt-24">
              <h2 className="font-display text-xl uppercase text-azul-oscuro">Tabla de tallas</h2>
              <p className="mt-1 text-xs text-azul-oscuro/60">
                Mide una camisa que te quede bien, extendida sobre una mesa: <strong>ancho</strong> de axila a axila y{" "}
                <strong>largo</strong> del hombro al borde de abajo.
              </p>
              <div className="mt-4 space-y-5">
                {charts.map((c) => (
                  <SizeChartTable key={c.title} chart={c} highlight={size} />
                ))}
              </div>
              <p className="mt-3 text-xs text-azul-oscuro/50">
                Las medidas pueden variar 1–2 cm. Si tienes duda, escríbenos y te ayudamos a elegir.
              </p>
            </section>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <div className="border-t border-azul-oscuro/10">
          <ProductRail
            eyebrow="Te puede interesar"
            title={`Más de ${product.team}`}
            products={related}
            ctaHref={`/catalogo?equipo=${encodeURIComponent(product.team ?? "")}`}
            ctaLabel="Ver todas"
          />
        </div>
      )}

      {lightbox && images.length > 0 && (
        <ImageLightbox images={images} alt={product.name} startIndex={photo} onClose={() => setLightbox(false)} />
      )}
    </>
  );
}
