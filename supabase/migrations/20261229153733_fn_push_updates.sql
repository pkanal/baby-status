-- Phone alerts, part 3: "Post update" calls the push sender too.

-- When the sender took this update. Null means that its alert waits. The default marks every other row
-- as done: the notes from before this file, and each guest note.
alter table public.notes add column pushed_at timestamptz default now();

-- What the sender reads for an update, and the name of its writer. It gets nothing more.
revoke all on public.notes from service_role;
grant select (id, person_id, body, hidden_at, pushed_at), update (pushed_at) on public.notes to service_role;
grant select (name) on public.people to service_role;

-- The same call as for a stage move. If it fails, the update is still saved.
create trigger call_send_push after insert on public.notes
for each row when (new.pushed_at is null) execute function private.call_send_push();

-- post_update, as in _fn_updates.sql, and the update now waits for its alert.
create or replace function public.post_update(body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
  trimmed text := btrim(coalesce(post_update.body, ''), E' \t\r\n');
begin
  perform private.require_open();
  if trimmed = '' then
    raise exception 'note_empty';
  end if;
  if char_length(trimmed) > 200 then
    raise exception 'update_too_long';
  end if;
  if (select count(*) from public.notes n
      where n.person_id = me.id and n.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'note_rate_limit';
  end if;
  insert into public.notes (person_id, body, kind, pushed_at) values (me.id, trimmed, 'update', null);
  -- check_status() returns this time, so every open page loads the update (F24).
  update public.page pg set notes_changed_at = now() where pg.id = 1;
  perform private.log_event('update_posted', jsonb_build_object('note_length', char_length(trimmed)));
end;
$$;

revoke execute on function public.post_update(text) from public, anon;
grant execute on function public.post_update(text) to authenticated;
