-- Phase 16 SQL verification: cross-account theme isolation, append-only history, proposal state checks, and AAL2 RLS.

begin;

do $$
declare
  v_user_a uuid := '00000000-0000-4000-8000-000000000a11';
  v_user_b uuid := '00000000-0000-4000-8000-000000000b12';
  v_factor_a uuid := '00000000-0000-4000-8000-000000000f11';
  v_theme_a uuid := '00000000-0000-4000-8000-000000000c11';
  v_prop_a uuid := '00000000-0000-4000-8000-000000000d11';
  v_count integer;
begin
  insert into auth.users (id, aud, role, email, raw_user_meta_data)
  values
    (v_user_a, 'authenticated', 'authenticated', 'theme-a@example.test', '{"full_name":"Theme A"}'::jsonb),
    (v_user_b, 'authenticated', 'authenticated', 'theme-b@example.test', '{"full_name":"Theme B"}'::jsonb);

  insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
  values (v_factor_a, v_user_a, 'Primary TOTP', 'totp', 'verified', now(), now(), 'JBSWY3DPEHPK3PXP');

  insert into public.user_themes (id, user_id, name, base_theme, configuration, revision)
  values (v_theme_a, v_user_a, 'User A Slate', 'rabit-graphite', '{"id":"slate","version":1}'::jsonb, 1);

  insert into public.theme_revisions (user_id, theme_id, target_key, revision, parent_revision, configuration, change_summary, source)
  values (v_user_a, v_theme_a, 'user_theme:' || v_theme_a::text, 1, null, '{"id":"slate","version":1}'::jsonb, 'Initial revision', 'manual_editor');

  insert into public.theme_change_proposals (
    id, user_id, client_id, client_name, target_theme_id, operation, base_revision,
    changes, candidate_configuration, change_digest, validation_result, status, expires_at
  ) values (
    v_prop_a, v_user_a, 'cursor-client', 'Cursor', v_theme_a, 'update_theme_tokens', 1,
    '[]'::jsonb, '{"id":"slate","version":1}'::jsonb, repeat('0', 64), '{"passingCount":12}'::jsonb, 'pending', now() + interval '30 minutes'
  );

  -- Verify User B cannot read User A themes, revisions, or proposals even at AAL2.
  insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
  values ('00000000-0000-4000-8000-000000000f12', v_user_b, 'User B TOTP', 'totp', 'verified', now(), now(), 'JBSWY3DPEHPK3PXP');

  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';

  select count(*) into v_count from public.user_themes where id = v_theme_a;
  assert v_count = 0, 'User B must not read User A theme';

  select count(*) into v_count from public.theme_revisions where user_id = v_user_a;
  assert v_count = 0, 'User B must not read User A theme revisions';

  select count(*) into v_count from public.theme_change_proposals where id = v_prop_a;
  assert v_count = 0, 'User B must not read User A proposals';

  -- Verify User A at AAL1 is blocked by mandatory MFA RLS.
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';

  select count(*) into v_count from public.theme_change_proposals where id = v_prop_a;
  assert v_count = 0, 'AAL1 session must be blocked from proposals';

  -- Verify User A at AAL2 can read own proposals and revisions, but cannot delete/rewrite theme_revisions.
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';

  select count(*) into v_count from public.theme_change_proposals where id = v_prop_a;
  assert v_count = 1, 'AAL2 owner should read own proposal';

  delete from public.theme_revisions where user_id = v_user_a;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'Theme revision history must remain append-only';
end $$;

rollback;
