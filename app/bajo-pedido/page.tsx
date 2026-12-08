"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  BP_SELECT,
  ETIQUETA_FILTRO,
  ETIQUETA_VALOR,
  FILTROS,
  FILTROS_VACIOS,
  LIGAS_ORDEN,
  PRECIOS,
  filtrosAURL,
  filtrosDesdeURL,
  normalizar,
  type BPFiltros,
  type BPProduct,
} from "@/lib/bajoPedido";
import { fmtQ } from "@/lib/utils";
import SiteNav from "@/components/landing/SiteNav";
import Footer from "@/components/Footer";
import SearchBar from "@/components/SearchBar";
import BPCard from "@/components/bajo-pedido/BPCard";

const POR_PAGINA = 48;
type Faceta = { liga: string; equipo: string; n: number };

/** Accesos rápidos de arriba (son filtros) */
const RAPIDOS: { label: string; patch: Partial<BPFiltros> }[] = [
  { label: "Todo", patch: {} },
  { label: "Retro", patch: { epoca: "Retro" } },
  { label: "Versión jugador", patch: { version: "Jugador" } },
  { label: "Selecciones", patch: { liga: "Selecciones" } },
  { label: "Manga larga", patch: { manga: true } },
  { label: "Niño", patch: { para: "Niño" } },
  { label: "Mujer", patch: { para: "Mujer" } },
  { label: "Chaquetas", patch: { tipo: "Chaqueta y sudadero" } },
  { label: "Shorts", patch: { tipo: "Short" } },
];
const BASE_RAPIDOS: Partial<BPFiltros> = { epoca: "", version: "", liga: "", equipo: "", manga: false, para: "", tipo: "" };

export default function BajoPedidoPage() {
  const [f, setF] = useState<BPFiltros | null>(null);
  const [items, setItems] = useState<BPProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [facetas, setFacetas] = useState<Faceta[]>([]);
  const [sheet, setSheet] = useState(false);
  const [q, setQ] = useState("");
  const req = useRef(0);

  // Filtros iniciales desde el link (ej. /bajo-pedido?liga=Serie%20A&epoca=Retro)
  useEffect(() => {
    const init = filtrosDesdeURL(window.location.search);
    setF(init);
    setQ(init.q);
    supabase
      .from("bajo_pedido_facetas")
      .select("liga,equipo,n")
      .range(0, 2999)
      .then(({ data }) => data && setFacetas(data as Faceta[]));
  }, []);

  // El buscador espera a que dejes de escribir
  useEffect(() => {
    if (!f || q === f.q) return;
    const t = setTimeout(() => setF((prev) => (prev ? { ...prev, q, pagina: 1 } : prev)), 350);
    return () => clearTimeout(t);
  }, [q, f]);

  // Cada cambio de filtro trae la página de resultados y se refleja en el link
  useEffect(() => {
    if (!f) return;
    window.history.replaceState(null, "", `${window.location.pathname}${filtrosAURL(f)}`);
    const id = ++req.current;
    setLoading(true);
    let query = supabase.from("bajo_pedido_productos").select(BP_SELECT, { count: "exact" });
    if (f.tipo) query = query.eq("tipo", f.tipo);
    if (f.version) query = query.eq("version", f.version);
    if (f.epoca) query = query.eq("epoca", f.epoca);
    // La ropa de niño y de mujer solo aparece cuando se marca su filtro
    if (f.para) query = query.eq("para", f.para);
    else query = query.eq("para", "Hombre");
    if (f.liga) query = query.eq("liga", f.liga);
    if (f.equipo) query = query.eq("equipo", f.equipo);
    if (f.manga) query = query.eq("manga_larga", true);
    normalizar(f.q)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 6)
      .forEach((w) => (query = query.ilike("busqueda", `%${w}%`)));
    const from = (f.pagina - 1) * POR_PAGINA;
    // Siempre primero camisas, luego entrenamiento, chaquetas/sudaderos y al final shorts
    query
      .order("orden_tipo", { ascending: true })
      .order("id", { ascending: false })
      .range(from, from + POR_PAGINA - 1)
      .then(({ data, count, error }) => {
        if (id !== req.current) return;
        if (!error) {
          setItems((data ?? []) as unknown as BPProduct[]);
          setTotal(count ?? 0);
        }
        setLoading(false);
      });
  }, [f]);

  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheet]);

  const ligas = useMemo(() => {
    const m = new Map<string, number>();
    facetas.forEach((x) => m.set(x.liga, (m.get(x.liga) ?? 0) + x.n));
    return [...m.entries()].sort((a, b) => {
      const ia = LIGAS_ORDEN.indexOf(a[0]);
      const ib = LIGAS_ORDEN.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || b[1] - a[1];
    });
  }, [facetas]);

  const equipos = useMemo(
    () =>
      facetas
        .filter((x) => !f?.liga || x.liga === f.liga)
        .sort((a, b) => a.equipo.localeCompare(b.equipo, "es")),
    [facetas, f?.liga]
  );

  if (!f) return <main className="min-h-screen bg-crema"><SiteNav /></main>;

  const set = (patch: Partial<BPFiltros>) => setF({ ...f, pagina: 1, ...patch });
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const irA = (p: number) => {
    setF({ ...f, pagina: p });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const rapidoActivo = (patch: Partial<BPFiltros>) =>
    (Object.keys(BASE_RAPIDOS) as (keyof BPFiltros)[]).every((k) => f[k] === ({ ...BASE_RAPIDOS, ...patch } as BPFiltros)[k]);

  const pills: { label: string; quitar: () => void }[] = [
    ...(Object.keys(FILTROS) as (keyof typeof FILTROS)[])
      .filter((k) => f[k])
      .map((k) => ({ label: ETIQUETA_VALOR[f[k]] ?? f[k], quitar: () => set({ [k]: "" }) })),
    ...(f.liga ? [{ label: f.liga, quitar: () => set({ liga: "", equipo: "" }) }] : []),
    ...(f.equipo ? [{ label: f.equipo, quitar: () => set({ equipo: "" }) }] : []),
    ...(f.manga ? [{ label: "Manga larga", quitar: () => set({ manga: false }) }] : []),
  ];
  const limpiar = () => {
    setQ("");
    setF({ ...FILTROS_VACIOS });
  };

  const panel = (
    <div className="space-y-6">
      {(Object.keys(FILTROS) as (keyof typeof FILTROS)[]).map((k) => (
        <div key={k}>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-azul-oscuro mb-2">{ETIQUETA_FILTRO[k]}</p>
          <div className="flex flex-wrap gap-1.5">
            {FILTROS[k].map((v) => {
              const on = f[k] === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => set({ [k]: on ? "" : v })}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold border transition-colors ${
                    on ? "bg-azul-oscuro text-white border-azul-oscuro" : "bg-white text-azul-oscuro border-azul-oscuro/15 hover:border-azul"
                  }`}
                  aria-pressed={on}
                >
                  {ETIQUETA_VALOR[v] ?? v}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <label className="flex items-center gap-2 text-sm font-semibold text-azul-oscuro cursor-pointer">
        <input type="checkbox" checked={f.manga} onChange={(e) => set({ manga: e.target.checked })} className="w-4 h-4 accent-azul-oscuro" />
        Solo manga larga
      </label>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-azul-oscuro mb-2">Liga o selección</p>
        <select
          value={f.liga}
          onChange={(e) => set({ liga: e.target.value, equipo: "" })}
          className="w-full rounded-md border border-azul-oscuro/15 bg-white px-3 py-2.5 text-sm text-azul-oscuro outline-none focus:border-azul"
        >
          <option value="">Todas</option>
          {ligas.map(([l, n]) => (
            <option key={l} value={l}>
              {l} ({n})
            </option>
          ))}
        </select>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-azul-oscuro mb-2">Equipo</p>
        <select
          value={f.equipo}
          onChange={(e) => set({ equipo: e.target.value })}
          className="w-full rounded-md border border-azul-oscuro/15 bg-white px-3 py-2.5 text-sm text-azul-oscuro outline-none focus:border-azul"
        >
          <option value="">Todos</option>
          {equipos.map((x) => (
            <option key={`${x.liga}|${x.equipo}`} value={x.equipo}>
              {x.equipo} ({x.n})
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-crema">
      <SiteNav />
      <header className="bg-azul-oscuro text-white">
        <div className="max-w-6xl mx-auto px-4 pt-7 pb-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-dorado font-bold">Bajo pedido</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl tracking-wide uppercase">Personalízala y te la traemos</h1>
          <p className="mt-2 text-sm text-white/80 max-w-2xl">
            Miles de camisas de clubes, selecciones y retro. Elige tu talla, pídela en manga larga (+{fmtQ(PRECIOS.mangaLarga)}), agrégale nombre y número (+{fmtQ(PRECIOS.dorsal)}) o
            parches (+{fmtQ(PRECIOS.parche)} c/u) y haz tu pedido. Te confirmamos todo por WhatsApp.
          </p>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="-mx-4 px-4 mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {RAPIDOS.map((r) => {
            const on = rapidoActivo(r.patch);
            return (
              <button
                key={r.label}
                type="button"
                onClick={() => set({ ...BASE_RAPIDOS, ...r.patch })}
                className={`shrink-0 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.1em] border-2 transition-colors ${
                  on ? "bg-dorado border-dorado text-azul-oscuro" : "bg-white border-azul-oscuro/10 text-azul-oscuro hover:border-dorado"
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        <div className="lg:grid lg:grid-cols-[250px_1fr] lg:gap-8">
          <aside className="hidden lg:block">
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2 pb-6 [scrollbar-width:thin]">{panel}</div>
          </aside>

          <section className="min-w-0">
            <SearchBar value={q} onChange={setQ} />
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setSheet(true)}
                className="lg:hidden inline-flex items-center gap-2 rounded-full border border-azul-oscuro/20 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wide text-azul-oscuro"
              >
                Filtros{pills.length ? ` (${pills.length})` : ""}
              </button>
              <p className="text-sm text-azul-oscuro/70">
                {loading ? "Buscando..." : (
                  <>
                    <strong className="text-azul-oscuro">{total.toLocaleString("es-GT")}</strong> producto{total !== 1 ? "s" : ""}
                  </>
                )}
              </p>
            </div>

            {pills.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {pills.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={p.quitar}
                    className="inline-flex items-center gap-1.5 rounded-full bg-azul-oscuro text-white pl-3 pr-2 py-1 text-xs font-bold hover:bg-azul"
                    aria-label={`Quitar filtro ${p.label}`}
                  >
                    {p.label} <span className="text-white/70 text-sm leading-none">✕</span>
                  </button>
                ))}
                <button type="button" onClick={limpiar} className="text-xs font-bold text-azul underline underline-offset-2">
                  Limpiar todo
                </button>
              </div>
            )}

            <div className="mt-5">
              {loading && items.length === 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="aspect-[3/4] rounded-xl bg-white border border-azul-oscuro/10 animate-pulse" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-xl border border-azul-oscuro/10">
                  <p className="font-display text-2xl uppercase text-azul-oscuro mb-2">Sin resultados</p>
                  <p className="text-sm text-azul-oscuro/60">Prueba con otra búsqueda o escríbenos y te la buscamos.</p>
                  <button type="button" onClick={limpiar} className="mt-5 rounded-full bg-azul-oscuro text-white px-6 py-2.5 text-xs font-bold uppercase tracking-wide">
                    Limpiar filtros
                  </button>
                </div>
              ) : (
                <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 transition-opacity ${loading ? "opacity-50" : ""}`}>
                  {items.map((p) => (
                    <BPCard key={p.id} p={p} />
                  ))}
                </div>
              )}
            </div>

            {paginas > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={f.pagina <= 1}
                  onClick={() => irA(f.pagina - 1)}
                  className="rounded-full border-2 border-azul-oscuro/15 bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-azul-oscuro disabled:opacity-40"
                >
                  ← Anterior
                </button>
                <span className="text-sm text-azul-oscuro/70">
                  Página {f.pagina} de {paginas}
                </span>
                <button
                  type="button"
                  disabled={f.pagina >= paginas}
                  onClick={() => irA(f.pagina + 1)}
                  className="rounded-full border-2 border-azul-oscuro/15 bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-azul-oscuro disabled:opacity-40"
                >
                  Siguiente →
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {sheet && (
        <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filtros">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSheet(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] bg-crema rounded-t-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-azul-oscuro/10">
              <p className="font-display text-xl uppercase text-azul-oscuro">Filtros</p>
              <button type="button" onClick={() => setSheet(false)} className="text-2xl leading-none text-azul-oscuro" aria-label="Cerrar">
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{panel}</div>
            <div className="p-4 border-t border-azul-oscuro/10">
              <button
                type="button"
                onClick={() => setSheet(false)}
                className="w-full rounded-full bg-azul-oscuro text-white py-3.5 text-sm font-bold uppercase tracking-wide"
              >
                Ver {total.toLocaleString("es-GT")} producto{total !== 1 ? "s" : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
