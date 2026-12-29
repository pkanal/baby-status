-- Rules of the update alert: "Post update" calls the push sender once, a guest note does not, and an
-- update is saved when the call fails. push_stage.test.sql checks what the sender's role can read.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select no_plan();

delete from public.notes;
delete from public.status_changes;
delete from public.people_events;
delete from public.people;
delete from public.page;
delete from net.http_request_queue;
delete from vault.secrets where name = 'project_url';

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000f1', 'parent@example.com'),
  ('00000000-0000-4000-8000-0000000000f2', 'guest@example.com');
insert into public.page (id, name, setup_done_at) values (1, 'Baby Example', now());
insert into public.people (email, user_id, name, role, joined_at) values
  ('parent@example.com', '00000000-0000-4000-8000-0000000000f1', 'Robin Example', 'parent', now()),
  ('guest@example.com', '00000000-0000-4000-8000-0000000000f2', 'Sam Sample', 'guest', now());
create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-0000000000f' || n, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to authenticated;
select isnt(vault.create_secret('https://project.example.com', 'project_url'), null, 'the deploy writes project_url');

set local role authenticated;
select pg_temp.sign_in(2);
select lives_ok($$ select public.post_note('So excited!') $$, 'a guest posts a note');
reset role;
select is((select count(*) from net.http_request_queue), 0::bigint, 'a guest note calls nothing');
select isnt((select pushed_at from public.notes), null, 'a guest note never waits for an alert');

set local role authenticated;
select pg_temp.sign_in(1);
select lives_ok($$ select public.post_update('Still going, all good') $$, 'a parent posts an update');
reset role;
select results_eq($$ select method::text, url, position('going' in coalesce(convert_from(body, 'utf8'), '')) from net.http_request_queue $$,
  $$ values ('POST', 'https://project.example.com/functions/v1/send-push', 0) $$,
  'an update calls the sender once, and the call holds no text');
select is((select array_agg(body) from public.notes where pushed_at is null), array['Still going, all good'], 'only the update waits');

-- No address in Vault, and then no pg_net: the update is still saved.
delete from vault.secrets where name = 'project_url';
set local role authenticated;
select lives_ok($$ select public.post_update('Second') $$, 'an update works with no project_url');
reset role;
select is((select count(*) from net.http_request_queue), 1::bigint, 'no project_url, no call');
select isnt(vault.create_secret('https://project.example.com', 'project_url'), null, 'project_url is back');
drop extension pg_net;
set local role authenticated;
select lives_ok($$ select public.post_update('Third') $$, 'an update works when pg_net fails');
reset role;
select is((select count(*) from public.notes where pushed_at is null), 3::bigint, 'each update is saved, and its alert waits');

select * from finish();
rollback;
