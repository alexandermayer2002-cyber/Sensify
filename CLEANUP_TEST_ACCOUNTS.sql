-- ============================================================
-- CLEANUP: delete QA robot accounts (Alex, 2026-12-09)
--
-- Targets ONLY emails matching the pinned test prefix used by the QA
-- harness and the test doors:
--   alexandermayer2002+fable... / +qa... / +robot... @gmail.com
-- created more than 3 days ago (so tonight's QA run keeps its fresh robots).
-- Real accounts are never matched. Run in the Supabase SQL editor.
--
-- STEP 1 is read-only. Run it, check the numbers, then run STEP 2.
-- There is no undo for STEP 2.
-- ============================================================

-- ---------- STEP 1: PREVIEW (read-only) ----------
select
  count(*) filter (where email ~* '^alexandermayer2002\+(fable|qa|robot)[^@]*@gmail\.com$'
                     and created_at < now() - interval '3 days')           as test_accounts_to_delete,
  count(*) filter (where email ~* '^alexandermayer2002\+(fable|qa|robot)[^@]*@gmail\.com$'
                     and created_at >= now() - interval '3 days')          as test_accounts_kept_recent,
  count(*) filter (where email !~* '^alexandermayer2002\+(fable|qa|robot)[^@]*@gmail\.com$') as real_accounts_untouched,
  count(*)                                                                  as total_accounts
from auth.users;

-- The real accounts this script will NOT touch (should be a short list):
select email, created_at, last_sign_in_at
from auth.users
where email !~* '^alexandermayer2002\+(fable|qa|robot)[^@]*@gmail\.com$'
order by created_at;


-- ---------- STEP 2: DELETE (irreversible) ----------
-- Clears every public table that has a user_id column, then profiles,
-- then the test emails' paid_sessions rows, then the auth users.
begin;

create temp table _doomed on commit drop as
select id, email from auth.users
where email ~* '^alexandermayer2002\+(fable|qa|robot)[^@]*@gmail\.com$'
  and created_at < now() - interval '3 days';

do $$
declare t record;
begin
  for t in
    select c.table_name
    from information_schema.columns c
    join information_schema.tables tb
      on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'user_id'
  loop
    execute format('delete from public.%I where user_id in (select id from _doomed)', t.table_name);
  end loop;
end $$;

delete from public.profiles      where id in (select id from _doomed);
delete from public.paid_sessions where lower(email) in (select lower(email) from _doomed);
delete from auth.users           where id in (select id from _doomed);

select count(*) as deleted_accounts from _doomed;
commit;
