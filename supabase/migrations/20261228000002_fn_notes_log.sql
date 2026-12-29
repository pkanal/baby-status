-- The full notes log: 50 notes a page, newest first. The status page never calls it on its
-- 30-second check, so a long log stays out of the egress limit.
-- "Admins hide and show notes" extends it with the hidden notes for admins.

-- The newest 50 visible notes with an id below before_id, or the newest 50 of all with no
-- before_id. `older` is the count of visible notes after this page, the same on each row.
create function public.list_notes(before_id bigint default null)
returns table (id bigint, by text, body text, created_at timestamptz, older int)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_role('guest');
  return query
  with matching as (
    select n.id, n.person_id, n.body, n.created_at
    from public.notes n
    where n.hidden_at is null
      and (list_notes.before_id is null or n.id < list_notes.before_id)
  )
  select
    m.id,
    coalesce(writer.name, ''),
    m.body,
    m.created_at,
    greatest((select count(*)::int from matching) - 50, 0)
  from matching m
  join public.people writer on writer.id = m.person_id
  order by m.id desc
  limit 50;
end;
$$;

revoke execute on function public.list_notes(bigint) from public, anon;
grant execute on function public.list_notes(bigint) to authenticated;
