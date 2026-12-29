-- Rules of the stage alert: "Next stage" calls the push sender once, "Back" and the first stage do not,
-- and a stage move works when the call fails. The sender's role reads only what it needs. A person
-- keeps at most 10 phones.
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
delete from net.http_request_queue;
delete from vault.secrets where name = 'project_url';

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000d1', 'parent@example.com');
insert into public.page (id, name, setup_done_at) values (1, 'Baby Example', now());
insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000e1', 'parent@example.com', '00000000-0000-4000-8000-0000000000d1', 'Robin Example', 'parent', now());
insert into public.stages (position, label) values (1, 'Waiting'), (2, 'Labor started'), (3, 'At the hospital'), (4, 'Baby is here!');
insert into public.status_changes (stage_id, label, changed_by)
select s.id, s.label, '00000000-0000-4000-8000-0000000000e1' from public.stages s where s.position = 1;

select isnt((select pushed_at from public.status_changes), null, 'a row with no waiting alert is marked as done');
select is((select count(*) from net.http_request_queue), 0::bigint, 'the first stage calls nothing');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000d1", "role": "authenticated"}', true);

-- No address in Vault: the move works, and its alert waits.
set local role authenticated;
select lives_ok($$ select public.next_stage() $$, 'a stage move works with no project_url');
reset role;
select is((select label from public.status_changes order by id desc limit 1), 'Labor started', 'the move is saved');
select is((select count(*) from net.http_request_queue), 0::bigint, 'no project_url, no call');

select isnt(vault.create_secret('https://project.example.com', 'project_url'), null, 'the deploy writes project_url');
set local role authenticated;
select lives_ok($$ select public.next_stage() $$, 'a stage move works with project_url');
reset role;
select results_eq($$ select method::text, url, position('hospital' in coalesce(convert_from(body, 'utf8'), '')) from net.http_request_queue $$,
  $$ values ('POST', 'https://project.example.com/functions/v1/send-push', 0) $$,
  'a move forward calls the sender once, and the call holds no news');
select is((select count(*) from public.status_changes where pushed_at is null), 2::bigint, 'both moves wait for the sender');

-- "Back" calls nothing, and it stops the alerts that wait.
set local role authenticated;
select lives_ok($$ select public.previous_stage() $$, 'a parent moves back');
reset role;
select is((select count(*) from net.http_request_queue), 1::bigint, 'a move back calls nothing');
select is((select count(*) from public.status_changes where pushed_at is null), 0::bigint, 'a move back leaves no alert that waits');

-- pg_net is gone: the move still works.
drop extension pg_net;
set local role authenticated;
select lives_ok($$ select public.next_stage() $$, 'a stage move works when pg_net fails');
reset role;
select is((select label from public.status_changes order by id desc limit 1), 'At the hospital', 'the move is saved when pg_net fails');

-- What the sender's role can do.
create temp table allowed (tbl text, col text, priv text) on commit drop;
insert into allowed values
  ('status_changes', 'id', 'SELECT'), ('status_changes', 'stage_id', 'SELECT'), ('status_changes', 'label', 'SELECT'),
  ('status_changes', 'note', 'SELECT'), ('status_changes', 'changed_by', 'SELECT'), ('status_changes', 'pushed_at', 'SELECT'),
  ('status_changes', 'pushed_at', 'UPDATE'), ('stages', 'id', 'SELECT'), ('stages', 'position', 'SELECT'),
  ('notes', 'id', 'SELECT'), ('notes', 'person_id', 'SELECT'), ('notes', 'body', 'SELECT'), ('notes', 'hidden_at', 'SELECT'),
  ('notes', 'pushed_at', 'SELECT'), ('notes', 'pushed_at', 'UPDATE'), ('people', 'name', 'SELECT'),
  ('people', 'role', 'SELECT'), ('people', 'join_pushed_at', 'SELECT'), ('people', 'join_pushed_at', 'UPDATE'),
  ('people', 'id', 'SELECT'), ('people', 'removed_at', 'SELECT'), ('push_subscriptions', 'id', 'SELECT'),
  ('push_subscriptions', 'person_id', 'SELECT'), ('push_subscriptions', 'endpoint', 'SELECT'),
  ('push_subscriptions', 'p256dh', 'SELECT'), ('push_subscriptions', 'auth', 'SELECT');
select set_eq(
  $$ select c.relname::text, a.attname::text, p.priv
     from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
     cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('REFERENCES')) p (priv)
     where c.oid in ('public.status_changes'::regclass, 'public.stages'::regclass, 'public.people'::regclass, 'public.notes'::regclass, 'public.push_subscriptions'::regclass)
       and has_column_privilege('service_role', c.oid, a.attnum, p.priv) $$,
  $$ select * from allowed $$, 'service_role has only the columns that the sender needs');
select set_eq(
  $$ select t.name from (values ('status_changes'), ('stages'), ('people'), ('notes'), ('push_subscriptions')) t (name)
     where has_table_privilege('service_role', 'public.' || t.name, 'delete') $$,
  array['push_subscriptions'], 'service_role deletes only phones');

-- The newest 10 phones stay.
create function pg_temp.save(n int) returns void language sql as $$
  select public.save_push_subscription('https://push.example.com/phone-' || n, repeat('A', 87), repeat('A', 22));
$$;
grant execute on function pg_temp.save(int) to authenticated;
set local role authenticated;
select pg_temp.save(n) from generate_series(1, 12) n;
select pg_temp.save(3);
reset role;
select results_eq($$ select substring(endpoint from '\d+$')::int from public.push_subscriptions order by id $$,
  $$ select generate_series(3, 12) $$, 'a person keeps their newest 10 phones');

select * from finish();
rollback;
