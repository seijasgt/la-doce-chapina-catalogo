import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Product } from "@/lib/types";
import { onlyInStock, fmtQ } from "@/lib/utils";
import SiteNav from "@/components/landing/SiteNav";
import Footer from "@/components/Footer";
import ProductDetail from "@/components/product/ProductDetail";

// Se regenera cada minuto; además la página vuelve a revisar el stock al abrirse.
export const revalidate = 60;

/** El link es /producto/123-nombre-de-la-camisa: solo importa el número */
const parseId = (raw: string) => {
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};

async function getProduct(id: number): Promise<Product | null> {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*, product_sizes(*)")
      .eq("id", id)
      .eq("active", true)
      .maybeSingle();
    if (error || !data) return null;
    // Igual que el catálogo: el público solo ve lo que hay físicamente
    const [p] = onlyInStock([data as unknown as Product]);
    // Si se agotó, se muestra igual (como agotada) en lugar de dar error
    return p ?? { ...(data as unknown as Product), product_sizes: [] };
  } catch {
    return null;
  }
}

async function getRelated(p: Product): Promise<Product[]> {
  if (!p.team) return [];
  try {
    const { data } = await supabase
      .from("products")
      .select("*, product_sizes(*)")
      .eq("active", true)
      .eq("team", p.team)
      .neq("id", p.id)
      .order("created_at", { ascending: false })
      .limit(12);
    return onlyInStock((data ?? []) as unknown as Product[]).slice(0, 8);
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const id = parseId(params.id);
  const p = id ? await getProduct(id) : null;
  if (!p) return { title: "Camisa no encontrada — La Doce Chapina" };
  const title = `${p.name} — ${fmtQ(p.sale_price)} | La Doce Chapina`;
  const description =
    p.description?.trim() ||
    `Camisa ${p.name}${p.team ? ` de ${p.team}` : ""}. En stock en Guatemala, envío a todo el país.`;
  return {
    title,
    description,
    openGraph: { title, description, images: p.image_url ? [p.image_url] : undefined },
  };
}

export default async function ProductPage({ params }: { params: { id: string } }) {
  const id = parseId(params.id);
  const product = id ? await getProduct(id) : null;
  if (!product) notFound();
  const related = await getRelated(product);

  return (
    <main className="min-h-screen bg-crema">
      <SiteNav />
      <ProductDetail initial={product} related={related} />
      <Footer />
    </main>
  );
}
