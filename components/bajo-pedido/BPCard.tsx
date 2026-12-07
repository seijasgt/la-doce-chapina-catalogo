import Link from "next/link";
import { bpHref, fotoPortada, precioBase, type BPProduct } from "@/lib/bajoPedido";
import { fmtQ } from "@/lib/utils";

/** Tarjeta de un producto bajo pedido en el catálogo */
export default function BPCard({ p }: { p: BPProduct }) {
  const cover = fotoPortada(p);
  const tags = [p.epoca === "Retro" ? "Retro" : null, p.version === "Jugador" ? "Jugador" : null, p.para !== "Hombre" ? p.para : null, p.manga_larga ? "Manga larga" : null].filter(Boolean) as string[];
  return (
    <Link
      href={bpHref(p)}
      className="group bg-white rounded-xl border border-azul-oscuro/10 overflow-hidden flex flex-col h-full hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-square bg-white overflow-hidden">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={p.nombre} loading="lazy" className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl">⚽</div>
        )}
        {tags.length > 0 && (
          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
            {tags.map((t) => (
              <span key={t} className="bg-azul-oscuro/85 text-white text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="p-3 flex flex-col flex-1">
        {p.equipo && <p className="text-[10px] uppercase tracking-[0.12em] text-azul font-bold truncate">{p.equipo}</p>}
        <p className="text-sm font-semibold leading-snug text-azul-oscuro line-clamp-2 mt-0.5">{p.nombre}</p>
        <p className="mt-auto pt-2 font-display text-lg text-azul-oscuro">{fmtQ(precioBase(p))}</p>
      </div>
    </Link>
  );
}
