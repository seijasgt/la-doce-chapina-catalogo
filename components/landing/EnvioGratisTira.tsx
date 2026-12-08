// Tira animada en la portada: envío gratis a toda Guatemala.
const MENSAJE = "Envío gratis a toda Guatemala";

function Grupo({ oculto }: { oculto?: boolean }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={oculto || undefined}>
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className="flex items-center whitespace-nowrap px-6">
          <span aria-hidden className="mr-3">🚚</span>
          {MENSAJE}
          <span aria-hidden className="ml-6 text-azul-oscuro/40">★</span>
        </span>
      ))}
    </div>
  );
}

export default function EnvioGratisTira() {
  return (
    <div className="overflow-hidden bg-dorado text-azul-oscuro py-2.5 text-xs sm:text-sm font-bold uppercase tracking-[0.14em]">
      <span className="sr-only">{MENSAJE}</span>
      <div className="flex w-max animate-tira" aria-hidden>
        <Grupo />
        <Grupo oculto />
      </div>
    </div>
  );
}
