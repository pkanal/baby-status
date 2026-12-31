-- Rules of save_details, and of the birth place in save_settings: only an admin can save, each value
-- is checked, a call with no place keeps the saved one, and a save sets notes_changed_at but is no
-- note and no stage move. get_status gives the details to every member and the place only to admins.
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
  ('00000000-0000-4000-8000-0000000000c1', 'parent@example.com'),
  ('00000000-0000-4000-8000-0000000000c2', 'guest@example.com'),
  ('00000000-0000-4000-8000-0000000000c3', 'helper@example.com');

insert into public.page (id, name, setup_done_at, notes_changed_at)
values (1, 'Baby Example', now(), '2020-01-01T10:00:00Z');

insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000e1', 'parent@example.com', '00000000-0000-4000-8000-0000000000c1', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000e2', 'guest@example.com', '00000000-0000-4000-8000-0000000000c2', 'Sam Sample', 'guest', now()),
  ('00000000-0000-4000-8000-0000000000e3', 'helper@example.com', '00000000-0000-4000-8000-0000000000c3', 'Cousin Max', 'helper', now());

insert into public.stages (position, label) values (1, 'Waiting'), (2, 'Baby is here!');
insert into public.status_changes (stage_id, label, changed_by)
select s.id, s.label, '00000000-0000-4000-8000-0000000000e1' from public.stages s where s.position = 2;

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-0000000000c' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.place() returns table (place_name text, lat numeric, lng numeric, time_zone text) language sql as $$
  select place_name, lat, lng, time_zone from public.get_status();
$$;
create function pg_temp.details() returns table (baby_name text, weight_oz int, born_on text, born_at text, signs text) language sql as $$
  select baby_name, weight_oz, born_on, born_at, concat_ws(' ', sun_sign, moon_sign, rising_sign) from public.get_status();
$$;
grant execute on function pg_temp.sign_in(int), pg_temp.place(), pg_temp.details() to authenticated;

set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select public.save_details(name => 'Robin') $$, 'P0001', 'no_access', 'a guest cannot save the details');
select results_eq('select * from pg_temp.details()', $$ values (null::text, null::int, null::text, null::text, '') $$,
  'before a save, get_status gives no details');

-- The birth place in save_settings.
select pg_temp.sign_in(1);
select lives_ok($$ select public.save_settings('Baby Example', '2030-06-01', ' Toronto ', 43.65, -79.38, 'America/Toronto') $$, 'setup saves the place');
select results_eq('select * from pg_temp.place()', $$ values ('Toronto', 43.65, -79.38, 'America/Toronto') $$, 'a parent gets the trimmed place');
select lives_ok($$ select public.save_settings(name => 'Baby Bean', due_date => '2030-06-02') $$, 'the call of the old app still works');
select results_eq('select * from pg_temp.place()', $$ values ('Toronto', 43.65, -79.38, 'America/Toronto') $$, 'a call with no place keeps the saved one');
select is((select page_name || ' ' || due_date from public.get_status()), 'Baby Bean 2030-06-02', 'that call saves the name and the due date');
select pg_temp.sign_in(3);
select is((select place_name from pg_temp.place()), 'Toronto', 'a helper gets the place');
select pg_temp.sign_in(2);
select results_eq('select * from pg_temp.place()', $$ values (null::text, null::numeric, null::numeric, null::text) $$, 'a guest gets no place');
select results_eq('select * from pg_temp.details()', $$ values (null::text, null::int, null::text, null::text, '') $$, 'the place is no detail');
select pg_temp.sign_in(1);
select lives_ok($$ select public.save_settings('Baby Example', null, '') $$, 'an empty place name is accepted');
select results_eq('select * from pg_temp.place()', $$ values (null::text, null::numeric, null::numeric, null::text) $$, 'an empty place name alone clears the place');

-- What both functions refuse.
select throws_ok(format(call.sql, bad.args), 'P0001', bad.code, call.fn || ': ' || bad.why)
from (values
  ('save_settings', 'select public.save_settings(name => ''Baby Example'', %s)'),
  ('save_details', 'select public.save_details(%s)')
) call (fn, sql)
cross join (values
  ('lat => 91, lng => 0', 'bad_lat', 'a latitude of 91 fails'),
  ('lat => -90.01, lng => 0', 'bad_lat', 'a latitude under -90 fails'),
  ('lat => ''NaN'', lng => 0', 'bad_lat', 'a latitude that is no number fails'),
  ('lat => 0, lng => -181', 'bad_lng', 'a longitude of -181 fails'),
  ('lat => 0, lng => 180.01', 'bad_lng', 'a longitude over 180 fails'),
  ('lat => 43.65', 'bad_place', 'a latitude with no longitude fails'),
  ('lng => -79.38', 'bad_place', 'a longitude with no latitude fails'),
  ('time_zone => ''Mars/Base''', 'bad_time_zone', 'a wrong time zone fails'),
  ('time_zone => ''''', 'bad_time_zone', 'an empty time zone fails')
) bad (args, code, why);

-- What save_details refuses.
select throws_ok(format('select public.save_details(%s)', bad.args), 'P0001', bad.code, bad.why)
from (values
  ('name => repeat(''a'', 41)', 'baby_name_too_long', 'a name over 40 characters fails'),
  ('weight_oz => 0', 'bad_weight', 'a weight of 0 fails'),
  ('weight_oz => 321', 'bad_weight', 'a weight over 20 lb fails'),
  ('born_at => ''04:12''', 'birth_date_needed', 'a birth time with no date fails'),
  ('sun_sign => ''Gemeni''', 'bad_sign', 'a wrong sun sign fails'),
  ('moon_sign => ''cancer''', 'bad_sign', 'a moon sign in small letters fails'),
  ('rising_sign => ''''', 'bad_sign', 'an empty rising sign fails')
) bad (args, code, why);
select is((select notes_changed_at from public.check_status()), '2020-01-01T10:00:00Z'::timestamptz, 'a refused save changes nothing');

-- A save, and what each role gets.
select lives_ok($$ select public.save_details('  Robin ', 116, '2030-06-03', '04:12', 'Gemini', 'Cancer', 'Taurus', 'Toronto', 43.65, -79.38, 'America/Toronto') $$,
  'a parent saves the details');
select is((select notes_changed_at from public.check_status()), now(), 'save_details changes notes_changed_at');
select is((select place_name from pg_temp.place()), 'Toronto', 'the form saves the place too');
select pg_temp.sign_in(2);
select results_eq('select * from pg_temp.details()', $$ values ('Robin', 116, '2030-06-03', '04:12', 'Gemini Cancer Taurus') $$,
  'a guest gets the details, with the date and time as typed');
select results_eq('select * from pg_temp.place()', $$ values (null::text, null::numeric, null::numeric, null::text) $$, 'a guest still gets no place');
select results_eq($$ select note_count, update_body from public.get_status() $$, $$ values (0, '') $$, 'the details are no note and no update');

-- A helper changes them. A value that is left out goes.
select pg_temp.sign_in(3);
select lives_ok($$ select public.save_details(name => repeat('é', 40), weight_oz => 320, born_on => '2030-06-03', born_at => '00:00', lat => -90, lng => 180) $$,
  'a helper saves the largest values');
select results_eq('select * from pg_temp.details()', $$ values (repeat('é', 40), 320, '2030-06-03', '00:00', '') $$, 'midnight is a time, and the signs are gone');
select lives_ok($$ select public.save_details(name => ' ', born_on => '2030-06-03') $$, 'a save with only a date works');
select results_eq('select * from pg_temp.details()', $$ values (null::text, null::int, '2030-06-03', null::text, '') $$, 'a blank name is no name');
reset role;

-- The details and the photo share a row, and each save leaves the other one alone.
insert into storage.objects (bucket_id, name) values ('photos', '00000000-0000-4000-8000-00000000000a.jpg');
set local role authenticated;
select public.save_photo('00000000-0000-4000-8000-00000000000a.jpg', 'Asleep');
select is((select born_on from pg_temp.details()), '2030-06-03', 'a photo keeps the details');
select public.save_details(name => 'Robin');
select is((select photo_alt from public.get_status()), 'Asleep', 'the details keep the photo');
select public.remove_photo();
select is((select baby_name from pg_temp.details()), 'Robin', 'a removed photo keeps the details');
reset role;

-- After close, nobody changes them and everyone keeps them.
update public.page set closed_at = now();
set local role authenticated;
select throws_ok($$ select public.save_details(name => 'Sam') $$, 'P0001', 'closed', 'a closed page refuses save_details');
select pg_temp.sign_in(2);
select is((select baby_name from pg_temp.details()), 'Robin', 'a guest still gets the details of a closed page');
reset role;

-- The alerts read only status_changes and notes, so a save sends none.
select is((select count(*)::int from public.notes), 0, 'the details add no note');
select is((select count(*)::int from public.status_changes), 1, 'the details add no stage move');

select * from finish();
rollback;
