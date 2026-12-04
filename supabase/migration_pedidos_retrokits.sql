-- ═══════════════════════════════════════════════════════════════
-- La Doce Chapina — Bandeja "Pedidos web" en RetroKits
-- Correr UNA vez en Supabase → SQL Editor, DESPUÉS de migration_pedidos.sql.
-- No borra ni cambia datos existentes.
--
-- Permite que RetroKits (que usa la misma llave pública que tus otras tablas)
-- vea los pedidos de la página, los marque como convertidos o descartados,
-- y guarde con qué venta se convirtió cada uno.
-- ═══════════════════════════════════════════════════════════════

alter table public.web_orders
  add column if not exists sale_id bigint references public.sales(id) on delete set null;

alter table public.web_orders drop constraint if exists web_orders_status_check;
alter table public.web_orders
  add constraint web_orders_status_check check (status in ('nuevo','convertido','descartado'));

drop policy if exists "web_orders_retrokits_read" on public.web_orders;
create policy "web_orders_retrokits_read" on public.web_orders
  for select to anon, authenticated using (true);

drop policy if exists "web_orders_retrokits_update" on public.web_orders;
create policy "web_orders_retrokits_update" on public.web_orders
  for update to anon, authenticated using (true) with check (true);

-- Sin política de DELETE: los pedidos web no se pueden borrar, solo descartar.
