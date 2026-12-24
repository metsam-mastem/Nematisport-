create or replace function public.cancel_commerce_order(p_order_id uuid, p_payment_id uuid default null)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text;
begin
  select status into v_status from public.commerce_orders where id = p_order_id for update;
  if not found then return 'not_found'; end if;
  if v_status = 'cancelled' then return 'already_cancelled'; end if;
  if v_status <> 'pending_payment' then return 'not_cancellable'; end if;

  update public.product_variants v
     set stock_quantity = v.stock_quantity + i.quantity,
         updated_at = now()
    from (
      select variant_id, sum(quantity)::integer as quantity
        from public.commerce_order_items
       where order_id = p_order_id and variant_id is not null
       group by variant_id
    ) i
   where v.id = i.variant_id;

  update public.commerce_orders set status = 'cancelled', updated_at = now() where id = p_order_id;
  if p_payment_id is not null then
    update public.payment_transactions set status = 'cancelled', updated_at = now()
     where id = p_payment_id and order_id = p_order_id and status in ('initiated','pending','failed');
  end if;
  return 'cancelled';
end;
$$;
revoke all on function public.cancel_commerce_order(uuid,uuid) from public, anon, authenticated;
grant execute on function public.cancel_commerce_order(uuid,uuid) to service_role;
