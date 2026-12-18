-- Rules of add_person: it stores a lowercase email with added_by, refuses a removed email and a
-- duplicate, and only a parent can add a parent. An added parent who joins gets the role parent
-- and the name they typed.
-- Rules of list_people: it lists everyone not removed, pre-approvals first, marks the caller and
-- people who joined since the caller last looked, then sets people_seen_at. Rules of remove_person:
-- one removed event, the removed person loses access and cannot join again, a helper removes only
-- guests, and the last joined parent stays. generic_roles.test.sql covers removed callers and guests.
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
  ('00000000-0000-4000-8000-000000000062', 'helper@example.com'),
  ('00000000-0000-4000-8000-000000000063', 'guest@example.com'),
  ('00000000-0000-4000-8000-000000000064', 'riley@example.com');

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-00000000006' || n,
    'email', case n when 1 then 'parent@example.com' when 2 then 'helper@example.com'
      when 3 then 'guest@example.com' when 4 then 'riley@example.com' end,
    'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

insert into public.page (id, name, setup_done_at, join_secret) values (1, 'Baby Example', now(), 'right-secret');
insert into public.people (id, email, user_id, name, role, joined_at, removed_at) values
  ('00000000-0000-4000-8000-0000000000d1', 'parent@example.com', '00000000-0000-4000-8000-000000000061', 'Robin Example', 'parent', now(), null),
  ('00000000-0000-4000-8000-0000000000d2', 'helper@example.com', '00000000-0000-4000-8000-000000000062', 'Sam Sample', 'helper', now(), null),
  ('00000000-0000-4000-8000-0000000000d3', 'guest@example.com', '00000000-0000-4000-8000-000000000063', 'Sam Sample', 'guest', now(), null),
  ('00000000-0000-4000-8000-0000000000d5', 'removed@example.com', null, 'Sam Sample', 'guest', now(), now());

set local role authenticated;
select pg_temp.sign_in(1);
select lives_ok($$ select public.add_person('', ' Riley@example.com ', 'parent') $$, 'a parent adds a parent');
select throws_ok($$ select public.add_person('', 'riley@example.com', 'parent') $$, 'P0001', 'duplicate_email',
  'an email on the list is a duplicate');
select throws_ok($$ select public.add_person('', 'guest@example.com', 'parent') $$, 'P0001', 'duplicate_email',
  'a guest who joined cannot become a parent this way');
select throws_ok($$ select public.add_person('', 'Removed@example.com', 'parent') $$, 'P0001', 'removed',
  'a removed email cannot be added');
select pg_temp.sign_in(2);
select throws_ok($$ select public.add_person('', 'other@example.com', 'parent') $$, 'P0001', 'no_access',
  'a helper cannot add a parent');
select pg_temp.sign_in(3);
select throws_ok($$ select public.add_person('', 'other@example.com', 'parent') $$, 'P0001', 'no_access',
  'a guest cannot add a parent');
reset role;

select results_eq(
  $$ select email, name, role, added_by, user_id, joined_at from public.people where email = 'riley@example.com' $$,
  $$ values ('riley@example.com', null::text, 'parent', '00000000-0000-4000-8000-0000000000d1'::uuid, null::uuid, null::timestamptz) $$,
  'add_person stores a lowercase email with no name, the role and added_by, not joined yet'
);
select is((select count(*) from public.people where email = 'other@example.com'), 0::bigint, 'a refused add stores nothing');

set local role authenticated;
select pg_temp.sign_in(4);
select results_eq($$ select role, first_join, you from public.join(null, ' Sam Sample ') $$,
  $$ values ('parent', true, 'Sam Sample') $$, 'an added parent who joins gets the role parent and the name they typed');
reset role;

-- list_people. Robin last looked 1 day ago. Sam the guest joined after that, Sam the helper before.
insert into public.people (id, email, name, role, added_by) values
  ('00000000-0000-4000-8000-0000000000d6', 'casey@example.com', null, 'parent', '00000000-0000-4000-8000-0000000000d1');
update public.people set joined_at = now() - interval '3 days', people_seen_at = now() - interval '1 day' where email = 'parent@example.com';
update public.people set joined_at = now() - interval '2 days' where email = 'helper@example.com';
update public.people set joined_at = now() - interval '2 hours' where email = 'guest@example.com';
update public.people set joined_at = now() - interval '1 hour' where email = 'riley@example.com';
select set_config('test.riley', (select id::text from public.people where email = 'riley@example.com'), true);

set local role authenticated;
select pg_temp.sign_in(1);
select results_eq(
  $$ select email, name, role, added_by, is_you, is_new from public.list_people() $$,
  $$ values
    ('casey@example.com', '', 'parent', 'Robin Example', false, false),
    ('riley@example.com', 'Sam Sample', 'parent', 'Robin Example', false, true),
    ('guest@example.com', 'Sam Sample', 'guest', '', false, true),
    ('helper@example.com', 'Sam Sample', 'helper', '', false, false),
    ('parent@example.com', 'Robin Example', 'parent', '', true, false) $$,
  'list_people: pre-approvals first, then newest join, no removed people, the caller and the new marks'
);
select is((select count(*) from public.list_people() where is_new), 0::bigint, 'a second look has no new marks');
reset role;
select ok((select people_seen_at > now() - interval '1 minute' from public.people where email = 'parent@example.com'),
  'list_people sets the caller''s people_seen_at');

set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select public.remove_person('00000000-0000-4000-8000-0000000000d1') $$, 'P0001', 'no_access',
  'a helper cannot remove a parent');
select lives_ok($$ select public.remove_person('00000000-0000-4000-8000-0000000000d3') $$, 'a helper removes a guest');
select lives_ok($$ select public.remove_person('00000000-0000-4000-8000-0000000000d3') $$,
  'removing a removed person changes nothing');
select pg_temp.sign_in(3);
select throws_ok($$ select * from public.check_status() $$, 'P0001', 'no_access', 'a removed person''s next call raises no_access');
select throws_ok($$ select * from public.join('right-secret', null) $$, 'P0001', 'removed', 'a removed email cannot join again');
reset role;
select results_eq(
  $$ select kind, done_by from public.people_events where person_id = '00000000-0000-4000-8000-0000000000d3' $$,
  $$ values ('removed', '00000000-0000-4000-8000-0000000000d2'::uuid) $$,
  'a remove writes exactly one people_events row, with done_by'
);
select ok((select removed_at is not null from public.people where email = 'guest@example.com'), 'a remove sets removed_at');

set local role authenticated;
select pg_temp.sign_in(1);
select lives_ok($$ select public.remove_person('00000000-0000-4000-8000-0000000000d2') $$, 'a parent removes a helper');
select lives_ok($$ select public.remove_person(current_setting('test.riley')::uuid) $$,
  'a parent removes a parent while another parent has joined');
select throws_ok($$ select public.remove_person('00000000-0000-4000-8000-0000000000d1') $$, 'P0001', 'last_parent',
  'the last joined parent cannot be removed, and a parent who has not joined does not count');
select lives_ok($$ select public.remove_person('00000000-0000-4000-8000-0000000000d6') $$,
  'a parent who has not joined can be removed');
reset role;
select is((select count(*) from public.people where role = 'parent' and removed_at is null), 1::bigint,
  'one parent stays on the list');

select * from finish();
rollback;
