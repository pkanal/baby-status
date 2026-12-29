-- Rules of save_push_subscription and remove_push_subscription: a guest saves and removes only their
-- own phone, the same phone keeps one row and moves to the person who saves it, a value with a wrong
-- shape is refused, and a closed page refuses both. remove_person deletes the person's phones.
-- generic_roles.test.sql covers removed callers and people not on the list.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select no_plan();

delete from public.push_subscriptions;
delete from public.notes;
delete from public.status_changes;
delete from public.people_events;
delete from public.people;
delete from public.stages;
delete from public.page;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000b1', 'parent@example.com'),
  ('00000000-0000-4000-8000-0000000000b2', 'guest@example.com'),
  ('00000000-0000-4000-8000-0000000000b3', 'other@example.com');

insert into public.page (id, name, setup_done_at) values (1, 'Baby Example', now());
insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000c1', 'parent@example.com', '00000000-0000-4000-8000-0000000000b1', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000c2', 'guest@example.com', '00000000-0000-4000-8000-0000000000b2', 'Sam Sample', 'guest', now()),
  ('00000000-0000-4000-8000-0000000000c3', 'other@example.com', '00000000-0000-4000-8000-0000000000b3', 'Cousin Max', 'guest', now());

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-0000000000b' || n, 'role', 'authenticated')::text, true);
$$;

-- Saves phone `n` with made-up keys. `key` is the letter that fills them.
create function pg_temp.save(n int, key text default 'A') returns void language sql as $$
  select public.save_push_subscription('https://push.example.com/phone-' || n, repeat(key, 87), repeat(key, 22));
$$;

-- Each phone, its owner and the first letter of its key.
create function pg_temp.phones() returns table (phone text, owner text, key text) language sql as $$
  select right(s.endpoint, 7), p.email, left(s.p256dh, 1) || left(s.auth, 1)
  from public.push_subscriptions s join public.people p on p.id = s.person_id order by 1;
$$;
grant execute on function pg_temp.sign_in(int), pg_temp.save(int, text) to authenticated;

set local role authenticated;
select pg_temp.sign_in(2);
select lives_ok($$ select pg_temp.save(1) $$, 'a guest saves a phone');
select lives_ok($$ select pg_temp.save(1, 'B') $$, 'the same phone can save again');
select lives_ok($$ select pg_temp.save(2) $$, 'a guest saves a second phone');
select pg_temp.sign_in(3);
select lives_ok($$ select pg_temp.save(3) $$, 'another guest saves a phone');
select lives_ok($$ select public.remove_push_subscription('https://push.example.com/phone-1') $$,
  'removing another person''s phone gives no error');
reset role;
select results_eq($$ select * from pg_temp.phones() $$,
  $$ values ('phone-1', 'guest@example.com', 'BB'), ('phone-2', 'guest@example.com', 'AA'), ('phone-3', 'other@example.com', 'AA') $$,
  'one row for each phone with its newest keys, and nobody removes another person''s phone');

-- Another person signs in on phone 2.
set local role authenticated;
select lives_ok($$ select pg_temp.save(2) $$, 'another person saves the same phone');
select pg_temp.sign_in(2);
select lives_ok($$ select public.remove_push_subscription('https://push.example.com/phone-1') $$, 'a guest removes their phone');
select lives_ok($$ select public.remove_push_subscription('https://push.example.com/phone-1') $$, 'a second remove changes nothing');
select lives_ok($$ select public.remove_push_subscription('https://push.example.com/phone-2') $$, 'the old owner removes nothing');
reset role;
select results_eq($$ select * from pg_temp.phones() $$,
  $$ values ('phone-2', 'other@example.com', 'AA'), ('phone-3', 'other@example.com', 'AA') $$,
  'a phone moves to the person who saves it, and the old owner cannot remove it');

-- Wrong shapes. The values come from the browser.
set local role authenticated;
select throws_ok(format('select public.save_push_subscription(%L, %L, %L)', e, k, a), 'P0001', 'bad_subscription', label)
from (values
  ('http://push.example.com/x', repeat('A', 87), repeat('A', 22), 'an address with no https is refused'),
  ('https://push.example.com:8080/x', repeat('A', 87), repeat('A', 22), 'an address with a port is refused'),
  ('https://user@example.com/x', repeat('A', 87), repeat('A', 22), 'an address with a user name is refused'),
  ('https://localhost/x', repeat('A', 87), repeat('A', 22), 'an address with no full host name is refused'),
  ('https://push.example.com/a b', repeat('A', 87), repeat('A', 22), 'an address with a space is refused'),
  ('https://push.example.com/' || repeat('x', 1000), repeat('A', 87), repeat('A', 22), 'an address over 1000 characters is refused'),
  ('https://push.example.com/x', repeat('A', 86), repeat('A', 22), 'a short key is refused'),
  ('https://push.example.com/x', repeat('+', 87), repeat('A', 22), 'a key that is not base64url is refused'),
  ('https://push.example.com/x', repeat('A', 87), repeat('A', 23), 'a long secret is refused'),
  (null, repeat('A', 87), repeat('A', 22), 'no address is refused'),
  ('https://push.example.com/x', null, null, 'no keys are refused')
) t (e, k, a, label);

-- A removed person keeps no phone, and other people keep theirs.
select pg_temp.save(4);
select pg_temp.sign_in(1);
select lives_ok($$ select public.remove_person('00000000-0000-4000-8000-0000000000c3') $$, 'a parent removes a person with 2 phones');
reset role;
select results_eq($$ select * from pg_temp.phones() $$, $$ values ('phone-4', 'guest@example.com', 'AA') $$,
  'remove_person deletes all phones of that person, and no other phone');

update public.page set closed_at = now();
set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select pg_temp.save(5) $$, 'P0001', 'closed', 'a closed page refuses save_push_subscription');
select throws_ok($$ select public.remove_push_subscription('https://push.example.com/phone-4') $$, 'P0001', 'closed',
  'a closed page refuses remove_push_subscription');
reset role;

select * from finish();
rollback;
