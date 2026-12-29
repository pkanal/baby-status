-- Phone alerts, part 1: which phones get them. A phone is one push subscription: an address at the
-- phone maker's push service and 2 keys. The page saves it after a tap on "Turn on alerts".
-- The 3 values never go into an event (H13).

create table public.push_subscriptions (
  id bigint generated always as identity primary key,
  person_id uuid not null references public.people (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index push_subscriptions_person_id on public.push_subscriptions (person_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;

-- Saves the caller's phone. The same phone keeps one row: after another person signs in on it, their
-- call moves the row to them. The values come from the browser, so a wrong shape raises
-- bad_subscription: an https address with a plain host name, a 65-byte key and a 16-byte secret,
-- both in base64url.
create function public.save_push_subscription(endpoint text, p256dh text, auth text)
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
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;

-- Forgets the caller's phone. Another person's phone, or one that is not saved, changes nothing.
create function public.remove_push_subscription(endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('guest');
begin
  perform private.require_open();
  delete from public.push_subscriptions s
  where s.endpoint = remove_push_subscription.endpoint and s.person_id = me.id;
end;
$$;

revoke execute on function public.remove_push_subscription(text) from public, anon;
grant execute on function public.remove_push_subscription(text) to authenticated;

-- remove_person, as in _fn_close_people.sql, and it also deletes the person's phones.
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
  delete from public.push_subscriptions s where s.person_id = target.id;
  insert into public.people_events (person_id, kind, done_by) values (target.id, 'removed', me.id);
  perform private.log_event('person_removed', jsonb_build_object('new_link', false));
end;
$$;

revoke execute on function public.remove_person(uuid) from public, anon;
grant execute on function public.remove_person(uuid) to authenticated;
