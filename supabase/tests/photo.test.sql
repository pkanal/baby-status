-- Rules of save_photo and remove_photo: only an admin can call them, the path must name a file in
-- the photos bucket, the description has 1 to 120 characters, both functions set notes_changed_at
-- and return the path of the old file, and a closed page refuses both. get_status gives the photo
-- to every member. generic_roles.test.sql covers removed callers and people not on the list.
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
  ('00000000-0000-4000-8000-0000000000b1', 'parent@example.com'),
  ('00000000-0000-4000-8000-0000000000b2', 'guest@example.com'),
  ('00000000-0000-4000-8000-0000000000b3', 'helper@example.com');

insert into public.page (id, name, setup_done_at, notes_changed_at)
values (1, 'Baby Example', now(), '2020-01-01T10:00:00Z');

insert into public.people (id, email, user_id, name, role, joined_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'parent@example.com', '00000000-0000-4000-8000-0000000000b1', 'Robin Example', 'parent', now()),
  ('00000000-0000-4000-8000-0000000000f2', 'guest@example.com', '00000000-0000-4000-8000-0000000000b2', 'Sam Sample', 'guest', now()),
  ('00000000-0000-4000-8000-0000000000f3', 'helper@example.com', '00000000-0000-4000-8000-0000000000b3', 'Cousin Max', 'helper', now());

insert into public.stages (position, label) values (1, 'Waiting'), (2, 'Baby is here!');
insert into public.status_changes (stage_id, label, changed_by)
select s.id, s.label, '00000000-0000-4000-8000-0000000000f1' from public.stages s where s.position = 2;

-- 2 uploaded photos, a file with a name of another form, and a photo name in another bucket.
insert into storage.buckets (id, name) values ('other', 'other');
insert into storage.objects (bucket_id, name) values
  ('photos', '00000000-0000-4000-8000-00000000000a.jpg'),
  ('photos', '00000000-0000-4000-8000-00000000000b.jpg'),
  ('photos', 'test.jpg'),
  ('other', '00000000-0000-4000-8000-00000000000c.jpg');

create function pg_temp.sign_in(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '00000000-0000-4000-8000-0000000000b' || n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.photo(letter text) returns text language sql as $$
  select '00000000-0000-4000-8000-00000000000' || letter || '.jpg';
$$;
grant execute on function pg_temp.sign_in(int), pg_temp.photo(text) to authenticated;

set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select public.save_photo(pg_temp.photo('a'), 'Asleep') $$, 'P0001', 'no_access', 'a guest cannot save a photo');
select throws_ok($$ select public.remove_photo() $$, 'P0001', 'no_access', 'a guest cannot remove a photo');
select results_eq($$ select photo_path, photo_alt from public.get_status() $$, $$ values (null::text, null::text) $$,
  'with no photo, get_status gives null for both');

-- What save_photo refuses.
select pg_temp.sign_in(1);
select throws_ok(format('select public.save_photo(%L, %L)', bad.path, 'Asleep'), 'P0001', 'bad_photo', bad.why)
from (values
  (null, 'no path is refused'),
  ('test.jpg', 'a path of another form is refused, also when the file is there'),
  ('00000000-0000-4000-8000-00000000000A.jpg', 'capital letters in the path are refused'),
  ('photos/00000000-0000-4000-8000-00000000000a.jpg', 'a path with a folder is refused'),
  ('00000000-0000-4000-8000-00000000000a.jpg' || chr(10), 'a path with a line break at the end is refused'),
  ('00000000-0000-4000-8000-00000000000d.jpg', 'a path with no file is refused'),
  ('00000000-0000-4000-8000-00000000000c.jpg', 'a file in another bucket is refused')
) bad (path, why);
select throws_ok(format('select public.save_photo(pg_temp.photo(''a''), %L)', bad.alt), 'P0001', bad.code, bad.why)
from (values
  (null, 'photo_text_empty', 'no description is refused'),
  (E' \n\t ', 'photo_text_empty', 'a blank description is refused'),
  (repeat('a', 121), 'photo_text_too_long', 'a description over 120 characters is refused')
) bad (alt, code, why);
select is(public.remove_photo(), null, 'remove_photo with no photo returns null');
select is((select notes_changed_at from public.check_status()), '2020-01-01T10:00:00Z'::timestamptz,
  'a call that changes nothing does not change notes_changed_at');

-- Save, replace, and change only the description.
select is(public.save_photo(pg_temp.photo('a'), E'  Asleep in a soft hat \n'), null, 'the first photo replaces none');
select is((select notes_changed_at from public.check_status()), now(), 'save_photo changes notes_changed_at');
select pg_temp.sign_in(2);
select results_eq($$ select photo_path, photo_alt from public.get_status() $$,
  $$ values (pg_temp.photo('a'), 'Asleep in a soft hat') $$, 'get_status gives a guest the path and the trimmed description');
select results_eq($$ select note_count, update_body from public.get_status() $$, $$ values (0, '') $$,
  'a photo is not a note and not an update');
select pg_temp.sign_in(3);
select is(public.save_photo(pg_temp.photo('a'), repeat('é', 120)), null,
  'a helper changes only the description, up to 120 characters, and gets no path, because the file stays in use');
select is(public.save_photo(pg_temp.photo('b'), 'Awake'), pg_temp.photo('a'), 'a new photo gives back the path of the old one');
select results_eq($$ select photo_path, photo_alt from public.get_status() $$, $$ values (pg_temp.photo('b'), 'Awake') $$,
  'get_status gives the new photo');
reset role;
select is((select count(*)::int from public.baby), 1, 'the page keeps 1 photo');

-- After close, nothing changes, and everyone still gets the photo.
update public.page set closed_at = now(), notes_changed_at = '2020-01-01T10:00:00Z';
set local role authenticated;
select pg_temp.sign_in(1);
select throws_ok($$ select public.save_photo(pg_temp.photo('a'), 'Asleep') $$, 'P0001', 'closed', 'a closed page refuses save_photo');
select throws_ok($$ select public.remove_photo() $$, 'P0001', 'closed', 'a closed page refuses remove_photo');
select pg_temp.sign_in(2);
select is((select photo_path from public.get_status()), pg_temp.photo('b'), 'a guest still gets the photo of a closed page');
reset role;

-- Remove.
update public.page set closed_at = null;
set local role authenticated;
select pg_temp.sign_in(3);
select is(public.remove_photo(), pg_temp.photo('b'), 'a helper removes the photo and gets its path');
select is((select notes_changed_at from public.check_status()), now(), 'remove_photo changes notes_changed_at');
select results_eq($$ select photo_path, photo_alt from public.get_status() $$, $$ values (null::text, null::text) $$,
  'get_status gives no photo after the remove');
reset role;

-- The alerts read only status_changes and notes, so a photo sends none.
select is((select count(*)::int from public.notes), 0, 'a photo adds no note');
select is((select count(*)::int from public.status_changes), 1, 'a photo adds no stage move');

select * from finish();
rollback;
