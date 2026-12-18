-- Status functions: the small refresh check and the full status. Both only read.
-- "Move the stage" adds next_stage and previous_stage in its own migration.

-- The small refresh call (F24). The reply is a few dozen bytes, so a check every 30 seconds
-- stays far below the egress limit. The page calls get_status() only when a value changed.
-- change_id is 0 before the first move.
create or replace function public.check_status()
returns table (change_id bigint, notes_changed_at timestamptz, closed boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('guest');
begin
  return query
  select
    coalesce((select max(c.id) from public.status_changes c), 0),
    pg.notes_changed_at,
    pg.closed_at is not null
  from public.page pg
  where pg.id = 1;
end;
$$;

revoke execute on function public.check_status() from public, anon;
grant execute on function public.check_status() to authenticated;

-- The full status: the page, the stage list, the newest move with its note and its mover, and
-- the caller's name and role. It returns no row before setup puts the page at its first stage.
-- `current_index` counts from 0. Empty strings stand for no due date, no note and no name,
-- so each column has one type. change_id and notes_changed_at match check_status(), so the page
-- can tell if a check shows a change. v1 has no notes table, so it returns no notes.
create or replace function public.get_status()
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
  role text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('guest');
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
    me.role
  from public.page pg
  cross join lateral (
    select sc.* from public.status_changes sc order by sc.id desc limit 1
  ) c
  left join public.people mover on mover.id = c.changed_by
  where pg.id = 1;
end;
$$;

revoke execute on function public.get_status() from public, anon;
grant execute on function public.get_status() to authenticated;
