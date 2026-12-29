-- Phone alerts, part 4: a guest who joins for the first time calls the push sender.

-- When the sender took this join. Null means that its alert waits. The default marks every other row as
-- done: the people from before this file, and each person who is added but did not join yet.
alter table public.people add column join_pushed_at timestamptz default now();

-- The sender reads who joined, and it finds the parents by their role. It gets nothing more.
grant select (role, join_pushed_at), update (join_pushed_at) on public.people to service_role;

-- The same call as for a stage move. If it fails, the guest still joins.
create trigger call_send_push after insert or update of join_pushed_at on public.people
for each row when (new.join_pushed_at is null) execute function private.call_send_push();

-- join, as in _fn_close_writes.sql, and the first join of a guest now waits for its alert. Parents,
-- helpers and a guest on a second phone do not.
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
    set user_id = caller, joined_at = coalesce(p.joined_at, now()), name = coalesce(p.name, typed),
        join_pushed_at = case when first_time and p.role = 'guest' then null else p.join_pushed_at end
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
    insert into public.people (email, user_id, name, role, joined_at, join_pushed_at)
    values (caller_email, caller, typed, 'guest', now(), null)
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
