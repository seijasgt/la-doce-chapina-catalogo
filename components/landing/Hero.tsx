import Link from "next/link";
import type { Product } from "@/lib/types";
import { fmtQ } from "@/lib/utils";
import SocialLinks from "@/components/landing/SocialLinks";

type Props = {
  products: Product[];
  totalAvailable: number;
  modelsInStock: number;
  bajoPedidoHref: string;
  bajoPedidoExternal: boolean;
};

// Posición de cada camisa en el "abanico". La primera (la más nueva) va al centro y al frente.
// En celular van en abanico horizontal; en computadora, en collage grande.
const POS = [
  "left-[29%] top-0 w-[42%] z-30 rotate-[-2deg] md:left-[20%] md:top-[2%] md:w-[58%] md:rotate-[-3deg]",
  "left-[1%] top-[16%] w-[36%] z-10 rotate-[-12deg] md:left-0 md:top-[36%] md:w-[44%] md:rotate-[-11deg]",
  "right-[1%] top-[16%] w-[36%] z-20 rotate-[11deg] md:right-0 md:top-[42%] md:w-[44%] md:rotate-[8deg]",
];
const FLOAT = ["animate-flotar", "animate-flotar-lento", "animate-flotar-lento [animation-delay:-3s]"];

/** Portada: estadio de noche, el "12" gigante de dorsal y las camisas reales del stock flotando. */
export default function Hero({ products, totalAvailable, modelsInStock, bajoPedidoHref, bajoPedidoExternal }: Props) {
  return (
    <section className="relative overflow-hidden bg-azul-oscuro text-white isolate">
      {/* ── Ambiente de estadio ── */}
      <div aria-hidden className="absolute inset-0 -z-10">
        {/* fondo: azul profundo hacia abajo */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#1C3D6E_0%,#132C52_55%,#0D2142_100%)]" />
        {/* reflectores del estadio */}
        <div className="absolute -top-40 -left-40 w-[640px] h-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.16),transparent)]" />
        <div className="absolute -top-48 -right-32 w-[720px] h-[720px] rounded-full bg-[radial-gradient(closest-side,rgba(73,151,208,0.30),transparent)]" />
        {/* haces de luz */}
        <div className="absolute -top-24 left-[8%] w-[38%] h-[140%] origin-top rotate-[18deg] bg-[linear-gradient(180deg,rgba(255,255,255,0.07),transparent_70%)] blur-2xl" />
        <div className="absolute -top-24 right-[6%] w-[34%] h-[140%] origin-top -rotate-[20deg] bg-[linear-gradient(180deg,rgba(255,255,255,0.06),transparent_70%)] blur-2xl" />
        {/* franjas diagonales de camisola */}
        <div
          className="absolute inset-0 opacity-[0.045]"
          style={{ backgroundImage: "repeating-linear-gradient(135deg, #fff 0 2px, transparent 2px 28px)" }}
        />
        {/* líneas de la cancha: círculo central y medio campo */}
        <svg className="absolute left-1/2 -translate-x-1/2 bottom-[-55%] md:bottom-[-70%] w-[1100px] max-w-none opacity-[0.10]" viewBox="0 0 1100 1100" fill="none">
          <circle cx="550" cy="550" r="300" stroke="#fff" strokeWidth="3" />
          <circle cx="550" cy="550" r="8" fill="#fff" />
          <line x1="0" y1="550" x2="1100" y2="550" stroke="#fff" strokeWidth="3" />
        </svg>
        {/* línea dorada en el horizonte */}
        <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-dorado/70 to-transparent" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 pt-10 pb-20 sm:pt-16 sm:pb-28 grid md:grid-cols-[1.08fr_1fr] md:grid-rows-[auto_1fr] gap-x-10 items-center">
        {/* ── Titular ── */}
        <div className="md:self-end">
          <p className="hero-entra inline-flex items-center gap-2 rounded-full border border-dorado/40 bg-dorado/10 px-3 py-1 text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-dorado font-bold">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-70 animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#25D366]" />
            </span>
            Guatemala · Retro y actuales
          </p>
          <h1 className="mt-4 font-display uppercase leading-[0.88] text-[3.4rem] sm:text-7xl lg:text-[5.6rem] tracking-tight">
            <span className="hero-entra block [animation-delay:80ms]">La camisa de</span>
            <span className="hero-entra block [animation-delay:160ms]">tu equipo,</span>
            <span className="hero-entra block [animation-delay:240ms] text-brillo">lista para ti.</span>
          </h1>
        </div>

        {/* ── Escenario de camisas ── */}
        <div className="relative mt-7 md:mt-0 md:row-span-2 h-[185px] sm:h-[340px] md:h-[500px]">
          {/* el 12 gigante, como dorsal */}
          <span
            aria-hidden
            className="dorsal-12 absolute inset-x-0 -top-[14%] bottom-0 md:-top-[34%] md:-right-[6%] flex items-start justify-center font-display leading-none select-none text-[230px] sm:text-[320px] md:text-[440px] -z-0"
          >
            12
          </span>
          {/* resplandor dorado detrás */}
          <div aria-hidden className="absolute inset-[12%] rounded-full bg-dorado/25 blur-[70px]" />

          {products.length ? (
            products.slice(0, 3).map((p, i) => (
              <div key={p.id} className={`absolute ${POS[i]}`}>
                <div className={FLOAT[i]}>
                  <Link
                    href={`/catalogo?q=${encodeURIComponent(p.name)}`}
                    className="group relative block bg-white rounded-xl p-1.5 md:p-2 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.6)] ring-1 ring-black/5 transition-transform duration-300 hover:-translate-y-2 hover:scale-[1.04]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.image_url!}
                      alt={p.name}
                      width={400}
                      height={400}
                      loading="eager"
                      {...(i === 0 ? { fetchPriority: "high" as const } : {})}
                      className="w-full aspect-square object-cover rounded-lg"
                    />
                    {i === 0 && (
                      <span className="absolute -top-3 -right-3 md:-top-4 md:-right-4 rotate-[8deg] rounded-full bg-dorado text-azul-oscuro font-display text-sm md:text-lg px-3 py-1 md:px-4 md:py-1.5 shadow-lg">
                        {p.on_sale ? "Oferta " : ""}
                        {fmtQ(p.sale_price)}
                      </span>
                    )}
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="w-40 h-40 md:w-56 md:h-56 rounded-full bg-dorado flex items-center justify-center font-display text-azul-oscuro text-7xl md:text-8xl shadow-2xl">
                12
              </span>
            </div>
          )}
        </div>

        {/* ── Texto, botones y marcador ── */}
        <div className="mt-8 md:mt-6 md:self-start">
          <p className="hero-entra [animation-delay:320ms] text-white/75 text-base sm:text-lg max-w-md">
            Camisas de fútbol retro y de temporada, en stock o bajo pedido, con
            envío gratis a toda Guatemala.
          </p>
          <div className="hero-entra [animation-delay:400ms] mt-7 flex flex-col sm:flex-row gap-3">
            <Link
              href="/catalogo"
              className="btn-brillo relative overflow-hidden inline-flex justify-center items-center whitespace-nowrap rounded-full bg-dorado text-azul-oscuro px-7 py-4 text-sm font-bold uppercase tracking-[0.08em] shadow-[0_10px_30px_-8px_rgba(201,162,39,0.7)] hover:bg-white transition-colors"
            >
              Ver stock disponible →
            </Link>
            <a
              href={bajoPedidoHref}
              {...(bajoPedidoExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="inline-flex justify-center items-center whitespace-nowrap rounded-full border border-white/40 bg-white/5 backdrop-blur-sm px-7 py-4 text-sm font-bold uppercase tracking-[0.08em] hover:border-dorado hover:text-dorado transition-colors"
            >
              Ver catálogo bajo pedido
            </a>
          </div>

          {/* marcador con datos reales del stock */}
          {modelsInStock > 0 && (
            <dl className="hero-entra [animation-delay:480ms] mt-8 grid grid-cols-3 max-w-md rounded-2xl border border-white/10 bg-black/20 backdrop-blur-sm divide-x divide-white/10 overflow-hidden">
              <div className="px-3 py-3 text-center">
                <dt className="text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-white/55">Camisas listas</dt>
                <dd className="font-display text-2xl sm:text-3xl text-dorado tabular-nums">{totalAvailable}</dd>
              </div>
              <div className="px-3 py-3 text-center">
                <dt className="text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-white/55">Modelos</dt>
                <dd className="font-display text-2xl sm:text-3xl text-dorado tabular-nums">{modelsInStock}</dd>
              </div>
              <div className="px-3 py-3 text-center">
                <dt className="text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-white/55">Envío</dt>
                <dd className="font-display text-2xl sm:text-3xl text-dorado">Gratis</dd>
              </div>
            </dl>
          )}

          <SocialLinks className="hero-entra [animation-delay:560ms] mt-8" />
        </div>
      </div>
    </section>
  );
}
