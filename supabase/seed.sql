-- Made-up local test data. Only the local database runs this file.
-- Names are made up, and every email is at example.com (H9).

insert into public.page (id, name, setup_done_at)
values (1, 'Baby Example', now());

insert into public.stages (position, label)
values (1, 'Waiting'), (2, 'Labor started'), (3, 'At the hospital'), (4, 'Baby is here!');

insert into public.people (email, name, role)
values
  ('parent.one@example.com', 'Alex Sample', 'parent'),
  ('helper.one@example.com', 'Sam Placeholder', 'helper'),
  ('guest.one@example.com', 'Jo Testcase', 'guest');
