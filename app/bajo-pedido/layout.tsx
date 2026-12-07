import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bajo pedido — Camisas personalizadas | La Doce Chapina",
  description:
    "Miles de camisas de clubes, selecciones y retro. Personalízala con nombre, número y parches y te la traemos. Envío a toda Guatemala.",
};

export default function BajoPedidoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
