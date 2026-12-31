-- Each member function and its minimum role (H5). generic_roles.test.sql reads this file.
-- Add rows in this form. Write the name with no schema, as regprocedure prints it:
--
--   insert into function_roles (fn, min_role) values
--     ('next_stage(text)', 'parent'),
--     ('get_status()', 'guest');
--
-- The 5 open functions (ping, setup_open, check_email, claim_setup, join) and photo_role_ok, which
-- returns false where the others raise no_access, are not listed.

insert into function_roles (fn, min_role) values
  ('save_settings(text,date,text,numeric,numeric,text)', 'helper'),
  ('save_stages(text[])', 'helper'),
  ('finish_setup()', 'parent'),
  ('check_status()', 'guest'),
  ('get_status()', 'guest'),
  ('next_stage(text)', 'helper'),
  ('previous_stage(text)', 'helper'),
  ('get_share_link()', 'helper'),
  ('add_person(text,text,text)', 'helper'),
  ('close_page()', 'helper'),
  ('list_people()', 'helper'),
  ('remove_person(uuid)', 'helper'),
  ('make_new_link()', 'helper'),
  ('post_note(text)', 'guest'),
  ('post_update(text)', 'helper'),
  ('list_notes(bigint,boolean)', 'guest'),
  ('hide_note(bigint)', 'helper'),
  ('show_note(bigint)', 'helper'),
  ('save_push_subscription(text,text,text)', 'guest'),
  ('remove_push_subscription(text)', 'guest'),
  ('save_photo(text,text)', 'helper'),
  ('remove_photo()', 'helper'),
  ('save_details(text,integer,date,time without time zone,text,text,text,text,numeric,numeric,text)', 'helper');
