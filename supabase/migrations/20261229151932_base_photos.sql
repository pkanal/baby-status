-- The place for the birth photo: a private bucket and its access rules. Every member can read a
-- file. Parents and helpers can add, change and remove one. Everyone else gets nothing.

-- Only JPEG files, at most 2 MB each. The upload code makes each photo smaller first.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 2097152, array['image/jpeg']);

-- True if the caller has at least min_role. It returns false where a member function raises
-- no_access, because the policies below need a yes or no. So it is an exception to H5. A policy
-- cannot call private.require_role itself: authenticated has no execute on it.
create or replace function public.photo_role_ok(min_role text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_role(min_role);
  return true;
exception when others then
  return false;
end;
$$;

revoke execute on function public.photo_role_ok(text) from public, anon;
grant execute on function public.photo_role_ok(text) to authenticated;

-- storage.objects is Supabase's own table. It has row level security on, so a role with no policy
-- gets nothing. anon has no policy here.

-- A signed link works for anyone who has it, with no sign-in, and also after the member is removed.
-- So nobody can make one: the Storage API reads the file with this policy before it signs a link.
create policy "members read photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and storage.operation() is distinct from 'storage.object.sign'
    and storage.operation() is distinct from 'storage.object.sign_many'
    and public.photo_role_ok('guest')
  );

create policy "admins add photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and public.photo_role_ok('helper'));

create policy "admins change photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and public.photo_role_ok('helper'))
  with check (bucket_id = 'photos' and public.photo_role_ok('helper'));

create policy "admins remove photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and public.photo_role_ok('helper'));
