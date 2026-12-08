"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCart, lineKey, customLabel } from "@/lib/cart";
import { fmtQ, productHref } from "@/lib/utils";
import QtyStepper from "./QtyStepper";
import DeliveryNote from "./DeliveryNote";
import { ANTICIPO_PCT, BAJO_PEDIDO_SEMANAS } from "@/lib/bajoPedido";
import { pagos } from "@/lib/checkout";

/** Carrito lateral: se abre desde el ícono del menú o al agregar una camisa */
export default function CartDrawer() {
  const { items, isOpen, close, setQty, remove, subtotal, count } = useCart();
  const pathname = usePathname();

  // Se cierra al cambiar de página
  useEffect(() => {
    close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Carrito">
      <div className="absolute inset-0 bg-black/50" onClick={close} />
      <aside className="absolute right-0 top-0 h-full w-full max-w-md bg-crema flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 h-16 bg-azul-oscuro text-white">
          <p className="font-display text-xl uppercase tracking-wide">
            Tu carrito {count > 0 && <span className="text-dorado">({count})</span>}
          </p>
          <button type="button" onClick={close} className="text-2xl leading-none" aria-label="Cerrar carrito">
            ✕
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
            <p className="text-5xl mb-3" aria-hidden>👕</p>
            <p className="font-display text-2xl uppercase text-azul-oscuro">Tu carrito está vacío</p>
            <p className="text-sm text-azul-oscuro/60 mt-1">Elige tu camisa y tu talla para agregarla.</p>
            <Link
              href="/catalogo"
              onClick={close}
              className="mt-6 rounded-full bg-dorado text-azul-oscuro px-6 py-3 text-xs font-bold uppercase tracking-wide"
            >
              Ver camisas en stock
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto divide-y divide-azul-oscuro/10 px-5">
              {items.map((i) => {
                const unavailable = i.max <= 0;
                return (
                  <li key={lineKey(i)} className="py-4 flex gap-3">
                    <Link
                      href={i.href ?? productHref({ id: i.productId, name: i.name })}
                      onClick={close}
                      className="w-20 h-20 shrink-0 rounded-lg bg-white border border-azul-oscuro/10 overflow-hidden flex items-center justify-center"
                    >
                      {i.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={i.image} alt={i.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-3xl">⚽</span>
                      )}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {i.team && (
                            <p className="text-[10px] uppercase tracking-[0.12em] text-azul font-bold truncate">{i.team}</p>
                          )}
                          <p className="font-display text-base leading-tight text-azul-oscuro">{i.name}</p>
                          <p className="text-xs text-azul-oscuro/60 mt-0.5">Talla {i.size}</p>
                          {i.kind === "pedido" && (
                            <p className="text-[11px] text-azul-oscuro/70 mt-0.5">
                              <span className="font-bold text-azul">Bajo pedido</span>
                              {i.custom && customLabel(i.custom) ? ` · ${customLabel(i.custom)}` : ""}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(lineKey(i))}
                          className="text-xs text-azul-oscuro/50 hover:text-red-600 underline shrink-0"
                        >
                          Quitar
                        </button>
                      </div>
                      {unavailable ? (
                        <p className="mt-2 text-xs font-bold text-red-600">Esta talla se agotó. Quítala para continuar.</p>
                      ) : (
                        <div className="mt-2 flex items-center justify-between">
                          <QtyStepper size="sm" value={i.qty} max={i.max} onChange={(n) => setQty(lineKey(i), n)} />
                          <p className="font-display text-lg text-azul-oscuro">{fmtQ(i.price * i.qty)}</p>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-azul-oscuro/10 bg-white px-5 py-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-azul-oscuro/70">Subtotal</p>
                <p className="font-display text-2xl text-azul-oscuro">{fmtQ(subtotal)}</p>
              </div>
              {items.some((i) => i.kind !== "pedido") && <DeliveryNote compact />}
              {items.some((i) => i.kind === "pedido") && (
                <div className="rounded-lg bg-azul/5 border border-azul/20 px-3 py-2 text-xs text-azul-oscuro space-y-0.5">
                  <p className="font-semibold">🧵 Bajo pedido: llega en {BAJO_PEDIDO_SEMANAS}</p>
                  <div className="flex justify-between">
                    <span>Anticipo hoy ({ANTICIPO_PCT}%)</span>
                    <span className="font-bold">{fmtQ(pagos(items).anticipo)}</span>
                  </div>
                  <div className="flex justify-between text-azul-oscuro/70">
                    <span>Al recibir</span>
                    <span>{fmtQ(pagos(items).alRecibir)}</span>
                  </div>
                </div>
              )}
              <p className="text-xs text-azul-oscuro/50">El costo de envío se confirma por WhatsApp según tu departamento.</p>
              <Link
                href="/checkout"
                onClick={close}
                className="block w-full text-center rounded-full bg-azul-oscuro hover:bg-azul text-white py-3.5 text-sm font-bold uppercase tracking-wide transition-colors"
              >
                Finalizar pedido
              </Link>
              <button
                type="button"
                onClick={close}
                className="block w-full text-center text-xs font-bold uppercase tracking-wide text-azul-oscuro/70 py-1"
              >
                Seguir comprando
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
