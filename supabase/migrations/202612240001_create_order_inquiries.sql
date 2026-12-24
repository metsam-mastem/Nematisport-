-- Public users may submit enquiries but cannot read or modify submitted records.
create table if not exists public.order_inquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  phone text not null check (char_length(phone) between 8 and 24),
  email text check (email is null or char_length(email) <= 254),
  inquiry_type text not null check (inquiry_type in ('apparel_custom', 'print_job', 'wholesale')),
  quantity integer not null check (quantity between 1 and 100000),
  details text not null check (char_length(details) between 10 and 5000),
  status text not null default 'pending' check (status in ('pending', 'reviewing', 'quoted', 'approved', 'rejected', 'completed')),
  created_at timestamptz not null default now()
);

alter table public.order_inquiries enable row level security;

revoke all on table public.order_inquiries from anon, authenticated;
grant insert on table public.order_inquiries to anon, authenticated;

drop policy if exists "public can submit order inquiries" on public.order_inquiries;
create policy "public can submit order inquiries"
  on public.order_inquiries
  for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and quantity between 1 and 100000
    and inquiry_type in ('apparel_custom', 'print_job', 'wholesale')
  );
