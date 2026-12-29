-- Phone alerts, part 2: "Next stage" calls the push sender, supabase/functions/send-push.

-- When the sender took this move. Null means that its alert waits. The default marks every other row
-- as done: the moves from before this file, the first stage of a new page, and "Back".
alter table public.status_changes add column pushed_at timestamptz default now();

-- The sender reads and writes with the service_role key. It gets these columns and nothing more.
revoke all on public.status_changes, public.stages, public.people, public.push_subscriptions from service_role;
grant select (id, stage_id, label, note, changed_by, pushed_at), update (pushed_at) on public.status_changes to service_role;
grant select (id, position) on public.stages to service_role;
grant select (id, removed_at) on public.people to service_role;
grant select (id, person_id, endpoint, p256dh, auth), delete on public.push_subscriptions to service_role;

create extension if not exists pg_net with schema extensions;

-- Calls the sender after the move is saved. pg_net does not wait for the answer. The deploy writes
-- project_url to Vault, so no address is in the code (H10). A failure here never stops the move:
-- the alert then waits for the next call.
create function private.call_send_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  project_url text;
begin
  select s.decrypted_secret into project_url from vault.decrypted_secrets s where s.name = 'project_url';
  if project_url is null then
    raise warning 'send-push not called: no project_url in Vault';
    return null;
  end if;
  perform net.http_post(url := project_url || '/functions/v1/send-push');
  return null;
exception when others then
  raise warning 'send-push not called: %', sqlstate;
  return null;
end;
$$;

revoke execute on function private.call_send_push() from public, anon, authenticated;

create trigger call_send_push after insert on public.status_changes
for each row when (new.pushed_at is null) execute function private.call_send_push();

-- move_stage, as in _fn_stage.sql, and a move forward now waits for its alert. "Back" sends none, and
-- it also stops an alert that still waits, so nobody gets news that a parent took back.
create or replace function private.move_stage(me public.people, step int, note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_position int;
  target public.stages;
begin
  perform 1 from public.page pg where pg.id = 1 for update;
  select s.position into current_position
  from public.status_changes c
  join public.stages s on s.id = c.stage_id
  order by c.id desc
  limit 1;
  select s.* into target
  from public.stages s
  where case when step > 0 then s.position > coalesce(current_position, 0)
             else s.position < coalesce(current_position, 0) end
  order by s.position * step
  limit 1;
  if target.id is null then
    raise exception '%', case when step > 0 then 'at_last_stage' else 'at_first_stage' end;
  end if;
  if step < 0 then
    update public.status_changes c set pushed_at = now() where c.pushed_at is null;
  end if;
  insert into public.status_changes (stage_id, label, note, changed_by, pushed_at)
  values (target.id, target.label, nullif(btrim(move_stage.note), ''), me.id, case when step < 0 then now() end);
  perform private.log_event('stage_changed', jsonb_build_object(
    'stage_index', (select count(*) from public.stages s where s.position < target.position)));
end;
$$;

revoke execute on function private.move_stage(public.people, int, text) from public, anon, authenticated;

-- save_push_subscription, as in _fn_push.sql, and it keeps only the newest 10 phones of a person. So
-- one person cannot fill the list that the sender works through.
create or replace function public.save_push_subscription(endpoint text, p256dh text, auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('guest');
begin
  perform private.require_open();
  if (char_length(save_push_subscription.endpoint) <= 1000
      and save_push_subscription.endpoint ~ '^https://[a-z0-9-]+(\.[a-z0-9-]+)+/[!-~]+$'
      and save_push_subscription.p256dh ~ '^[A-Za-z0-9_-]{87}$'
      and save_push_subscription.auth ~ '^[A-Za-z0-9_-]{22}$') is not true then
    raise exception 'bad_subscription';
  end if;
  insert into public.push_subscriptions (person_id, endpoint, p256dh, auth)
  values (me.id, save_push_subscription.endpoint, save_push_subscription.p256dh, save_push_subscription.auth)
  -- By name, because "endpoint" alone is also the argument.
  on conflict on constraint push_subscriptions_endpoint_key
  do update set person_id = excluded.person_id, p256dh = excluded.p256dh, auth = excluded.auth;
  -- This phone always stays, also when its row is an old one.
  delete from public.push_subscriptions s
  where s.person_id = me.id and s.id not in (
    select k.id from public.push_subscriptions k where k.person_id = me.id
    order by (k.endpoint = save_push_subscription.endpoint) desc, k.id desc limit 10);
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
