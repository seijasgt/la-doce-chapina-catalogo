import { fmtQ } from "./utils";
import { whatsAppLink } from "./site";
import type { CartItem } from "./cart";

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
  { id: "tarjeta", label: "Tarjeta", help: "Te enviamos un link de pago por WhatsApp." },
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

/** Arma el mensaje completo del pedido para WhatsApp */
export function buildOrderMessage(items: CartItem[], c: CustomerInfo, ref: string): string {
  const { units, subtotal } = cartTotals(items);
  const pay = PAYMENT_METHODS.find((p) => p.id === c.payment)!;
  const phone = phoneDigits(c.phone);
  const lines = [
    `¡Hola! Quiero hacer este pedido 🛒`,
    ``,
    `*Pedido ${ref}*`,
    ...items.map(
      (i, n) =>
        `${n + 1}. ${i.name} — Talla ${i.size} × ${i.qty} — ${fmtQ(i.price * i.qty)}${i.sku ? ` (${i.sku})` : ""}`
    ),
    ``,
    `*Subtotal (${units} camisa${units !== 1 ? "s" : ""}): ${fmtQ(subtotal)}*`,
    `Envío: por confirmar (entrega en 1 a 2 días)`,
    ``,
    `*Mis datos*`,
    `Nombre: ${c.name.trim()}`,
    `Teléfono: ${phone.slice(0, 4)}-${phone.slice(4)}`,
    `Correo: ${c.email.trim()}`,
    `Departamento: ${c.department}`,
    `Municipio: ${c.municipality.trim()}`,
    `Dirección: ${c.address.trim()}`,
    ...(c.reference.trim() ? [`Referencias: ${c.reference.trim()}`] : []),
    `Pago: ${pay.label}`,
    ...(c.notes.trim() ? [``, `Notas: ${c.notes.trim()}`] : []),
  ];
  return lines.join("\n");
}

export const orderWhatsAppLink = (items: CartItem[], c: CustomerInfo, ref: string) =>
  whatsAppLink(buildOrderMessage(items, c, ref));
