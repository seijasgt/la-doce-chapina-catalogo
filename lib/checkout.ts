import { fmtQ } from "./utils";
import { whatsAppLink } from "./site";
import { customLabel, type CartItem } from "./cart";
import { ANTICIPO_PCT, BAJO_PEDIDO_NOTA, anticipo } from "./bajoPedido";

export const DEPARTAMENTOS = [
  "Guatemala",
  "Alta Verapaz",
  "Baja Verapaz",
  "Chimaltenango",
  "Chiquimula",
  "El Progreso",
  "Escuintla",
  "Huehuetenango",
  "Izabal",
  "Jalapa",
  "Jutiapa",
  "Petén",
  "Quetzaltenango",
  "Quiché",
  "Retalhuleu",
  "Sacatepéquez",
  "San Marcos",
  "Santa Rosa",
  "Sololá",
  "Suchitepéquez",
  "Totonicapán",
  "Zacapa",
];

export const PAYMENT_METHODS = [
  { id: "contra_entrega", label: "Contra entrega", help: "Pagas en efectivo al recibir tu pedido." },
  { id: "transferencia", label: "Transferencia o depósito", help: "Te enviamos los datos de la cuenta por WhatsApp." },
] as const;

export type PaymentId = (typeof PAYMENT_METHODS)[number]["id"];

export type CustomerInfo = {
  name: string;
  phone: string;
  email: string;
  department: string;
  municipality: string;
  address: string;
  reference: string;
  payment: PaymentId;
  notes: string;
};

export const EMPTY_CUSTOMER: CustomerInfo = {
  name: "",
  phone: "",
  email: "",
  department: "",
  municipality: "",
  address: "",
  reference: "",
  payment: "contra_entrega",
  notes: "",
};

/** Lo que se le promete al cliente sobre la entrega (se muestra en producto, carrito y checkout) */
export const DELIVERY_PROMISE = "Recíbela en 1 a 2 días";
export const FOLLOW_UP = "Te damos seguimiento de tu pedido por WhatsApp hasta que llegue";

export type CustomerErrors = Partial<Record<keyof CustomerInfo, string>>;

export const phoneDigits = (s: string) => s.replace(/\D/g, "").replace(/^502(?=\d{8}$)/, "");

export function validateCustomer(c: CustomerInfo): CustomerErrors {
  const e: CustomerErrors = {};
  if (c.name.trim().length < 3) e.name = "Escribe tu nombre completo.";
  if (phoneDigits(c.phone).length !== 8) e.phone = "El teléfono debe tener 8 dígitos.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) e.email = "Escribe un correo válido, ej. nombre@gmail.com.";
  if (!c.department) e.department = "Elige tu departamento.";
  if (c.municipality.trim().length < 2) e.municipality = "Escribe tu municipio.";
  if (c.address.trim().length < 6) e.address = "Escribe tu dirección completa.";
  return e;
}

/** Número corto para identificar el pedido en WhatsApp, ej. L12-1204-K7Q */
export function orderRef(d = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rnd = Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `L12-${mm}${dd}-${rnd}`;
}

export function cartTotals(items: CartItem[]) {
  const units = items.reduce((a, i) => a + i.qty, 0);
  const subtotal = items.reduce((a, i) => a + i.qty * i.price, 0);
  return { units, subtotal };
}

/** Cómo se divide el pago cuando hay productos bajo pedido: anticipo hoy y el resto al recibir */
export function pagos(items: CartItem[]) {
  const { subtotal } = cartTotals(items);
  const pedido = items.filter((i) => i.kind === "pedido").reduce((a, i) => a + i.qty * i.price, 0);
  const hoy = anticipo(pedido);
  return { pedido, anticipo: hoy, alRecibir: subtotal - hoy };
}

export const metodoPago = (id: string) => PAYMENT_METHODS.find((p) => p.id === id) ?? PAYMENT_METHODS[0];

/** Arma el mensaje completo del pedido para WhatsApp */
export function buildOrderMessage(items: CartItem[], c: CustomerInfo, ref: string): string {
  const { units, subtotal } = cartTotals(items);
  const pay = metodoPago(c.payment);
  const pg = pagos(items);
  const phone = phoneDigits(c.phone);
  const lines = [
    `¡Hola! Quiero hacer este pedido 🛒`,
    ``,
    `*Pedido ${ref}*`,
    ...items.map((i, n) => {
      const line = `${n + 1}. ${i.name} — Talla ${i.size} × ${i.qty} — ${fmtQ(i.price * i.qty)}${i.sku ? ` (${i.sku})` : ""}`;
      if (i.kind !== "pedido") return line;
      const extra = customLabel(i.custom);
      return `${line}\n   🧵 Bajo pedido${extra ? ` · ${extra}` : ""} (código ${i.productId})`;
    }),
    ``,
    `*Subtotal (${units} camisa${units !== 1 ? "s" : ""}): ${fmtQ(subtotal)}*`,
    items.some((i) => i.kind !== "pedido") ? `Envío: por confirmar (en stock: entrega en 1 a 2 días)` : `Envío: por confirmar`,
    ...(pg.pedido > 0
      ? [
          `Bajo pedido: ${BAJO_PEDIDO_NOTA}`,
          `*Anticipo ${ANTICIPO_PCT}% (bajo pedido): ${fmtQ(pg.anticipo)}* — por transferencia o depósito`,
          `Resto al recibir: ${fmtQ(pg.alRecibir)} + envío`,
        ]
      : []),
    ``,
    `*Mis datos*`,
    `Nombre: ${c.name.trim()}`,
    `Teléfono: ${phone.slice(0, 4)}-${phone.slice(4)}`,
    `Correo: ${c.email.trim()}`,
    `Departamento: ${c.department}`,
    `Municipio: ${c.municipality.trim()}`,
    `Dirección: ${c.address.trim()}`,
    ...(c.reference.trim() ? [`Referencias: ${c.reference.trim()}`] : []),
    pg.pedido > 0 ? `Pago del resto: ${pay.label}` : `Pago: ${pay.label}`,
    ...(c.notes.trim() ? [``, `Notas: ${c.notes.trim()}`] : []),
  ];
  return lines.join("\n");
}

/** Fila para la tabla web_orders de Supabase (ver supabase/migration_pedidos.sql) */
export function orderRow(items: CartItem[], c: CustomerInfo, ref: string) {
  const { units, subtotal } = cartTotals(items);
  return {
    order_ref: ref,
    customer_name: c.name.trim(),
    phone: phoneDigits(c.phone),
    email: c.email.trim().toLowerCase(),
    department: c.department,
    municipality: c.municipality.trim(),
    address: c.address.trim(),
    address_reference: c.reference.trim() || null,
    payment_method: c.payment,
    notes: c.notes.trim() || null,
    items: items.map((i) => ({
      product_id: i.productId,
      name: i.name,
      sku: i.sku,
      size: i.size,
      qty: i.qty,
      price: i.price,
      ...(i.kind === "pedido" ? { tipo: "bajo_pedido", personalizacion: i.custom ?? null } : {}),
    })),
    units,
    subtotal,
  };
}

export const orderWhatsAppLink = (items: CartItem[], c: CustomerInfo, ref: string) =>
  whatsAppLink(buildOrderMessage(items, c, ref));
