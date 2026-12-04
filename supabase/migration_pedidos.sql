-- ═══════════════════════════════════════════════════════════════
-- La Doce Chapina — Pedidos de la página web (checkout por WhatsApp)
-- Correr UNA vez en Supabase → SQL Editor. No borra ni cambia datos existentes.
--
-- Cada vez que un cliente presiona "Enviar pedido por WhatsApp" se guarda
-- una fila aquí con sus datos (incluido el correo) y lo que pidió.
-- Los clientes solo pueden AGREGAR pedidos: nadie puede leerlos desde la
-- página pública. Tú los ves en Supabase → Table Editor → web_orders.
-- ═══════════════════════════════════════════════════════════════

create table if not exists public.web_orders (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  order_ref text not null,               -- ej. L12-1204-K7Q (el mismo del mensaje de WhatsApp)
  customer_name text not null,
  phone text not null,
  email text not null,
  department text not null,
  municipality text not null,
  address text not null,
  address_reference text,
  payment_method text not null,          -- contra_entrega | transferencia | tarjeta
  notes text,
  items jsonb not null,                  -- [{product_id, name, sku, size, qty, price}]
  units int not null,
  subtotal numeric(10,2) not null,
  status text not null default 'nuevo'   -- para que lo vayas cambiando: nuevo, confirmado, enviado...
);

create index if not exists web_orders_created_idx on public.web_orders (created_at desc);
create index if not exists web_orders_email_idx on public.web_orders (lower(email));

alter table public.web_orders enable row level security;

drop policy if exists "web_orders_public_insert" on public.web_orders;
create policy "web_orders_public_insert" on public.web_orders
  for insert to anon, authenticated
  with check (status = 'nuevo');
