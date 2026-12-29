-- Rules of hide_note and show_note: only an admin can call them, a hidden note leaves list_notes
-- and get_status for guests, a hidden update leaves the box next to the stage, both functions set
-- notes_changed_at, and a closed page refuses both. Admins get hidden notes from list_notes.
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
  ('00000000-0000-4000-8000-0000000000a1', 'parent@example.com'),
  ('00000000-0000-4000-8000-0000000000a2', 'guest@example.com'),
  ('00000000-0000-4000-8000-0000000000a3', 'helper@example.com');

insert into public.page (id, name, setup_done_at, notes_changed_at)
values (1, 'Baby Example', now(), '2020-01-01T10:00:00Z');

insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'parent@example.com', '00000000-0000-4000-8000-0000000000a1', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000f2', 'guest@example.com', '00000000-0000-4000-8000-0000000000a2', 'Sam Sample', 'guest', now()),
  ('00000000-0000-4000-8000-0000000000f3', 'helper@example.com', '00000000-0000-4000-8000-0000000000a3', 'Cousin Max', 'helper', now());

insert into public.stages (position, label) values (1, 'Waiting'), (2, 'Baby is here!');
insert into public.status_changes (stage_id, label, changed_by)
select s.id, s.label, '00000000-0000-4000-8000-0000000000f1' from public.stages s where s.position = 1;

-- Notes 1 to 4. Note 2 is an older update, and note 4 is the newest one.
insert into public.notes (id, person_id, body, kind, created_at)
overriding system value
select n, case when n % 2 = 0 then '00000000-0000-4000-8000-0000000000f1'::uuid else '00000000-0000-4000-8000-0000000000f2' end,
  'Note ' || n, case when n % 2 = 0 then 'update' else 'note' end, '2026-01-01T10:00:00Z'::timestamptz + n * interval '1 minute'
from generate_series(1, 4) n;

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-0000000000a' || n, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select public.hide_note(3) $$, 'P0001', 'no_access', 'a guest cannot hide a note, not even their own');
select throws_ok($$ select public.show_note(3) $$, 'P0001', 'no_access', 'a guest cannot show a note');

select pg_temp.sign_in(1);
select lives_ok($$ select public.show_note(3) $$, 'showing a visible note does nothing');
select lives_ok($$ select public.hide_note(99) $$, 'hiding a note that does not exist does nothing');
select is((select notes_changed_at from public.check_status()), '2020-01-01T10:00:00Z'::timestamptz,
  'a call that changes no note does not change notes_changed_at');
select lives_ok($$ select public.hide_note(3) $$, 'a parent hides a note');
select is((select notes_changed_at from public.check_status()), now(), 'hide_note changes notes_changed_at');
reset role;
select results_eq($$ select hidden_at, hidden_by from public.notes where id = 3 $$,
  $$ values (now(), '00000000-0000-4000-8000-0000000000f1'::uuid) $$, 'the note keeps who hid it and when');

set local role authenticated;
select pg_temp.sign_in(3);
select lives_ok($$ select public.hide_note(3) $$, 'a helper can call hide_note');
reset role;
select is((select hidden_by from public.notes where id = 3), '00000000-0000-4000-8000-0000000000f1'::uuid,
  'a second hide keeps the first admin');

-- What each role gets while note 3 is hidden.
set local role authenticated;
select results_eq($$ select id, hidden, total, hidden_total from public.list_notes() $$,
  $$ values (4::bigint, false, 4, 1), (3, true, 4, 1), (2, false, 4, 1), (1, false, 4, 1) $$,
  'a helper gets the hidden note in its place, marked as hidden, with both counts');
select pg_temp.sign_in(1);
select results_eq($$ select id, hidden, older, total, hidden_total from public.list_notes(only_hidden => true) $$,
  $$ values (3::bigint, true, 0, 4, 1) $$, 'only_hidden gives a parent only the hidden notes, with both counts');
select is_empty($$ select * from public.list_notes(3, true) $$, 'before_id works with only_hidden');
select pg_temp.sign_in(2);
select results_eq($$ select id, hidden, total, hidden_total from public.list_notes() $$,
  $$ values (4::bigint, false, 3, 0), (2, false, 3, 0), (1, false, 3, 0) $$,
  'a guest gets no hidden note from list_notes, and no count of them');
select is_empty($$ select * from public.list_notes(only_hidden => true) $$, 'only_hidden gives a guest nothing');
select results_eq(
  $$ select n ->> 'body', note_count from public.get_status(), jsonb_array_elements(notes) with ordinality t(n, i) order by i $$,
  $$ values ('Note 4', 3), ('Note 2', 3), ('Note 1', 3) $$, 'get_status gives a guest no hidden note');

-- A hidden update leaves the box next to the stage.
select is((select update_body from public.get_status()), 'Note 4', 'before the hide, the box has the newest update');
select pg_temp.sign_in(1);
select lives_ok($$ select public.hide_note(4) $$, 'a parent hides an update');
select pg_temp.sign_in(2);
select is((select update_body from public.get_status()), 'Note 2', 'a hidden update leaves the box, and the older one takes its place');
select pg_temp.sign_in(1);
select lives_ok($$ select public.hide_note(2) $$, 'a parent hides the last update');
select pg_temp.sign_in(2);
select results_eq($$ select update_by, update_body, update_at from public.get_status() $$, $$ values ('', '', '') $$,
  'with every update hidden, the box is empty');
reset role;
update public.page set notes_changed_at = '2020-01-01T10:00:00Z';

-- Show again.
set local role authenticated;
select pg_temp.sign_in(3);
select lives_ok($$ select public.show_note(4) $$, 'a helper shows an update again');
select is((select notes_changed_at from public.check_status()), now(), 'show_note changes notes_changed_at');
select pg_temp.sign_in(2);
select is((select update_body from public.get_status()), 'Note 4', 'the update is back in the box');
select results_eq($$ select id from public.list_notes() $$, $$ values (4::bigint), (1) $$, 'a guest gets the note again');
reset role;
select is((select hidden_by from public.notes where id = 4), null, 'a visible note has no hidden_by');

-- After close, nothing changes, and an admin sees what a guest sees.
update public.page set closed_at = now();
set local role authenticated;
select pg_temp.sign_in(1);
select throws_ok($$ select public.hide_note(1) $$, 'P0001', 'closed', 'a closed page refuses hide_note');
select throws_ok($$ select public.show_note(3) $$, 'P0001', 'closed', 'a closed page refuses show_note');
select results_eq($$ select id, total, hidden_total from public.list_notes() $$, $$ values (4::bigint, 2, 0), (1, 2, 0) $$,
  'on a closed page, a parent gets no hidden notes');
reset role;

select * from finish();
rollback;
