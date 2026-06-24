-- ============================================================================
-- Storage buckets + policies
-- ============================================================================

insert into storage.buckets (id, name, public)
values
  ('vehicles', 'vehicles', true),
  ('drivers', 'drivers', true),
  ('documents', 'documents', true)
on conflict (id) do nothing;

-- Public read for these buckets
drop policy if exists "public read buckets" on storage.objects;
create policy "public read buckets" on storage.objects
  for select to public
  using (bucket_id in ('vehicles','drivers','documents'));

-- Authenticated users can upload / update / delete in these buckets
drop policy if exists "auth write buckets" on storage.objects;
create policy "auth write buckets" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('vehicles','drivers','documents'));

drop policy if exists "auth update buckets" on storage.objects;
create policy "auth update buckets" on storage.objects
  for update to authenticated
  using (bucket_id in ('vehicles','drivers','documents'));

drop policy if exists "auth delete buckets" on storage.objects;
create policy "auth delete buckets" on storage.objects
  for delete to authenticated
  using (bucket_id in ('vehicles','drivers','documents'));
