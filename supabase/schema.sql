-- ============================================================================
-- Family Household & Grocery Inventory Tracker
-- Run this whole file in the Supabase dashboard → SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Inventory table
-- ----------------------------------------------------------------------------
create table if not exists public.household_items (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(trim(name)) between 1 and 80),
  category    text not null check (
                category in ('groceries', 'fridge', 'cleaning', 'bathroom', 'pet')
              ),
  status      text not null default 'in_stock' check (
                status in ('in_stock', 'low', 'out')
              ),
  image_url   text,
  updated_by  text not null default 'Family member',
  updated_at  timestamptz not null default now()
);

-- Safe to reapply to an existing pantry. Keep removed rows recoverable
-- without granting anonymous clients permission to delete inventory.
alter table public.household_items
  add column if not exists archived boolean not null default false,
  add column if not exists monthly boolean not null default false,
  add column if not exists bought_month text,
  drop constraint if exists household_items_category_check;
alter table public.household_items add constraint household_items_category_check
  check (category in ('groceries', 'fridge', 'cleaning', 'bathroom', 'pet')
         or (left(category, 7) = 'custom:' and char_length(category) between 8 and 47));

create table if not exists public.pantry_categories (
  name text primary key check (name = trim(name) and char_length(name) between 1 and 40)
);
create unique index if not exists pantry_category_name on public.pantry_categories(lower(name));
alter table public.pantry_categories enable row level security;
grant select, insert on public.pantry_categories to anon, authenticated;
drop policy if exists "Read categories" on public.pantry_categories;
create policy "Read categories" on public.pantry_categories for select to anon, authenticated using (true);
drop policy if exists "Add categories" on public.pantry_categories;
create policy "Add categories" on public.pantry_categories for insert to anon, authenticated with check (true);
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
    and schemaname = 'public' and tablename = 'pantry_categories') then
    alter publication supabase_realtime add table public.pantry_categories;
  end if;
end;
$$;

create index if not exists household_items_category_idx
  on public.household_items (category);

create index if not exists household_items_status_idx
  on public.household_items (status);

-- Keep updated_at honest even if a client forgets to send it.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists household_items_touch on public.household_items;
create trigger household_items_touch
  before update on public.household_items
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Open family-app access (PIN gate lives in the UI, this is a private home)
-- ----------------------------------------------------------------------------
alter table public.household_items enable row level security;

drop policy if exists "Family can view household items" on public.household_items;
create policy "Family can view household items"
  on public.household_items for select
  to anon, authenticated
  using (true);

drop policy if exists "Family can add household items" on public.household_items;
create policy "Family can add household items"
  on public.household_items for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Family can update household items" on public.household_items;
create policy "Family can update household items"
  on public.household_items for update
  to anon, authenticated
  using (true)
  with check (true);

grant select, insert, update on public.household_items to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Realtime: push every status change to the other phones
-- ----------------------------------------------------------------------------
alter table public.household_items replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'household_items'
  ) then
    alter publication supabase_realtime add table public.household_items;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Storage bucket for product photos (public read/write for the family app)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "Family can view product images" on storage.objects;
create policy "Family can view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "Family can upload product images" on storage.objects;
create policy "Family can upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images');

drop policy if exists "Family can update product images" on storage.objects;
create policy "Family can update product images"
  on storage.objects for update
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "Family can delete product images" on storage.objects;
create policy "Family can delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images');
