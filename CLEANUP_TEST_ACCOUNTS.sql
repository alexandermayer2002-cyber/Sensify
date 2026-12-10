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
-- One DO block = one statement, all-or-nothing. (The first version used a temp
-- table; the Supabase SQL editor runs statements separately, so it failed with
-- 'relation "_doomed" does not exist' and deleted nothing.)
do $$
declare ids uuid[]; emails text[]; t record;
begin
  select array_agg(id), array_agg(lower(email)) into ids, emails
  from auth.users
  where email ~* '^alexandermayer2002\+(fable|qa|robot)[^@]*@gmail\.com$'
    and created_at < now() - interval '3 days';

  if ids is null then return; end if;

  for t in
    select c.table_name
    from information_schema.columns c
    join information_schema.tables tb
      on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'user_id'
  loop
    execute format('delete from public.%I where user_id = any($1)', t.table_name) using ids;
  end loop;

  delete from public.profiles      where id = any(ids);
  delete from public.paid_sessions where lower(email) = any(emails);
  delete from auth.users           where id = any(ids);
end $$;

-- Then re-run STEP 1: test_accounts_to_delete should be 0.
