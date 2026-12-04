import { DELIVERY_PROMISE, FOLLOW_UP } from "@/lib/checkout";

/** Aviso de entrega en 1–2 días y seguimiento por WhatsApp */
export default function DeliveryNote({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  if (compact) {
    return (
      <p className={`flex items-center gap-2 text-xs font-semibold text-azul-oscuro ${className}`}>
        <span aria-hidden>⚡</span> {DELIVERY_PROMISE} · seguimiento por WhatsApp
      </p>
    );
  }
  return (
    <div className={`rounded-lg border border-[#25D366]/40 bg-[#25D366]/10 px-4 py-3 ${className}`}>
      <p className="text-sm font-bold text-azul-oscuro flex items-center gap-2">
        <span aria-hidden>⚡</span> {DELIVERY_PROMISE}
      </p>
      <p className="mt-0.5 text-xs text-azul-oscuro/75 flex items-center gap-2">
        <span aria-hidden>💬</span> {FOLLOW_UP}.
      </p>
    </div>
  );
}
