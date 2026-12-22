-- End the page, part 2: the setup, people and join functions on main, redefined in full with
-- the closed check. 20261223000001_fn_close.sql has private.require_open() and the rest.

-- save_settings and save_stages, as in _fn_setup.sql, with the closed check.
create or replace function public.save_settings(name text, due_date date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  perform private.require_open();
  update public.page p
  set name = nullif(btrim(save_settings.name), ''),
      due_date = save_settings.due_date
  where p.id = 1;
end;
$$;

create or replace function public.save_stages(stages text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  perform private.require_open();
  if exists (select 1 from public.page p where p.setup_done_at is not null) then
    raise exception 'setup_closed';
  end if;
  delete from public.stages where true;
  insert into public.stages (position, label)
  select row_number() over (order by s.n), btrim(s.label)
  from unnest(save_stages.stages) with ordinality as s (label, n)
  where btrim(s.label) <> '';
end;
$$;

-- add_person, as in _fn_people.sql, with the closed check.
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
  perform private.require_open();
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

-- join, as in _fn_join.sql, except for a closed page. Then a person on the list who is not
-- removed still gets in: a joined member on a new phone, or a pre-approved person. Nobody new
-- joins, so a caller with no row raises closed. A removed email still raises removed.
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
  -- The lock makes a join in the same second as a close wait for it, and then see closed.
  select * into pg from public.page p where p.id = 1 for update;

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
    if pg.closed_at is not null then
      raise exception 'closed';
    end if;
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
