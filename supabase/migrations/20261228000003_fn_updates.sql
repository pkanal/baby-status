-- Parent updates: an admin posts a short text with no stage move. An update is a note with the
-- kind 'update', so it shows in "Notes from everyone" and in the full log. It adds no
-- status_changes row, so the stage and arrived_at stay as they are.

alter table public.notes
  add column kind text not null default 'note' check (kind in ('note', 'update'));

-- Saves an update, without the spaces and line breaks around it. Raises note_empty,
-- update_too_long, or note_rate_limit after 10 notes and updates in the last hour from this person.
-- require_open() locks the page row, so 2 posts at the same time cannot both be the 10th.
create function public.post_update(body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  trimmed text := btrim(coalesce(post_update.body, ''), E' \t\r\n');
begin
  perform private.require_open();
  if trimmed = '' then
    raise exception 'note_empty';
  end if;
  if char_length(trimmed) > 200 then
    raise exception 'update_too_long';
  end if;
  if (select count(*) from public.notes n
      where n.person_id = me.id and n.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'note_rate_limit';
  end if;
  insert into public.notes (person_id, body, kind) values (me.id, trimmed, 'update');
  -- check_status() returns this time, so every open page loads the update (F24).
  update public.page pg set notes_changed_at = now() where pg.id = 1;
  perform private.log_event('update_posted', jsonb_build_object('note_length', char_length(trimmed)));
end;
$$;

revoke execute on function public.post_update(text) from public, anon;
grant execute on function public.post_update(text) to authenticated;

-- get_status, as in _fn_notes.sql, plus the newest visible update (`update_by`, `update_body` and
-- `update_at`, empty strings when there is none) and the `kind` of each note. The return type
-- changes, so the old function goes first.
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
  update_at text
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
    coalesce(to_char(newest.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), '')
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
  where pg.id = 1;
end;
$$;

revoke execute on function public.get_status() from public, anon;
grant execute on function public.get_status() to authenticated;

-- list_notes, as in _fn_notes_log.sql, plus the `kind` of each note. The return type changes, so
-- the old function goes first.
drop function public.list_notes(bigint);
create function public.list_notes(before_id bigint default null)
returns table (id bigint, by text, body text, created_at timestamptz, older int, kind text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_role('guest');
  return query
  with matching as (
    select n.id, n.person_id, n.body, n.created_at, n.kind
    from public.notes n
    where n.hidden_at is null
      and (list_notes.before_id is null or n.id < list_notes.before_id)
  )
  select
    m.id,
    coalesce(writer.name, ''),
    m.body,
    m.created_at,
    greatest((select count(*)::int from matching) - 50, 0),
    m.kind
  from matching m
  join public.people writer on writer.id = m.person_id
  order by m.id desc
  limit 50;
end;
$$;

revoke execute on function public.list_notes(bigint) from public, anon;
grant execute on function public.list_notes(bigint) to authenticated;
