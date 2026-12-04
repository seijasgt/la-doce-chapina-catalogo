import Link from "next/link";
import SiteNav from "@/components/landing/SiteNav";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-crema">
      <SiteNav />
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <p className="font-display text-3xl uppercase text-azul-oscuro">No encontramos esta camisa</p>
        <p className="mt-2 text-sm text-azul-oscuro/60">Puede que ya no esté disponible. Revisa lo que tenemos en stock.</p>
        <Link
          href="/catalogo"
          className="inline-block mt-6 rounded-full bg-dorado text-azul-oscuro px-6 py-3 text-xs font-bold uppercase tracking-wide"
        >
          Ver camisas en stock
        </Link>
      </div>
      <Footer />
    </main>
  );
}
