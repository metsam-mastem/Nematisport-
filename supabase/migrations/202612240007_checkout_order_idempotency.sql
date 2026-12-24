alter table public.commerce_orders add column if not exists idempotency_key text;
create unique index if not exists commerce_orders_idempotency_key_uidx on public.commerce_orders(idempotency_key) where idempotency_key is not null;

create or replace function public.create_commerce_order(
  p_customer_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_notes text,
  p_items jsonb,
  p_idempotency_key text,
  p_shipping_toman bigint default 0
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_item jsonb;
  v_variant_id uuid;
  v_qty integer;
  v_product_name text;
  v_sku text;
  v_size text;
  v_color text;
  v_price bigint;
  v_stock integer;
  v_subtotal bigint := 0;
  v_lines jsonb := '[]'::jsonb;
  v_order_id uuid := gen_random_uuid();
  v_order_number text := 'NS-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_existing public.commerce_orders%rowtype;
begin
  if length(trim(coalesce(p_customer_name,''))) < 2 or length(trim(coalesce(p_phone,''))) < 8 then
    raise exception 'invalid_customer_details';
  end if;
  if p_idempotency_key is null or length(trim(p_idempotency_key)) < 16 then raise exception 'invalid_idempotency_key'; end if;
  select * into v_existing from public.commerce_orders where idempotency_key = p_idempotency_key for update;
  if found then
    return jsonb_build_object('id', v_existing.id, 'order_number', v_existing.order_number, 'total_toman', v_existing.total_toman, 'status', v_existing.status, 'reused', true);
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'invalid_order_items';
  end if;
  if coalesce(p_shipping_toman,0) < 0 then raise exception 'invalid_shipping'; end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_variant_id := (v_item->>'variant_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty < 1 or v_qty > 1000 then raise exception 'invalid_quantity'; end if;

    select p.name_fa, v.sku, v.size, v.color, v.price_toman, v.stock_quantity
      into v_product_name, v_sku, v_size, v_color, v_price, v_stock
      from public.product_variants v
      join public.products p on p.id = v.product_id
     where v.id = v_variant_id and v.is_active = true and p.status = 'active'
     for update of v;

    if not found then raise exception 'variant_unavailable'; end if;
    if v_stock < v_qty then raise exception 'insufficient_stock'; end if;

    update public.product_variants set stock_quantity = stock_quantity - v_qty, updated_at = now() where id = v_variant_id;
    v_subtotal := v_subtotal + (v_price * v_qty);
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'variant_id', v_variant_id,
      'product_name_snapshot', v_product_name,
      'sku_snapshot', v_sku,
      'size_snapshot', v_size,
      'color_snapshot', v_color,
      'unit_price_toman', v_price,
      'quantity', v_qty,
      'line_total_toman', v_price * v_qty
    ));
  end loop;

  insert into public.commerce_orders(id, order_number, idempotency_key, customer_name, phone, email, address, notes, subtotal_toman, shipping_toman, total_toman)
  values (v_order_id, v_order_number, p_idempotency_key, trim(p_customer_name), trim(p_phone), nullif(trim(coalesce(p_email,'')),''), nullif(trim(coalesce(p_address,'')),''), nullif(trim(coalesce(p_notes,'')),''), v_subtotal, coalesce(p_shipping_toman,0), v_subtotal + coalesce(p_shipping_toman,0));

  insert into public.commerce_order_items(order_id, variant_id, product_name_snapshot, sku_snapshot, size_snapshot, color_snapshot, unit_price_toman, quantity, line_total_toman)
  select v_order_id, x.variant_id, x.product_name_snapshot, x.sku_snapshot, x.size_snapshot, x.color_snapshot, x.unit_price_toman, x.quantity, x.line_total_toman
  from jsonb_to_recordset(v_lines) as x(variant_id uuid, product_name_snapshot text, sku_snapshot text, size_snapshot text, color_snapshot text, unit_price_toman bigint, quantity integer, line_total_toman bigint);

  return jsonb_build_object('id', v_order_id, 'order_number', v_order_number, 'total_toman', v_subtotal + coalesce(p_shipping_toman,0), 'status', 'pending_payment', 'reused', false);
end;
$$;
revoke all on function public.create_commerce_order(text,text,text,text,text,jsonb,text,bigint) from public, anon, authenticated;
grant execute on function public.create_commerce_order(text,text,text,text,text,jsonb,text,bigint) to service_role;
