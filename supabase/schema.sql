create table if not exists public.products (
  id bigint generated always as identity primary key,
  category text not null check (btrim(category) <> ''),
  name text not null check (btrim(name) <> ''),
  model text not null unique check (btrim(model) <> ''),
  description text not null default '',
  image_path text,
  sort_order integer not null default 0,
  published boolean not null default false
);

alter table public.products enable row level security;

revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;

drop policy if exists "Read published products" on public.products;
create policy "Read published products" on public.products
  for select to anon, authenticated using (published);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

alter table public.products add column if not exists season text not null default '사계절'
  check (season in ('사계절', '봄/가을', '여름', '겨울'));

alter table public.products add column if not exists detail_image_paths text[] not null default '{}';

-- Only users explicitly listed here can manage the catalog.
create table if not exists public.catalog_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.catalog_admins enable row level security;
revoke all on public.catalog_admins from anon, authenticated;
grant select on public.catalog_admins to authenticated;

drop policy if exists "Read own catalog membership" on public.catalog_admins;
create policy "Read own catalog membership" on public.catalog_admins
  for select to authenticated using (user_id = (select auth.uid()));

grant insert, update, delete on public.products to authenticated;

drop policy if exists "Catalog admins read all products" on public.products;
create policy "Catalog admins read all products" on public.products
  for select to authenticated
  using (exists (select 1 from public.catalog_admins where user_id = (select auth.uid())));

drop policy if exists "Catalog admins insert products" on public.products;
create policy "Catalog admins insert products" on public.products
  for insert to authenticated
  with check (exists (select 1 from public.catalog_admins where user_id = (select auth.uid())));

drop policy if exists "Catalog admins update products" on public.products;
create policy "Catalog admins update products" on public.products
  for update to authenticated
  using (exists (select 1 from public.catalog_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.catalog_admins where user_id = (select auth.uid())));

drop policy if exists "Catalog admins delete products" on public.products;
create policy "Catalog admins delete products" on public.products
  for delete to authenticated
  using (exists (select 1 from public.catalog_admins where user_id = (select auth.uid())));

drop policy if exists "Catalog admins upload product images" on storage.objects;
create policy "Catalog admins upload product images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and exists (select 1 from public.catalog_admins where user_id = (select auth.uid()))
  );
