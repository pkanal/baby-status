-- Calls every listed member function as a removed person, as a person not on
-- the list, and as each role below its minimum. Each call must raise no_access (H5).
-- A public function that is not listed in function_roles.sql fails, except 6:
-- the 5 open ones, and photo_role_ok, which returns false where the others raise no_access.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select no_plan();

create temp table function_roles (fn text, min_role text) on commit drop;
\ir function_roles.sql

-- auth.uid() must work under `supabase db start`, because every member function needs it.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}', true);
select is(auth.uid(), '00000000-0000-4000-8000-000000000001'::uuid, 'auth.uid() reads the JWT claims');

select is_empty(
  $$ select p.oid::regprocedure::text
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname not in ('ping', 'setup_open', 'check_email', 'claim_setup', 'join', 'photo_role_ok')
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
       and p.oid::regprocedure::text not in (select fn from function_roles) $$,
  'every member function is listed in function_roles.sql'
);

select is_empty(
  $$ select fn from function_roles where to_regprocedure(fn) is null
       or min_role not in ('parent', 'helper', 'guest') $$,
  'every row in function_roles.sql names a real function and role'
);

-- Test callers: one for each role, one removed parent, and one signed-in user with no row.
insert into auth.users (id, email)
select ('00000000-0000-4000-8000-00000000001' || n)::uuid, format('caller%s@example.com', n)
from generate_series(1, 5) n;

insert into public.people (email, user_id, role, joined_at, removed_at)
values
  ('caller1@example.com', '00000000-0000-4000-8000-000000000011', 'parent', now(), null),
  ('caller2@example.com', '00000000-0000-4000-8000-000000000012', 'helper', now(), null),
  ('caller3@example.com', '00000000-0000-4000-8000-000000000013', 'guest', now(), null),
  ('caller4@example.com', '00000000-0000-4000-8000-000000000014', 'parent', now(), now());

create temp table callers (label text, user_id uuid, rank int) on commit drop;
insert into callers values
  ('a helper', '00000000-0000-4000-8000-000000000012', 2),
  ('a guest', '00000000-0000-4000-8000-000000000013', 1),
  ('a removed parent', '00000000-0000-4000-8000-000000000014', 0),
  ('a user not on the list', '00000000-0000-4000-8000-000000000015', 0);

create temp table calls on commit drop as
select
  format(
    'select set_config(''request.jwt.claims'', %L, true); select %s(%s)',
    json_build_object('sub', c.user_id, 'role', 'authenticated')::text,
    p.oid::regproc,
    (select string_agg('null', ', ') from generate_series(1, p.pronargs))
  ) as sql,
  format('%s cannot run %s', c.label, r.fn) as description
from function_roles r
join pg_proc p on p.oid = to_regprocedure(r.fn)
join callers c on c.rank < case r.min_role when 'parent' then 3 when 'helper' then 2 else 1 end;

grant select on calls to authenticated;
set local role authenticated;
select throws_ok(sql, 'P0001', 'no_access', description) from calls;
reset role;

select * from finish();
rollback;
