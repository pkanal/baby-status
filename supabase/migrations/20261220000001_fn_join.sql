-- Join functions: the email check before a code goes out, the join itself, and the shared link.
-- docs/code-structure.md puts them in _fn_access.sql, but that file is on main, and H1 says
-- never edit it. So they live here.

-- 'removed' when the email belongs to a removed person, otherwise 'ok'. The page calls it before
-- it sends a code, so a removed person cannot use up the email limit. It never returns the page
-- name. Open to anon, because the person has no session yet (H6).
create or replace function public.check_email(email text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when exists (
    select 1 from public.people p
    where p.email = lower(btrim(check_email.email)) and p.removed_at is not null
  ) then 'removed' else 'ok' end;
$$;

revoke execute on function public.check_email(text) from public, anon;
grant execute on function public.check_email(text) to anon, authenticated;

-- Links the signed-in caller to their people row, found by email, or adds them as a guest with
-- the shared link secret. Any signed-in user can call it, so it has no require_role (H5).
-- The sign-in screen sends a null secret. A null name asks for nothing new: when a name is
-- needed and missing, it raises name_needed and the page shows the name step.
-- It returns the caller's role, whether this was their first join, their name and the page name.
create or replace function public."join"(link_secret text default null, name text default null)
returns table (role text, first_join boolean, you text, page_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_email text := lower(auth.jwt() ->> 'email');
  typed text := nullif(btrim("join".name), '');
  pg public.page;
  person public.people;
  first_time boolean;
  pre_approved boolean;
begin
  if caller is null or caller_email is null then
    raise exception 'no_access';
  end if;
  select * into pg from public.page p where p.id = 1;
  -- "End the page" adds the closed error. Until then a closed page refuses with no_access.
  if pg.closed_at is not null then
    raise exception 'no_access';
  end if;

  select * into person from public.people p where p.email = caller_email for update;
  pre_approved := found;
  if pre_approved then
    if person.removed_at is not null then
      raise exception 'removed';
    end if;
    if person.name is null and typed is null then
      raise exception 'name_needed';
    end if;
    first_time := person.joined_at is null;
    -- A name that is set never changes here.
    update public.people p
    set user_id = caller, joined_at = coalesce(p.joined_at, now()), name = coalesce(p.name, typed)
    where p.id = person.id
    returning p.* into person;
  else
    if pg.setup_done_at is null then
      raise exception 'not_ready';
    end if;
    if link_secret is null then
      raise exception 'not_on_list';
    end if;
    if pg.join_secret is null or link_secret <> pg.join_secret then
      raise exception 'bad_link';
    end if;
    if typed is null then
      raise exception 'name_needed';
    end if;
    insert into public.people (email, user_id, name, role, joined_at)
    values (caller_email, caller, typed, 'guest', now())
    returning people.* into person;
    first_time := true;
  end if;

  if first_time then
    perform private.log_event('joined', jsonb_build_object('pre_approved', pre_approved));
  end if;
  return query select person.role, first_time, coalesce(person.name, ''), coalesce(pg.name, '');
end;
$$;

revoke execute on function public."join"(text, text) from public, anon;
grant execute on function public."join"(text, text) to authenticated;

-- The current shared link secret, so People can show and copy the link. Empty before setup is done.
create or replace function public.get_share_link()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  return coalesce((select pg.join_secret from public.page pg where pg.id = 1), '');
end;
$$;

revoke execute on function public.get_share_link() from public, anon;
grant execute on function public.get_share_link() to authenticated;
