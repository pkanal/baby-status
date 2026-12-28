-- Rules of notes: post_note trims the body, refuses a blank body, a body over 500 characters, the
-- 11th note in an hour from one person, and a closed page. A post changes notes_changed_at.
-- get_status gives the newest 3 visible notes, newest first, the visible count, and no hidden note.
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
  ('00000000-0000-4000-8000-000000000071', 'parent@example.com'),
  ('00000000-0000-4000-8000-000000000072', 'guest@example.com');

insert into public.page (id, name, setup_done_at, notes_changed_at)
values (1, 'Baby Example', now(), '2020-01-01T10:00:00Z');

insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'parent@example.com', '00000000-0000-4000-8000-000000000071', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000f2', 'guest@example.com', '00000000-0000-4000-8000-000000000072', 'Sam Sample', 'guest', now());

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-00000000007' || n, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

insert into public.stages (position, label) values (1, 'Waiting'), (2, 'Baby is here!');
insert into public.status_changes (stage_id, label, changed_by)
select s.id, s.label, '00000000-0000-4000-8000-0000000000f1' from public.stages s where s.position = 1;

set local role authenticated;
select pg_temp.sign_in(2);
select results_eq($$ select notes, note_count from public.get_status() $$, $$ values ('[]'::jsonb, 0) $$,
  'with no notes, get_status gives an empty list and 0');

select throws_ok($$ select public.post_note('') $$, 'P0001', 'note_empty', 'an empty note is refused');
select throws_ok($$ select public.post_note(E' \n\t ') $$, 'P0001', 'note_empty', 'a blank note is refused');
select throws_ok($$ select public.post_note(null) $$, 'P0001', 'note_empty', 'a null note is refused');
select throws_ok($$ select public.post_note(repeat('a', 501)) $$, 'P0001', 'note_too_long',
  'a note over 500 characters is refused');
select is((select notes_changed_at from public.check_status()), '2020-01-01T10:00:00Z'::timestamptz,
  'a refused note does not change notes_changed_at');

select lives_ok($$ select public.post_note(E'  Hello all \n') $$, 'a guest posts a note');
select is((select notes_changed_at from public.check_status()), now(), 'a post changes notes_changed_at');
select results_eq(
  $$ select n ->> 'by', n ->> 'body', (n ->> 'created_at')::timestamptz, note_count
     from public.get_status(), jsonb_array_elements(notes) n $$,
  $$ values ('Sam Sample', 'Hello all', now(), 1) $$,
  'get_status gives the trimmed note, its writer and its time'
);
select lives_ok($$ select public.post_note(repeat('a', 500)) $$, 'a note of 500 characters is saved');
select lives_ok($$ select public.post_note('Note ' || n) from generate_series(3, 10) n $$, 'notes 3 to 10 in the hour are saved');
select throws_ok($$ select public.post_note('Note 11') $$, 'P0001', 'note_rate_limit', 'the 11th note in an hour is refused');
select is((select note_count from public.get_status()), 10, 'the refused note does not save');

select pg_temp.sign_in(1);
select lives_ok($$ select public.post_note('From a parent') $$, 'the limit counts each person alone');
select results_eq(
  $$ select n ->> 'body' from public.get_status(), jsonb_array_elements(notes) with ordinality t(n, i) order by i $$,
  $$ values ('From a parent'), ('Note 10'), ('Note 9') $$,
  'get_status gives only the newest 3 notes, newest first'
);
reset role;

update public.notes set hidden_at = now(), hidden_by = '00000000-0000-4000-8000-0000000000f1' where body = 'Note 10';
set local role authenticated;
select pg_temp.sign_in(1);
select results_eq(
  $$ select n ->> 'body' from public.get_status(), jsonb_array_elements(notes) with ordinality t(n, i) order by i $$,
  $$ values ('From a parent'), ('Note 9'), ('Note 8') $$,
  'get_status gives no hidden note, to a parent too'
);
select is((select note_count from public.get_status()), 10, 'note_count leaves out a hidden note');
select pg_temp.sign_in(2);
select throws_ok($$ select public.post_note('Note 11') $$, 'P0001', 'note_rate_limit', 'a hidden note still counts for the limit');
reset role;

update public.notes set created_at = now() - interval '61 minutes' where body = 'Hello all';
set local role authenticated;
select pg_temp.sign_in(2);
select lives_ok($$ select public.post_note('Later') $$, 'a note older than an hour does not count');
reset role;

update public.page set closed_at = now();
set local role authenticated;
select pg_temp.sign_in(1);
select throws_ok($$ select public.post_note('Too late') $$, 'P0001', 'closed', 'a closed page takes no notes');
select is((select jsonb_array_length(notes) from public.get_status()), 3, 'a closed page still shows its notes');
reset role;

select * from finish();
rollback;
