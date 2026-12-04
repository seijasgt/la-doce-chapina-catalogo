"use client";

export default function QtyStepper({
  value,
  max,
  onChange,
  size = "md",
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
  size?: "sm" | "md";
}) {
  const h = size === "sm" ? "h-8 w-8 text-base" : "h-11 w-11 text-lg";
  return (
    <div className="inline-flex items-center rounded-md border border-azul-oscuro/20 bg-white">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        className={`${h} flex items-center justify-center text-azul-oscuro disabled:text-azul-oscuro/25`}
        aria-label="Quitar una"
      >
        −
      </button>
      <span className={`min-w-[2rem] text-center font-bold text-azul-oscuro ${size === "sm" ? "text-sm" : ""}`}>
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        className={`${h} flex items-center justify-center text-azul-oscuro disabled:text-azul-oscuro/25`}
        aria-label="Agregar una"
      >
        +
      </button>
    </div>
  );
}
