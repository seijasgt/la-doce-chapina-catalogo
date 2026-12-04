/**
 * Tabla de tallas.
 *
 * ⚠️ MEDIDAS DE REFERENCIA: son las medidas típicas de camisas de fútbol
 * (versión aficionado y versión jugador). Cámbialas aquí por las medidas reales
 * de tu proveedor y se actualizan en todas las camisas.
 *
 * Ancho = de axila a axila, con la camisa extendida. Largo = del hombro al borde de abajo.
 */

export type SizeRow = { size: string; width: number; length: number; height: string };

export type SizeChart = { title: string; note: string; rows: SizeRow[] };

export const FAN_CHART: SizeChart = {
  title: "Versión aficionado",
  note: "Corte normal y cómodo. Si estás entre dos tallas, elige la más grande.",
  rows: [
    { size: "S", width: 49, length: 69, height: "1.60 – 1.68 m" },
    { size: "M", width: 51, length: 71, height: "1.68 – 1.75 m" },
    { size: "L", width: 53, length: 73, height: "1.75 – 1.80 m" },
    { size: "XL", width: 55, length: 75, height: "1.80 – 1.85 m" },
    { size: "2XL", width: 57, length: 77, height: "1.85 – 1.90 m" },
    { size: "3XL", width: 60, length: 79, height: "1.88 – 1.93 m" },
    { size: "4XL", width: 63, length: 81, height: "1.90 – 1.95 m" },
  ],
};

export const PLAYER_CHART: SizeChart = {
  title: "Versión jugador",
  note: "Corte ajustado al cuerpo. Te recomendamos pedir una talla más de la que usas normalmente.",
  rows: [
    { size: "S", width: 46, length: 67, height: "1.60 – 1.68 m" },
    { size: "M", width: 48, length: 69, height: "1.68 – 1.75 m" },
    { size: "L", width: 50, length: 71, height: "1.75 – 1.80 m" },
    { size: "XL", width: 52, length: 73, height: "1.80 – 1.85 m" },
    { size: "2XL", width: 54, length: 75, height: "1.85 – 1.90 m" },
    { size: "3XL", width: 57, length: 77, height: "1.88 – 1.93 m" },
    { size: "4XL", width: 60, length: 79, height: "1.90 – 1.95 m" },
  ],
};

export const KIDS_CHART: SizeChart = {
  title: "Niño",
  note: "La talla de niño corresponde aproximadamente a la edad.",
  rows: [
    { size: "16", width: 37, length: 50, height: "4 – 5 años" },
    { size: "18", width: 39, length: 53, height: "5 – 6 años" },
    { size: "20", width: 41, length: 56, height: "6 – 7 años" },
    { size: "22", width: 43, length: 59, height: "8 – 9 años" },
    { size: "24", width: 45, length: 62, height: "10 – 11 años" },
    { size: "26", width: 47, length: 65, height: "12 – 13 años" },
    { size: "28", width: 49, length: 68, height: "13 – 14 años" },
  ],
};

const ADULT = new Set(FAN_CHART.rows.map((r) => r.size));

/** Elige las tablas que aplican a la camisa (jugador o aficionado, y niño si tiene tallas de niño). */
export function chartsFor(p: { collections?: string[] | null; product_sizes?: { size: string }[] }): SizeChart[] {
  const isPlayer = (p.collections ?? []).includes("Versión jugador");
  const sizes = (p.product_sizes ?? []).map((v) => v.size);
  const hasKids = sizes.some((s) => !ADULT.has(s));
  const hasAdult = sizes.length === 0 || sizes.some((s) => ADULT.has(s));
  const charts: SizeChart[] = [];
  if (hasAdult) charts.push(isPlayer ? PLAYER_CHART : FAN_CHART);
  if (hasKids) charts.push(KIDS_CHART);
  return charts;
}
