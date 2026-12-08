-- Run after supabase/schema.sql on a Supabase pantry. No existing items or photos are deleted.
begin;

create table if not exists public.household_categories (
  id text primary key check (
    id in ('groceries', 'fridge', 'cleaning', 'bathroom', 'pet') or
    id ~ '^custom-[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  label text not null check (
    char_length(label) between 1 and 48 and
    label = btrim(regexp_replace(label, '[[:space:]]+', ' ', 'g')) and
    label !~ '[[:cntrl:]]' and label !~ U&'[\202A-\202E\2066-\2069]' and
    lower(label) <> 'all items'
  )
);

create unique index if not exists household_categories_label_ci
  on public.household_categories (lower(label));

insert into public.household_categories (id, label)
values
  ('groceries', 'Groceries & Pantry'),
  ('fridge', 'Fridge & Dairy'),
  ('cleaning', 'Cleaning & Laundry'),
  ('bathroom', 'Bathroom & Toiletries'),
  ('pet', 'Pet / Dog Food')
on conflict (id) do nothing;

alter table public.household_categories enable row level security;
revoke all on public.household_categories from public, anon, authenticated;
grant select, insert on public.household_categories to anon, authenticated;
drop policy if exists "Pantry can view categories" on public.household_categories;
create policy "Pantry can view categories"
  on public.household_categories for select to anon, authenticated using (true);
drop policy if exists "Pantry can add custom categories" on public.household_categories;
create policy "Pantry can add custom categories"
  on public.household_categories for insert to anon, authenticated
  with check (id like 'custom-%');

alter table public.household_items add column if not exists deleted_at timestamptz;
alter table public.household_items drop constraint if exists household_items_category_check;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'household_items_category_fk'
      and conrelid = 'public.household_items'::regclass
  ) then
    alter table public.household_items
      add constraint household_items_category_fk foreign key (category)
        references public.household_categories (id) on delete restrict;
  end if;
end $$;

-- Existing UPDATE permission handles reversible archive/restore; never grant DELETE.
create index if not exists household_items_active_updated_idx
  on public.household_items (updated_at desc) where deleted_at is null;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'household_categories'
  ) then
    alter publication supabase_realtime add table public.household_categories;
  end if;
end $$;

commit;
