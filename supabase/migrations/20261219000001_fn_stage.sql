-- Stage moves: an admin moves the page one stage forward or one stage back, with an optional note.

-- Adds a status_changes row for the stage `step` places from the current one (1 or -1).
-- It locks the page row, so two admins who tap at once make 2 moves, one after the other.
-- At the end of the list it raises at_last_stage or at_first_stage. A blank note saves none.
-- The table check refuses a note over 200 characters.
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
  insert into public.status_changes (stage_id, label, note, changed_by)
  values (target.id, target.label, nullif(btrim(move_stage.note), ''), me.id);
  perform private.log_event('stage_changed', jsonb_build_object(
    'stage_index', (select count(*) from public.stages s where s.position < target.position)));
end;
$$;

revoke execute on function private.move_stage(public.people, int, text) from public, anon, authenticated;

-- "Next stage": moves the page to the next stage.
create or replace function public.next_stage(note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  perform private.move_stage(me, 1, next_stage.note);
end;
$$;

revoke execute on function public.next_stage(text) from public, anon;
grant execute on function public.next_stage(text) to authenticated;

-- "Back": moves the page to the stage before, for example after a tap on Next by mistake.
create or replace function public.previous_stage(note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.people := private.require_role('helper');
begin
  perform private.move_stage(me, -1, previous_stage.note);
end;
$$;

revoke execute on function public.previous_stage(text) from public, anon;
grant execute on function public.previous_stage(text) to authenticated;
