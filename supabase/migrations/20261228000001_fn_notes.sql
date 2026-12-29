-- Notes: every member writes short notes, and the status shows the newest 3.
-- "Read all notes" adds the full log, and "Admins hide and show notes" sets hidden_at.

create table public.notes (
  id bigint generated always as identity primary key,
  person_id uuid not null references public.people (id),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  hidden_by uuid references public.people (id)
);

alter table public.notes enable row level security;
revoke all on public.notes from public, anon, authenticated;

-- Saves a note, without the spaces and line breaks around it. Raises note_empty, note_too_long,
-- or note_rate_limit after 10 notes in the last hour from this person. A hidden note counts too.
-- require_open() locks the page row, so 2 posts at the same time cannot both be the 10th note.
create function public.post_note(body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('guest');
  trimmed text := btrim(coalesce(post_note.body, ''), E' \t\r\n');
begin
  perform private.require_open();
  if trimmed = '' then
    raise exception 'note_empty';
  end if;
  if char_length(trimmed) > 500 then
    raise exception 'note_too_long';
  end if;
  if (select count(*) from public.notes n
      where n.person_id = me.id and n.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'note_rate_limit';
  end if;
  insert into public.notes (person_id, body) values (me.id, trimmed);
  -- check_status() returns this time, so every open page loads the new note (F24).
  update public.page pg set notes_changed_at = now() where pg.id = 1;
  perform private.log_event('note_posted', jsonb_build_object('note_length', char_length(trimmed)));
end;
$$;

revoke execute on function public.post_note(text) from public, anon;
grant execute on function public.post_note(text) to authenticated;

-- get_status, as in _fn_close.sql, plus 2 columns. `notes` holds the newest 3 visible notes,
-- newest first. `note_count` counts all visible notes. The return type changes, so the old
-- function goes first.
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
  note_count int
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
                'id', n.id, 'by', coalesce(writer.name, ''), 'body', n.body, 'created_at', n.created_at)
                order by n.id desc)
              from (select nn.* from public.notes nn
                    where nn.hidden_at is null order by nn.id desc limit 3) n
              join public.people writer on writer.id = n.person_id), '[]'),
    (select count(*)::int from public.notes n where n.hidden_at is null)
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
