create or replace function public.settle_zarinpal_payment(
  p_payment_id uuid,
  p_provider_reference text,
  p_verified_at timestamptz default now()
) returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.payment_transactions%rowtype;
  v_order_status text;
begin
  select * into v_payment from public.payment_transactions where id = p_payment_id and provider = 'zarinpal' for update;
  if not found then return 'not_found'; end if;
  if v_payment.status = 'paid' then return 'already_paid'; end if;
  if v_payment.status <> 'pending' then return 'not_payable'; end if;

  select status into v_order_status from public.commerce_orders where id = v_payment.order_id for update;
  if v_order_status <> 'pending_payment' then return 'order_not_payable'; end if;

  update public.payment_transactions
     set status = 'paid', provider_reference = p_provider_reference, verified_at = p_verified_at, updated_at = now()
   where id = v_payment.id;
  update public.commerce_orders set status = 'paid', updated_at = now() where id = v_payment.order_id;
  return 'paid';
end;
$$;
revoke all on function public.settle_zarinpal_payment(uuid,text,timestamptz) from public, anon, authenticated;
grant execute on function public.settle_zarinpal_payment(uuid,text,timestamptz) to service_role;
