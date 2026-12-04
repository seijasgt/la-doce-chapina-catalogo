import type { SizeChart } from "@/lib/sizeChart";

export default function SizeChartTable({ chart, highlight }: { chart: SizeChart; highlight?: string | null }) {
  const isKids = chart.title === "Niño";
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-azul-oscuro">{chart.title}</p>
      <p className="text-xs text-azul-oscuro/60 mt-0.5 mb-2">{chart.note}</p>
      <div className="overflow-x-auto rounded-lg border border-azul-oscuro/10 bg-white">
        <table className="w-full text-sm text-azul-oscuro">
          <thead>
            <tr className="bg-azul-oscuro text-white text-[11px] uppercase tracking-wide">
              <th className="text-left px-3 py-2 font-bold">Talla</th>
              <th className="text-left px-3 py-2 font-bold">Ancho (cm)</th>
              <th className="text-left px-3 py-2 font-bold">Largo (cm)</th>
              <th className="text-left px-3 py-2 font-bold">{isKids ? "Edad" : "Estatura"}</th>
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((r) => (
              <tr
                key={r.size}
                className={`border-t border-azul-oscuro/10 ${r.size === highlight ? "bg-dorado/20 font-bold" : ""}`}
              >
                <td className="px-3 py-2 font-bold">{r.size}</td>
                <td className="px-3 py-2">{r.width}</td>
                <td className="px-3 py-2">{r.length}</td>
                <td className="px-3 py-2 text-azul-oscuro/70">{r.height}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
