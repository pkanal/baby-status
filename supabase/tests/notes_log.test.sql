-- Rules of list_notes: 50 notes a page, newest first, `before_id` gives the next page, `older`
-- counts the notes after the page, and a guest gets no hidden note. notes_hide.test.sql covers what
-- an admin gets.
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
  ('00000000-0000-4000-8000-000000000081', 'parent@example.com'),
  ('00000000-0000-4000-8000-000000000082', 'guest@example.com');

insert into public.page (id, name, setup_done_at) values (1, 'Baby Example', now());

insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'parent@example.com', '00000000-0000-4000-8000-000000000081', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000f2', 'guest@example.com', '00000000-0000-4000-8000-000000000082', 'Sam Sample', 'guest', now());

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-00000000008' || n, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

set local role authenticated;
select pg_temp.sign_in(2);
select is_empty($$ select * from public.list_notes() $$, 'with no notes, the list is empty');
reset role;

-- 120 visible notes with the ids 1 to 121. Note 100 is hidden, so it is on no page.
insert into public.notes (id, person_id, body, created_at, hidden_at, hidden_by)
overriding system value
select n, '00000000-0000-4000-8000-0000000000f2', 'Note ' || n, '2026-01-01T10:00:00Z'::timestamptz + n * interval '1 minute',
  case when n = 100 then now() end,
  case when n = 100 then '00000000-0000-4000-8000-0000000000f1'::uuid end
from generate_series(1, 121) n;

set local role authenticated;
select pg_temp.sign_in(2);
select results_eq(
  $$ select id, by, body, created_at, older from public.list_notes() limit 1 $$,
  $$ values (121::bigint, 'Sam Sample', 'Note 121', '2026-01-01T12:01:00Z'::timestamptz, 70) $$,
  'the first row is the newest note, with its writer, its time and the count of older notes'
);
select results_eq(
  $$ select id from public.list_notes() $$,
  $$ select n::bigint from generate_series(121, 71, -1) n where n <> 100 $$,
  'the first page has the newest 50 visible notes, newest first'
);
select results_eq(
  $$ select id, older from public.list_notes(71) $$,
  $$ select n::bigint, 20 from generate_series(70, 21, -1) n $$,
  'before_id gives the next 50, with 20 older'
);
select results_eq(
  $$ select id, older from public.list_notes(21) $$,
  $$ select n::bigint, 0 from generate_series(20, 1, -1) n $$,
  'the last page has the last 20, with 0 older'
);
select results_eq($$ select count(*)::int, max(older) from public.list_notes(51) $$, $$ values (50, 0) $$,
  'a last page of exactly 50 has 0 older');
select is_empty($$ select * from public.list_notes(1) $$, 'nothing is older than the oldest note');

select is_empty($$ select * from public.list_notes() where id = 100 $$, 'a guest gets no hidden note');
select results_eq($$ select distinct hidden, total, hidden_total from public.list_notes() $$, $$ values (false, 120, 0) $$,
  'a guest gets the count of visible notes, and no count of hidden ones');

select pg_temp.sign_in(1);
select results_eq($$ select distinct older, total, hidden_total from public.list_notes() $$, $$ values (71, 121, 1) $$,
  'a parent gets counts with the hidden note');
reset role;

update public.page set closed_at = now();
set local role authenticated;
select pg_temp.sign_in(2);
select is((select count(*)::int from public.list_notes()), 50, 'a closed page still shows its notes');
reset role;

select * from finish();
rollback;
