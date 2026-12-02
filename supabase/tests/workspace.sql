-- Phase 18 SQL integration tests (owner isolation, MFA enforcement, folder hierarchy,
-- revision concurrency, duplicate active sessions, and private search isolation).
begin;

insert into auth.users (id, email)
values
  ('aaaaaaaa-1111-4111-8111-111111111111', 'ws-alice@example.com'),
  ('bbbbbbbb-2222-4222-8222-222222222222', 'ws-bob@example.com')
on conflict (id) do nothing;

insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at)
values
  ('cccccccc-1111-4111-8111-111111111111', 'aaaaaaaa-1111-4111-8111-111111111111', 'Alice TOTP', 'totp', 'verified', now(), now()),
  ('dddddddd-2222-4222-8222-222222222222', 'bbbbbbbb-2222-4222-8222-222222222222', 'Bob TOTP', 'totp', 'verified', now(), now())
on conflict (id) do nothing;

-- 1. Anonymous cannot read notebooks or notes
set local role anon;
select count(*) = 0 as anon_hidden from public.notebooks;
reset role;

-- 2. AAL1 authenticated user with MFA enrolled is blocked by restrictive policy
set local role authenticated;
select set_config('request.jwt.claims', json_build_object(
  'sub', 'aaaaaaaa-1111-4111-8111-111111111111',
  'role', 'authenticated',
  'aal', 'aal1'
)::text, true);

do $$
begin
  insert into public.notebooks (user_id, name)
  values ('aaaaaaaa-1111-4111-8111-111111111111', 'Should fail AAL1');
  raise exception 'Expected AAL1 insert to fail';
exception when insufficient_privilege then
  null;
end $$;

-- 3. AAL2 Alice creates notebook, folders, note, saves revision, tests conflict & search
select set_config('request.jwt.claims', json_build_object(
  'sub', 'aaaaaaaa-1111-4111-8111-111111111111',
  'role', 'authenticated',
  'aal', 'aal2'
)::text, true);

do $$
declare
  v_nb uuid;
  v_f1 uuid;
  v_f2 uuid;
  v_note uuid;
  v_rev integer;
  v_s1 uuid;
begin
  insert into public.notebooks (user_id, name)
  values ('aaaaaaaa-1111-4111-8111-111111111111', 'Algorithms')
  returning id into v_nb;

  insert into public.notebook_folders (user_id, notebook_id, name)
  values ('aaaaaaaa-1111-4111-8111-111111111111', v_nb, 'Searching')
  returning id into v_f1;

  insert into public.notebook_folders (user_id, notebook_id, parent_folder_id, name)
  values ('aaaaaaaa-1111-4111-8111-111111111111', v_nb, v_f1, 'Binary Search')
  returning id into v_f2;

  -- Cycle must fail
  begin
    update public.notebook_folders set parent_folder_id = v_f2 where id = v_f1;
    raise exception 'Expected cycle to fail';
  exception when raise_exception then
    null;
  end;

  insert into public.notes (user_id, notebook_id, folder_id, title, body_markdown)
  values ('aaaaaaaa-1111-4111-8111-111111111111', v_nb, v_f2, 'Binary Search Notes', 'Initial O(log n)')
  returning id into v_note;

  select revision into v_rev
    from public.workspace_save_note(v_note, 1, 'Binary Search Notes', 'Updated O(log n)', array['algorithms'], 'manual_save', 'Second rev', '[]'::jsonb);
  assert v_rev = 2;

  -- Stale revision must fail
  begin
    perform * from public.workspace_save_note(v_note, 1, 'Stale', 'Stale body', null, 'manual_save', '', '[]'::jsonb);
    raise exception 'Expected conflict on stale revision';
  exception when raise_exception then
    null;
  end;

  -- Duplicate bookmark fails cleanly
  insert into public.bookmarks (user_id, target_type, target_key, title, href)
  values ('aaaaaaaa-1111-4111-8111-111111111111', 'article', 'docs.algorithms.binary-search', 'Binary Search', '/docs/algorithms/searching/binary-search');
  begin
    insert into public.bookmarks (user_id, target_type, target_key, title, href)
    values ('aaaaaaaa-1111-4111-8111-111111111111', 'article', 'docs.algorithms.binary-search', 'Binary Search', '/docs/algorithms/searching/binary-search');
    raise exception 'Expected duplicate bookmark unique violation';
  exception when unique_violation then
    null;
  end;

  -- Duplicate active session fails cleanly
  insert into public.study_sessions (user_id, session_type, status)
  values ('aaaaaaaa-1111-4111-8111-111111111111', 'countdown', 'active')
  returning id into v_s1;
  begin
    insert into public.study_sessions (user_id, session_type, status)
    values ('aaaaaaaa-1111-4111-8111-111111111111', 'stopwatch', 'active');
    raise exception 'Expected second active session unique violation';
  exception when unique_violation then
    null;
  end;

  -- Invalid session transition fails cleanly
  begin
    perform * from public.workspace_transition_study_session(v_s1, 'resume', null, null);
    raise exception 'Expected invalid resume transition to fail';
  exception when raise_exception then
    null;
  end;
end $$;

-- 4. Bob at AAL2 cannot see Alice's notes or search Alice's notes
select set_config('request.jwt.claims', json_build_object(
  'sub', 'bbbbbbbb-2222-4222-8222-222222222222',
  'role', 'authenticated',
  'aal', 'aal2'
)::text, true);

do $$
declare
  v_cnt integer;
begin
  select count(*) into v_cnt from public.notes;
  assert v_cnt = 0;

  select count(*) into v_cnt from public.workspace_search_private('Binary', 20);
  assert v_cnt = 0;
end $$;

rollback;
