"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart, type CartCustom } from "@/lib/cart";
import { whatsAppLink } from "@/lib/site";
import { fmtQ } from "@/lib/utils";
import { FAN_CHART, KIDS_CHART, PLAYER_CHART } from "@/lib/sizeChart";
import {
  ANTICIPO_PCT,
  BAJO_PEDIDO_SEMANAS,
  anticipo,
  PARCHES,
  PRECIOS,
  bpHref,
  fotoPortada,
  fotosGrandes,
  personalizable,
  puedeMangaLarga,
  precioBase,
  tablaHastaXXL,
  tallas,
  type BPProduct,
} from "@/lib/bajoPedido";
import ImageLightbox from "@/components/ImageLightbox";
import QtyStepper from "@/components/cart/QtyStepper";
import SizeChartTable from "@/components/product/SizeChartTable";
import BPCard from "./BPCard";

export default function BPDetail({ product: p, related }: { product: BPProduct; related: BPProduct[] }) {
  const cart = useCart();
  const images = useMemo(() => fotosGrandes(p), [p]);
  const sizes = useMemo(() => tallas(p), [p]);
  const base = precioBase(p);
  const canCustom = personalizable(p);

  const [photo, setPhoto] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [size, setSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [manga, setManga] = useState(false);
  const [dorsal, setDorsal] = useState(false);
  const [dName, setDName] = useState("");
  const [dNumber, setDNumber] = useState("");
  const [dorsalError, setDorsalError] = useState(false);
  const [patches, setPatches] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const conDorsal = dorsal && (dName.trim() || dNumber.trim());
  const canManga = puedeMangaLarga(p);
  const unit = base + (manga && canManga ? PRECIOS.mangaLarga : 0) + (conDorsal ? PRECIOS.dorsal : 0) + patches.length * PRECIOS.parche;
  const chart = p.para === "Niño" ? KIDS_CHART : tablaHastaXXL(p.version === "Jugador" ? PLAYER_CHART : FAN_CHART);
  const tags = [p.liga, p.epoca === "Retro" ? "Retro" : null, p.version === "Jugador" ? "Versión jugador" : null, p.para !== "Hombre" ? p.para : null, p.manga_larga ? "Manga larga" : null, p.temporada].filter(Boolean) as string[];

  const touch = () => setAdded(false);
  const togglePatch = (x: string) => {
    touch();
    setPatches((prev) => (prev.includes(x) ? prev.filter((y) => y !== x) : [...prev, x]));
  };

  function addToCart() {
    if (!size) {
      setSizeError(true);
      return;
    }
    if (dorsal && !conDorsal) {
      setDorsalError(true);
      return;
    }
    const custom: CartCustom = {};
    if (manga && canManga) custom.mangaLarga = true;
    if (conDorsal) {
      custom.dorsalName = dName.trim().toUpperCase();
      custom.dorsalNumber = dNumber.trim();
    }
    if (patches.length) custom.patches = [...patches];
    cart.add(
      {
        productId: p.id,
        size,
        name: p.nombre,
        team: p.equipo,
        sku: null,
        price: unit,
        image: fotoPortada(p),
        max: 20,
        kind: "pedido",
        custom: Object.keys(custom).length ? custom : undefined,
        href: bpHref(p),
      },
      qty
    );
    setAdded(true);
    setQty(1);
  }

  const waLink = whatsAppLink(
    `Hola, vi en la página de La Doce Chapina la camisa bajo pedido ${p.nombre} (código ${p.id})${size ? ` en talla ${size}` : ""}. Tengo una consulta.`
  );

  return (
    <>
      <div className="max-w-6xl mx-auto px-4 pt-5 pb-10">
        <nav className="text-xs text-azul-oscuro/60 mb-4 flex items-center gap-1.5 flex-wrap" aria-label="Ruta">
          <Link href="/" className="hover:text-azul">Inicio</Link>
          <span>/</span>
          <Link href="/bajo-pedido" className="hover:text-azul">Bajo pedido</Link>
          {p.liga && (
            <>
              <span>/</span>
              <Link href={`/bajo-pedido?liga=${encodeURIComponent(p.liga)}`} className="hover:text-azul">{p.liga}</Link>
            </>
          )}
          {p.equipo && (
            <>
              <span>/</span>
              <Link href={`/bajo-pedido?equipo=${encodeURIComponent(p.equipo)}`} className="hover:text-azul">{p.equipo}</Link>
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
                <img src={images[photo]} alt={p.nombre} className="w-full h-full object-contain" />
              ) : (
                <span className="text-8xl">⚽</span>
              )}
              <span className="absolute top-3 left-3 bg-azul-oscuro text-white text-[11px] font-bold uppercase tracking-wide px-3 py-1 rounded-full">
                Bajo pedido
              </span>
            </button>
            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setPhoto(i)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-lg overflow-hidden border-2 bg-white ${
                      i === photo ? "border-dorado" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                    aria-label={`Foto ${i + 1}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Información y compra ── */}
          <div>
            {p.equipo && <p className="text-[11px] uppercase tracking-[0.16em] text-azul font-bold">{p.equipo}</p>}
            <h1 className="font-display text-3xl sm:text-4xl uppercase leading-tight text-azul-oscuro mt-1">{p.nombre}</h1>
            {tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span key={t} className="text-[10px] font-bold uppercase tracking-wide text-azul-oscuro/60 bg-white border border-azul-oscuro/10 rounded px-2 py-0.5">
                    {t}
                  </span>
                ))}
              </div>
            )}
            <p className="font-display text-3xl text-azul-oscuro mt-4">{fmtQ(unit)}</p>
            {unit !== base && <p className="text-xs text-azul-oscuro/60">Camisa {fmtQ(base)} + personalización</p>}
            <p className="mt-2 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-azul/10 px-2.5 py-1.5 text-xs text-azul-oscuro">
              <span>🧵 <strong>Llega en {BAJO_PEDIDO_SEMANAS}</strong></span>
              <span aria-hidden>·</span>
              <span>Anticipo {ANTICIPO_PCT}%: {fmtQ(anticipo(unit))}</span>
            </p>

            {/* Tallas */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-azul-oscuro">
                  Talla{size && <span className="text-azul-oscuro/60 normal-case tracking-normal font-normal">: {size}</span>}
                </p>
                <a href="#tabla-de-tallas" className="text-xs font-bold text-azul underline underline-offset-2">¿Cuál es mi talla?</a>
              </div>
              <div className="flex gap-2 flex-wrap">
                {sizes.map((s) => {
                  const on = size === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSize(on ? null : s);
                        setSizeError(false);
                        touch();
                      }}
                      className={`min-w-[3rem] h-11 px-3 rounded-md text-sm font-bold border-2 transition-colors ${
                        on ? "bg-azul-oscuro text-white border-azul-oscuro" : "bg-white border-azul-oscuro/15 text-azul-oscuro hover:border-azul"
                      }`}
                      aria-pressed={on}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
              {sizeError && <p className="mt-2 text-xs font-bold text-red-600">Elige una talla para continuar.</p>}
            </div>

            {/* Personalización */}
            {canCustom && (
              <div className="mt-6 rounded-xl border border-azul-oscuro/10 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-azul-oscuro">Personalízala</p>
                {canManga && (
                  <label className="mt-3 flex items-center gap-2.5 text-sm text-azul-oscuro cursor-pointer">
                    <input
                      type="checkbox"
                      checked={manga}
                      onChange={(e) => {
                        setManga(e.target.checked);
                        touch();
                      }}
                      className="w-4 h-4 accent-azul-oscuro"
                    />
                    <span>
                      <strong>Manga larga</strong> <span className="text-azul-oscuro/60">(+{fmtQ(PRECIOS.mangaLarga)})</span>
                    </span>
                  </label>
                )}
                <label className="mt-3 flex items-center gap-2.5 text-sm text-azul-oscuro cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dorsal}
                    onChange={(e) => {
                      setDorsal(e.target.checked);
                      setDorsalError(false);
                      touch();
                    }}
                    className="w-4 h-4 accent-azul-oscuro"
                  />
                  <span>
                    <strong>Nombre y número</strong> en la espalda <span className="text-azul-oscuro/60">(+{fmtQ(PRECIOS.dorsal)})</span>
                  </span>
                </label>
                {dorsal && (
                  <div className="mt-3 grid grid-cols-[1fr_6rem] gap-2">
                    <input
                      value={dName}
                      onChange={(e) => {
                        setDName(e.target.value.slice(0, 14));
                        setDorsalError(false);
                        touch();
                      }}
                      placeholder="Nombre (ej. MESSI)"
                      className="rounded-md border border-azul-oscuro/15 px-3 py-2.5 text-sm uppercase text-azul-oscuro outline-none focus:border-azul"
                      aria-label="Nombre en la espalda"
                    />
                    <input
                      value={dNumber}
                      onChange={(e) => {
                        setDNumber(e.target.value.replace(/\D/g, "").slice(0, 2));
                        setDorsalError(false);
                        touch();
                      }}
                      inputMode="numeric"
                      placeholder="N.º"
                      className="rounded-md border border-azul-oscuro/15 px-3 py-2.5 text-sm text-center text-azul-oscuro outline-none focus:border-azul"
                      aria-label="Número"
                    />
                  </div>
                )}
                {dorsalError && <p className="mt-2 text-xs font-bold text-red-600">Escribe el nombre o el número.</p>}

                <p className="mt-4 text-sm text-azul-oscuro">
                  <strong>Parches</strong> <span className="text-azul-oscuro/60">(+{fmtQ(PRECIOS.parche)} c/u)</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PARCHES.map((x) => {
                    const on = patches.includes(x);
                    return (
                      <button
                        key={x}
                        type="button"
                        onClick={() => togglePatch(x)}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold border transition-colors ${
                          on ? "bg-azul-oscuro text-white border-azul-oscuro" : "bg-white text-azul-oscuro border-azul-oscuro/15 hover:border-azul"
                        }`}
                        aria-pressed={on}
                      >
                        {on ? "✓ " : ""}
                        {x}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-azul-oscuro/50">¿Otro parche? Escríbelo en las notas al finalizar tu pedido.</p>
              </div>
            )}

            {/* Cantidad + agregar */}
            <div className="mt-6 flex gap-3 items-stretch">
              <QtyStepper value={qty} max={20} onChange={setQty} />
              <button
                type="button"
                onClick={addToCart}
                className="flex-1 rounded-full bg-dorado hover:bg-azul-oscuro hover:text-white text-azul-oscuro text-sm font-bold uppercase tracking-[0.08em] transition-colors"
              >
                Agregar al carrito · {fmtQ(unit * qty)}
              </button>
            </div>
            <p className="mt-2 text-xs text-azul-oscuro/70">
              Hoy pagas el anticipo de <strong>{fmtQ(anticipo(unit * qty))}</strong> ({ANTICIPO_PCT}%) y <strong>{fmtQ(unit * qty - anticipo(unit * qty))}</strong> al recibirla.
            </p>
            {added && (
              <p className="mt-3 text-sm text-azul-oscuro">
                ✓ Agregada al carrito.{" "}
                <Link href="/checkout" className="font-bold text-azul underline underline-offset-2">Finalizar pedido</Link>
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

            <div className="mt-6 rounded-lg border border-azul/30 bg-azul/5 px-4 py-3">
              <p className="text-sm font-bold text-azul-oscuro flex items-center gap-2">
                <span aria-hidden>🧵</span> Producto bajo pedido
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-azul-oscuro/80">
                <li>• La pedimos para ti con tu talla y personalización.</li>
                <li>• Es un producto importado: <strong>llega en {BAJO_PEDIDO_SEMANAS}</strong>.</li>
                <li>• Pagas <strong>{ANTICIPO_PCT}% de anticipo</strong> al hacer el pedido (transferencia o depósito) y el resto al recibirla.</li>
              </ul>
            </div>

            <ul className="mt-4 grid gap-2 text-sm text-azul-oscuro/80">
              <li className="flex gap-2.5"><span aria-hidden>🚚</span> Envío a toda Guatemala con Forza Delivery y Cargo Expreso.</li>
              <li className="flex gap-2.5"><span aria-hidden>💵</span> Anticipo por transferencia o depósito; el resto contra entrega o por transferencia.</li>
              <li className="flex gap-2.5"><span aria-hidden>💬</span> Te damos seguimiento por WhatsApp hasta que la recibas.</li>
            </ul>

            <section id="tabla-de-tallas" className="mt-8 border-t border-azul-oscuro/10 pt-6 scroll-mt-24">
              <h2 className="font-display text-xl uppercase text-azul-oscuro">Tabla de tallas</h2>
              <p className="mt-1 text-xs text-azul-oscuro/60">
                Mide una camisa que te quede bien, extendida sobre una mesa: <strong>ancho</strong> de axila a axila y{" "}
                <strong>largo</strong> del hombro al borde de abajo.
              </p>
              <div className="mt-4">
                <SizeChartTable chart={chart} highlight={size} />
              </div>
              <p className="mt-3 text-xs text-azul-oscuro/50">Las medidas pueden variar 1–2 cm. Si tienes duda, escríbenos y te ayudamos a elegir.</p>
            </section>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-azul-oscuro/10">
          <div className="max-w-6xl mx-auto px-4 py-10">
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-azul font-bold">Te puede interesar</p>
                <h2 className="font-display text-2xl sm:text-3xl uppercase text-azul-oscuro">Más de {p.equipo}</h2>
              </div>
              <Link href={`/bajo-pedido?equipo=${encodeURIComponent(p.equipo ?? "")}`} className="text-xs font-bold uppercase tracking-wide text-azul underline underline-offset-2 shrink-0">
                Ver todas
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {related.map((r) => (
                <BPCard key={r.id} p={r} />
              ))}
            </div>
          </div>
        </section>
      )}

      {lightbox && images.length > 0 && (
        <ImageLightbox images={images} alt={p.nombre} startIndex={photo} onClose={() => setLightbox(false)} />
      )}
    </>
  );
}
