/**
 * Catálogo bajo pedido: camisas que no están en stock y se traen para el cliente.
 * Los productos viven en Supabase (tabla bajo_pedido_productos) y las fotos en
 * Supabase Storage (bucket "bajo-pedido"). Precios y opciones se cambian aquí.
 */

export type BPProduct = {
  id: number;
  nombre: string;
  equipo: string | null;
  liga: string | null;
  tipo: string; // Camisa | Chaqueta y sudadero | Entrenamiento | Short
  prenda: string; // Camisa, Short, Chaqueta, Polo, Conjunto de entrenamiento...
  version: string; // Aficionado | Jugador
  epoca: string; // Actual | Retro
  temporada: string | null;
  para: string; // Hombre | Mujer | Niño
  manga_larga: boolean;
  variante: string | null;
  titulo_original: string;
  fotos: string[] | null;
  fotos_mini: string[] | null;
};

export const BP_SELECT =
  "id,nombre,equipo,liga,tipo,prenda,version,epoca,temporada,para,manga_larga,variante,titulo_original,fotos,fotos_mini";

// ── Precios (en quetzales) ──
export const PRECIOS = {
  fan: 300, // camisa versión aficionado o retro
  jugador: 320, // camisa versión jugador
  nino: 300,
  short: 120,
  chaqueta: 450, // chaquetas, sudaderos, rompevientos y conjuntos de entrenamiento
  dorsal: 30, // nombre y/o número
  mangaLarga: 30, // pedir en manga larga una camisa que viene en manga corta
  parche: 10, // cada parche
};

/** Precio base de un producto, sin personalización */
export function precioBase(p: Pick<BPProduct, "tipo" | "version" | "para" | "manga_larga">): number {
  if (p.tipo === "Short") return PRECIOS.short;
  if (p.tipo === "Chaqueta y sudadero") return PRECIOS.chaqueta;
  // Camisas que ya vienen de manga larga: Q330 (aficionado y niño) / Q350 (jugador)
  const extraManga = p.tipo === "Camisa" && p.manga_larga ? PRECIOS.mangaLarga : 0;
  if (p.para === "Niño") return PRECIOS.nino + extraManga;
  if (p.version === "Jugador") return PRECIOS.jugador + extraManga;
  return PRECIOS.fan + extraManga;
}

/** Se puede poner nombre, número y parches (camisas y playeras, no chaquetas ni shorts) */
export const personalizable = (p: Pick<BPProduct, "tipo">) => p.tipo === "Camisa" || p.tipo === "Entrenamiento";

/** Camisas de manga corta que se pueden pedir en manga larga */
export const puedeMangaLarga = (p: Pick<BPProduct, "tipo" | "manga_larga">) => p.tipo === "Camisa" && !p.manga_larga;

export const PARCHES = [
  "Champions League",
  "Europa League",
  "Liga del equipo",
  "Copa del Mundo",
  "Copa América",
  "Campeón del mundo",
];

/** Lo que se le dice al cliente sobre los pedidos personalizados */
export const BAJO_PEDIDO_SEMANAS = "4 a 6 semanas";
export const ANTICIPO_PCT = 50;
export const BAJO_PEDIDO_NOTA = `Es importado: llega en ${BAJO_PEDIDO_SEMANAS}. Pagas ${ANTICIPO_PCT}% de anticipo al hacer el pedido y el resto al recibirlo.`;
/** Anticipo (redondeado hacia arriba al quetzal) */
export const anticipo = (monto: number) => Math.ceil((monto * ANTICIPO_PCT) / 100);

// ── Tallas ──
const ADULTO = ["S", "M", "L", "XL", "XXL"];
const NINO = ["16", "18", "20", "22", "24", "26", "28"];
const BEBE = ["9-12 meses"];

/** Tallas disponibles. Adulto siempre hasta XXL (desde M si el proveedor solo la tiene desde M). */
export function tallas(p: Pick<BPProduct, "para" | "titulo_original">): string[] {
  const t = p.titulo_original.toUpperCase();
  if (p.para === "Niño") {
    if (/BABY|9-?12/.test(t)) return BEBE;
    return /16\s*-\s*30/.test(t) ? [...NINO, "30"] : NINO;
  }
  const desde = /\bM\s*-\s*\d?X/.test(t) ? "M" : "S";
  return ADULTO.slice(ADULTO.indexOf(desde));
}

/** Tabla de tallas de bajo pedido: solo hasta XXL */
export function tablaHastaXXL<T extends { rows: { size: string }[] }>(chart: T): T {
  return {
    ...chart,
    rows: chart.rows.filter((r) => r.size !== "3XL" && r.size !== "4XL").map((r) => (r.size === "2XL" ? { ...r, size: "XXL" } : r)),
  };
}

// ── Fotos y links ──
const STORAGE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/bajo-pedido/`;
export const fotoUrl = (path: string) => STORAGE + path;
export const fotosGrandes = (p: Pick<BPProduct, "fotos">) => (p.fotos ?? []).map(fotoUrl);
export const fotoPortada = (p: Pick<BPProduct, "fotos" | "fotos_mini">) => {
  const f = p.fotos_mini?.[0] ?? p.fotos?.[0];
  return f ? fotoUrl(f) : null;
};

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
export const bpHref = (p: Pick<BPProduct, "id" | "nombre">) => `/bajo-pedido/${p.id}-${slug(p.nombre)}`;

/** Texto para buscar, sin tildes (igual que la columna "busqueda" de Supabase) */
export const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[%_,()]/g, " ")
    .trim();

// ── Filtros del catálogo ──
export const FILTROS = {
  tipo: ["Camisa", "Chaqueta y sudadero", "Entrenamiento", "Short"],
  version: ["Aficionado", "Jugador"],
  epoca: ["Actual", "Retro"],
  para: ["Hombre", "Mujer", "Niño"],
} as const;

export const ETIQUETA_FILTRO: Record<keyof typeof FILTROS, string> = {
  tipo: "Tipo",
  version: "Versión",
  epoca: "Época",
  para: "Para",
};

export const ETIQUETA_VALOR: Record<string, string> = {
  Camisa: "Camisas",
  "Chaqueta y sudadero": "Chaquetas y sudaderos",
  Entrenamiento: "Entrenamiento y polos",
  Short: "Shorts",
  Aficionado: "Aficionado",
  Jugador: "Versión jugador",
  Actual: "Actuales",
  Retro: "Retro",
  Hombre: "Hombre",
  Mujer: "Mujer",
  Niño: "Niño",
};

/** Orden de las ligas en el filtro */
export const LIGAS_ORDEN = [
  "Selecciones",
  "La Liga",
  "Premier League",
  "Serie A",
  "Bundesliga",
  "Ligue 1",
  "Liga MX",
  "Primeira Liga",
  "Liga argentina",
  "Liga brasileña",
  "MLS",
  "Eredivisie",
  "Liga escocesa",
  "Liga chilena",
  "Liga saudí",
  "Otras ligas",
  "Kings League",
  "Especiales",
];

export type BPFiltros = {
  q: string;
  tipo: string;
  version: string;
  epoca: string;
  para: string;
  liga: string;
  equipo: string;
  manga: boolean;
  pagina: number;
};

export const FILTROS_VACIOS: BPFiltros = {
  q: "",
  tipo: "",
  version: "",
  epoca: "",
  para: "",
  liga: "",
  equipo: "",
  manga: false,
  pagina: 1,
};

export function filtrosDesdeURL(search: string): BPFiltros {
  const u = new URLSearchParams(search);
  return {
    q: u.get("q") ?? "",
    tipo: u.get("tipo") ?? "",
    version: u.get("version") ?? "",
    epoca: u.get("epoca") ?? "",
    para: u.get("para") ?? "",
    liga: u.get("liga") ?? "",
    equipo: u.get("equipo") ?? "",
    manga: u.get("manga") === "1",
    pagina: Math.max(1, parseInt(u.get("pagina") ?? "1", 10) || 1),
  };
}

export function filtrosAURL(f: BPFiltros): string {
  const u = new URLSearchParams();
  (["q", "tipo", "version", "epoca", "para", "liga", "equipo"] as const).forEach((k) => f[k] && u.set(k, f[k]));
  if (f.manga) u.set("manga", "1");
  if (f.pagina > 1) u.set("pagina", String(f.pagina));
  const s = u.toString();
  return s ? `?${s}` : "";
}
