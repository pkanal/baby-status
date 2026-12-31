-- The birth place and the baby details: new columns in baby, the place in save_settings, and
-- save_details. The browser works out the 3 signs, and this stores them. _fn_details_status.sql has
-- get_status with both.

-- True for no sign and for one of the 12 names, so a wrong name never reaches the page.
create function private.sign_ok(sign text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select sign is null or sign in ('Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
    'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces');
$$;

-- Refuses a place that is not real. save_settings and save_details both take the place.
create function private.check_place(lat numeric, lng numeric, time_zone text)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if (check_place.lat is null) <> (check_place.lng is null) then
    raise exception 'bad_place';
  end if;
  if check_place.lat not between -90 and 90 then
    raise exception 'bad_lat';
  end if;
  if check_place.lng not between -180 and 180 then
    raise exception 'bad_lng';
  end if;
  if check_place.time_zone is not null
    and not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = check_place.time_zone) then
    raise exception 'bad_time_zone';
  end if;
end;
$$;

revoke execute on function private.sign_ok(text), private.check_place(numeric, numeric, text) from public, anon, authenticated;

-- Null means not known yet. born_on and born_at are as the parent typed them, in time_zone. A page
-- with a birth place from setup has a row before the birth.
alter table public.baby
  add column place_name text,
  add column lat numeric check (lat between -90 and 90),
  add column lng numeric check (lng between -180 and 180),
  add column time_zone text,
  add column name text check (char_length(name) between 1 and 40),
  add column weight_oz int check (weight_oz between 1 and 320),
  add column born_on date,
  add column born_at time,
  add column sun_sign text check (private.sign_ok(sun_sign)),
  add column moon_sign text check (private.sign_ok(moon_sign)),
  add column rising_sign text check (private.sign_ok(rising_sign)),
  add check ((lat is null) = (lng is null)),
  add check (born_at is null or born_on is not null);

-- save_settings, as in _fn_close_writes.sql, plus the birth place. The old function goes, because
-- with 2 versions a call with only name and due_date fits both, and the API refuses it.
drop function public.save_settings(text, date);

-- With no place values at all, the saved place stays, so an open page of the old app never clears
-- it. An empty place_name alone clears the place.
create function public.save_settings(
  name text,
  due_date date default null,
  place_name text default null,
  lat numeric default null,
  lng numeric default null,
  time_zone text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  perform private.require_open();
  perform private.check_place(save_settings.lat, save_settings.lng, save_settings.time_zone);
  update public.page p
  set name = nullif(btrim(save_settings.name), ''),
      due_date = save_settings.due_date
  where p.id = 1;
  if num_nonnulls(save_settings.place_name, save_settings.lat, save_settings.lng, save_settings.time_zone) = 0 then
    return;
  end if;
  insert into public.baby (id, place_name, lat, lng, time_zone)
  values (1, nullif(btrim(save_settings.place_name), ''), save_settings.lat, save_settings.lng, save_settings.time_zone)
  on conflict (id) do update
    set place_name = excluded.place_name, lat = excluded.lat, lng = excluded.lng,
        time_zone = excluded.time_zone, updated_at = now();
end;
$$;

revoke execute on function public.save_settings(text, date, text, numeric, numeric, text) from public, anon;
grant execute on function public.save_settings(text, date, text, numeric, numeric, text) to authenticated;

-- Saves every detail and the birth place in one step. A value that is left out is cleared, so a
-- second call with the same values changes nothing on the page. The photo has its own functions.
create function public.save_details(
  name text default null,
  weight_oz int default null,
  born_on date default null,
  born_at time default null,
  sun_sign text default null,
  moon_sign text default null,
  rising_sign text default null,
  place_name text default null,
  lat numeric default null,
  lng numeric default null,
  time_zone text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  trimmed text := nullif(btrim(save_details.name, E' \t\r\n'), '');
begin
  perform private.require_open();
  perform private.check_place(save_details.lat, save_details.lng, save_details.time_zone);
  if char_length(trimmed) > 40 then
    raise exception 'baby_name_too_long';
  end if;
  if save_details.weight_oz not between 1 and 320 then
    raise exception 'bad_weight';
  end if;
  if save_details.born_at is not null and save_details.born_on is null then
    raise exception 'birth_date_needed';
  end if;
  if not (private.sign_ok(save_details.sun_sign) and private.sign_ok(save_details.moon_sign) and private.sign_ok(save_details.rising_sign)) then
    raise exception 'bad_sign';
  end if;
  insert into public.baby as b (id, name, weight_oz, born_on, born_at, sun_sign, moon_sign, rising_sign, place_name, lat, lng, time_zone)
  values (1, trimmed, save_details.weight_oz, save_details.born_on, save_details.born_at,
          save_details.sun_sign, save_details.moon_sign, save_details.rising_sign,
          nullif(btrim(save_details.place_name), ''), save_details.lat, save_details.lng, save_details.time_zone)
  on conflict (id) do update
    set name = excluded.name, weight_oz = excluded.weight_oz, born_on = excluded.born_on, born_at = excluded.born_at,
        sun_sign = excluded.sun_sign, moon_sign = excluded.moon_sign, rising_sign = excluded.rising_sign,
        place_name = excluded.place_name, lat = excluded.lat, lng = excluded.lng, time_zone = excluded.time_zone,
        updated_at = now();
  -- check_status() returns this time, so every open page loads the details (F24).
  update public.page pg set notes_changed_at = now() where pg.id = 1;
  perform private.log_event('details_saved');
end;
$$;

revoke execute on function public.save_details(text, int, date, time, text, text, text, text, numeric, numeric, text) from public, anon;
grant execute on function public.save_details(text, int, date, time, text, text, text, text, numeric, numeric, text) to authenticated;
