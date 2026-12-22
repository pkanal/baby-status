-- End the page: close_page, the closed error, and the arrival time at the last stage.
-- After close, get_status and check_status keep working, so everyone keeps the last status.
-- join lets in only people on the list, and every write function raises closed. v1 has no
-- function that opens the page again.
-- The write functions on main are redefined in full here and in _fn_close_writes.sql, because H1
-- says never edit their files.

-- Raises closed when the page is closed. Each write function calls it right after its role check,
-- so a caller with no access still gets no_access first. It always locks the page row, for an
-- open page too, so a write in the same second as a close waits for it and then sees closed.
create or replace function private.require_open()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  closed timestamptz;
begin
  select pg.closed_at into closed from public.page pg where pg.id = 1 for update;
  if closed is not null then
    raise exception 'closed';
  end if;
end;
$$;

revoke execute on function private.require_open() from public, anon, authenticated;

-- Closes the page: sets page.closed_at. When the page is already closed, it changes nothing.
-- v1 screens show it to parents only, but the SQL allows helpers too (decision 5).
create or replace function public.close_page()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  update public.page p set closed_at = now() where p.id = 1 and p.closed_at is null;
end;
$$;

revoke execute on function public.close_page() from public, anon;
grant execute on function public.close_page() to authenticated;

-- get_status, as in _fn_status.sql, plus 2 columns. `arrived_at` is the time of the move to the
-- last stage, as an ISO time in UTC, and an empty string before the last stage. `closed` is true
-- after close. The return type changes, so the old function goes first.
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
  closed boolean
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
    me.role,
    -- A move only goes one stage, so the newest move at the last stage is the move to it.
    coalesce((select to_char(c.changed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
              from public.stages cur
              where cur.id = c.stage_id
                and cur.position = (select max(s.position) from public.stages s)), ''),
    pg.closed_at is not null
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

-- next_stage and previous_stage, as in _fn_stage.sql, with the closed check.
create or replace function public.next_stage(note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  perform private.require_open();
  perform private.move_stage(me, 1, next_stage.note);
end;
$$;

create or replace function public.previous_stage(note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  perform private.require_open();
  perform private.move_stage(me, -1, previous_stage.note);
end;
$$;
