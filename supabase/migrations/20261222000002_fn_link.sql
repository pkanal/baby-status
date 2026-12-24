-- The new shared link. docs/code-structure.md puts make_new_link in _fn_access.sql, but that file
-- is on main, and H1 says never edit it. So it lives here.

-- Makes a new shared link secret, stores it in place of the old one and returns it. The old link
-- stops working right away. People who already joined keep access, because join checks the secret
-- only for a person who is not on the list yet.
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
  update public.page p
  set join_secret = secret, link_made_at = now()
  where p.id = 1;
  return secret;
end;
$$;

revoke execute on function public.make_new_link() from public, anon;
grant execute on function public.make_new_link() to authenticated;
