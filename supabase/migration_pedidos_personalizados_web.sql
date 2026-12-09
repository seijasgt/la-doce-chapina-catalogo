-- ═══════════════════════════════════════════════════════════════
-- La Doce Chapina — Pedidos personalizados ordenados + pedidos bajo pedido de la web
-- Solo agrega columnas y una función. No borra ni cambia datos existentes
-- (las Notas con "__ITEMS__" se quedan como están; las camisas se copian a "items").
-- ═══════════════════════════════════════════════════════════════

-- 1) Lista de camisas de cada pedido y datos nuevos del cliente / pedido
alter table public.custom_orders
  add column if not exists items jsonb,               -- [{model,size,qty,manga_larga,player_name,player_number,patches,price,photo_url,link,product_id}]
  add column if not exists customer_email text,
  add column if not exists department text,
  add column if not exists municipality text,
  add column if not exists address_reference text,
  add column if not exists order_ref text,            -- ej. L12-1209-K7Q (mismo número del mensaje de WhatsApp y de Pedidos web)
  add column if not exists advance_required numeric,  -- anticipo que se le pidió al cliente (50%)
  add column if not exists payment_method text,       -- cómo paga el resto: contra_entrega | transferencia
  add column if not exists source text not null default 'manual';  -- manual | web

create index if not exists custom_orders_order_ref_idx on public.custom_orders (order_ref);

-- 2) Copiar las camisas de los pedidos que ya existen a "items"
update public.custom_orders o
set items = (
  select jsonb_agg(jsonb_build_object(
    'model', coalesce(i->>'model',''),
    'size', coalesce(i->>'size',''),
    'qty', coalesce(nullif(i->>'qty','')::numeric::int, 1),
    'manga_larga', (coalesce(i->>'model','') ~* 'manga\s*larga'),
    'player_name', coalesce(i->>'player_name',''),
    'player_number', coalesce(i->>'player_number',''),
    'patches', coalesce(i->>'patches',''),
    'price', null,
    'photo_url', coalesce(i->>'photo_url',''),
    'link', coalesce(i->>'link','')
  ))
  from jsonb_array_elements(substring(o.notes from position('__ITEMS__:' in o.notes) + 10)::jsonb) i
)
where o.items is null and o.notes like '%\_\_ITEMS\_\_:%';

update public.custom_orders o
set items = jsonb_build_array(jsonb_build_object(
  'model', coalesce(o.shirt_model,''),
  'size', coalesce(o.size,''),
  'qty', coalesce(o.quantity,1),
  'manga_larga', (coalesce(o.shirt_model,'') ~* 'manga\s*larga'),
  'player_name', coalesce(o.player_name,''),
  'player_number', coalesce(o.player_number,''),
  'patches', coalesce(o.patches,''),
  'price', o.total_amount,
  'photo_url', coalesce(o.photo_url,''),
  'link', coalesce(o.link,'')
))
where o.items is null and coalesce(o.shirt_model,'') <> '';

-- 3) La web agrega pedidos bajo pedido SOLO por esta función: siempre entran como
--    "por_confirmar", con anticipo pagado Q0, y los totales se calculan aquí.
create or replace function public.crear_pedido_personalizado_web(p jsonb)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  its jsonb := p->'items';
  clean jsonb;
  total numeric;
  first jsonb;
  new_id bigint;
  addr text;
begin
  if jsonb_typeof(its) <> 'array' or jsonb_array_length(its) = 0 or jsonb_array_length(its) > 40 then
    raise exception 'items inválidos';
  end if;
  if length(coalesce(p->>'customer_name','')) < 3 or length(p->>'customer_name') > 120 then
    raise exception 'nombre inválido';
  end if;

  select jsonb_agg(jsonb_build_object(
      'model', left(coalesce(i->>'model',''), 200),
      'size', left(coalesce(i->>'size',''), 20),
      'qty', greatest(1, least(50, coalesce(nullif(i->>'qty','')::int, 1))),
      'manga_larga', coalesce((i->>'manga_larga')::boolean, false),
      'player_name', left(coalesce(i->>'player_name',''), 40),
      'player_number', left(coalesce(i->>'player_number',''), 10),
      'patches', left(coalesce(i->>'patches',''), 200),
      'price', greatest(0, least(5000, coalesce(nullif(i->>'price','')::numeric, 0))),
      'photo_url', left(coalesce(i->>'photo_url',''), 500),
      'link', left(coalesce(i->>'link',''), 500),
      'product_id', nullif(i->>'product_id','')::bigint
    )),
    sum(greatest(1, least(50, coalesce(nullif(i->>'qty','')::int, 1)))
        * greatest(0, least(5000, coalesce(nullif(i->>'price','')::numeric, 0))))
  into clean, total
  from jsonb_array_elements(its) i;

  first := clean->0;
  addr := concat_ws(', ', nullif(left(p->>'address',300),''), nullif(left(p->>'municipality',80),''), nullif(left(p->>'department',40),''));

  insert into public.custom_orders (
    customer_name, customer_phone, customer_address, customer_email, department, municipality, address_reference,
    order_ref, payment_method, notes, items,
    shirt_model, size, quantity, player_name, player_number, patches, link, photo_url,
    total_amount, advance_required, advance_payment, status, source, sale_channel
  ) values (
    left(p->>'customer_name',120), left(p->>'phone',20), addr, left(lower(p->>'email'),120),
    left(p->>'department',40), left(p->>'municipality',80), nullif(left(p->>'address_reference',300),''),
    left(p->>'order_ref',30), left(p->>'payment_method',30), nullif(left(p->>'notes',1000),''), clean,
    (select string_agg(format('%s (%s x%s)', x->>'model', x->>'size', x->>'qty'), ' | ') from jsonb_array_elements(clean) x),
    first->>'size', (select sum((x->>'qty')::int) from jsonb_array_elements(clean) x),
    first->>'player_name', first->>'player_number', first->>'patches', first->>'link', first->>'photo_url',
    total, ceil(total * 0.5), 0, 'por_confirmar', 'web', 'Página web'
  ) returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.crear_pedido_personalizado_web(jsonb) from public;
grant execute on function public.crear_pedido_personalizado_web(jsonb) to anon, authenticated;
