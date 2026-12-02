-- Phase 12: Rabit MCP Core authorization grants, single-use approvals, idempotency, and audit events.

create table if not exists private.mcp_authorization_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  authorization_id text null,
  client_name text not null default '',
  granted_scopes text[] not null,
  authorized_at timestamptz not null default now(),
  revoked_at timestamptz null,
  constraint mcp_grants_client_id_len check (char_length(client_id) between 1 and 200),
  constraint mcp_grants_scopes_non_empty check (coalesce(array_length(granted_scopes, 1), 0) >= 1),
  constraint mcp_grants_time_consistency check (
    revoked_at is null or revoked_at >= authorized_at
  )
);

create unique index if not exists mcp_grants_active_user_client_uidx
  on private.mcp_authorization_grants (user_id, client_id)
  where revoked_at is null;

alter table private.mcp_authorization_grants enable row level security;
alter table private.mcp_authorization_grants force row level security;
revoke all on table private.mcp_authorization_grants from public, anon, authenticated;

create table if not exists private.mcp_operation_approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  operation_name text not null,
  resource_key text null,
  input_digest text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz null,
  constraint mcp_approvals_digest_len check (char_length(input_digest) = 64),
  constraint mcp_approvals_expiry_chk check (expires_at > created_at)
);

create index if not exists mcp_approvals_lookup_idx
  on private.mcp_operation_approvals (user_id, client_id, operation_name, expires_at desc)
  where consumed_at is null;

alter table private.mcp_operation_approvals enable row level security;
alter table private.mcp_operation_approvals force row level security;
revoke all on table private.mcp_operation_approvals from public, anon, authenticated;

create table if not exists private.mcp_idempotency_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  operation_name text not null,
  idempotency_key text not null,
  input_digest text not null,
  response_payload jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  constraint mcp_idempotency_key_len check (char_length(idempotency_key) between 1 and 128),
  constraint mcp_idempotency_digest_len check (char_length(input_digest) = 64)
);

create unique index if not exists mcp_idempotency_unique_idx
  on private.mcp_idempotency_records (user_id, client_id, operation_name, idempotency_key);

alter table private.mcp_idempotency_records enable row level security;
alter table private.mcp_idempotency_records force row level security;
revoke all on table private.mcp_idempotency_records from public, anon, authenticated;

create or replace function public.service_upsert_mcp_grant(
  p_user_id uuid,
  p_client_id text,
  p_authorization_id text,
  p_client_name text,
  p_scopes text[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_grant_id uuid;
begin
  update private.mcp_authorization_grants
  set revoked_at = now()
  where user_id = p_user_id
    and client_id = p_client_id
    and revoked_at is null;

  insert into private.mcp_authorization_grants (
    user_id,
    client_id,
    authorization_id,
    client_name,
    granted_scopes
  )
  values (
    p_user_id,
    p_client_id,
    nullif(btrim(p_authorization_id), ''),
    left(coalesce(btrim(p_client_name), ''), 120),
    p_scopes
  )
  returning id into v_grant_id;

  return v_grant_id;
end;
$$;

create or replace function public.service_get_mcp_grant(
  p_user_id uuid,
  p_client_id text
)
returns table (
  grant_id uuid,
  granted_scopes text[],
  authorized_at timestamptz,
  revoked_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select
    g.id as grant_id,
    g.granted_scopes,
    g.authorized_at,
    g.revoked_at
  from private.mcp_authorization_grants g
  where g.user_id = p_user_id
    and g.client_id = p_client_id
    and g.revoked_at is null
  order by g.authorized_at desc
  limit 1;
$$;

create or replace function public.service_revoke_mcp_grant(
  p_user_id uuid,
  p_grant_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer;
begin
  update private.mcp_authorization_grants
  set revoked_at = now()
  where id = p_grant_id
    and user_id = p_user_id
    and revoked_at is null;

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

create or replace function public.service_consume_mcp_approval(
  p_approval_id uuid,
  p_user_id uuid,
  p_client_id text,
  p_operation_name text,
  p_input_digest text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer;
begin
  update private.mcp_operation_approvals
  set consumed_at = now()
  where id = p_approval_id
    and user_id = p_user_id
    and client_id = p_client_id
    and operation_name = p_operation_name
    and input_digest = p_input_digest
    and consumed_at is null
    and expires_at > now();

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

revoke all on function public.service_upsert_mcp_grant(uuid, text, text, text, text[]) from public, anon, authenticated;
revoke all on function public.service_get_mcp_grant(uuid, text) from public, anon, authenticated;
revoke all on function public.service_revoke_mcp_grant(uuid, uuid) from public, anon, authenticated;
revoke all on function public.service_consume_mcp_approval(uuid, uuid, text, text, text) from public, anon, authenticated;

grant execute on function public.service_upsert_mcp_grant(uuid, text, text, text, text[]) to service_role;
grant execute on function public.service_get_mcp_grant(uuid, text) to service_role;
grant execute on function public.service_revoke_mcp_grant(uuid, uuid) to service_role;
grant execute on function public.service_consume_mcp_approval(uuid, uuid, text, text, text) to service_role;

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
      'mcp.scope.denied',
      'mcp.operation.approved',
      'mcp.operation.executed',
      'mcp.rate_limit.exceeded'
    )
  );
