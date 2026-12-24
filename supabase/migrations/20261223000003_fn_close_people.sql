-- End the page, part 3: remove_person, as in _fn_people_list.sql, and make_new_link, as in
-- _fn_link.sql, with the closed check. After close, nobody is removed and the link stays.
-- 20261223000001_fn_close.sql has private.require_open().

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
  perform private.require_open();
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

create or replace function public.make_new_link()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  -- 32 random bytes as base64url, the same form as finish_setup, so the secret fits in a link.
  secret text := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
begin
  perform private.require_open();
  update public.page p
  set join_secret = secret, link_made_at = now()
  where p.id = 1;
  return secret;
end;
$$;

revoke execute on function public.make_new_link() from public, anon;
grant execute on function public.make_new_link() to authenticated;
