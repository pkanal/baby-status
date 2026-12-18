-- Setup functions: the first parent claims the page, sets it up, and gets the first shared link.

-- True while no page row exists. claim_setup makes the row, so setup closes for good after it.
create or replace function public.setup_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.page);
$$;

revoke execute on function public.setup_open() from public, anon;
grant execute on function public.setup_open() to anon, authenticated;

-- Makes the page row and the first parent in one transaction. The primary key on page.id
-- lets only one caller win. Any signed-in user can call it, so it has no require_role (H5).
-- The first parent can call it again until setup is done, for example after a reload or a
-- lost reply. Then it changes nothing. It returns the first parent's name in both cases.
create or replace function public.claim_setup(name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  email text := lower(auth.jwt() ->> 'email');
  claimed int;
  first_name text;
begin
  if caller is null or email is null then
    raise exception 'no_access';
  end if;
  insert into public.page (id) values (1) on conflict (id) do nothing;
  get diagnostics claimed = row_count;
  if claimed = 0 then
    select p.name into first_name
    from public.people p
    where p.user_id = caller and p.role = 'parent' and p.removed_at is null
      and exists (select 1 from public.page pg where pg.setup_done_at is null);
    if not found then
      raise exception 'setup_closed';
    end if;
    return first_name;
  end if;
  insert into public.people (email, user_id, name, role, joined_at)
  values (email, caller, nullif(btrim(claim_setup.name), ''), 'parent', now())
  returning people.name into first_name;
  return first_name;
end;
$$;

revoke execute on function public.claim_setup(text) from public, anon;
grant execute on function public.claim_setup(text) to authenticated;

-- Saves the page name and the due date, which can be null. Setup and, later, settings use it.
create or replace function public.save_settings(name text, due_date date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  update public.page p
  set name = nullif(btrim(save_settings.name), ''),
      due_date = save_settings.due_date
  where p.id = 1;
end;
$$;

revoke execute on function public.save_settings(text, date) from public, anon;
grant execute on function public.save_settings(text, date) to authenticated;

-- Replaces the stage list with these labels, in order. Blank labels are dropped.
-- It works only before setup finishes, so it never removes a current stage.
-- "Manage stages" replaces this function to edit stages after setup.
create or replace function public.save_stages(stages text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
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

revoke execute on function public.save_stages(text[]) from public, anon;
grant execute on function public.save_stages(text[]) to authenticated;

-- Finishes setup: needs a page name and at least 2 stages. Sets setup_done_at, puts the page
-- at stage 1, and makes the first shared link secret. A second call returns the same secret,
-- so a retry after a lost reply still gets the link.
create or replace function public.finish_setup()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('parent');
  pg public.page;
  first_stage public.stages;
  secret text;
begin
  select * into pg from public.page p where p.id = 1 for update;
  if pg.setup_done_at is not null then
    return pg.join_secret;
  end if;
  if coalesce(btrim(pg.name), '') = '' or (select count(*) from public.stages) < 2 then
    raise exception 'too_few_stages';
  end if;
  select * into first_stage from public.stages s order by s.position limit 1;
  insert into public.status_changes (stage_id, label, changed_by)
  values (first_stage.id, first_stage.label, me.id);
  -- 32 random bytes as base64url, so the secret fits in a link with no escaping.
  secret := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
  update public.page p
  set setup_done_at = now(), join_secret = secret, link_made_at = now()
  where p.id = 1;
  return secret;
end;
$$;

revoke execute on function public.finish_setup() from public, anon;
grant execute on function public.finish_setup() to authenticated;
