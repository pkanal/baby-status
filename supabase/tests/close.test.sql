-- Rules of close_page and the closed page: a guest cannot close it. get_status gives arrived_at,
-- the time of the move to the last stage, and an empty string before it. After close_page,
-- get_status and check_status give the last status with closed = true, a second close changes
-- nothing, and the write functions raise closed, remove_person and make_new_link too. join still
-- lets in a joined member and a pre-approved person. A new email with the right secret raises
-- closed, and a removed email raises removed.
-- generic_roles.test.sql covers removed callers and people not on the list.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select no_plan();

delete from public.status_changes;
delete from public.people_events;
delete from public.people;
delete from public.stages;
delete from public.page;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000061', 'parent@example.com'),
  ('00000000-0000-4000-8000-000000000062', 'guest@example.com'),
  ('00000000-0000-4000-8000-000000000063', 'stranger@example.com'),
  ('00000000-0000-4000-8000-000000000064', 'added@example.com'),
  ('00000000-0000-4000-8000-000000000065', 'removed@example.com');

insert into public.page (id, name, setup_done_at, join_secret)
values (1, 'Baby Example', now(), 'right-secret');

insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000e1', 'parent@example.com', '00000000-0000-4000-8000-000000000061', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000e2', 'guest@example.com', '00000000-0000-4000-8000-000000000062', 'Sam Sample', 'guest', now());
insert into public.people (email, name, role, joined_at, removed_at) values
  ('added@example.com', null, 'helper', null, null),
  ('removed@example.com', 'Sam Sample', 'guest', now(), now());

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-00000000006' || n,
    'email', case n when 1 then 'parent@example.com' when 2 then 'guest@example.com' when 3 then 'stranger@example.com'
      when 4 then 'added@example.com' else 'removed@example.com' end,
    'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

insert into public.stages (position, label) values (1, 'Waiting'), (2, 'Baby is here!');
insert into public.status_changes (stage_id, label, changed_by, changed_at)
select s.id, s.label, '00000000-0000-4000-8000-0000000000e1', '2030-06-03T04:00:00Z'
from public.stages s where s.position = 1;

set local role authenticated;
select pg_temp.sign_in(1);
select is((select arrived_at from public.get_status()), '', 'arrived_at is empty before the last stage');
reset role;

insert into public.status_changes (stage_id, label, note, changed_by, changed_at)
select s.id, s.label, 'Everyone is healthy.', '00000000-0000-4000-8000-0000000000e1', '2030-06-03T04:12:00Z'
from public.stages s where s.position = 2;

set local role authenticated;
select pg_temp.sign_in(2);
select results_eq(
  $$ select stage, arrived_at, closed from public.get_status() $$,
  $$ values ('Baby is here!', '2030-06-03T04:12:00Z', false) $$,
  'arrived_at is the time of the move to the last stage'
);
select throws_ok($$ select public.close_page() $$, 'P0001', 'no_access', 'a guest cannot close the page');
select is((select closed from public.check_status()), false, 'a refused close changes nothing');

select pg_temp.sign_in(1);
select lives_ok($$ select public.close_page() $$, 'a parent closes the page');
reset role;
create temp table first_close on commit drop as select closed_at from public.page;
set local role authenticated;
select pg_temp.sign_in(1);
select lives_ok($$ select public.close_page() $$, 'a second close works');
reset role;
select is((select closed_at from public.page), (select closed_at from first_close), 'a second close changes nothing');

set local role authenticated;
select pg_temp.sign_in(2);
select results_eq(
  $$ select stage, note, arrived_at, closed from public.get_status() $$,
  $$ values ('Baby is here!', 'Everyone is healthy.', '2030-06-03T04:12:00Z', true) $$,
  'after close, get_status gives the last status with closed = true'
);
select is((select closed from public.check_status()), true, 'after close, check_status gives closed = true');

select pg_temp.sign_in(1);
select throws_ok($$ select public.previous_stage(null) $$, 'P0001', 'closed', 'after close, previous_stage raises closed');
select throws_ok($$ select public.next_stage(null) $$, 'P0001', 'closed', 'after close, next_stage raises closed');
select throws_ok($$ select public.add_person('', 'new@example.com', 'guest') $$, 'P0001', 'closed',
  'after close, add_person raises closed');
select throws_ok($$ select public.save_settings('New name') $$, 'P0001', 'closed', 'after close, save_settings raises closed');
select throws_ok($$ select public.save_stages(array['A', 'B']) $$, 'P0001', 'closed', 'after close, save_stages raises closed');
select throws_ok($$ select public.remove_person('00000000-0000-4000-8000-0000000000e2') $$, 'P0001', 'closed',
  'after close, remove_person raises closed');
select throws_ok($$ select public.make_new_link() $$, 'P0001', 'closed', 'after close, make_new_link raises closed');
select is((select stage from public.get_status()), 'Baby is here!', 'after close, no stage moves');

select pg_temp.sign_in(3);
select throws_ok($$ select * from public.join('right-secret', 'Sam Sample') $$, 'P0001', 'closed',
  'after close, a new email with the right secret raises closed');
select pg_temp.sign_in(5);
select throws_ok($$ select * from public.join('right-secret', null) $$, 'P0001', 'removed',
  'after close, a removed email is refused');
select pg_temp.sign_in(2);
select results_eq($$ select role, first_join, you from public.join(null, null) $$,
  $$ values ('guest', false, 'Sam Sample') $$, 'after close, a joined member gets back in, for example on a new phone');
select pg_temp.sign_in(4);
select results_eq($$ select role, first_join, you from public.join(null, 'Sam Sample') $$,
  $$ values ('helper', true, 'Sam Sample') $$, 'after close, a pre-approved person gets in');
reset role;
select is((select count(*) from public.people where email = 'stranger@example.com'), 0::bigint, 'after close, nobody new joins');
select is((select count(*) from public.people where email = 'new@example.com'), 0::bigint, 'after close, nobody new is added');
select ok((select removed_at is null from public.people where email = 'guest@example.com'), 'after close, the person stays');
select is((select join_secret from public.page), 'right-secret', 'after close, the old link secret stays the same');
select is((select count(*) from public.people_events), 0::bigint, 'after close, a refused remove writes no event');

select * from finish();
rollback;
