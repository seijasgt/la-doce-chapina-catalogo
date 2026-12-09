"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useCart, itemKey, lineKey, customLabel, type CartItem } from "@/lib/cart";
import { fmtQ } from "@/lib/utils";
import {
  DEPARTAMENTOS,
  PAYMENT_METHODS,
  EMPTY_CUSTOMER,
  cartTotals,
  orderRef,
  orderWhatsAppLink,
  orderRow,
  customOrderPayload,
  pagos,
  validateCustomer,
  type CustomerErrors,
  type CustomerInfo,
} from "@/lib/checkout";
import SiteNav from "@/components/landing/SiteNav";
import Footer from "@/components/Footer";
import QtyStepper from "@/components/cart/QtyStepper";
import DeliveryNote from "@/components/cart/DeliveryNote";
import { ANTICIPO_PCT, BAJO_PEDIDO_SEMANAS } from "@/lib/bajoPedido";

const CUSTOMER_KEY = "l12-cliente";

type Done = { ref: string; link: string; items: CartItem[]; subtotal: number; anticipo: number; customer: CustomerInfo };

export default function CheckoutPage() {
  const cart = useCart();
  const [c, setC] = useState<CustomerInfo>(EMPTY_CUSTOMER);
  const [errors, setErrors] = useState<CustomerErrors>({});
  const [done, setDone] = useState<Done | null>(null);
  const [checking, setChecking] = useState(true);
  const [acepto, setAcepto] = useState(false);
  const [aceptoError, setAceptoError] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Datos guardados de una compra anterior (en este mismo teléfono/compu)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOMER_KEY);
      if (raw) {
        const saved = { ...EMPTY_CUSTOMER, ...JSON.parse(raw), notes: "" };
        // Si guardó una forma de pago que ya no existe (ej. tarjeta), vuelve a la de siempre
        if (!PAYMENT_METHODS.some((m) => m.id === saved.payment)) saved.payment = EMPTY_CUSTOMER.payment;
        setC(saved);
      }
    } catch {}
  }, []);

  // Revisa el stock real de lo que hay en el carrito antes de pedir
  const ids = cart.items.filter((i) => i.kind !== "pedido").map((i) => i.productId).sort().join(",");
  useEffect(() => {
    if (!cart.ready) return;
    if (!ids) {
      setChecking(false);
      return;
    }
    let alive = true;
    (async () => {
      const { data, error } = await supabase
        .from("product_sizes")
        .select("product_id, size, stock_available")
        .in("product_id", ids.split(",").map(Number));
      if (alive && !error && data) {
        const m = new Map<string, number>();
        data.forEach((r: { product_id: number; size: string; stock_available: number }) =>
          m.set(itemKey(r.product_id, r.size), r.stock_available)
        );
        cart.syncStock(m);
      }
      if (alive) setChecking(false);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready, ids]);

  const items = cart.items;
  const unavailable = items.filter((i) => i.max <= 0);
  const { units, subtotal } = cartTotals(items);
  const hasPedido = items.some((i) => i.kind === "pedido");
  const hasStock = items.some((i) => i.kind !== "pedido");
  const pg = pagos(items);

  const set = <K extends keyof CustomerInfo>(k: K, v: CustomerInfo[K]) => {
    setC((prev) => ({ ...prev, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateCustomer(c);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"]`);
      first?.focus();
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!items.length || unavailable.length) return;
    if (hasPedido && !acepto) {
      setAceptoError(true);
      document.getElementById("acepto-bajo-pedido")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const ref = orderRef();
    const link = orderWhatsAppLink(items, c, ref);
    // Se abre WhatsApp en el mismo clic (si no, el navegador lo bloquea)
    window.open(link, "_blank", "noopener,noreferrer");

    try {
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ ...c, notes: "" }));
    } catch {}
    // Se guarda el pedido (con el correo) en Supabase. Si falla, el pedido igual sale por WhatsApp.
    // Lo de stock va a "Pedidos web" y lo bajo pedido a "Pedidos personalizados" (mismo número de pedido)
    const stockRow = orderRow(items, c, ref);
    if (stockRow)
      supabase
        .from("web_orders")
        .insert(stockRow)
        .then(() => {}, () => {});
    const customPayload = customOrderPayload(items, c, ref, window.location.origin);
    if (customPayload)
      supabase
        .rpc("crear_pedido_personalizado_web", { p: customPayload })
        .then(() => {}, () => {});
    supabase
      .from("catalog_leads")
      .insert(items.filter((i) => i.kind !== "pedido").map((i) => ({ product_id: i.productId, size: i.size, type: "pedido" })))
      .then(() => {}, () => {});

    setDone({ ref, link, items: [...items], subtotal, anticipo: pg.anticipo, customer: c });
    cart.clear();
    window.scrollTo({ top: 0 });
  }

  // ── Pedido enviado ──
  if (done) {
    return (
      <main className="min-h-screen bg-crema">
        <SiteNav />
        <div className="max-w-xl mx-auto px-4 py-12 text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-[#25D366] text-white flex items-center justify-center text-3xl">✓</div>
          <h1 className="mt-4 font-display text-3xl sm:text-4xl uppercase text-azul-oscuro">¡Ya casi!</h1>
          <p className="mt-2 text-azul-oscuro/80">
            Abrimos WhatsApp con tu pedido <strong>{done.ref}</strong>. Solo presiona <strong>enviar</strong> en el chat y
            te confirmamos disponibilidad, envío y pago.
          </p>
          {done.items.some((i) => i.kind !== "pedido") && <DeliveryNote className="mt-5 text-left" />}
          {done.items.some((i) => i.kind === "pedido") && (
            <div className="mt-5 text-left rounded-lg border border-azul/30 bg-azul/5 px-4 py-3 text-sm text-azul-oscuro">
              <p className="font-bold">🧵 Bajo pedido: llega en {BAJO_PEDIDO_SEMANAS}</p>
              <p className="mt-1">
                Para confirmarlo te mandamos por WhatsApp los datos para pagar el anticipo de <strong>{fmtQ(done.anticipo)}</strong> ({ANTICIPO_PCT}%). El resto lo pagas al recibirlo.
              </p>
            </div>
          )}
          <a
            href={done.link}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center justify-center gap-2 w-full sm:w-auto rounded-full bg-[#25D366] hover:bg-[#1fb959] text-white px-8 py-3.5 text-sm font-bold uppercase tracking-wide"
          >
            ¿No se abrió? Abrir WhatsApp
          </a>
          <div className="mt-8 text-left bg-white rounded-xl border border-azul-oscuro/10 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-azul-oscuro/60">Resumen</p>
            <ul className="mt-2 space-y-1 text-sm text-azul-oscuro">
              {done.items.map((i) => (
                <li key={lineKey(i)} className="flex justify-between gap-3">
                  <span>
                    {i.name} · {i.size} × {i.qty}
                    {i.kind === "pedido" && customLabel(i.custom) ? ` (${customLabel(i.custom)})` : ""}
                  </span>
                  <span className="font-semibold">{fmtQ(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 pt-3 border-t border-azul-oscuro/10 flex justify-between font-bold text-azul-oscuro">
              <span>Subtotal</span>
              <span>{fmtQ(done.subtotal)}</span>
            </div>
            {done.anticipo > 0 && (
              <>
                <div className="mt-1 flex justify-between text-sm text-azul-oscuro">
                  <span>Anticipo bajo pedido ({ANTICIPO_PCT}%)</span>
                  <span className="font-semibold">{fmtQ(done.anticipo)}</span>
                </div>
                <div className="flex justify-between text-sm text-azul-oscuro/70">
                  <span>Al recibir</span>
                  <span>{fmtQ(done.subtotal - done.anticipo)}</span>
                </div>
              </>
            )}
            <p className="mt-1 text-xs text-azul-oscuro/50">Envío gratis a toda Guatemala.</p>
          </div>
          <Link href="/catalogo" className="mt-6 inline-block text-xs font-bold uppercase tracking-wide text-azul underline">
            Seguir viendo camisas
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  // ── Carrito vacío ──
  if (cart.ready && items.length === 0) {
    return (
      <main className="min-h-screen bg-crema">
        <SiteNav />
        <div className="max-w-xl mx-auto px-4 py-24 text-center">
          <p className="text-5xl" aria-hidden>👕</p>
          <h1 className="mt-3 font-display text-3xl uppercase text-azul-oscuro">Tu carrito está vacío</h1>
          <p className="mt-2 text-sm text-azul-oscuro/60">Agrega una camisa para hacer tu pedido.</p>
          <Link
            href="/catalogo"
            className="inline-block mt-6 rounded-full bg-dorado text-azul-oscuro px-6 py-3 text-xs font-bold uppercase tracking-wide"
          >
            Ver camisas en stock
          </Link>
        </div>
        <Footer />
      </main>
    );
  }

  const field =
    "w-full rounded-md border bg-white px-3.5 py-3 text-sm text-azul-oscuro outline-none focus:border-azul placeholder:text-azul-oscuro/35";
  const border = (k: keyof CustomerInfo) => (errors[k] ? "border-red-500" : "border-azul-oscuro/15");
  const Err = ({ k }: { k: keyof CustomerInfo }) =>
    errors[k] ? <p className="mt-1 text-xs font-bold text-red-600">{errors[k]}</p> : null;

  return (
    <main className="min-h-screen bg-crema">
      <SiteNav />
      <header className="bg-azul-oscuro text-white">
        <div className="max-w-6xl mx-auto px-4 pt-7 pb-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-dorado font-bold">Último paso</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl tracking-wide uppercase">Finalizar pedido</h1>
          <p className="mt-2 text-sm text-white/80 max-w-xl">
            Llena tus datos y te mandamos a WhatsApp con el pedido listo.{" "}
            {hasStock ? "Lo que está en stock lo recibes en 1 a 2 días, con seguimiento por WhatsApp." : "Te damos seguimiento por WhatsApp hasta que lo recibas."}
          </p>
        </div>
      </header>

      <form ref={formRef} onSubmit={submit} noValidate className="max-w-6xl mx-auto px-4 py-8 grid lg:grid-cols-[1fr_380px] gap-8 items-start">
        <div className="space-y-6">
          {/* 1. Datos */}
          <fieldset className="bg-white rounded-xl border border-azul-oscuro/10 p-5 sm:p-6">
            <legend className="sr-only">Tus datos</legend>
            <Step n={1} title="Tus datos" />
            <div className="mt-4 grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-bold text-azul-oscuro">Nombre completo</span>
                <input name="name" autoComplete="name" value={c.name} onChange={(e) => set("name", e.target.value)} className={`${field} ${border("name")} mt-1`} placeholder="Ej. Juan Pérez" />
                <Err k="name" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-azul-oscuro">Teléfono / WhatsApp</span>
                <input name="phone" type="tel" inputMode="tel" autoComplete="tel" value={c.phone} onChange={(e) => set("phone", e.target.value)} className={`${field} ${border("phone")} mt-1`} placeholder="Ej. 5555 1234" />
                <Err k="phone" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-azul-oscuro">Correo electrónico</span>
                <input name="email" type="email" inputMode="email" autoComplete="email" value={c.email} onChange={(e) => set("email", e.target.value)} className={`${field} ${border("email")} mt-1`} placeholder="Ej. juan@gmail.com" />
                <Err k="email" />
              </label>
            </div>
          </fieldset>

          {/* 2. Entrega */}
          <fieldset className="bg-white rounded-xl border border-azul-oscuro/10 p-5 sm:p-6">
            <legend className="sr-only">Dirección de entrega</legend>
            <Step n={2} title="Dirección de entrega" />
            <div className="mt-4 grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-bold text-azul-oscuro">Departamento</span>
                <select name="department" value={c.department} onChange={(e) => set("department", e.target.value)} className={`${field} ${border("department")} mt-1`}>
                  <option value="">Elige…</option>
                  {DEPARTAMENTOS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <Err k="department" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-azul-oscuro">Municipio</span>
                <input name="municipality" value={c.municipality} onChange={(e) => set("municipality", e.target.value)} className={`${field} ${border("municipality")} mt-1`} placeholder="Ej. Mixco" />
                <Err k="municipality" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-azul-oscuro">Dirección</span>
                <input name="address" autoComplete="street-address" value={c.address} onChange={(e) => set("address", e.target.value)} className={`${field} ${border("address")} mt-1`} placeholder="Calle, número de casa, zona, colonia" />
                <Err k="address" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-azul-oscuro">Referencias <span className="font-normal text-azul-oscuro/50">(opcional)</span></span>
                <input name="reference" value={c.reference} onChange={(e) => set("reference", e.target.value)} className={`${field} border-azul-oscuro/15 mt-1`} placeholder="Ej. Casa blanca con portón negro, frente a la tienda" />
              </label>
            </div>
            {hasStock && <DeliveryNote className="mt-4" />}
            <p className="mt-2 text-xs text-azul-oscuro/50">Enviamos con Forza Delivery o Cargo Expreso. El envío es gratis a toda Guatemala.</p>
          </fieldset>

          {/* 3. Pago */}
          <fieldset className="bg-white rounded-xl border border-azul-oscuro/10 p-5 sm:p-6">
            <legend className="sr-only">Forma de pago</legend>
            <Step n={3} title="Forma de pago" />
            {hasPedido && (
              <div className="mt-4 rounded-lg border border-azul/30 bg-azul/5 px-4 py-3 text-sm text-azul-oscuro">
                <p className="font-bold">🧵 Anticipo de bajo pedido: {fmtQ(pg.anticipo)}</p>
                <p className="mt-0.5 text-xs text-azul-oscuro/75">
                  Es el {ANTICIPO_PCT}% de lo que va bajo pedido. Lo pagas por transferencia o depósito cuando te confirmemos por WhatsApp; con eso hacemos el pedido al proveedor.
                </p>
              </div>
            )}
            {hasPedido && <p className="mt-4 text-xs font-bold text-azul-oscuro">¿Cómo pagas el resto al recibir?</p>}
            <div className={`${hasPedido ? "mt-2" : "mt-4"} grid gap-2.5`}>
              {PAYMENT_METHODS.map((m) => {
                const active = c.payment === m.id;
                return (
                  <label
                    key={m.id}
                    className={`flex items-start gap-3 rounded-lg border-2 p-3.5 cursor-pointer transition-colors ${
                      active ? "border-azul-oscuro bg-crema" : "border-azul-oscuro/10 hover:border-azul/50"
                    }`}
                  >
                    <input type="radio" name="payment" value={m.id} checked={active} onChange={() => set("payment", m.id)} className="mt-1 accent-[#1C3D6E]" />
                    <span>
                      <span className="block text-sm font-bold text-azul-oscuro">{m.label}</span>
                      <span className="block text-xs text-azul-oscuro/60">{m.help}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <label className="block mt-5">
              <span className="text-xs font-bold text-azul-oscuro">Notas <span className="font-normal text-azul-oscuro/50">(opcional)</span></span>
              <textarea name="notes" rows={2} value={c.notes} onChange={(e) => set("notes", e.target.value)} className={`${field} border-azul-oscuro/15 mt-1 resize-none`} placeholder="Algo que debamos saber de tu pedido o la entrega" />
            </label>
          </fieldset>
        </div>

        {/* Resumen */}
        <aside className="lg:sticky lg:top-20 bg-white rounded-xl border border-azul-oscuro/10 p-5 sm:p-6">
          <p className="font-display text-xl uppercase text-azul-oscuro">Tu pedido</p>
          <ul className="mt-3 divide-y divide-azul-oscuro/10">
            {items.map((i) => {
              const out = !checking && i.max <= 0;
              return (
                <li key={lineKey(i)} className="py-3 flex gap-3">
                  <div className="w-14 h-14 shrink-0 rounded-md bg-crema overflow-hidden flex items-center justify-center">
                    {i.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl">⚽</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-azul-oscuro leading-tight">{i.name}</p>
                    <p className="text-xs text-azul-oscuro/60">Talla {i.size}</p>
                    {i.kind === "pedido" && (
                      <p className="text-[11px] text-azul-oscuro/70">
                        <span className="font-bold text-azul">Bajo pedido</span>
                        {customLabel(i.custom) ? ` · ${customLabel(i.custom)}` : ""}
                      </p>
                    )}
                    {out ? (
                      <p className="mt-1 text-xs font-bold text-red-600">
                        Se agotó.{" "}
                        <button type="button" onClick={() => cart.remove(lineKey(i))} className="underline">
                          Quitar
                        </button>
                      </p>
                    ) : (
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <QtyStepper size="sm" value={i.qty} max={i.max} onChange={(n) => cart.setQty(lineKey(i), n)} />
                        <button type="button" onClick={() => cart.remove(lineKey(i))} className="text-[11px] text-azul-oscuro/50 underline">
                          Quitar
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-bold text-azul-oscuro whitespace-nowrap">{fmtQ(i.price * i.qty)}</p>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 pt-3 border-t border-azul-oscuro/10 space-y-1.5 text-sm">
            <div className="flex justify-between text-azul-oscuro/70">
              <span>Subtotal ({units} camisa{units !== 1 ? "s" : ""})</span>
              <span>{fmtQ(subtotal)}</span>
            </div>
            <div className="flex justify-between text-azul-oscuro/70">
              <span>Envío</span>
              <span className="font-bold text-green-700">Gratis</span>
            </div>
            <div className="flex justify-between text-azul-oscuro/70">
              <span>Entrega</span>
              <span className="font-semibold text-azul-oscuro text-right">
                {hasStock && <span className="block">En stock: 1 a 2 días</span>}
                {hasPedido && <span className="block">Bajo pedido: {BAJO_PEDIDO_SEMANAS}</span>}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-2">
              <span className="font-bold text-azul-oscuro">Total</span>
              <span className="font-display text-2xl text-azul-oscuro">{fmtQ(subtotal)}</span>
            </div>
            {hasPedido && (
              <div className="mt-2 rounded-lg bg-crema px-3 py-2.5 space-y-1">
                <div className="flex justify-between font-bold text-azul-oscuro">
                  <span>Anticipo hoy ({ANTICIPO_PCT}% bajo pedido)</span>
                  <span>{fmtQ(pg.anticipo)}</span>
                </div>
                <div className="flex justify-between text-azul-oscuro/70">
                  <span>Al recibir</span>
                  <span>{fmtQ(pg.alRecibir)}</span>
                </div>
              </div>
            )}
          </div>

          {hasPedido && (
            <label id="acepto-bajo-pedido" className={`mt-4 flex items-start gap-2.5 rounded-lg border-2 p-3 cursor-pointer ${aceptoError && !acepto ? "border-red-500" : "border-azul-oscuro/10"}`}>
              <input
                type="checkbox"
                checked={acepto}
                onChange={(e) => {
                  setAcepto(e.target.checked);
                  setAceptoError(false);
                }}
                className="mt-0.5 accent-[#1C3D6E]"
              />
              <span className="text-xs text-azul-oscuro">
                Entiendo que lo bajo pedido es importado, <strong>llega en {BAJO_PEDIDO_SEMANAS}</strong>, y que pago <strong>{ANTICIPO_PCT}% de anticipo</strong> para confirmarlo y el resto al recibirlo.
              </span>
            </label>
          )}
          {aceptoError && !acepto && <p className="mt-1 text-xs font-bold text-red-600">Marca la casilla para continuar.</p>}

          {unavailable.length > 0 && !checking && (
            <p className="mt-3 text-xs font-bold text-red-600">Quita las tallas agotadas para poder enviar tu pedido.</p>
          )}
          <button
            type="submit"
            disabled={!cart.ready || checking || unavailable.length > 0}
            className="mt-4 w-full flex items-center justify-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1fb959] text-white py-4 text-sm font-bold uppercase tracking-wide transition-colors disabled:bg-gray-300"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden>
              <path d="M17.6 6.32A8.86 8.86 0 0 0 12.05 4C7.45 4 3.7 7.76 3.7 12.35c0 1.55.43 3 1.16 4.27L4 20.5l3.98-1.04a8.77 8.77 0 0 0 4.08 1.03h.01c4.6 0 8.34-3.76 8.34-8.35a8.3 8.3 0 0 0-2.81-5.82zm-5.56 12.83h-.01a7.3 7.3 0 0 1-3.7-1.02l-.27-.16-2.75.72.73-2.67-.18-.28a7.27 7.27 0 0 1-1.13-3.9c0-4.02 3.3-7.3 7.32-7.3a7.27 7.27 0 0 1 7.3 7.32c0 4.03-3.29 7.3-7.31 7.3z" />
            </svg>
            {checking ? "Revisando stock…" : "Enviar pedido por WhatsApp"}
          </button>
          <p className="mt-2 text-[11px] text-center text-azul-oscuro/50">
            No se cobra nada aquí. Confirmamos todo contigo por WhatsApp.
          </p>
        </aside>
      </form>
      <Footer />
    </main>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-7 h-7 rounded-full bg-dorado text-azul-oscuro font-display text-base flex items-center justify-center">{n}</span>
      <h2 className="font-display text-xl uppercase text-azul-oscuro">{title}</h2>
    </div>
  );
}
