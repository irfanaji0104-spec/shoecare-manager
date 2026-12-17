-- ShoeCare Manager — skema database Supabase (Postgres)
-- Jalankan seluruh isi file ini di Supabase Dashboard → SQL Editor → New query → Run.

create table if not exists public.app_settings (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  receipt_no text,
  created_at text,
  customer_name text not null default '',
  whatsapp text not null default '',
  shoe jsonb not null default '{}'::jsonb,
  service_type text not null default '',
  service_name text not null default '',
  price numeric not null default 0,
  estimated_done text,
  status text not null default 'antre',
  payment_status text not null default 'belum',
  payments jsonb not null default '[]'::jsonb
);

create table if not exists public.manual_incomes (
  id text primary key,
  date text,
  category text not null default '',
  description text not null default '',
  amount numeric not null default 0,
  method text not null default 'Tunai'
);

create table if not exists public.expenses (
  id text primary key,
  date text,
  category text not null default '',
  description text not null default '',
  amount numeric not null default 0,
  method text not null default 'Tunai',
  created_at text
);

create table if not exists public.stock_items (
  id text primary key,
  name text not null default '',
  category text not null default '',
  stock numeric not null default 0,
  unit text not null default 'pcs',
  min_stock numeric not null default 0
);

create table if not exists public.stock_history (
  id text primary key,
  item_id text not null default '',
  item_name text not null default '',
  unit text not null default 'pcs',
  type text not null default 'in',
  qty numeric not null default 0,
  note text not null default '',
  date text,
  stock_after numeric not null default 0
);

-- Aplikasi internal ini memakai anon key tanpa login.
-- Aktifkan RLS dan izinkan akses untuk role anon/authenticated.
alter table public.app_settings enable row level security;
alter table public.orders enable row level security;
alter table public.manual_incomes enable row level security;
alter table public.expenses enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_history enable row level security;

drop policy if exists "shoecare_all" on public.app_settings;
create policy "shoecare_all" on public.app_settings for all to anon, authenticated using (true) with check (true);

drop policy if exists "shoecare_all" on public.orders;
create policy "shoecare_all" on public.orders for all to anon, authenticated using (true) with check (true);

drop policy if exists "shoecare_all" on public.manual_incomes;
create policy "shoecare_all" on public.manual_incomes for all to anon, authenticated using (true) with check (true);

drop policy if exists "shoecare_all" on public.expenses;
create policy "shoecare_all" on public.expenses for all to anon, authenticated using (true) with check (true);

drop policy if exists "shoecare_all" on public.stock_items;
create policy "shoecare_all" on public.stock_items for all to anon, authenticated using (true) with check (true);

drop policy if exists "shoecare_all" on public.stock_history;
create policy "shoecare_all" on public.stock_history for all to anon, authenticated using (true) with check (true);
