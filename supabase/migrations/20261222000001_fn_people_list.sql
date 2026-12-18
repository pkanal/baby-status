-- The People list and remove. "Removed-people log and restore" adds list_removed and
-- restore_person in its own migration.

-- Every person on the list who is not removed, newest first: people who have not joined yet,
-- then the newest join. joined_at is an ISO time in UTC. Empty strings stand for no name, no adder
-- and not joined yet, so each column has one type.
-- `is_new` marks people who joined after the caller last opened the list. On the first open it
-- counts from the caller's own join. Then it sets the caller's people_seen_at to now.
create or replace function public.list_people()
returns table (
  id uuid,
  name text,
  email text,
  role text,
  joined_at text,
  added_by text,
  is_you boolean,
  is_new boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  seen timestamptz := coalesce(me.people_seen_at, me.joined_at);
begin
  return query
  select
    p.id,
    coalesce(p.name, ''),
    p.email,
    p.role,
    coalesce(to_char(p.joined_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), ''),
    coalesce(adder.name, ''),
    p.id = me.id,
    p.id <> me.id and p.joined_at is not null and (seen is null or p.joined_at > seen)
  from public.people p
  left join public.people adder on adder.id = p.added_by
  where p.removed_at is null
  order by p.joined_at desc nulls first, p.email;

  update public.people set people_seen_at = now() where people.id = me.id;
end;
$$;

revoke execute on function public.list_people() from public, anon;
grant execute on function public.list_people() to authenticated;

-- Removes a person: sets removed_at and adds a removed event, in one transaction. The row stays,
-- so the email cannot join again. A helper can remove only guests. Only a parent can remove a
-- helper or a parent. The last joined parent raises last_parent. A person who is already removed,
-- or not on the list, is left as is, so a second tap or a second admin changes nothing.
create or replace function public.remove_person(person_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  target public.people;
  joined_parents int;
begin
  -- Locks the parent rows, so 2 parents who remove each other at the same time cannot both win.
  perform 1 from public.people p where p.role = 'parent' and p.removed_at is null for update;

  select p.* into target from public.people p where p.id = remove_person.person_id and p.removed_at is null;
  if not found then
    return;
  end if;
  if target.role <> 'guest' and me.role <> 'parent' then
    raise exception 'no_access';
  end if;
  if target.role = 'parent' and target.joined_at is not null then
    select count(*) into joined_parents from public.people p
    where p.role = 'parent' and p.joined_at is not null and p.removed_at is null;
    if joined_parents <= 1 then
      raise exception 'last_parent';
    end if;
  end if;

  update public.people set removed_at = now() where id = target.id;
  insert into public.people_events (person_id, kind, done_by) values (target.id, 'removed', me.id);
  perform private.log_event('person_removed', jsonb_build_object('new_link', false));
end;
$$;

revoke execute on function public.remove_person(uuid) from public, anon;
grant execute on function public.remove_person(uuid) to authenticated;
