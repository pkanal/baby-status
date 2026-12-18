-- Rules of the status functions: check_status returns the newest change id, notes_changed_at
-- and the closed flag. get_status returns the newest move, its note and mover, the stages in
-- order, and the caller's own name and role. A guest can call both. next_stage and previous_stage
-- move one stage and refuse at the ends. generic_roles.test.sql
-- covers removed callers and people not on the list.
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
  ('00000000-0000-4000-8000-000000000031', 'parent@example.com'),
  ('00000000-0000-4000-8000-000000000032', 'guest@example.com');

insert into public.page (id, name, due_date, setup_done_at, notes_changed_at)
values (1, 'Baby Example', '2030-06-01', now(), '2030-01-01T10:00:00Z');

insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000a1', 'parent@example.com', '00000000-0000-4000-8000-000000000031', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000a2', 'guest@example.com', '00000000-0000-4000-8000-000000000032', 'Sam Sample', 'guest', now());

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-00000000003' || n, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

-- Stages in a different order from their ids, so the test sees that position decides.
insert into public.stages (position, label) values (3, 'At the hospital'), (1, 'Waiting'), (2, 'Labor started');

set local role authenticated;
select pg_temp.sign_in(2);
select is_empty($$ select * from public.get_status() $$, 'get_status returns no row before the first move');
select is((select change_id from public.check_status()), 0::bigint, 'check_status gives change id 0 before the first move');
reset role;

insert into public.status_changes (stage_id, label, changed_by, changed_at)
select s.id, s.label, '00000000-0000-4000-8000-0000000000a1', '2030-01-01T09:00:00Z'
from public.stages s where s.position = 1;
insert into public.status_changes (stage_id, label, note, changed_by, changed_at)
select s.id, s.label, 'Heading out soon.', '00000000-0000-4000-8000-0000000000a1', '2030-01-01T09:30:00Z'
from public.stages s where s.position = 2;
create temp table newest on commit drop as select max(id) as id from public.status_changes;
grant select on newest to authenticated;

set local role authenticated;
select pg_temp.sign_in(2);
select results_eq(
  $$ select change_id = (select id from newest), notes_changed_at, closed from public.check_status() $$,
  $$ values (true, '2030-01-01T10:00:00Z'::timestamptz, false) $$,
  'check_status gives a guest the newest change id, notes_changed_at and the closed flag'
);
select results_eq(
  $$ select change_id = (select id from newest), page_name, due_date, stages, current_index,
            stage, note, changed_at, changed_by, you, role
     from public.get_status() $$,
  $$ values (true, 'Baby Example', '2030-06-01', array['Waiting', 'Labor started', 'At the hospital'], 1,
             'Labor started', 'Heading out soon.', '2030-01-01T09:30:00Z'::timestamptz, 'Robin Example',
             'Sam Sample', 'guest') $$,
  'get_status gives the newest move, its note and mover, the stages in order, and the caller'
);

select pg_temp.sign_in(1);
select results_eq(
  $$ select you, role from public.get_status() $$,
  $$ values ('Robin Example', 'parent') $$,
  'get_status gives each caller their own name and role'
);
reset role;

update public.page set closed_at = now();
set local role authenticated;
select pg_temp.sign_in(2);
select is((select closed from public.check_status()), true, 'check_status shows a closed page');
reset role;

-- A renamed or removed stage: the move keeps its own label, and the page still loads.
update public.status_changes set stage_id = null where id = (select id from newest);
set local role authenticated;
select pg_temp.sign_in(2);
select results_eq(
  $$ select stage, current_index from public.get_status() $$,
  $$ values ('Labor started', 0) $$,
  'get_status keeps the label of a move whose stage is gone'
);
reset role;

-- Stage moves. Start over at the first stage, with a helper as a third caller.
reset role;
update public.page set closed_at = null;
delete from public.status_changes;
insert into auth.users (id, email) values ('00000000-0000-4000-8000-000000000033', 'helper@example.com');
insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000a3', 'helper@example.com', '00000000-0000-4000-8000-000000000033', 'Robin Example', 'helper', now());
insert into public.status_changes (stage_id, label, changed_by)
select s.id, s.label, '00000000-0000-4000-8000-0000000000a1' from public.stages s where s.position = 1;

set local role authenticated;
select pg_temp.sign_in(1);
select throws_ok($$ select public.previous_stage(null) $$, 'P0001', 'at_first_stage',
  'previous_stage at the first stage refuses');
select lives_ok($$ select public.next_stage('  On our way.  ') $$, 'a parent moves to the next stage');
select results_eq(
  $$ select stage, current_index, note, changed_by from public.get_status() $$,
  $$ values ('Labor started', 1, 'On our way.', 'Robin Example') $$,
  'next_stage moves one stage on, with the trimmed note and its mover'
);
select pg_temp.sign_in(3);
select lives_ok($$ select public.next_stage('') $$, 'a helper moves the stage too');
select results_eq(
  $$ select stage, current_index, note from public.get_status() $$,
  $$ values ('At the hospital', 2, '') $$,
  'next_stage reaches the last stage, and a blank note saves none'
);
select throws_ok($$ select public.next_stage(null) $$, 'P0001', 'at_last_stage',
  'next_stage at the last stage refuses');
select lives_ok($$ select public.previous_stage() $$, 'previous_stage needs no note');
select results_eq(
  $$ select stage, current_index from public.get_status() $$,
  $$ values ('Labor started', 1) $$,
  'previous_stage moves one stage back'
);
select throws_ok($$ select public.next_stage(repeat('a', 201)) $$, '23514', null,
  'a note over 200 characters is refused');

select pg_temp.sign_in(2);
select throws_ok($$ select public.next_stage(null) $$, 'P0001', 'no_access', 'a guest cannot move to the next stage');
select throws_ok($$ select public.previous_stage(null) $$, 'P0001', 'no_access', 'a guest cannot move back');
select is((select stage from public.get_status()), 'Labor started', 'a refused move changes nothing');
reset role;

select * from finish();
rollback;
