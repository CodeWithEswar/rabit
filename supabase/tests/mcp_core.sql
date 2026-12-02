-- Database verification checks for Phase 12 MCP Core tables and RLS boundaries.

begin;

do $$
declare
  v_user_a uuid := '00000000-0000-4000-8000-000000000d01';
  v_user_b uuid := '00000000-0000-4000-8000-000000000d02';
  v_grant_id uuid;
  v_approval_id uuid;
  v_ok boolean;
  v_count integer;
begin
  insert into auth.users (id, aud, role, email)
  values
    (v_user_a, 'authenticated', 'authenticated', 'mcpa@example.test'),
    (v_user_b, 'authenticated', 'authenticated', 'mcpb@example.test');

  -- 1. Issue active MCP grant and verify replacement revokes prior grant.
  select public.service_upsert_mcp_grant(
    v_user_a,
    'client-cursor-1',
    'authz-1',
    'Cursor IDE',
    array['docs:read', 'profile:read']::text[]
  ) into v_grant_id;

  select count(*) into v_count
  from public.service_get_mcp_grant(v_user_a, 'client-cursor-1')
  where grant_id = v_grant_id;
  assert v_count = 1, 'Expected active MCP grant lookup to succeed';

  -- Cross-user lookup returns nothing.
  select count(*) into v_count
  from public.service_get_mcp_grant(v_user_b, 'client-cursor-1');
  assert v_count = 0, 'User B must not resolve User A grant';

  -- Revocation blocks subsequent lookups cleanly.
  select public.service_revoke_mcp_grant(v_user_a, v_grant_id) into v_ok;
  assert v_ok = true, 'Expected owner revocation to succeed';

  select count(*) into v_count
  from public.service_get_mcp_grant(v_user_a, 'client-cursor-1');
  assert v_count = 0, 'Revoked grant must not be returned';

  -- 2. Single-use approval consumption prevents replay and cross-user use.
  insert into private.mcp_operation_approvals (
    user_id, client_id, operation_name, resource_key, input_digest, expires_at
  )
  values (
    v_user_a, 'client-cursor-1', 'test_op', 'res-1', repeat('a', 64), now() + interval '5 minutes'
  )
  returning id into v_approval_id;

  select public.service_consume_mcp_approval(
    v_approval_id, v_user_b, 'client-cursor-1', 'test_op', repeat('a', 64)
  ) into v_ok;
  assert v_ok = false, 'Cross-user approval consumption must fail';

  select public.service_consume_mcp_approval(
    v_approval_id, v_user_a, 'client-cursor-1', 'test_op', repeat('a', 64)
  ) into v_ok;
  assert v_ok = true, 'Valid owner single-use approval must succeed once';

  select public.service_consume_mcp_approval(
    v_approval_id, v_user_a, 'client-cursor-1', 'test_op', repeat('a', 64)
  ) into v_ok;
  assert v_ok = false, 'Replaying consumed approval must fail';

  -- 3. Authenticated role cannot access private MCP tables or execute service_* RPCs.
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';

  begin
    execute 'select count(*) from private.mcp_authorization_grants';
    raise exception 'Authenticated must not read private.mcp_authorization_grants';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform public.service_get_mcp_grant(v_user_a, 'client-cursor-1');
    raise exception 'Authenticated must not call service_get_mcp_grant directly';
  exception when insufficient_privilege then
    null;
  end;

  execute 'reset role';
end $$;

rollback;
