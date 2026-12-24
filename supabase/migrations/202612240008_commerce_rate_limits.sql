create table if not exists public.commerce_rate_limits (
  scope text not null check (scope in ('order_create','payment_request')),
  ip_hash text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0),
  primary key(scope, ip_hash)
);
alter table public.commerce_rate_limits enable row level security;
revoke all on public.commerce_rate_limits from public, anon, authenticated;

create or replace function public.consume_commerce_rate_limit(
  p_scope text,
  p_ip text,
  p_limit integer default 5,
  p_window_seconds integer default 900
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
  v_hash text;
begin
  if p_scope not in ('order_create','payment_request') or p_ip is null or length(p_ip) > 128 then
    raise exception 'invalid_rate_limit_input';
  end if;
  if p_limit < 1 or p_limit > 100 or p_window_seconds < 60 or p_window_seconds > 86400 then
    raise exception 'invalid_rate_limit_policy';
  end if;
  v_hash := encode(digest(p_ip, 'sha256'), 'hex');

  insert into public.commerce_rate_limits(scope, ip_hash, window_started_at, request_count)
  values (p_scope, v_hash, now(), 1)
  on conflict (scope, ip_hash) do update
    set window_started_at = case
          when public.commerce_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds) then now()
          else public.commerce_rate_limits.window_started_at
        end,
        request_count = case
          when public.commerce_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds) then 1
          else public.commerce_rate_limits.request_count + 1
        end
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;
revoke all on function public.consume_commerce_rate_limit(text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.consume_commerce_rate_limit(text,text,integer,integer) to service_role;
