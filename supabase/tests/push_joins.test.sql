-- Rules of the join alert: the first join of a guest calls the push sender once, also for a guest that
-- an admin added before. A second sign-in, a helper, a parent and add_person do not. A guest still
-- joins when the call fails. push_stage.test.sql checks what the sender's role can read.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select no_plan();

delete from public.status_changes;
delete from public.people_events;
delete from public.people;
delete from public.page;
delete from net.http_request_queue;
delete from vault.secrets where name = 'project_url';

-- Callers 1 to 5: parent, helper, added, new and late, each at example.com.
insert into auth.users (id, email)
select ('00000000-0000-4000-8000-00000000009' || n)::uuid, name || '@example.com'
from unnest(array['parent', 'helper', 'added', 'new', 'late']) with ordinality t (name, n);
create function pg_temp.join_as(n int, secret text default null) returns boolean language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-8000-00000000009' || n,
    'email', (array['parent', 'helper', 'added', 'new', 'late'])[n] || '@example.com', 'role', 'authenticated')::text, true);
  select first_join from public.join(secret, 'Sam Sample');
$$;
create function pg_temp.waiting() returns text[] language sql as $$
  select coalesce(array_agg(split_part(email, '@', 1) order by email), '{}') from public.people where join_pushed_at is null;
$$;
create function pg_temp.calls() returns bigint language sql as $$ select count(*) from net.http_request_queue $$;
grant execute on function pg_temp.join_as(int, text) to authenticated;

insert into public.page (id, name, setup_done_at, join_secret) values (1, 'Baby Example', now(), 'right-secret');
insert into public.people (email, name, role) values ('parent@example.com', 'Robin Example', 'parent'), ('helper@example.com', 'Alex Sample', 'helper');
select isnt(vault.create_secret('https://project.example.com', 'project_url'), null, 'the deploy writes project_url');

set local role authenticated;
select ok(pg_temp.join_as(2), 'a helper joins');
select ok(pg_temp.join_as(1), 'a parent joins');
select lives_ok($$ select public.add_person('Jo Testcase', 'added@example.com', 'guest') $$, 'a parent adds a guest');
reset role;
select is(pg_temp.waiting(), '{}', 'a parent, a helper and a person who is only added never wait for an alert');
select is(pg_temp.calls(), 0::bigint, 'they call nothing');

set local role authenticated;
select ok(pg_temp.join_as(3), 'the added guest joins');
select ok(pg_temp.join_as(4, 'right-secret'), 'a new guest joins');
reset role;
select is(pg_temp.waiting(), array['added', 'new'], 'both guests wait for an alert');
select results_eq($$ select distinct method::text, url, position('Sam' in coalesce(convert_from(body, 'utf8'), '')) from net.http_request_queue $$,
  $$ values ('POST', 'https://project.example.com/functions/v1/send-push', 0) $$, 'the call holds no name');
select is(pg_temp.calls(), 2::bigint, 'each guest calls the sender once');

-- The sender takes both. Then the same guest signs in on a second phone.
update public.people set join_pushed_at = now() where join_pushed_at is null;
set local role authenticated;
select ok(not pg_temp.join_as(4), 'a guest signs in on a second phone');
reset role;
select is(pg_temp.waiting(), '{}', 'a second sign-in does not wait for an alert');
select is(pg_temp.calls(), 2::bigint, 'the sender''s own mark and a second sign-in call nothing');

-- The mark stays inside the database.
select is_empty(
  $$ select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
     and (p.prorettype = 'public.people'::regtype or 'join_pushed_at' = any (p.proargnames)) $$,
  'no public function returns the mark or a whole people row');

-- pg_net is gone: a guest still joins.
drop extension pg_net;
set local role authenticated;
select ok(pg_temp.join_as(5, 'right-secret'), 'a guest joins when pg_net fails');
reset role;
select is(pg_temp.waiting(), array['late'], 'that alert waits');

select * from finish();
rollback;
