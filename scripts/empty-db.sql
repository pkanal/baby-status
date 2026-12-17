-- Deletes every row in the public and private tables, and every Auth user.
-- The schema and the migration history stay. The "Empty the database" workflow runs it.
do $$
declare
  t record;
begin
  for t in
    select schemaname, tablename from pg_tables where schemaname in ('public', 'private')
  loop
    execute format('truncate table %I.%I restart identity cascade', t.schemaname, t.tablename);
  end loop;
end
$$;

delete from auth.users;
