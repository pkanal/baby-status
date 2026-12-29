-- Rules of parent updates: a guest cannot post one. post_update trims the body, refuses a blank
-- body, a body over 200 characters, the 11th note or update in an hour, and a closed page. It moves
-- no stage and does not change arrived_at. get_status gives the newest visible update, and
-- get_status and list_notes give the kind of each note.
-- generic_roles.test.sql covers removed callers and people not on the list.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select no_plan();

delete from public.notes;
delete from public.status_changes;
delete from public.people_events;
delete from public.people;
delete from public.stages;
delete from public.page;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000091', 'parent@example.com'),
  ('00000000-0000-4000-8000-000000000092', 'guest@example.com'),
  ('00000000-0000-4000-8000-000000000093', 'helper@example.com');

insert into public.page (id, name, setup_done_at, notes_changed_at)
values (1, 'Baby Example', now(), '2020-01-01T10:00:00Z');

insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'parent@example.com', '00000000-0000-4000-8000-000000000091', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000f2', 'guest@example.com', '00000000-0000-4000-8000-000000000092', 'Sam Sample', 'guest', now()),
  ('00000000-0000-4000-8000-0000000000f3', 'helper@example.com', '00000000-0000-4000-8000-000000000093', 'Cousin Max', 'helper', now());

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-00000000009' || n, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

-- The page is at the last stage, so arrived_at has a time.
insert into public.stages (position, label) values (1, 'Waiting'), (2, 'Baby is here!');
insert into public.status_changes (stage_id, label, note, changed_by, changed_at)
select s.id, s.label, 'Everyone is healthy.', '00000000-0000-4000-8000-0000000000f1', '2020-06-03T04:12:00Z'
from public.stages s where s.position = 2;
create temp table before_update on commit drop as select max(id) as change_id from public.status_changes;
grant select on before_update to authenticated;

set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select public.post_update('Hello') $$, 'P0001', 'no_access', 'a guest cannot post an update');
select lives_ok($$ select public.post_note('Go team!') $$, 'a guest posts a note');
select results_eq($$ select update_by, update_body, update_at from public.get_status() $$, $$ values ('', '', '') $$,
  'with no update, get_status gives empty strings, and a note is not an update');
reset role;
update public.page set notes_changed_at = '2020-01-01T10:00:00Z';

set local role authenticated;
select pg_temp.sign_in(1);
select throws_ok($$ select public.post_update(E' \n\t ') $$, 'P0001', 'note_empty', 'a blank update is refused');
select throws_ok($$ select public.post_update(null) $$, 'P0001', 'note_empty', 'a null update is refused');
select throws_ok($$ select public.post_update(repeat('a', 201)) $$, 'P0001', 'update_too_long',
  'an update over 200 characters is refused');
select is((select notes_changed_at from public.check_status()), '2020-01-01T10:00:00Z'::timestamptz,
  'a refused update does not change notes_changed_at');

select lives_ok($$ select public.post_update(E'  Still going, all good \n') $$, 'a parent posts an update');
select is((select notes_changed_at from public.check_status()), now(), 'an update changes notes_changed_at');
select results_eq(
  $$ select change_id, stage, note, arrived_at from public.get_status() $$,
  $$ select change_id, 'Baby is here!', 'Everyone is healthy.', '2020-06-03T04:12:00Z' from before_update $$,
  'an update moves no stage, and does not change arrived_at'
);
select pg_temp.sign_in(2);
select results_eq(
  $$ select update_by, update_body, update_at::timestamptz from public.get_status() $$,
  $$ values ('Robin Example', 'Still going, all good', now()) $$,
  'a guest gets the trimmed update, its writer and its exact time'
);
select results_eq(
  $$ select n ->> 'body', n ->> 'kind', note_count
     from public.get_status(), jsonb_array_elements(notes) with ordinality t(n, i) order by i $$,
  $$ values ('Still going, all good', 'update', 2), ('Go team!', 'note', 2) $$,
  'get_status lists the update with the notes, with its kind, and counts it'
);
select results_eq(
  $$ select body, kind from public.list_notes() $$,
  $$ values ('Still going, all good', 'update'), ('Go team!', 'note') $$,
  'list_notes gives the update with its kind'
);

select pg_temp.sign_in(3);
select lives_ok($$ select public.post_update(repeat('a', 200)) $$, 'a helper posts an update of 200 characters');
select is((select update_by from public.get_status()), 'Cousin Max', 'get_status gives the newest update');
reset role;
update public.notes set hidden_at = now(), hidden_by = '00000000-0000-4000-8000-0000000000f1' where char_length(body) = 200;

set local role authenticated;
select pg_temp.sign_in(1);
select is((select update_body from public.get_status()), 'Still going, all good', 'get_status gives no hidden update');
select lives_ok($$ select public.post_note('A note') $$, 'a parent posts a note too');
select lives_ok($$ select public.post_update('Update ' || n) from generate_series(3, 10) n $$, 'updates 3 to 10 in the hour are saved');
select throws_ok($$ select public.post_update('Update 11') $$, 'P0001', 'note_rate_limit',
  'the 11th in an hour is refused, with notes and updates counted together');
select throws_ok($$ select public.post_note('Note 11') $$, 'P0001', 'note_rate_limit', 'the updates count for post_note too');
reset role;

update public.page set closed_at = now();
set local role authenticated;
select pg_temp.sign_in(3);
select throws_ok($$ select public.post_update('Too late') $$, 'P0001', 'closed', 'a closed page takes no updates');
select is((select update_body from public.get_status()), 'Update 10', 'a closed page still shows its newest update');
reset role;

select * from finish();
rollback;
