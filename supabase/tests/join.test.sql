-- Rules of the join functions: check_email finds a removed email, join refuses a wrong secret,
-- a removed email and a stranger before setup is done, keeps a pre-approved role and a set name,
-- and get_share_link refuses a guest. After make_new_link, the old secret raises bad_link, the new
-- one adds a guest, a member who joined before still sees the status, and a guest cannot make a
-- link. generic_roles.test.sql covers removed callers of get_share_link and make_new_link.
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
  ('00000000-0000-4000-8000-000000000041', 'parent@example.com'),
  ('00000000-0000-4000-8000-000000000042', 'stranger@example.com'),
  ('00000000-0000-4000-8000-000000000043', 'helper@example.com'),
  ('00000000-0000-4000-8000-000000000044', 'removed@example.com'),
  ('00000000-0000-4000-8000-000000000045', 'named@example.com'),
  ('00000000-0000-4000-8000-000000000046', 'late@example.com');

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-00000000004' || n,
    'email', case n when 1 then 'parent@example.com' when 2 then 'Stranger@example.com'
      when 3 then 'helper@example.com' when 4 then 'removed@example.com' when 5 then 'named@example.com'
      when 6 then 'late@example.com' end,
    'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;

-- Setup is not done yet: a page row, the first parent, and pre-approved rows.
insert into public.page (id, name) values (1, 'Baby Example');
insert into public.people (id, email, user_id, name, role, joined_at, removed_at) values
  ('00000000-0000-4000-8000-0000000000b1', 'parent@example.com', '00000000-0000-4000-8000-000000000041', 'Robin Example', 'parent', now(), null),
  ('00000000-0000-4000-8000-0000000000b3', 'helper@example.com', null, null, 'helper', null, null),
  ('00000000-0000-4000-8000-0000000000b4', 'removed@example.com', null, 'Sam Sample', 'guest', now(), now()),
  ('00000000-0000-4000-8000-0000000000b5', 'named@example.com', null, 'Sam Sample', 'guest', null, null);

set local role anon;
select is(public.check_email(' Removed@example.com '), 'removed', 'check_email finds a removed email, in any case');
select is(public.check_email('helper@example.com'), 'ok', 'check_email says ok for a person on the list');
select is(public.check_email('nobody@example.com'), 'ok', 'check_email says ok for a stranger');
reset role;

set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select * from public.join('anything', 'Sam Sample') $$, 'P0001', 'not_ready',
  'join before setup is done refuses a stranger');
select pg_temp.sign_in(3);
select throws_ok($$ select * from public.join(null, null) $$, 'P0001', 'name_needed',
  'a pre-approved person with no name needs one');
select results_eq($$ select role, first_join, you, page_name from public.join(null, ' Robin Example ') $$,
  $$ values ('helper', true, 'Robin Example', 'Baby Example') $$,
  'a pre-approved email joins before setup is done and keeps its role');
select results_eq($$ select role, first_join from public.join(null, null) $$, $$ values ('helper', false) $$,
  'a second join is not a first join');
select pg_temp.sign_in(4);
select throws_ok($$ select * from public.join(null, 'Sam Sample') $$, 'P0001', 'removed', 'a removed email cannot join');
reset role;

select results_eq(
  $$ select user_id, joined_at is not null from public.people where email = 'helper@example.com' $$,
  $$ values ('00000000-0000-4000-8000-000000000043'::uuid, true) $$,
  'join links the user and sets joined_at'
);

update public.page set setup_done_at = now(), join_secret = 'right-secret';

set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select * from public.join(null, 'Sam Sample') $$, 'P0001', 'not_on_list',
  'a stranger with no secret is not on the list');
select throws_ok($$ select * from public.join('wrong-secret', 'Sam Sample') $$, 'P0001', 'bad_link',
  'a wrong secret refuses');
select throws_ok($$ select * from public.join('right-secret', '  ') $$, 'P0001', 'name_needed',
  'a stranger with the right secret needs a name');
select results_eq($$ select role, first_join, you from public.join('right-secret', 'Sam Sample') $$,
  $$ values ('guest', true, 'Sam Sample') $$, 'a stranger with the right secret joins as a guest');
select pg_temp.sign_in(5);
select results_eq($$ select role, you from public.join('right-secret', 'Other Name') $$,
  $$ values ('guest', 'Sam Sample') $$, 'a set name does not change');
select pg_temp.sign_in(1);
select is(public.get_share_link(), 'right-secret', 'get_share_link gives a parent the secret');
select pg_temp.sign_in(2);
select throws_ok($$ select public.get_share_link() $$, 'P0001', 'no_access', 'get_share_link refuses a guest');
reset role;

select is((select email from public.people where user_id = '00000000-0000-4000-8000-000000000042'),
  'stranger@example.com', 'a guest is stored with a lowercase email');

-- make_new_link. The stranger joined above as a guest with the old secret.
insert into public.stages (position, label) values (1, 'Waiting'), (2, 'Baby is here!');
insert into public.status_changes (stage_id, label, changed_by)
select s.id, s.label, '00000000-0000-4000-8000-0000000000b1' from public.stages s where s.position = 1;

set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select public.make_new_link() $$, 'P0001', 'no_access', 'a guest cannot make a new link');
select pg_temp.sign_in(1);
select set_config('test.new_secret', public.make_new_link(), true);
reset role;
select ok(current_setting('test.new_secret') <> 'right-secret' and length(current_setting('test.new_secret')) = 43,
  'make_new_link returns a new 32-byte secret');
select is((select join_secret from public.page), current_setting('test.new_secret'), 'make_new_link stores the new secret');

set local role authenticated;
select is(public.get_share_link(), current_setting('test.new_secret'), 'get_share_link gives the new secret');
select pg_temp.sign_in(6);
select throws_ok($$ select * from public.join('right-secret', 'Sam Sample') $$, 'P0001', 'bad_link',
  'the old secret stops working');
select results_eq($$ select role, first_join from public.join(current_setting('test.new_secret'), 'Sam Sample') $$,
  $$ values ('guest', true) $$, 'the new secret adds a guest');
select pg_temp.sign_in(2);
select is((select role from public.get_status()), 'guest', 'a guest who joined with the old link still sees the status');
select results_eq($$ select role, first_join from public.join(null, null) $$, $$ values ('guest', false) $$,
  'a guest who joined with the old link can sign in again');
reset role;

update public.page set closed_at = now();
set local role authenticated;
select pg_temp.sign_in(1);
select results_eq($$ select role, first_join from public.join(null, null) $$, $$ values ('parent', false) $$,
  'a closed page still lets in a member on the list');
reset role;

select * from finish();
rollback;
