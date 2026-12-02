-- Database verification checks for Phase 13 MCP Console telemetry, preferences RLS, and analytics RPCs.

begin;

do $$
declare
  v_user_a uuid := '00000000-0000-4000-8000-000000000e01';
  v_user_b uuid := '00000000-0000-4000-8000-000000000e02';
  v_grant_a uuid;
  v_event_a1 uuid;
  v_event_a2 uuid;
  v_count integer;
  v_summary jsonb;
begin
  insert into auth.users (id, aud, role, email)
  values
    (v_user_a, 'authenticated', 'authenticated', 'mcpa13@example.test'),
    (v_user_b, 'authenticated', 'authenticated', 'mcpb13@example.test');

  select public.service_upsert_mcp_grant(
    v_user_a, 'cursor-client-1', 'authz-a', 'Cursor', array['docs:read', 'profile:read']::text[]
  ) into v_grant_a;

  select public.service_record_mcp_request_event(
    v_user_a, v_grant_a, 'cursor-client-1', 'Cursor', 'search_docs', 'tool', 'success', 'allowed', null, 18, 'req-a1', 'http'
  ) into v_event_a1;

  select public.service_record_mcp_request_event(
    v_user_a, v_grant_a, 'cursor-client-1', 'Cursor', 'get_profile', 'tool', 'denied', 'scope_denied', 'FORBIDDEN', 4, 'req-a2', 'http'
  ) into v_event_a2;

  -- User A sees 2 events and summary totals = 2; User B sees 0.
  select count(*) into v_count
  from public.service_query_mcp_activity(v_user_a, null, null, null, null, 7, 25, 0);
  assert v_count = 2, 'Expected 2 events for User A';

  select count(*) into v_count
  from public.service_query_mcp_activity(v_user_b, null, null, null, null, 7, 25, 0);
  assert v_count = 0, 'User B must see zero events from User A';

  select count(*) into v_count
  from public.service_get_mcp_grant_detail(v_user_b, v_grant_a);
  assert v_count = 0, 'User B must not inspect User A grant detail';

  select public.service_get_mcp_usage_summary(v_user_a, 7) into v_summary;
  assert (v_summary->>'totalRequests')::int = 2, 'Expected totalRequests = 2';
  assert (v_summary->>'deniedCount')::int = 1, 'Expected deniedCount = 1';

  -- Bulk revoke returns count of revoked grants.
  select public.service_revoke_all_mcp_grants(v_user_a) into v_count;
  assert v_count = 1, 'Expected revoke_all to revoke 1 grant';

  -- RLS check on user_mcp_preferences and privilege block on private.mcp_request_events
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';

  insert into public.user_mcp_preferences (user_id, json_indent)
  values (v_user_a, 4);

  select count(*) into v_count from public.user_mcp_preferences;
  assert v_count = 1, 'User A must select own MCP preferences';

  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b::text, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  select count(*) into v_count from public.user_mcp_preferences where user_id = v_user_a;
  assert v_count = 0, 'User B must not see User A MCP preferences';

  begin
    execute 'select count(*) from private.mcp_request_events';
    raise exception 'Authenticated must not query private.mcp_request_events directly';
  exception when insufficient_privilege then
    null;
  end;

  execute 'reset role';
end $$;

rollback;
