-- Rules of the setup functions: setup closes after the first claim, a second claim fails,
-- and finish_setup needs a page name and at least 2 stages.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
select no_plan();

-- Start from a new copy: no page row, no people, no stages. seed.sql fills them locally.
delete from public.status_changes;
delete from public.people_events;
delete from public.people;
delete from public.stages;
delete from public.page;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000021', 'first@example.com'),
  ('00000000-0000-4000-8000-000000000022', 'second@example.com');

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-00000000002' || n,
    'email', case n when 1 then 'First@example.com' else 'second@example.com' end,
    'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(int) to anon, authenticated;

set local role anon;
select is(public.setup_open(), true, 'setup is open on a new copy, for anon');
reset role;

set local role authenticated;
select pg_temp.sign_in(1);
select lives_ok($$ select public.claim_setup('  Robin Example ') $$, 'the first caller claims setup');
select is(public.setup_open(), false, 'setup is closed after the first claim');

select pg_temp.sign_in(2);
select throws_ok($$ select public.claim_setup('Sam Sample') $$, 'P0001', 'setup_closed', 'a second claim raises setup_closed');
reset role;

select results_eq(
  $$ select email, name, role, joined_at is not null, user_id from public.people $$,
  $$ values ('first@example.com', 'Robin Example', 'parent', true, '00000000-0000-4000-8000-000000000021'::uuid) $$,
  'only the first caller is on the list: a parent, with a lowercase email and a trimmed name'
);

set local role authenticated;
select pg_temp.sign_in(1);
select throws_ok($$ select public.finish_setup() $$, 'P0001', 'too_few_stages', 'finish_setup refuses with no page name');

select public.save_settings('Baby Example', '2030-06-01');
select public.save_stages(array['Waiting']);
select throws_ok($$ select public.finish_setup() $$, 'P0001', 'too_few_stages', 'finish_setup refuses with 1 stage');

select public.save_stages(array[' Waiting ', '', 'Labor started', 'Baby is here!']);
reset role;
select results_eq(
  $$ select position, label from public.stages order by position $$,
  $$ values (1, 'Waiting'), (2, 'Labor started'), (3, 'Baby is here!') $$,
  'save_stages replaces the list in order, trims labels and drops blank ones'
);

set local role authenticated;
select pg_temp.sign_in(1);
create temp table secrets (secret text) on commit drop;
grant insert, select on secrets to authenticated;
insert into secrets select public.finish_setup();
select matches((select secret from secrets), '^[A-Za-z0-9_-]{43}$', 'finish_setup returns a 32-byte secret, safe in a link');
select is(public.finish_setup(), (select secret from secrets), 'a second finish_setup returns the same secret');
select throws_ok($$ select public.save_stages(array['A', 'B']) $$, 'P0001', 'setup_closed', 'save_stages refuses after setup');
reset role;

select results_eq(
  $$ select name, due_date, setup_done_at is not null, join_secret = (select secret from secrets), link_made_at is not null
     from public.page $$,
  $$ values ('Baby Example', '2030-06-01'::date, true, true, true) $$,
  'finish_setup saves the secret and marks setup done'
);
select results_eq(
  $$ select c.label, s.position from public.status_changes c join public.stages s on s.id = c.stage_id $$,
  $$ values ('Waiting', 1) $$,
  'finish_setup puts the page at stage 1'
);

select * from finish();
rollback;
