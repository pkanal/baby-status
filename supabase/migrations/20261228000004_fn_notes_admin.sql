-- Hide a note, and show it again. Admins can do both. A hidden note leaves every guest's page on
-- its next 30-second check, because both functions set page.notes_changed_at.

-- Hides a note. A note that is already hidden keeps the first admin and time.
create function public.hide_note(note_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  perform private.require_open();
  update public.notes n set hidden_at = now(), hidden_by = me.id
  where n.id = hide_note.note_id and n.hidden_at is null;
  if found then
    update public.page pg set notes_changed_at = now() where pg.id = 1;
  end if;
end;
$$;

revoke execute on function public.hide_note(bigint) from public, anon;
grant execute on function public.hide_note(bigint) to authenticated;

-- Shows a hidden note again, in its old place in the list.
create function public.show_note(note_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_role('helper');
  perform private.require_open();
  update public.notes n set hidden_at = null, hidden_by = null
  where n.id = show_note.note_id and n.hidden_at is not null;
  if found then
    update public.page pg set notes_changed_at = now() where pg.id = 1;
  end if;
end;
$$;

revoke execute on function public.show_note(bigint) from public, anon;
grant execute on function public.show_note(bigint) to authenticated;

-- list_notes, as in _fn_updates.sql, plus the hidden notes for admins. With only_hidden, an admin
-- gets only those, and a guest gets nothing. On a closed page, an admin sees what a guest sees.
-- `total` counts all notes that the caller can see, and `hidden_total` the hidden ones among them.
-- The arguments and the return type change, so the old function goes first.
drop function public.list_notes(bigint);
create function public.list_notes(before_id bigint default null, only_hidden boolean default false)
returns table (
  id bigint,
  by text,
  body text,
  created_at timestamptz,
  older int,
  kind text,
  hidden boolean,
  total int,
  hidden_total int
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('guest');
  sees_hidden boolean := me.role in ('parent', 'helper')
    and not exists (select 1 from public.page pg where pg.closed_at is not null);
begin
  return query
  with allowed as (
    select n.id, n.person_id, n.body, n.created_at, n.kind, n.hidden_at is not null as is_hidden
    from public.notes n
    where n.hidden_at is null or sees_hidden
  ),
  matching as (
    select a.*
    from allowed a
    where (a.is_hidden or not coalesce(list_notes.only_hidden, false))
      and (list_notes.before_id is null or a.id < list_notes.before_id)
  )
  select
    m.id,
    coalesce(writer.name, ''),
    m.body,
    m.created_at,
    greatest((select count(*)::int from matching) - 50, 0),
    m.kind,
    m.is_hidden,
    (select count(*)::int from allowed),
    (select count(*)::int from allowed a where a.is_hidden)
  from matching m
  join public.people writer on writer.id = m.person_id
  order by m.id desc
  limit 50;
end;
$$;

revoke execute on function public.list_notes(bigint, boolean) from public, anon;
grant execute on function public.list_notes(bigint, boolean) to authenticated;
