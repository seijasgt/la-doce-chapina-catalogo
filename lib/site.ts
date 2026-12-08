/**
 * Textos y datos generales de la tienda.
 * Todo lo que se puede cambiar sin tocar diseño vive aquí:
 * redes, links, preguntas frecuentes, pasos de "cómo funciona".
 */

export const SITE = {
  name: "La Doce Chapina",
  tagline: "Camisas de fútbol retro y actuales en Guatemala",
  instagramUrl: "https://www.instagram.com/la_12_chapina/",
  tiktokUrl: "https://www.tiktok.com/@la_12_chapina?lang=es",
  facebookUrl: undefined as string | undefined,
  // Catálogo bajo pedido dentro de esta tienda (antes estaba en Netlify)
  bajoPedidoHref: "/bajo-pedido",
};

export const HOW_IT_WORKS = [
  {
    n: "1",
    title: "Elige tu camisa",
    text: "Explora nuestro catálogo en stock o el catálogo bajo pedido, escoge tu modelo y personalízalo a tu gusto.",
  },
  {
    n: "2",
    title: "Confirma tu pedido",
    text: "Confírmalo con nosotros por WhatsApp con un solo clic. Paga por transferencia o en efectivo al recibir.",
  },
  {
    n: "3",
    title: "Recíbela en casa",
    text: "Te llega en 1 a 2 días a cualquier parte de Guatemala con Forza Delivery o Cargo Expreso, y te damos seguimiento por WhatsApp hasta que la recibas.",
  },
];

export const FAQ = [
  {
    q: "¿Hacen envíos a todo el país?",
    a: "Sí, y el envío es gratis. Enviamos a todos los departamentos de Guatemala con Forza Delivery y Cargo Expreso. Tu pedido llega en 1 a 2 días y te damos seguimiento por WhatsApp hasta que tu camisa llegue.",
  },
  {
    q: "¿Cómo puedo pagar?",
    a: "Por transferencia bancaria o depósito, o en efectivo al recibir tu pedido. En los pedidos personalizados se paga un anticipo del 50% al hacer el pedido.",
  },
  {
    q: "¿Qué es un pedido personalizado (bajo pedido)?",
    a: "Si la camisa que buscas no está en stock, la pedimos para ti, con el nombre, número y parches que quieras. Búscala en nuestro catálogo bajo pedido, personalízala y haz tu pedido; como es un producto importado, llega en 4 a 6 semanas. Se paga un anticipo del 50% al hacer el pedido y el resto al recibirlo.",
  },
  {
    q: "¿Qué tallas manejan?",
    a: "Tallas de adulto de S a XXL y tallas de niño. En cada camisa ves exactamente qué tallas hay disponibles.",
  },
];

/** true si el link sale de esta página (se abre en otra pestaña) */
export const isExternal = (href: string) => /^https?:\/\//.test(href);

/** Link general de WhatsApp con mensaje prellenado */
export function whatsAppLink(message: string): string {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export const WA_GENERAL = "Hola, vi la página de La Doce Chapina y quiero información.";
export const WA_BAJO_PEDIDO =
  "Hola, quiero cotizar una camisa bajo pedido. Modelo: ___ · Talla: ___ · Nombre y número (opcional): ___";
