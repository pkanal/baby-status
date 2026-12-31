-- The birth photo: the baby table, save_photo and remove_photo, and the photo in get_status.
-- The file itself is in the photos bucket (_base_photos.sql). The database holds its path and the
-- text that a screen reader reads out.

-- One row, for the one baby of the page. No row, or an empty path, means no photo.
create table public.baby (
  id int primary key default 1 check (id = 1) references public.page (id) on delete cascade,
  photo_path text,
  photo_alt text check (char_length(photo_alt) between 1 and 120),
  updated_at timestamptz not null default now(),
  check ((photo_path is null) = (photo_alt is null))
);

alter table public.baby enable row level security;
revoke all on public.baby from anon, authenticated;

-- Saves the photo and its description. The browser uploads the file first, so this checks that the
-- file is there. It returns the path of the photo that this one replaced, so the browser can delete
-- that file. It returns null when it replaced none, also when only the description changed.
create function public.save_photo(path text, alt text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  trimmed text := btrim(coalesce(save_photo.alt, ''), E' \t\r\n');
  old_path text;
begin
  -- This locks the page row, so 2 saves at the same time each get the right old path.
  perform private.require_open();
  if trimmed = '' then
    raise exception 'photo_text_empty';
  end if;
  if char_length(trimmed) > 120 then
    raise exception 'photo_text_too_long';
  end if;
  if save_photo.path is null or save_photo.path !~ '^[0-9a-f-]{36}\.jpg$' or not exists (
    select 1 from storage.objects o where o.bucket_id = 'photos' and o.name = save_photo.path
  ) then
    raise exception 'bad_photo';
  end if;
  select b.photo_path into old_path from public.baby b where b.id = 1;
  insert into public.baby (id, photo_path, photo_alt) values (1, save_photo.path, trimmed)
  on conflict (id) do update
    set photo_path = excluded.photo_path, photo_alt = excluded.photo_alt, updated_at = now();
  -- check_status() returns this time, so every open page loads the photo (F24).
  update public.page pg set notes_changed_at = now() where pg.id = 1;
  perform private.log_event('photo_saved');
  return nullif(old_path, save_photo.path);
end;
$$;

revoke execute on function public.save_photo(text, text) from public, anon;
grant execute on function public.save_photo(text, text) to authenticated;

-- Takes the photo off the page, and returns its path, so the browser can delete the file. With no
-- photo, it changes nothing and returns null.
create function public.remove_photo()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  old_path text;
begin
  perform private.require_open();
  select b.photo_path into old_path from public.baby b where b.id = 1;
  if old_path is null then
    return null;
  end if;
  update public.baby b set photo_path = null, photo_alt = null, updated_at = now() where b.id = 1;
  update public.page pg set notes_changed_at = now() where pg.id = 1;
  perform private.log_event('photo_removed');
  return old_path;
end;
$$;

revoke execute on function public.remove_photo() from public, anon;
grant execute on function public.remove_photo() to authenticated;

-- get_status, as in _fn_updates.sql, plus the photo: `photo_path` and `photo_alt`, both null when
-- there is no photo. The return type changes, so the old function goes first.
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
  photo_alt text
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
    coalesce(to_char(newest.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), ''),
    baby.photo_path,
    baby.photo_alt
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
