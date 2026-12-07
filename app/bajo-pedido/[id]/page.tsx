import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { BP_SELECT, fotosGrandes, precioBase, type BPProduct } from "@/lib/bajoPedido";
import { fmtQ } from "@/lib/utils";
import SiteNav from "@/components/landing/SiteNav";
import Footer from "@/components/Footer";
import BPDetail from "@/components/bajo-pedido/BPDetail";

export const revalidate = 3600;

/** El link es /bajo-pedido/211838568-camisa-celtic-...: solo importa el número */
const parseId = (raw: string) => {
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};

async function getProduct(id: number): Promise<BPProduct | null> {
  const { data, error } = await supabase.from("bajo_pedido_productos").select(BP_SELECT).eq("id", id).maybeSingle();
  if (error || !data) return null;
  return data as unknown as BPProduct;
}

async function getRelated(p: BPProduct): Promise<BPProduct[]> {
  if (!p.equipo) return [];
  const { data } = await supabase
    .from("bajo_pedido_productos")
    .select(BP_SELECT)
    .eq("equipo", p.equipo)
    .neq("id", p.id)
    // Relacionados de niño solo para productos de niño
    [p.para === "Niño" ? "eq" : "neq"]("para", "Niño")
    .order("orden_tipo", { ascending: true })
    .order("id", { ascending: false })
    .limit(8);
  return (data ?? []) as unknown as BPProduct[];
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const id = parseId(params.id);
  const p = id ? await getProduct(id) : null;
  if (!p) return { title: "Producto no encontrado — La Doce Chapina" };
  const title = `${p.nombre} — ${fmtQ(precioBase(p))} | La Doce Chapina`;
  const description = `${p.nombre}. Bajo pedido, personalízala con nombre, número y parches. Envío a toda Guatemala.`;
  const img = fotosGrandes(p)[0];
  return { title, description, openGraph: { title, description, images: img ? [img] : undefined } };
}

export default async function BajoPedidoProductPage({ params }: { params: { id: string } }) {
  const id = parseId(params.id);
  const product = id ? await getProduct(id) : null;
  if (!product) notFound();
  const related = await getRelated(product);
  return (
    <main className="min-h-screen bg-crema">
      <SiteNav />
      <BPDetail product={product} related={related} />
      <Footer />
    </main>
  );
}
