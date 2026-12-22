-- People functions. "People list with remove" adds list_people and remove_person here later,
-- in a new migration file.

-- Pre-approves an email with a role and an optional name. The person gets that role when they
-- sign in with the email. Only a parent can add a parent. The email is stored in lowercase.
-- A removed email raises removed, and an email already on the list raises duplicate_email.
create or replace function public.add_person(name text, email text, role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  new_email text := lower(btrim(add_person.email));
  found_removed timestamptz;
begin
  if add_person.role = 'parent' and me.role <> 'parent' then
    raise exception 'no_access';
  end if;
  select p.removed_at into found_removed from public.people p where p.email = new_email;
  if found then
    if found_removed is not null then
      raise exception 'removed';
    end if;
    raise exception 'duplicate_email';
  end if;
  insert into public.people (email, name, role, added_by)
  values (new_email, nullif(btrim(add_person.name), ''), add_person.role, me.id);
exception
  -- Two adds of the same email at the same time: the unique email lets only one win.
  when unique_violation then
    raise exception 'duplicate_email';
end;
$$;

revoke execute on function public.add_person(text, text, text) from public, anon;
grant execute on function public.add_person(text, text, text) to authenticated;
