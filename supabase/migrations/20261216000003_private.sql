-- Internal helpers. The API does not expose the private schema (H7).

-- The caller's people row, or null when the caller is not signed in, not on the list, or removed.
create or replace function private.current_person()
returns public.people
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.people;
begin
  select p.* into me
  from public.people p
  where p.user_id = auth.uid()
    and p.removed_at is null;
  return me;
end;
$$;

-- The caller's row if their role is at least min_role. Ranks: parent > helper > guest.
-- Raises no_access otherwise.
create or replace function private.require_role(min_role text)
returns public.people
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.people := private.current_person();
  ranks constant jsonb := '{"guest": 1, "helper": 2, "parent": 3}';
begin
  if ranks ->> min_role is null then
    raise exception 'unknown role: %', min_role;
  end if;
  if me.id is null or (ranks ->> me.role)::int < (ranks ->> min_role)::int then
    raise exception 'no_access';
  end if;
  return me;
end;
$$;

-- The server telemetry spot. It does nothing until a Honeycomb key is in Vault,
-- and a telemetry failure never breaks the caller.
create or replace function private.log_event(name text, fields jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  api_key text;
begin
  if to_regclass('vault.decrypted_secrets') is null then
    return;
  end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name = $1 limit 1'
    into api_key
    using 'honeycomb_server_key';
  if api_key is null or api_key = '' then
    return;
  end if;
  begin
    execute 'select net.http_post(url := $1, body := $2, headers := $3)'
      using 'https://api.honeycomb.io/1/events/server',
        jsonb_build_object('name', name) || coalesce(fields, '{}'),
        jsonb_build_object('Content-Type', 'application/json', 'X-Honeycomb-Team', api_key);
  exception when others then
    return;
  end;
end;
$$;

revoke execute on function private.current_person() from public, anon, authenticated;
revoke execute on function private.require_role(text) from public, anon, authenticated;
revoke execute on function private.log_event(text, jsonb) from public, anon, authenticated;
