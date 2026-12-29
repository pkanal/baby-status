-- Catalog checks for every table and function in public. It reads the catalog,
-- so a new table or function is covered with no edit (H2, H4, H6, H7, H8).
-- Then the rules of the private photos bucket: who can read, add, change and remove a file.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select no_plan();

create temp table public_tables on commit drop as
  select c.oid, c.relname::text as name, c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p');

create temp table public_functions on commit drop as
  select p.oid, p.proname::text as name, p.prosecdef, p.proconfig
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');

grant select on public_tables, public_functions to anon, authenticated;

select ok((select count(*) > 0 from public_tables), 'public has tables to check');

-- 1. Row level security on, and no policies.
select ok(t.relrowsecurity, format('%s has row level security on', t.name)) from public_tables t;
select is_empty(
  $$ select tablename from pg_policies where schemaname = 'public' $$,
  'no table in public has a policy'
);

-- 2. anon and authenticated have no privileges on any table.
select ok(
  not has_table_privilege(r.role, t.oid, p.priv),
  format('%s has no %s on %s', r.role, p.priv, t.name)
)
from public_tables t
cross join (values ('anon'), ('authenticated')) r (role)
cross join (values ('select'), ('insert'), ('update'), ('delete'), ('truncate'), ('references'), ('trigger')) p (priv);

-- 4. Every function is security definer with search_path = ''.
select ok(f.prosecdef, format('%s is security definer', f.name)) from public_functions f;
select ok(
  coalesce('search_path=""' = any (f.proconfig), false),
  format('%s sets search_path to empty', f.name)
)
from public_functions f;

-- 5. anon can run only ping, setup_open and check_email.
select is_empty(
  $$ select name from public_functions
     where has_function_privilege('anon', oid, 'execute')
       and name not in ('ping', 'setup_open', 'check_email') $$,
  'anon can run only ping, setup_open and check_email'
);

-- 6. No function in public has a private helper's name.
select is_empty(
  $$ select f.name from public_functions f
     where f.name in (
       select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'private'
     ) $$,
  'no public function has a private helper name'
);

-- 3. A direct select on each table fails for anon and for authenticated.
set local role anon;
select throws_ok(format('select * from public.%I', t.name), '42501', null, format('anon cannot read %s', t.name))
from public_tables t;
reset role;
set local role authenticated;
select throws_ok(format('select * from public.%I', t.name), '42501', null, format('authenticated cannot read %s', t.name))
from public_tables t;
reset role;

-- 7. The photos bucket is private and takes only small JPEG files.
select results_eq(
  $$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'photos' $$,
  $$ values (false, 2097152::bigint, array['image/jpeg']) $$,
  'the photos bucket is private, for JPEG files up to 2 MB'
);

-- Callers 1 to 3 are a parent, a helper and a guest. 4 is a removed parent. 5 is not on the list.
insert into auth.users (id, email)
select ('00000000-0000-4000-8000-00000000009' || n)::uuid, format('photo%s@example.com', n)
from generate_series(1, 5) n;
insert into public.people (email, user_id, role, joined_at, removed_at) values
  ('photo1@example.com', '00000000-0000-4000-8000-000000000091', 'parent', now(), null),
  ('photo2@example.com', '00000000-0000-4000-8000-000000000092', 'helper', now(), null),
  ('photo3@example.com', '00000000-0000-4000-8000-000000000093', 'guest', now(), null),
  ('photo4@example.com', '00000000-0000-4000-8000-000000000094', 'parent', now(), now());

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-4000-8000-00000000009' || n, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

-- A second bucket shows that the policies cover photos only.
insert into storage.buckets (id, name) values ('other', 'other');
insert into storage.objects (bucket_id, name) values ('photos', 'test.jpg'), ('other', 'test.jpg');
-- Supabase blocks SQL deletes on storage tables. The Storage API sets this before its own deletes.
set local storage.allow_delete_query = 'true';

set local role authenticated;

-- A guest, a removed parent and a person not on the list cannot write. Only the guest can read.
create temp table no_write (n int, who text, sees int) on commit drop;
insert into no_write values (3, 'a guest', 1), (4, 'a removed parent', 0), (5, 'a person not on the list', 0);
create function pg_temp.check_no_write(n int, who text, sees int) returns setof text language plpgsql as $$
declare
  touched int;
begin
  perform pg_temp.sign_in(n);
  return next is((select count(*)::int from storage.objects), sees, format('%s sees %s files', who, sees));
  return next throws_ok($q$ insert into storage.objects (bucket_id, name) values ('photos', 'new.jpg') $q$,
    '42501', null, format('%s cannot add a photo', who));
  update storage.objects set metadata = '{}';
  get diagnostics touched = row_count;
  return next is(touched, 0, format('%s cannot change a photo', who));
  delete from storage.objects;
  get diagnostics touched = row_count;
  return next is(touched, 0, format('%s cannot remove a photo', who));
end;
$$;
select pg_temp.check_no_write(n, who, sees) from no_write order by n;

-- A parent and a helper can do all of it, and only in the photos bucket.
create function pg_temp.check_write(n int, who text) returns setof text language plpgsql as $$
declare
  touched int;
begin
  perform pg_temp.sign_in(n);
  return next lives_ok($q$ insert into storage.objects (bucket_id, name) values ('photos', 'new.jpg') $q$,
    format('%s adds a photo', who));
  return next throws_ok($q$ insert into storage.objects (bucket_id, name) values ('other', 'new.jpg') $q$,
    '42501', null, format('%s cannot add a file to another bucket', who));
  update storage.objects set metadata = '{}';
  get diagnostics touched = row_count;
  return next is(touched, 2, format('%s changes the 2 photos, and no file in another bucket', who));
  delete from storage.objects where name = 'new.jpg';
  get diagnostics touched = row_count;
  return next is(touched, 1, format('%s removes a photo', who));
end;
$$;
select pg_temp.check_write(1, 'a parent');
select pg_temp.check_write(2, 'a helper');

-- No member can make a signed link, because it works with no sign-in. The Storage API sets
-- storage.operation to the name of the call. A normal read still works.
create temp table operations (op text, sees int) on commit drop;
insert into operations values
  ('storage.object.sign', 0), ('storage.object.sign_many', 0), ('storage.object.get_authenticated', 1);
create function pg_temp.files_seen(n int, op text) returns int language plpgsql as $$
begin
  perform pg_temp.sign_in(n);
  perform set_config('storage.operation', op, true);
  return (select count(*)::int from storage.objects);
end;
$$;
select is(pg_temp.files_seen(c.n, o.op), o.sees, format('%s sees %s files in %s', c.who, o.sees, o.op))
from (values (1, 'a parent'), (3, 'a guest')) c (n, who) cross join operations o;
select set_config('storage.operation', '', true);

-- A call with no sign-in: anon has no execute, and with no claims the answer is false.
select set_config('request.jwt.claims', '', true);
select is(public.photo_role_ok('guest'), false, 'photo_role_ok is false with no sign-in claims');
set local role anon;
select is_empty('select 1 from storage.objects', 'anon sees no files');
select throws_ok($$ select public.photo_role_ok('guest') $$, '42501', null, 'anon cannot run photo_role_ok');
reset role;

select * from finish();
rollback;
