-- Catalog checks for every table and function in public. It reads the catalog,
-- so a new table or function is covered with no edit (H2, H4, H6, H7, H8).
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

select * from finish();
rollback;
