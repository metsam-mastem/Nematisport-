-- Nematisport commerce and payment foundation
-- Prices are stored as integer Toman values. Gateway adapters perform explicit currency conversion.
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_fa text not null,
  name_en text not null,
  description_fa text,
  description_en text,
  category text not null check (category in ('combatwear','sportswear','printing')),
  status text not null default 'draft' check (status in ('draft','active','archived')),
  media_manifest jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  sku text not null unique,
  size text,
  color text,
  price_toman bigint not null check (price_toman >= 0),
  compare_at_price_toman bigint check (compare_at_price_toman is null or compare_at_price_toman >= price_toman),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists product_variants_product_idx on public.product_variants(product_id);
create index if not exists products_status_category_idx on public.products(status, category);

create table if not exists public.commerce_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  phone text not null,
  email text,
  address text,
  notes text,
  currency text not null default 'IRT' check (currency = 'IRT'),
  subtotal_toman bigint not null check (subtotal_toman >= 0),
  shipping_toman bigint not null default 0 check (shipping_toman >= 0),
  total_toman bigint not null check (total_toman = subtotal_toman + shipping_toman),
  status text not null default 'pending_payment' check (status in ('pending_payment','paid','processing','shipped','completed','cancelled','refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.commerce_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.commerce_orders(id) on delete restrict,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name_snapshot text not null,
  sku_snapshot text,
  size_snapshot text,
  color_snapshot text,
  unit_price_toman bigint not null check (unit_price_toman >= 0),
  quantity integer not null check (quantity between 1 and 1000),
  line_total_toman bigint not null check (line_total_toman = unit_price_toman * quantity),
  created_at timestamptz not null default now()
);

create index if not exists commerce_order_items_order_idx on public.commerce_order_items(order_id);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.commerce_orders(id) on delete restrict,
  provider text not null check (provider in ('zarinpal','idpay','zibal','nextpay','payping','manual')),
  authority text,
  provider_reference text,
  amount_toman bigint not null check (amount_toman > 0),
  status text not null default 'initiated' check (status in ('initiated','pending','paid','failed','cancelled','refunded')),
  idempotency_key text not null unique,
  gateway_response jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(provider, authority)
);

create index if not exists payment_transactions_order_idx on public.payment_transactions(order_id);
create index if not exists payment_transactions_status_idx on public.payment_transactions(status);

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.commerce_orders enable row level security;
alter table public.commerce_order_items enable row level security;
alter table public.payment_transactions enable row level security;

drop policy if exists "public can read active products" on public.products;
create policy "public can read active products" on public.products for select to anon, authenticated using (status = 'active');

drop policy if exists "public can read active variants" on public.product_variants;
create policy "public can read active variants" on public.product_variants for select to anon, authenticated using (is_active = true and exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));

revoke all on public.products, public.product_variants, public.commerce_orders, public.commerce_order_items, public.payment_transactions from anon, authenticated;
grant select on public.products, public.product_variants to anon, authenticated;

comment on table public.products is 'Nematisport public catalogue; product media must include provenance and approval metadata.';
comment on table public.commerce_orders is 'Server-managed retail orders; no public direct writes.';
comment on table public.payment_transactions is 'Server-managed payment ledger; provider verification is authoritative.';
