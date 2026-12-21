-- ShoeCare Manager — skema database Supabase (Postgres)
-- Jalankan seluruh isi file ini di Supabase Dashboard → SQL Editor → New query → Run.
-- Skrip ini aman dijalankan berulang kali (idempotent).

-- ---------------------------------------------------------------------------
-- 1. Perubahan kolom
-- ---------------------------------------------------------------------------
alter table public.orders add column if not exists status_since text;

-- ---------------------------------------------------------------------------
-- 2. Profil pengguna & peran (owner / operator)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  role text not null default 'operator' check (role in ('owner', 'operator')),
  created_at timestamptz not null default now()
);

create or replace function public.shoecare_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'operator');
$$;

create or replace function public.shoecare_is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.shoecare_role() = 'owner';
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_role text;
begin
  meta_role := coalesce(new.raw_app_meta_data->>'role', new.raw_user_meta_data->>'role', 'operator');
  if meta_role not in ('owner', 'operator') then
    meta_role := 'operator';
  end if;
  insert into public.profiles (id, email, role)
  values (new.id, coalesce(new.email, ''), meta_role)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Isi profil untuk akun yang sudah terlanjur ada.
insert into public.profiles (id, email, role)
select
  u.id,
  coalesce(u.email, ''),
  case
    when coalesce(u.raw_app_meta_data->>'role', u.raw_user_meta_data->>'role') in ('owner', 'operator')
      then coalesce(u.raw_app_meta_data->>'role', u.raw_user_meta_data->>'role')
    else 'operator'
  end
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Aktifkan RLS di semua tabel
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.orders enable row level security;
alter table public.manual_incomes enable row level security;
alter table public.expenses enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_history enable row level security;

-- Hapus policy lama yang mengizinkan anon mengakses data tanpa login.
drop policy if exists "shoecare_all" on public.app_settings;
drop policy if exists "shoecare_all" on public.orders;
drop policy if exists "shoecare_all" on public.manual_incomes;
drop policy if exists "shoecare_all" on public.expenses;
drop policy if exists "shoecare_all" on public.stock_items;
drop policy if exists "shoecare_all" on public.stock_history;

drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update on public.profiles;
drop policy if exists app_settings_select on public.app_settings;
drop policy if exists app_settings_write on public.app_settings;
drop policy if exists orders_select on public.orders;
drop policy if exists orders_insert on public.orders;
drop policy if exists orders_update on public.orders;
drop policy if exists orders_delete on public.orders;
drop policy if exists manual_incomes_owner on public.manual_incomes;
drop policy if exists expenses_owner on public.expenses;
drop policy if exists stock_items_owner on public.stock_items;
drop policy if exists stock_history_owner on public.stock_history;
drop policy if exists stock_items_select on public.stock_items;
drop policy if exists stock_items_insert on public.stock_items;
drop policy if exists stock_items_update on public.stock_items;
drop policy if exists stock_items_delete on public.stock_items;
drop policy if exists stock_history_select on public.stock_history;
drop policy if exists stock_history_insert on public.stock_history;
drop policy if exists stock_history_update on public.stock_history;
drop policy if exists stock_history_delete on public.stock_history;

-- Profil: pengguna hanya bisa membaca profilnya sendiri; pemilik bisa membaca semua.
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.shoecare_is_owner());

create policy profiles_update on public.profiles
  for update to authenticated
  using (public.shoecare_is_owner())
  with check (public.shoecare_is_owner());

-- Pengaturan toko: semua pengguna login boleh membaca, hanya pemilik boleh mengubah.
create policy app_settings_select on public.app_settings
  for select to authenticated
  using (true);

create policy app_settings_write on public.app_settings
  for all to authenticated
  using (public.shoecare_is_owner())
  with check (public.shoecare_is_owner());

-- Order: operator dan pemilik boleh membuat dan memperbarui order.
-- Menghapus order hanya boleh dilakukan pemilik.
create policy orders_select on public.orders
  for select to authenticated
  using (true);

create policy orders_insert on public.orders
  for insert to authenticated
  with check (true);

create policy orders_update on public.orders
  for update to authenticated
  using (true)
  with check (true);

create policy orders_delete on public.orders
  for delete to authenticated
  using (public.shoecare_is_owner());

-- Keuangan: hanya pemilik.
create policy manual_incomes_owner on public.manual_incomes
  for all to authenticated
  using (public.shoecare_is_owner())
  with check (public.shoecare_is_owner());

create policy expenses_owner on public.expenses
  for all to authenticated
  using (public.shoecare_is_owner())
  with check (public.shoecare_is_owner());

-- Stok bahan: operator boleh membaca dan mencatat barang masuk/keluar.
-- Tambah bahan, edit identitas bahan, dan hapus bahan tetap hanya pemilik.
create policy stock_items_select on public.stock_items
  for select to authenticated
  using (true);

create policy stock_items_insert on public.stock_items
  for insert to authenticated
  with check (public.shoecare_is_owner());

create policy stock_items_update on public.stock_items
  for update to authenticated
  using (true)
  with check (true);

create policy stock_items_delete on public.stock_items
  for delete to authenticated
  using (public.shoecare_is_owner());

create policy stock_history_select on public.stock_history
  for select to authenticated
  using (true);

create policy stock_history_insert on public.stock_history
  for insert to authenticated
  with check (true);

create policy stock_history_update on public.stock_history
  for update to authenticated
  using (public.shoecare_is_owner())
  with check (public.shoecare_is_owner());

create policy stock_history_delete on public.stock_history
  for delete to authenticated
  using (public.shoecare_is_owner());

-- ---------------------------------------------------------------------------
-- 4. Hak akses: anon tidak lagi diberi akses tabel
-- ---------------------------------------------------------------------------
revoke all on public.app_settings, public.orders, public.manual_incomes, public.expenses,
  public.stock_items, public.stock_history, public.profiles from anon;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.app_settings, public.orders, public.manual_incomes,
  public.expenses, public.stock_items, public.stock_history, public.profiles to authenticated;
