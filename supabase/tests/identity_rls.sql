-- Database verification checks for Phase 10 identity schema and MFA-aware RLS.
-- Designed to execute inside a rolled-back transaction in isolated test environments.

begin;

do $$
declare
  v_user_a uuid := '00000000-0000-4000-8000-000000000a01';
  v_user_b uuid := '00000000-0000-4000-8000-000000000b02';
  v_factor_a uuid := '00000000-0000-4000-8000-000000000f01';
  v_theme_b uuid := '00000000-0000-4000-8000-000000000c02';
  v_count integer;
begin
  -- 1. Create two isolated auth.users rows and verify trigger initialization.
  insert into auth.users (id, aud, role, email, raw_user_meta_data)
  values
    (v_user_a, 'authenticated', 'authenticated', 'usera@example.test', '{"full_name":"Alice Learner"}'::jsonb),
    (v_user_b, 'authenticated', 'authenticated', 'userb@example.test', '{"name":"Bob Builder"}'::jsonb);

  select count(*) into v_count from public.profiles where id in (v_user_a, v_user_b);
  assert v_count = 2, 'Expected trigger to initialize 2 profiles';

  select count(*) into v_count from public.user_onboarding where user_id in (v_user_a, v_user_b);
  assert v_count = 2, 'Expected trigger to initialize 2 onboarding rows';

  select count(*) into v_count from public.user_preferences where user_id in (v_user_a, v_user_b);
  assert v_count = 2, 'Expected trigger to initialize 2 preference rows';

  select count(*) into v_count from public.user_appearance_preferences where user_id in (v_user_a, v_user_b);
  assert v_count = 2, 'Expected trigger to initialize 2 appearance rows';

  -- 2. Reserved username check constraint.
  begin
    update public.profiles set username = 'admin' where id = v_user_a;
    raise exception 'Reserved username should have been rejected';
  exception when check_violation then
    null;
  end;

  -- 3. Case-insensitive username uniqueness.
  update public.profiles set username = 'alice_dev' where id = v_user_a;
  begin
    update public.profiles set username = 'alice_dev' where id = v_user_b;
    raise exception 'Duplicate username should have been rejected';
  exception when unique_violation then
    null;
  end;

  -- 4. Create a private theme owned by User B and verify cross-owner FK protection.
  insert into public.user_themes (id, user_id, name, base_theme, configuration)
  values (v_theme_b, v_user_b, 'Bob Theme', 'rabit-black', '{}'::jsonb);

  begin
    update public.user_appearance_preferences
    set active_custom_theme_id = v_theme_b
    where user_id = v_user_a;
    raise exception 'Cross-user custom theme reference should have been rejected';
  exception when foreign_key_violation then
    null;
  end;

  -- 5. Verify direct onboarding completion without username is blocked by RLS for authenticated user B.
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';

  begin
    update public.user_onboarding set completed_at = now() where user_id = v_user_b;
    raise exception 'Onboarding completion without username should have been rejected';
  exception when insufficient_privilege then
    null;
  end;

  -- Cross-account isolation & mandatory MFA enforcement: User B (AAL1, no factor) cannot read User A or User B profile.
  select count(*) into v_count from public.profiles where id = v_user_a;
  assert v_count = 0, 'User B must not read User A profile';

  select count(*) into v_count from public.profiles where id = v_user_b;
  assert v_count = 0, 'AAL1 session without verified MFA factor must be blocked by mandatory MFA RLS';

  -- Even an AAL2 claim without an active verified TOTP factor in auth.mfa_factors must be blocked.
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select count(*) into v_count from public.profiles where id = v_user_b;
  assert v_count = 0, 'Session without verified TOTP factor must be blocked even if claim asserts AAL2';

  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated', 'aal', 'aal1')::text, true);

  -- Private schema protection.
  begin
    execute 'select count(*) from private.security_events';
    raise exception 'Authenticated must not query private.security_events';
  exception when insufficient_privilege then
    null;
  end;

  -- Reset to postgres to add a verified MFA factor to User A, then test AAL1 vs AAL2.
  execute 'reset role';
  insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
  values (v_factor_a, v_user_a, 'Test Authenticator', 'totp', 'verified', now(), now(), 'JBSWY3DPEHPK3PXP');

  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
  select count(*) into v_count from public.profiles where id = v_user_a;
  assert v_count = 0, 'AAL1 session with verified MFA factor must be blocked by restrictive RLS';

  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select count(*) into v_count from public.profiles where id = v_user_a;
  assert v_count = 1, 'AAL2 session must access own profile';

  -- 6. Authenticated users cannot write avatar identity metadata directly.
  begin
    update public.profiles
    set avatar_seed = repeat('a', 64), avatar_version = 1, avatar_created_at = now()
    where id = v_user_a;
    raise exception 'Authenticated user must not overwrite avatar columns';
  exception when insufficient_privilege then
    null;
  end;

  execute 'reset role';

  -- 7. Invalid avatar seed format rejected; valid initialization succeeds once and becomes immutable.
  begin
    update public.profiles
    set avatar_seed = 'not-hex', avatar_version = 1, avatar_created_at = now()
    where id = v_user_a;
    raise exception 'Invalid avatar_seed format should fail check constraint';
  exception when check_violation then
    null;
  end;

  update public.profiles
  set avatar_seed = repeat('a', 64), avatar_version = 1, avatar_created_at = now()
  where id = v_user_a and avatar_seed is null;

  begin
    update public.profiles
    set avatar_seed = repeat('b', 64)
    where id = v_user_a;
    raise exception 'Initialized avatar_seed must be immutable';
  exception when insufficient_privilege then
    null;
  end;

  -- Concurrency/idempotent initialization check preserves original seed.
  update public.profiles
  set avatar_seed = repeat('c', 64), avatar_version = 1, avatar_created_at = now()
  where id = v_user_a and avatar_seed is null;

  select count(*) into v_count
  from public.profiles
  where id = v_user_a and avatar_seed = repeat('a', 64);
  assert v_count = 1, 'Original initialized avatar_seed must be preserved';
end $$;

rollback;
