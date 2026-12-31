-- get_status, as in _fn_photo.sql, plus the details and the birth place. Each one is null when it is
-- not known. `born_on` and `born_at` are text, for example 2030-06-03 and 04:12, so no phone moves
-- them to its own time zone. Only a parent or a helper gets the place, because no guest screen
-- shows it. The return type changes, so the old function goes first.
drop function public.get_status();
create function public.get_status()
returns table (
  change_id bigint,
  notes_changed_at timestamptz,
  page_name text,
  due_date text,
  stages text[],
  current_index int,
  stage text,
  note text,
  changed_at timestamptz,
  changed_by text,
  you text,
  role text,
  arrived_at text,
  closed boolean,
  notes jsonb,
  note_count int,
  update_by text,
  update_body text,
  update_at text,
  photo_path text,
  photo_alt text,
  baby_name text,
  weight_oz int,
  born_on text,
  born_at text,
  sun_sign text,
  moon_sign text,
  rising_sign text,
  place_name text,
  lat numeric,
  lng numeric,
  time_zone text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('guest');
  admin boolean := me.role in ('parent', 'helper');
begin
  return query
  select
    c.id,
    pg.notes_changed_at,
    coalesce(pg.name, ''),
    coalesce(pg.due_date::text, ''),
    coalesce((select array_agg(s.label order by s.position) from public.stages s), '{}'),
    coalesce((select count(*)::int from public.stages s
              join public.stages cur on cur.id = c.stage_id
              where s.position < cur.position), 0),
    c.label,
    coalesce(c.note, ''),
    c.changed_at,
    coalesce(mover.name, ''),
    coalesce(me.name, ''),
    me.role,
    -- A move only goes one stage, so the newest move at the last stage is the move to it.
    coalesce((select to_char(c.changed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
              from public.stages cur
              where cur.id = c.stage_id
                and cur.position = (select max(s.position) from public.stages s)), ''),
    pg.closed_at is not null,
    coalesce((select jsonb_agg(jsonb_build_object(
                'id', n.id, 'by', coalesce(writer.name, ''), 'body', n.body, 'created_at', n.created_at, 'kind', n.kind)
                order by n.id desc)
              from (select nn.* from public.notes nn
                    where nn.hidden_at is null order by nn.id desc limit 3) n
              join public.people writer on writer.id = n.person_id), '[]'),
    (select count(*)::int from public.notes n where n.hidden_at is null),
    coalesce(newest.by, ''),
    coalesce(newest.body, ''),
    -- With microseconds, so the page can compare it with changed_at.
    coalesce(to_char(newest.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), ''),
    baby.photo_path,
    baby.photo_alt,
    baby.name,
    baby.weight_oz,
    baby.born_on::text,
    to_char(baby.born_at, 'HH24:MI'),
    baby.sun_sign,
    baby.moon_sign,
    baby.rising_sign,
    case when admin then baby.place_name end,
    case when admin then baby.lat end,
    case when admin then baby.lng end,
    case when admin then baby.time_zone end
  from public.page pg
  cross join lateral (
    select sc.* from public.status_changes sc order by sc.id desc limit 1
  ) c
  left join public.people mover on mover.id = c.changed_by
  left join lateral (
    select coalesce(writer.name, '') as by, u.body, u.created_at
    from public.notes u
    join public.people writer on writer.id = u.person_id
    where u.kind = 'update' and u.hidden_at is null
    order by u.id desc
    limit 1
  ) newest on true
  left join public.baby baby on baby.id = pg.id
  where pg.id = 1;
end;
$$;

revoke execute on function public.get_status() from public, anon;
grant execute on function public.get_status() to authenticated;
