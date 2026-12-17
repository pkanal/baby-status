-- Access functions. v1 starts with ping only. Later issues add the rest in new files.

-- Keeps the free project awake, and shows that the page can reach the database.
create or replace function public.ping()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select 'ok'::text;
$$;

revoke execute on function public.ping() from public, anon;
grant execute on function public.ping() to anon, authenticated;
