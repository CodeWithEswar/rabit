-- Phase 13: Rabit MCP Console telemetry, preferences, grant listing, and analytics RPCs.

create table if not exists public.user_mcp_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  response_presentation text not null default 'structured',
  json_indent smallint not null default 2,
  json_expanded_depth smallint not null default 2,
  default_activity_days smallint not null default 7,
  store_local_history boolean not null default false,
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  constraint user_mcp_prefs_presentation_check check (
    response_presentation in ('structured', 'markdown', 'raw')
  ),
  constraint user_mcp_prefs_indent_check check (json_indent in (2, 4)),
  constraint user_mcp_prefs_depth_check check (json_expanded_depth between 1 and 4),
  constraint user_mcp_prefs_days_check check (default_activity_days in (1, 7, 30, 90)),
  constraint user_mcp_prefs_revision_check check (revision >= 1)
);

alter table public.user_mcp_preferences enable row level security;
alter table public.user_mcp_preferences force row level security;

create policy "Users select own MCP preferences"
  on public.user_mcp_preferences
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users insert own MCP preferences"
  on public.user_mcp_preferences
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update own MCP preferences"
  on public.user_mcp_preferences
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace trigger user_mcp_preferences_set_updated_at
  before update on public.user_mcp_preferences
  for each row
  execute function private.set_updated_at();

create index if not exists mcp_grants_user_authorized_idx
  on private.mcp_authorization_grants (user_id, authorized_at desc);

create table if not exists private.mcp_request_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  grant_id uuid null references private.mcp_authorization_grants(id) on delete set null,
  client_id text not null,
  client_name text not null default '',
  capability_name text not null,
  capability_type text not null,
  outcome text not null,
  auth_outcome text not null default 'allowed',
  error_code text null,
  duration_ms integer not null default 0,
  request_id text not null,
  transport text not null default 'http',
  occurred_at timestamptz not null default now(),
  constraint mcp_req_client_id_len check (char_length(client_id) between 1 and 200),
  constraint mcp_req_cap_name_len check (char_length(capability_name) between 1 and 120),
  constraint mcp_req_cap_type_chk check (capability_type in ('tool', 'resource', 'prompt')),
  constraint mcp_req_outcome_chk check (
    outcome in ('success', 'error', 'denied', 'timeout', 'cancelled')
  ),
  constraint mcp_req_auth_outcome_chk check (
    auth_outcome in ('allowed', 'public', 'unauthenticated', 'scope_denied', 'grant_revoked')
  ),
  constraint mcp_req_duration_chk check (duration_ms between 0 and 600000),
  constraint mcp_req_request_id_len check (char_length(request_id) between 1 and 128),
  constraint mcp_req_transport_chk check (transport in ('http', 'stdio', 'console'))
);

create index if not exists mcp_request_events_user_time_idx
  on private.mcp_request_events (user_id, occurred_at desc, id desc);

create index if not exists mcp_request_events_user_client_time_idx
  on private.mcp_request_events (user_id, client_id, occurred_at desc);

alter table private.mcp_request_events enable row level security;
alter table private.mcp_request_events force row level security;
revoke all on table private.mcp_request_events from public, anon, authenticated;

create or replace function public.service_record_mcp_request_event(
  p_user_id uuid,
  p_grant_id uuid default null,
  p_client_id text default 'unknown',
  p_client_name text default '',
  p_capability_name text default '',
  p_capability_type text default 'tool',
  p_outcome text default 'success',
  p_auth_outcome text default 'allowed',
  p_error_code text default null,
  p_duration_ms integer default 0,
  p_request_id text default '',
  p_transport text default 'http'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_id uuid;
begin
  insert into private.mcp_request_events (
    user_id,
    grant_id,
    client_id,
    client_name,
    capability_name,
    capability_type,
    outcome,
    auth_outcome,
    error_code,
    duration_ms,
    request_id,
    transport
  )
  values (
    p_user_id,
    p_grant_id,
    left(coalesce(nullif(btrim(p_client_id), ''), 'unknown'), 200),
    left(coalesce(btrim(p_client_name), ''), 120),
    left(coalesce(nullif(btrim(p_capability_name), ''), 'unknown'), 120),
    p_capability_type,
    p_outcome,
    p_auth_outcome,
    nullif(left(coalesce(btrim(p_error_code), ''), 64), ''),
    greatest(0, least(coalesce(p_duration_ms, 0), 600000)),
    left(coalesce(nullif(btrim(p_request_id), ''), gen_random_uuid()::text), 128),
    p_transport
  )
  returning id into v_event_id;

  return v_event_id;
end;
$$;

create or replace function public.service_list_mcp_grants(
  p_user_id uuid
)
returns table (
  id uuid,
  client_id text,
  client_name text,
  authorization_id text,
  granted_scopes text[],
  authorized_at timestamptz,
  revoked_at timestamptz,
  last_activity_at timestamptz,
  request_count bigint
)
language sql
security definer
set search_path = ''
as $$
  select
    g.id,
    g.client_id,
    g.client_name,
    g.authorization_id,
    g.granted_scopes,
    g.authorized_at,
    g.revoked_at,
    stats.last_activity_at,
    coalesce(stats.request_count, 0) as request_count
  from private.mcp_authorization_grants g
  left join lateral (
    select
      max(e.occurred_at) as last_activity_at,
      count(*) as request_count
    from private.mcp_request_events e
    where e.user_id = g.user_id
      and e.client_id = g.client_id
      and e.occurred_at >= g.authorized_at
  ) stats on true
  where g.user_id = p_user_id
  order by (g.revoked_at is null) desc, g.authorized_at desc
  limit 100;
$$;

create or replace function public.service_get_mcp_grant_detail(
  p_user_id uuid,
  p_grant_id uuid
)
returns table (
  id uuid,
  client_id text,
  client_name text,
  authorization_id text,
  granted_scopes text[],
  authorized_at timestamptz,
  revoked_at timestamptz,
  last_activity_at timestamptz,
  request_count bigint,
  error_count bigint
)
language sql
security definer
set search_path = ''
as $$
  select
    g.id,
    g.client_id,
    g.client_name,
    g.authorization_id,
    g.granted_scopes,
    g.authorized_at,
    g.revoked_at,
    stats.last_activity_at,
    coalesce(stats.request_count, 0) as request_count,
    coalesce(stats.error_count, 0) as error_count
  from private.mcp_authorization_grants g
  left join lateral (
    select
      max(e.occurred_at) as last_activity_at,
      count(*) as request_count,
      count(*) filter (where e.outcome <> 'success') as error_count
    from private.mcp_request_events e
    where e.user_id = g.user_id
      and e.client_id = g.client_id
      and e.occurred_at >= g.authorized_at
  ) stats on true
  where g.user_id = p_user_id
    and g.id = p_grant_id
  limit 1;
$$;

create or replace function public.service_revoke_all_mcp_grants(
  p_user_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer;
begin
  update private.mcp_authorization_grants
  set revoked_at = now()
  where user_id = p_user_id
    and revoked_at is null;

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

create or replace function public.service_query_mcp_activity(
  p_user_id uuid,
  p_search text default null,
  p_client_id text default null,
  p_capability text default null,
  p_outcome text default null,
  p_days integer default 7,
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  grant_id uuid,
  client_id text,
  client_name text,
  capability_name text,
  capability_type text,
  outcome text,
  auth_outcome text,
  error_code text,
  duration_ms integer,
  request_id text,
  transport text,
  occurred_at timestamptz,
  total_count bigint
)
language sql
security definer
set search_path = ''
as $$
  with filtered as (
    select
      e.id,
      e.grant_id,
      e.client_id,
      e.client_name,
      e.capability_name,
      e.capability_type,
      e.outcome,
      e.auth_outcome,
      e.error_code,
      e.duration_ms,
      e.request_id,
      e.transport,
      e.occurred_at
    from private.mcp_request_events e
    where e.user_id = p_user_id
      and e.occurred_at >= now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 90)))
      and (nullif(btrim(p_client_id), '') is null or e.client_id = btrim(p_client_id))
      and (nullif(btrim(p_capability), '') is null or e.capability_name = btrim(p_capability))
      and (nullif(btrim(p_outcome), '') is null or e.outcome = btrim(p_outcome))
      and (
        nullif(btrim(p_search), '') is null
        or e.capability_name ilike '%' || btrim(p_search) || '%'
        or e.client_name ilike '%' || btrim(p_search) || '%'
        or e.client_id ilike '%' || btrim(p_search) || '%'
        or e.request_id ilike '%' || btrim(p_search) || '%'
      )
  ),
  counted as (
    select count(*) as total_count from filtered
  )
  select
    f.id,
    f.grant_id,
    f.client_id,
    f.client_name,
    f.capability_name,
    f.capability_type,
    f.outcome,
    f.auth_outcome,
    f.error_code,
    f.duration_ms,
    f.request_id,
    f.transport,
    f.occurred_at,
    c.total_count
  from filtered f
  cross join counted c
  order by f.occurred_at desc, f.id desc
  limit greatest(1, least(coalesce(p_limit, 25), 100))
  offset greatest(0, coalesce(p_offset, 0));
$$;

create or replace function public.service_get_mcp_activity_detail(
  p_user_id uuid,
  p_event_id uuid
)
returns table (
  id uuid,
  grant_id uuid,
  client_id text,
  client_name text,
  capability_name text,
  capability_type text,
  outcome text,
  auth_outcome text,
  error_code text,
  duration_ms integer,
  request_id text,
  transport text,
  occurred_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select
    e.id,
    e.grant_id,
    e.client_id,
    e.client_name,
    e.capability_name,
    e.capability_type,
    e.outcome,
    e.auth_outcome,
    e.error_code,
    e.duration_ms,
    e.request_id,
    e.transport,
    e.occurred_at
  from private.mcp_request_events e
  where e.user_id = p_user_id
    and e.id = p_event_id
  limit 1;
$$;

create or replace function public.service_get_mcp_usage_summary(
  p_user_id uuid,
  p_days integer default 7
)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  with window_events as (
    select *
    from private.mcp_request_events e
    where e.user_id = p_user_id
      and e.occurred_at >= now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 90)))
  ),
  totals as (
    select
      count(*)::bigint as total_requests,
      count(*) filter (where outcome = 'success')::bigint as success_count,
      count(*) filter (where outcome in ('error', 'timeout', 'cancelled'))::bigint as error_count,
      count(*) filter (where outcome = 'denied')::bigint as denied_count,
      round(coalesce(percentile_cont(0.5) within group (order by duration_ms), 0))::integer as median_latency_ms,
      round(coalesce(percentile_cont(0.95) within group (order by duration_ms), 0))::integer as p95_latency_ms
    from window_events
  ),
  caps as (
    select
      capability_name,
      capability_type,
      count(*)::bigint as count
    from window_events
    group by capability_name, capability_type
    order by count(*) desc, capability_name asc
    limit 8
  ),
  clients as (
    select
      client_id,
      max(client_name) as client_name,
      count(*)::bigint as count
    from window_events
    group by client_id
    order by count(*) desc, client_id asc
    limit 8
  ),
  daily as (
    select
      to_char(date_trunc('day', occurred_at at time zone 'UTC'), 'YYYY-MM-DD') as bucket,
      count(*)::bigint as total,
      count(*) filter (where outcome = 'success')::bigint as success,
      count(*) filter (where outcome <> 'success')::bigint as failed
    from window_events
    group by 1
    order by 1 asc
  )
  select jsonb_build_object(
    'days', greatest(1, least(coalesce(p_days, 7), 90)),
    'totalRequests', (select total_requests from totals),
    'successCount', (select success_count from totals),
    'errorCount', (select error_count from totals),
    'deniedCount', (select denied_count from totals),
    'medianLatencyMs', (select median_latency_ms from totals),
    'p95LatencyMs', (select p95_latency_ms from totals),
    'topCapabilities', coalesce((select jsonb_agg(to_jsonb(caps)) from caps), '[]'::jsonb),
    'byClient', coalesce((select jsonb_agg(to_jsonb(clients)) from clients), '[]'::jsonb),
    'dailySeries', coalesce((select jsonb_agg(to_jsonb(daily)) from daily), '[]'::jsonb)
  );
$$;

revoke all on function public.service_record_mcp_request_event(uuid, uuid, text, text, text, text, text, text, text, integer, text, text) from public, anon, authenticated;
revoke all on function public.service_list_mcp_grants(uuid) from public, anon, authenticated;
revoke all on function public.service_get_mcp_grant_detail(uuid, uuid) from public, anon, authenticated;
revoke all on function public.service_revoke_all_mcp_grants(uuid) from public, anon, authenticated;
revoke all on function public.service_query_mcp_activity(uuid, text, text, text, text, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.service_get_mcp_activity_detail(uuid, uuid) from public, anon, authenticated;
revoke all on function public.service_get_mcp_usage_summary(uuid, integer) from public, anon, authenticated;

grant execute on function public.service_record_mcp_request_event(uuid, uuid, text, text, text, text, text, text, text, integer, text, text) to service_role;
grant execute on function public.service_list_mcp_grants(uuid) to service_role;
grant execute on function public.service_get_mcp_grant_detail(uuid, uuid) to service_role;
grant execute on function public.service_revoke_all_mcp_grants(uuid) to service_role;
grant execute on function public.service_query_mcp_activity(uuid, text, text, text, text, integer, integer, integer) to service_role;
grant execute on function public.service_get_mcp_activity_detail(uuid, uuid) to service_role;
grant execute on function public.service_get_mcp_usage_summary(uuid, integer) to service_role;

alter table private.security_events
  drop constraint if exists security_events_type_check;

alter table private.security_events
  add constraint security_events_type_check check (
    event_type in (
      'account.created',
      'session.established',
      'auth.signin',
      'auth.signout',
      'onboarding.completed',
      'mfa.enrolled',
      'mfa.verified',
      'mfa.challenge_failed',
      'mfa.unenrolled',
      'verification.completed',
      'verification.grant_consumed',
      'verification.expired',
      'session.revoked_others',
      'session.revoked_all',
      'recovery.initiated',
      'recovery.completed',
      'account.deletion_requested',
      'account.deleted',
      'avatar.initialized',
      'avatar.backfilled',
      'mcp.authorization.requested',
      'mcp.authorization.approved',
      'mcp.authorization.denied',
      'mcp.authorization.revoked',
      'mcp.authorization.revoked_all',
      'mcp.preferences.updated',
      'mcp.scope.denied',
      'mcp.operation.approved',
      'mcp.operation.executed',
      'mcp.rate_limit.exceeded'
    )
  );
